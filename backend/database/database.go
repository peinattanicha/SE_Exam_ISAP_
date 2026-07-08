// Package database รับผิดชอบการเชื่อมต่อฐานข้อมูลและ auto-migrate schema
// ปัจจุบันใช้ SQLite (pure-Go driver ไม่ต้องติดตั้ง gcc) — ถ้าจะย้ายไป PostgreSQL
// เปลี่ยนแค่ driver ในฟังก์ชัน Connect นี้ที่เดียว โค้ดส่วนอื่นไม่ต้องแก้
package database

import (
	"fmt"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
)

// Connect เปิด connection ไปยัง database และ migrate ตารางทั้งหมดให้ตรงกับ models
// วิธีย้ายไป PostgreSQL ในอนาคต:
//  1. import "gorm.io/driver/postgres"
//  2. เปลี่ยน sqlite.Open(dbPath) เป็น postgres.Open(dsn)
func Connect(dbPath string) (*gorm.DB, error) {
	db, err := gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	if err != nil {
		return nil, fmt.Errorf("failed to connect database: %w", err)
	}

	// AutoMigrate สร้าง/ปรับตารางตาม struct ใน package models
	if err := db.AutoMigrate(&models.User{}, &models.Room{}, &models.Booking{}); err != nil {
		return nil, fmt.Errorf("failed to migrate database: %w", err)
	}

	return db, nil
}
