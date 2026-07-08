// Package handlers — ไฟล์นี้: endpoint จัดการห้องประชุม (CRUD) และสถานะห้องแบบ real-time
// สิทธิ์: ทุกคนดูห้องได้ / เพิ่ม-แก้ไข-ลบ ทำได้เฉพาะ admin (บังคับที่ middleware ใน routes.go)
package handlers

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"meeting-room-booking/backend/models"
	"meeting-room-booking/backend/repository"
)

// RoomHandler รวม endpoint ที่เกี่ยวกับห้องประชุม
type RoomHandler struct {
	roomRepo    *repository.RoomRepository
	bookingRepo *repository.BookingRepository
}

// NewRoomHandler สร้าง RoomHandler
func NewRoomHandler(roomRepo *repository.RoomRepository, bookingRepo *repository.BookingRepository) *RoomHandler {
	return &RoomHandler{roomRepo: roomRepo, bookingRepo: bookingRepo}
}

// roomRequest คือ JSON body ของ POST/PUT room
// "oneof" บังคับให้ type เป็น small/medium/large เท่านั้น
type roomRequest struct {
	Name string `json:"name" binding:"required"`
	Type string `json:"type" binding:"required,oneof=small medium large"`
}

// ListRooms — GET /api/rooms
// คืนรายชื่อห้องทั้งหมด (ผู้ใช้ทุก role เรียกได้)
func (h *RoomHandler) ListRooms(c *gin.Context) {
	rooms, err := h.roomRepo.FindAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch rooms"})
		return
	}
	c.JSON(http.StatusOK, rooms)
}

// CreateRoom — POST /api/rooms (admin only)
func (h *RoomHandler) CreateRoom(c *gin.Context) {
	var req roomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	room := models.Room{Name: req.Name, Type: req.Type}
	if err := h.roomRepo.Create(&room); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "room name already exists"})
		return
	}
	c.JSON(http.StatusCreated, room)
}

// UpdateRoom — PUT /api/rooms/:id (admin only)
func (h *RoomHandler) UpdateRoom(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid room id"})
		return
	}

	var req roomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	room, err := h.roomRepo.FindByID(uint(id))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "room not found"})
		return
	}

	room.Name = req.Name
	room.Type = req.Type
	if err := h.roomRepo.Update(room); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to update room"})
		return
	}
	c.JSON(http.StatusOK, room)
}

// DeleteRoom — DELETE /api/rooms/:id (admin only)
// TODO(next): เช็คก่อนว่าห้องมี booking ในอนาคตค้างอยู่หรือไม่ ถ้ามีควรตอบ 409
// พร้อมแจ้งให้ยกเลิก booking ก่อน (กัน orphan bookings)
func (h *RoomHandler) DeleteRoom(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid room id"})
		return
	}

	if err := h.roomRepo.Delete(uint(id)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to delete room"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "room deleted"})
}

// roomStatus คือรูปแบบ response ของ endpoint สถานะห้อง
type roomStatus struct {
	Room           models.Room     `json:"room"`
	IsOccupied     bool            `json:"is_occupied"`
	CurrentBooking *models.Booking `json:"current_booking,omitempty"` // nil ถ้าห้องว่าง
}

// GetRoomStatus — GET /api/rooms/status
// สำหรับ Real-time Status Dashboard: คืนทุกห้องพร้อมสถานะ ณ เวลาปัจจุบัน (ว่าง/ไม่ว่าง)
// frontend ควร poll endpoint นี้ทุกๆ 30-60 วินาที
// TODO(next): ถ้าต้องการ real-time จริงๆ ค่อยอัปเกรดเป็น WebSocket / Server-Sent Events
func (h *RoomHandler) GetRoomStatus(c *gin.Context) {
	rooms, err := h.roomRepo.FindAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch rooms"})
		return
	}

	activeBookings, err := h.bookingRepo.FindActiveAt(time.Now())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch bookings"})
		return
	}

	// ทำ map: roomID -> booking ที่ active อยู่ เพื่อ lookup เร็วๆ
	activeByRoom := make(map[uint]models.Booking)
	for _, b := range activeBookings {
		activeByRoom[b.RoomID] = b
	}

	statuses := make([]roomStatus, 0, len(rooms))
	for _, room := range rooms {
		status := roomStatus{Room: room}
		if booking, occupied := activeByRoom[room.ID]; occupied {
			status.IsOccupied = true
			status.CurrentBooking = &booking
		}
		statuses = append(statuses, status)
	}

	c.JSON(http.StatusOK, statuses)
}
