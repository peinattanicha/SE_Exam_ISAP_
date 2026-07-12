// Package repository — ไฟล์นี้: query ที่เกี่ยวกับตาราง rooms
package repository

import (
	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
)

// RoomRepository ห่อ *gorm.DB สำหรับ query ตาราง rooms
type RoomRepository struct {
	db *gorm.DB
}

// NewRoomRepository สร้าง RoomRepository
func NewRoomRepository(db *gorm.DB) *RoomRepository {
	return &RoomRepository{db: db}
}

// FindAll คืนห้องประชุมทั้งหมด
func (r *RoomRepository) FindAll() ([]models.Room, error) {
	var rooms []models.Room
	err := r.db.Order("name").Find(&rooms).Error
	return rooms, err
}

// FindByID หาห้องจาก id
func (r *RoomRepository) FindByID(id uint) (*models.Room, error) {
	var room models.Room
	if err := r.db.First(&room, id).Error; err != nil {
		return nil, err
	}
	return &room, nil
}

// Create เพิ่มห้องใหม่ (admin only — เช็คสิทธิ์ที่ middleware ไม่ใช่ที่นี่)
func (r *RoomRepository) Create(room *models.Room) error {
	return r.db.Create(room).Error
}

// Update บันทึกข้อมูลห้องที่แก้ไขแล้ว
func (r *RoomRepository) Update(room *models.Room) error {
	return r.db.Save(room).Error
}

// Delete ลบห้องตาม id พร้อม "การจองทั้งหมดของห้องนั้น" (cascade delete)
// เหตุผล: ถ้าลบแค่ห้อง การจองเก่าจะกลายเป็นข้อมูลกำพร้า (ชี้ไปห้องที่ไม่มีอยู่จริง)
// แล้วไปโผล่เป็นช่องว่างๆ ตามหน้าปฏิทิน/รายการจอง
// ใช้ transaction: ถ้าขั้นไหนพลาด ให้ยกเลิกทั้งหมด — ไม่มีสถานะครึ่งๆ กลางๆ
func (r *RoomRepository) Delete(id uint) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		// 1. ลบการจองทุกรายการของห้องนี้ก่อน — ใช้ Unscoped() ให้เป็นการลบจริง
		// (ไม่ใช่ soft delete) เพราะห้องหายไปแล้ว เก็บประวัติไว้ก็แสดงชื่อห้องไม่ได้
		if err := tx.Unscoped().Where("room_id = ?", id).Delete(&models.Booking{}).Error; err != nil {
			return err
		}
		// 2. แล้วค่อยลบตัวห้อง
		return tx.Delete(&models.Room{}, id).Error
	})
}
