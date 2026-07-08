// Package models นิยาม database schema ทั้งหมดของระบบผ่าน GORM struct
// ไฟล์นี้: ตาราง users — ผู้ใช้งานระบบ มี 2 role คือ normal_user และ admin_user
package models

// ค่าคงที่ของ role ผู้ใช้ — ใช้ constant แทน string ตรงๆ เพื่อกันพิมพ์ผิด
const (
	RoleNormalUser = "normal_user"
	RoleAdminUser  = "admin_user"
)

// User แทนผู้ใช้งานหนึ่งคนในระบบ
// หมายเหตุ: PasswordHash เก็บรหัสผ่านที่ผ่าน bcrypt แล้วเท่านั้น ห้ามเก็บ plain text
// และใส่ json:"-" เพื่อไม่ให้หลุดออกไปกับ API response
type User struct {
	ID           uint   `gorm:"primaryKey" json:"id"`
	Name         string `gorm:"not null" json:"name"`
	Email        string `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string `gorm:"not null" json:"-"`
	Role         string `gorm:"not null;default:normal_user" json:"role"`

	// Relation: ผู้ใช้ 1 คน มีได้หลาย booking (one-to-many)
	Bookings []Booking `gorm:"foreignKey:UserID" json:"-"`
}
