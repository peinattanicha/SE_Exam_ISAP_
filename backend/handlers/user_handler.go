// Package handlers — ไฟล์นี้: endpoint เกี่ยวกับรายชื่อผู้ใช้ (สำหรับ admin)
package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"meeting-room-booking/backend/repository"
)

// UserHandler รวม endpoint ที่เกี่ยวกับผู้ใช้
type UserHandler struct {
	userRepo *repository.UserRepository
}

// NewUserHandler สร้าง UserHandler
func NewUserHandler(userRepo *repository.UserRepository) *UserHandler {
	return &UserHandler{userRepo: userRepo}
}

// ListUsers — GET /api/users (admin only — บังคับที่ middleware ใน routes.go)
// ใช้ในหน้า Global Booking Management ตอน admin เลือกว่าจะจองแทนผู้ใช้คนไหน
func (h *UserHandler) ListUsers(c *gin.Context) {
	users, err := h.userRepo.FindAll()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch users"})
		return
	}
	c.JSON(http.StatusOK, users)
}
