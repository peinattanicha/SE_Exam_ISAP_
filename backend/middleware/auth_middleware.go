// Package middleware รวม Gin middleware ของระบบ
// ไฟล์นี้มี 2 ตัว:
//  1. AuthRequired — ตรวจ JWT token แล้วแนบ userID + role เข้า context
//  2. AdminOnly   — ใช้ต่อจาก AuthRequired เพื่อบังคับว่า role ต้องเป็น admin_user
package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"meeting-room-booking/backend/models"
)

// key ที่ใช้เก็บข้อมูล user ใน gin.Context — handler ดึงออกด้วย c.GetUint / c.GetString
const (
	ContextUserIDKey = "userID"
	ContextRoleKey   = "userRole"
)

// AuthRequired ตรวจ header "Authorization: Bearer <token>"
// ถ้า token ถูกต้อง → set userID และ role ลง context แล้วปล่อยผ่าน
// ถ้าไม่ถูกต้อง → ตอบ 401 และหยุด request ทันที (c.Abort)
func AuthRequired(jwtSecret string) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing Authorization header"})
			return
		}

		// รูปแบบต้องเป็น "Bearer <token>"
		tokenString, found := strings.CutPrefix(authHeader, "Bearer ")
		if !found {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header must be 'Bearer <token>'"})
			return
		}

		// parse + ตรวจลายเซ็นของ token ด้วย secret เดียวกับตอน login
		token, err := jwt.Parse(tokenString, func(t *jwt.Token) (interface{}, error) {
			// ป้องกัน algorithm confusion attack — รับเฉพาะ HMAC (HS256)
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(jwtSecret), nil
		})
		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid or expired token"})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token claims"})
			return
		}

		// JSON number ถูก decode เป็น float64 เสมอ จึงต้องแปลงเป็น uint เอง
		userIDFloat, ok := claims["user_id"].(float64)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token claims"})
			return
		}
		role, ok := claims["role"].(string)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token claims"})
			return
		}

		// แนบข้อมูล user เข้า context ให้ handler ถัดไปใช้
		c.Set(ContextUserIDKey, uint(userIDFloat))
		c.Set(ContextRoleKey, role)
		c.Next()
	}
}

// AdminOnly บังคับว่า request นี้ต้องมาจาก admin_user เท่านั้น
// ต้องใช้ "ต่อจาก" AuthRequired เสมอ เพราะอ่าน role จาก context ที่ AuthRequired set ไว้
func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		role := c.GetString(ContextRoleKey)
		if role != models.RoleAdminUser {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "admin access required"})
			return
		}
		c.Next()
	}
}
