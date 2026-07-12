// Package repository — ไฟล์นี้: query ที่เกี่ยวกับตาราง bookings
// จุดสำคัญที่สุดของระบบ: CountOverlapping ใช้กันการจองเวลาทับซ้อนในห้องเดียวกัน
package repository

import (
	"time"

	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
)

// BookingRepository ห่อ *gorm.DB สำหรับ query ตาราง bookings
type BookingRepository struct {
	db *gorm.DB
}

// หมายเหตุสำคัญเรื่อง timezone:
// SQLite เก็บ time.Time เป็นข้อความและเปรียบเทียบแบบเรียงตัวอักษร
// ถ้าเวลาสองฝั่งอยู่คนละ timezone (เช่น +07:00 กับ UTC) ผลเปรียบเทียบจะผิดทันที
// กติกาของ repo นี้: แปลงเวลาทุกตัวเป็น UTC ก่อนใช้ใน query เสมอ (ทั้งตอนเขียนและตอนอ่าน)

// NewBookingRepository สร้าง BookingRepository
func NewBookingRepository(db *gorm.DB) *BookingRepository {
	return &BookingRepository{db: db}
}

// FindAll คืน booking ทั้งหมด พร้อมข้อมูลห้องและผู้จอง (ใช้ทำ Calendar Dashboard)
// รองรับ filter ช่วงเวลาแบบ optional: ถ้า from/to ไม่เป็น zero value จะกรองเฉพาะช่วงนั้น
func (r *BookingRepository) FindAll(from, to time.Time) ([]models.Booking, error) {
	var bookings []models.Booking
	query := r.db.Preload("Room").Preload("User")

	if !from.IsZero() && !to.IsZero() {
		// เอา booking ที่ "คาบเกี่ยว" กับช่วง [from, to) — แปลงเป็น UTC ก่อนเทียบ
		query = query.Where("start_time < ? AND end_time > ?", to.UTC(), from.UTC())
	}

	err := query.Order("start_time").Find(&bookings).Error
	return bookings, err
}

// FindByUserID คืน booking เฉพาะของผู้ใช้คนเดียว (ใช้ทำหน้า My Bookings)
func (r *BookingRepository) FindByUserID(userID uint) ([]models.Booking, error) {
	var bookings []models.Booking
	err := r.db.Preload("Room").
		Where("user_id = ?", userID).
		Order("start_time").
		Find(&bookings).Error
	return bookings, err
}

// FindByID หา booking จาก id — ใช้เช็ค ownership ก่อนลบ/ยกเลิก
func (r *BookingRepository) FindByID(id uint) (*models.Booking, error) {
	var booking models.Booking
	if err := r.db.Preload("Room").First(&booking, id).Error; err != nil {
		return nil, err
	}
	return &booking, nil
}

// Create บันทึก booking ใหม่ — บังคับเก็บเวลาเป็น UTC เสมอ ไม่ว่า client ส่ง timezone ไหนมา
// สำคัญ: handler ต้องเรียก CountOverlapping ก่อนเสมอ และในขั้นถัดไปควรทำ
// ทั้งสองอย่างใน transaction เดียวกัน (ดู TODO ใน booking_handler.go)
func (r *BookingRepository) Create(booking *models.Booking) error {
	booking.StartTime = booking.StartTime.UTC()
	booking.EndTime = booking.EndTime.UTC()
	return r.db.Create(booking).Error
}

// Delete ลบ booking ตาม id — เป็น soft delete (เพราะ model มี gorm.DeletedAt):
// แถวไม่หายจริง แค่ถูกประทับเวลา deleted_at แล้ว GORM ซ่อนจาก query ปกติทั้งหมด
// ผล: ปฏิทิน/My Bookings/สถานะห้อง ไม่เห็นรายการนี้อีก และช่วงเวลานั้นว่างให้จองใหม่ได้
func (r *BookingRepository) Delete(id uint) error {
	return r.db.Delete(&models.Booking{}, id).Error
}

// FindAllIncludingCancelled คืน booking ทุกรายการ "รวมที่ถูกยกเลิก (soft delete) แล้ว"
// ใช้เฉพาะหน้า Global Booking Management เพื่อให้ admin เห็นประวัติการยกเลิกด้วย
// Unscoped() = สั่งให้ GORM เลิกซ่อนแถวที่มี deleted_at
func (r *BookingRepository) FindAllIncludingCancelled() ([]models.Booking, error) {
	var bookings []models.Booking
	err := r.db.Unscoped().
		Preload("Room").Preload("User").
		Order("start_time").
		Find(&bookings).Error
	return bookings, err
}

// CountOverlapping นับจำนวน booking ในห้องเดียวกันที่เวลา "ทับซ้อน" กับช่วงที่ขอจอง
// เงื่อนไข overlap มาตรฐาน: (existing.start < new.end) AND (existing.end > new.start)
// — อนุญาตให้จองต่อกันพอดี (จบ 10:00 แล้วเริ่ม 10:00) เพราะใช้ < และ > ไม่ใช่ <= >=
// ถ้าได้ค่า > 0 แปลว่าจองไม่ได้
func (r *BookingRepository) CountOverlapping(roomID uint, start, end time.Time) (int64, error) {
	var count int64
	err := r.db.Model(&models.Booking{}).
		Where("room_id = ?", roomID).
		Where("start_time < ? AND end_time > ?", end.UTC(), start.UTC()).
		Count(&count).Error
	return count, err
}

// FindActiveAt คืน booking ที่กำลังใช้งานอยู่ ณ เวลาที่กำหนด (ใช้ทำ Room Status Dashboard)
// booking ถือว่า active เมื่อ start_time <= at < end_time
func (r *BookingRepository) FindActiveAt(at time.Time) ([]models.Booking, error) {
	var bookings []models.Booking
	// จุดที่เคยเป็นบั๊ก: time.Now() ติด timezone เครื่อง (+07:00) แต่การจองเก็บเป็น UTC
	// เทียบข้อความคนละ offset ทำให้ห้องที่กำลังใช้งานแสดงเป็น "ว่าง" — แปลงเป็น UTC ก่อนเสมอ
	at = at.UTC()
	err := r.db.Preload("Room").
		Where("start_time <= ? AND end_time > ?", at, at).
		Find(&bookings).Error
	return bookings, err
}
