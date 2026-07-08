// Package models — ไฟล์นี้: ตาราง bookings (รายการจองห้องประชุม)
// หนึ่ง booking ผูกกับห้อง 1 ห้อง (RoomID) และผู้จอง 1 คน (UserID)
package models

import "time"

// Booking แทนการจองห้องประชุมหนึ่งรายการ
// ใช้ time.Time สำหรับ StartTime/EndTime — GORM map เป็น DATETIME ใน SQLite
// และ map เป็น timestamptz ใน PostgreSQL ได้โดยไม่ต้องแก้โค้ด (ย้าย DB ง่าย)
type Booking struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	RoomID    uint      `gorm:"not null;index" json:"room_id"`
	UserID    uint      `gorm:"not null;index" json:"user_id"`
	Title     string    `gorm:"not null" json:"title"`
	StartTime time.Time `gorm:"not null;index" json:"start_time"`
	EndTime   time.Time `gorm:"not null" json:"end_time"`
	CreatedAt time.Time `json:"created_at"` // GORM เติมให้อัตโนมัติตอน create

	// Relations: preload ได้ด้วย db.Preload("Room").Preload("User")
	Room Room `gorm:"foreignKey:RoomID" json:"room"`
	User User `gorm:"foreignKey:UserID" json:"user"`
}
