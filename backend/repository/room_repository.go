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

// Delete ลบห้องตาม id
// TODO(next): ตัดสินใจ business rule — ถ้าห้องมี booking ค้างอยู่ ควรห้ามลบ
// หรือลบ booking ที่เกี่ยวข้องด้วย (cascade) แล้วค่อย implement
func (r *RoomRepository) Delete(id uint) error {
	return r.db.Delete(&models.Room{}, id).Error
}
