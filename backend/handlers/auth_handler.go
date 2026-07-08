// Package handlers เป็น HTTP layer — รับ request, validate input, เรียก repository,
// แล้วตอบ JSON กลับไป (ห้ามเขียน DB query ตรงๆ ในไฟล์นี้)
// ไฟล์นี้: endpoint สมัครสมาชิก (register) และเข้าสู่ระบบ (login)
package handlers

import (
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
	"meeting-room-booking/backend/repository"
)

// AuthHandler รวม endpoint ที่เกี่ยวกับ authentication
type AuthHandler struct {
	userRepo  *repository.UserRepository
	jwtSecret string
}

// NewAuthHandler สร้าง AuthHandler
func NewAuthHandler(userRepo *repository.UserRepository, jwtSecret string) *AuthHandler {
	return &AuthHandler{userRepo: userRepo, jwtSecret: jwtSecret}
}

// registerRequest คือ JSON body ของ POST /api/auth/register
// tag "binding" ให้ Gin validate ให้อัตโนมัติ (required, รูปแบบ email, ความยาวขั้นต่ำ)
type registerRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

// loginRequest คือ JSON body ของ POST /api/auth/login
type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// Register — POST /api/auth/register
// สร้างผู้ใช้ใหม่ role เริ่มต้นเป็น normal_user เสมอ
// (การสร้าง admin ให้ทำผ่าน seed script หรือให้ admin คนเดิมเลื่อนสิทธิ์ในอนาคต)
func (h *AuthHandler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// hash รหัสผ่านด้วย bcrypt ก่อนเก็บลง DB เสมอ
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to hash password"})
		return
	}

	user := models.User{
		Name:         req.Name,
		Email:        req.Email,
		PasswordHash: string(hash),
		Role:         models.RoleNormalUser,
	}
	if err := h.userRepo.Create(&user); err != nil {
		// ส่วนใหญ่คือ email ซ้ำ (ติด unique index)
		c.JSON(http.StatusConflict, gin.H{"error": "email already registered"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "registered successfully", "user": user})
}

// Login — POST /api/auth/login
// ตรวจ email + password ถ้าถูกต้อง สร้าง JWT (อายุ 24 ชม.) ที่ฝัง user_id และ role ไว้ใน claims
func (h *AuthHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.userRepo.FindByEmail(req.Email)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			// ตั้งใจตอบ message เดียวกับรหัสผ่านผิด เพื่อไม่บอกใบ้ว่า email ไหนมีในระบบ
			c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "database error"})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid email or password"})
		return
	}

	// สร้าง JWT — claims เหล่านี้จะถูกอ่านกลับใน middleware.AuthRequired
	claims := jwt.MapClaims{
		"user_id": user.ID,
		"role":    user.Role,
		"exp":     time.Now().Add(24 * time.Hour).Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString([]byte(h.jwtSecret))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to sign token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"token": tokenString, "user": user})
}
