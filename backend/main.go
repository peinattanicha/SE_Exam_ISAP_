// main.go — จุดเริ่มต้นของ backend server
// flow: โหลด config → ต่อ database → ตั้งค่า routes → start server
package main

import (
	"log"

	"meeting-room-booking/backend/config"
	"meeting-room-booking/backend/database"
	"meeting-room-booking/backend/routes"
)

func main() {
	// 1. โหลด configuration จาก .env / environment variables
	cfg := config.Load()

	// 2. เชื่อมต่อ SQLite และ auto-migrate ตาราง users, rooms, bookings
	db, err := database.Connect(cfg.DBPath)
	if err != nil {
		log.Fatalf("database error: %v", err)
	}

	// 2.5 สร้างบัญชี admin เริ่มต้น ถ้าในระบบยังไม่มี admin เลย
	// (email/password ตั้งได้ใน .env — ADMIN_EMAIL, ADMIN_PASSWORD)
	if err := database.SeedAdmin(db, cfg.AdminEmail, cfg.AdminPassword); err != nil {
		log.Fatalf("seed admin error: %v", err)
	}

	// 3. ประกอบ routes + middleware ทั้งหมด
	router := routes.Setup(db, cfg.JWTSecret)

	// 4. start HTTP server
	log.Printf("server listening on http://localhost:%s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server error: %v", err)
	}
}
