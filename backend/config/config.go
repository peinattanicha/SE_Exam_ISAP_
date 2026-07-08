// Package config โหลดค่า configuration ของแอปจาก environment variables (ไฟล์ .env)
// รวมค่าไว้ที่เดียว เพื่อให้ส่วนอื่นของโปรแกรมไม่ต้องเรียก os.Getenv เอง
package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

// Config เก็บค่า configuration ทั้งหมดที่แอปต้องใช้
type Config struct {
	Port          string // พอร์ตที่ backend server รัน เช่น "8080"
	DBPath        string // ที่อยู่ไฟล์ SQLite เช่น "booking.db" (ในอนาคตเปลี่ยนเป็น PostgreSQL DSN ได้)
	JWTSecret     string // secret key สำหรับเซ็นและตรวจสอบ JWT token
	AdminEmail    string // email ของบัญชี admin เริ่มต้น (สร้างอัตโนมัติถ้ายังไม่มี admin)
	AdminPassword string // รหัสผ่านของบัญชี admin เริ่มต้น
}

// Load อ่านไฟล์ .env (ถ้ามี) แล้วสร้าง Config จาก environment variables
// ถ้าไม่ได้ตั้งค่าไว้ จะใช้ค่า default ที่เหมาะกับการพัฒนา (dev)
func Load() *Config {
	// .env เป็น optional — บน production มักตั้ง env จริงแทนการใช้ไฟล์
	if err := godotenv.Load(); err != nil {
		log.Println("no .env file found, using environment variables / defaults")
	}

	return &Config{
		Port:          getEnv("PORT", "8080"),
		DBPath:        getEnv("DB_PATH", "booking.db"),
		JWTSecret:     getEnv("JWT_SECRET", "dev-secret-change-me"),
		AdminEmail:    getEnv("ADMIN_EMAIL", "admin@department.com"),
		AdminPassword: getEnv("ADMIN_PASSWORD", "admin123"),
	}
}

// getEnv คืนค่า env variable ตาม key ถ้าไม่มีให้คืนค่า fallback
func getEnv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
