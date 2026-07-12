// Package handlers — ไฟล์นี้: endpoint จัดการการจองห้องประชุม
// กติกาสิทธิ์:
//   - GET  /api/bookings           → ทุกคนดูได้ (ใช้ทำ calendar) / ?mine=true ดูเฉพาะของตัวเอง
//   - POST /api/bookings           → ทุกคนจองได้ แต่ต้องไม่ทับซ้อนกับ booking เดิมในห้องเดียวกัน
//   - DELETE /api/bookings/:id     → normal_user ลบได้เฉพาะของตัวเอง / admin ลบได้ทุกรายการ
package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"meeting-room-booking/backend/middleware"
	"meeting-room-booking/backend/models"
	"meeting-room-booking/backend/repository"
)

// BookingHandler รวม endpoint ที่เกี่ยวกับการจอง
type BookingHandler struct {
	bookingRepo *repository.BookingRepository
	roomRepo    *repository.RoomRepository
}

// NewBookingHandler สร้าง BookingHandler
func NewBookingHandler(bookingRepo *repository.BookingRepository, roomRepo *repository.RoomRepository) *BookingHandler {
	return &BookingHandler{bookingRepo: bookingRepo, roomRepo: roomRepo}
}

// createBookingRequest คือ JSON body ของ POST /api/bookings
// เวลาใช้รูปแบบ RFC3339 เช่น "2026-07-08T09:00:00+07:00"
type createBookingRequest struct {
	RoomID    uint      `json:"room_id" binding:"required"`
	Title     string    `json:"title" binding:"required"`
	StartTime time.Time `json:"start_time" binding:"required"`
	EndTime   time.Time `json:"end_time" binding:"required"`
	// optional: admin ใช้ระบุว่าจองแทนผู้ใช้คนไหน (Global Booking Management)
	// ผู้ใช้ทั่วไปส่งมาก็ไม่มีผล — เช็ค role ก่อนใช้เสมอ
	UserID uint `json:"user_id"`
}

// ListBookings — GET /api/bookings
// query params (optional):
//   - mine=true            → คืนเฉพาะ booking ของผู้ใช้ที่ login อยู่ (หน้า My Bookings)
//   - from, to (RFC3339)   → กรองช่วงเวลา (หน้า Calendar รายวัน/สัปดาห์/เดือน)
func (h *BookingHandler) ListBookings(c *gin.Context) {
	userID := c.GetUint(middleware.ContextUserIDKey)

	// ?all=true (admin เท่านั้น): รวมรายการที่ถูกยกเลิก (soft delete) ด้วย
	// ใช้ในหน้า Global Booking Management เพื่อโชว์ประวัติการยกเลิก
	if c.Query("all") == "true" && c.GetString(middleware.ContextRoleKey) == models.RoleAdminUser {
		bookings, err := h.bookingRepo.FindAllIncludingCancelled()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch bookings"})
			return
		}
		c.JSON(http.StatusOK, bookings)
		return
	}

	if c.Query("mine") == "true" {
		bookings, err := h.bookingRepo.FindByUserID(userID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch bookings"})
			return
		}
		c.JSON(http.StatusOK, bookings)
		return
	}

	// parse from/to ถ้าส่งมา — parse ไม่ผ่านจะได้ zero value ซึ่ง repo จะไม่กรอง
	from, _ := time.Parse(time.RFC3339, c.Query("from"))
	to, _ := time.Parse(time.RFC3339, c.Query("to"))

	bookings, err := h.bookingRepo.FindAll(from, to)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch bookings"})
		return
	}
	c.JSON(http.StatusOK, bookings)
}

// CreateBooking — POST /api/bookings
// ขั้นตอน: validate input → เช็คว่าห้องมีจริง → เช็คเวลาทับซ้อน → บันทึก
func (h *BookingHandler) CreateBooking(c *gin.Context) {
	var req createBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// validate เบื้องต้น: เวลาเริ่มต้องมาก่อนเวลาจบ
	if !req.StartTime.Before(req.EndTime) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "start_time must be before end_time"})
		return
	}

	// เช็คว่าห้องที่ขอจองมีอยู่จริง
	if _, err := h.roomRepo.FindByID(req.RoomID); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "room not found"})
		return
	}

	// ===== จุดสำคัญ: ป้องกันการจองเวลาทับซ้อนในห้องเดียวกัน =====
	// เช็คที่ backend เสมอ (frontend เช็คได้แค่เพื่อ UX แต่เชื่อไม่ได้)
	//
	// TODO(next): ตอนนี้เป็นการเช็คแบบ check-then-insert ธรรมดา ซึ่งยังมีช่องโหว่
	// race condition ถ้ามี 2 requests จองพร้อมกันเป๊ะๆ — ขั้นถัดไปให้ห่อ
	// CountOverlapping + Create ไว้ใน db.Transaction เดียวกัน และ/หรือใช้
	// SQL constraint (เช่น EXCLUDE constraint ตอนย้ายไป PostgreSQL) เพื่อกันระดับ DB
	overlaps, err := h.bookingRepo.CountOverlapping(req.RoomID, req.StartTime, req.EndTime)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to check availability"})
		return
	}
	if overlaps > 0 {
		c.JSON(http.StatusConflict, gin.H{"error": "this room is already booked for the selected time"})
		return
	}

	// ผู้จองปกติ = คนที่ login อยู่ (อ่านจาก JWT ไม่เชื่อค่าจาก client)
	// ยกเว้น: admin ระบุ user_id มา → จองในนามผู้ใช้คนนั้นแทน (Global Booking Management)
	bookerID := c.GetUint(middleware.ContextUserIDKey)
	if req.UserID != 0 && c.GetString(middleware.ContextRoleKey) == models.RoleAdminUser {
		bookerID = req.UserID
	}

	booking := models.Booking{
		RoomID:    req.RoomID,
		UserID:    bookerID,
		Title:     req.Title,
		StartTime: req.StartTime,
		EndTime:   req.EndTime,
	}
	if err := h.bookingRepo.Create(&booking); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create booking"})
		return
	}

	c.JSON(http.StatusCreated, booking)
}

// DeleteBooking — DELETE /api/bookings/:id
// กติกา: normal_user ลบได้เฉพาะ booking ของตัวเอง / admin_user ลบได้ทุกรายการ
func (h *BookingHandler) DeleteBooking(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid booking id"})
		return
	}

	booking, err := h.bookingRepo.FindByID(uint(id))
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "booking not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "database error"})
		return
	}

	// ===== เช็คสิทธิ์: เจ้าของ booking หรือ admin เท่านั้น =====
	userID := c.GetUint(middleware.ContextUserIDKey)
	role := c.GetString(middleware.ContextRoleKey)
	if booking.UserID != userID && role != models.RoleAdminUser {
		c.JSON(http.StatusForbidden, gin.H{"error": "you can only cancel your own bookings"})
		return
	}

	if err := h.bookingRepo.Delete(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete booking"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "booking cancelled"})
}
