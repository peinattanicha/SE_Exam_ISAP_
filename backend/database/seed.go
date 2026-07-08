// Package database — ไฟล์นี้: seed ข้อมูลเริ่มต้นของระบบ
// สร้างบัญชี admin คนแรกให้อัตโนมัติตอน start server (ถ้ายังไม่มี admin ในระบบ)
// เหตุผล: ผู้ใช้ที่สมัครผ่านหน้าเว็บได้ role normal_user เสมอ ดังนั้น admin คนแรก
// ต้องมาจากระบบเอง ไม่ใช่จากการสมัคร (แนวทางเดียวกับระบบจริงทั่วไป)
package database

import (
	"log"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
)

// SeedAdmin เช็คว่ามี admin ในระบบหรือยัง ถ้ายังไม่มี สร้างให้ 1 บัญชี
// email/password มาจาก .env (ADMIN_EMAIL, ADMIN_PASSWORD)
// เรียกจาก main.go หลังต่อ database สำเร็จ
func SeedAdmin(db *gorm.DB, email, password string) error {
	// นับจำนวน admin ที่มีอยู่ — ถ้ามีแล้วไม่ต้องทำอะไร (รันซ้ำกี่ครั้งก็ปลอดภัย)
	var count int64
	if err := db.Model(&models.User{}).
		Where("role = ?", models.RoleAdminUser).
		Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	// hash รหัสผ่านด้วย bcrypt เหมือนการสมัครปกติทุกอย่าง
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	admin := models.User{
		Name:         "Administrator",
		Email:        email,
		PasswordHash: string(hash),
		Role:         models.RoleAdminUser,
	}
	if err := db.Create(&admin).Error; err != nil {
		return err
	}

	log.Printf("seeded default admin account: %s (change the password in production!)", email)
	return nil
}
