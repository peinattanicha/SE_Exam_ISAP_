// Package repository เป็น data access layer — รวม DB query ทั้งหมดไว้ที่นี่
// handler ห้าม query DB ตรงๆ ต้องเรียกผ่าน repository เสมอ (separation of concerns)
// ไฟล์นี้: query ที่เกี่ยวกับตาราง users
package repository

import (
	"gorm.io/gorm"

	"meeting-room-booking/backend/models"
)

// UserRepository ห่อ *gorm.DB สำหรับ query ตาราง users
type UserRepository struct {
	db *gorm.DB
}

// NewUserRepository สร้าง UserRepository (เรียกครั้งเดียวตอน start แอปใน routes)
func NewUserRepository(db *gorm.DB) *UserRepository {
	return &UserRepository{db: db}
}

// Create บันทึกผู้ใช้ใหม่ลง DB (email ซ้ำจะได้ error จาก unique index)
func (r *UserRepository) Create(user *models.User) error {
	return r.db.Create(user).Error
}

// FindByEmail หา user จาก email — ใช้ตอน login
// ถ้าไม่พบ จะคืน gorm.ErrRecordNotFound
func (r *UserRepository) FindByEmail(email string) (*models.User, error) {
	var user models.User
	if err := r.db.Where("email = ?", email).First(&user).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// FindByID หา user จาก id — ใช้ตอน middleware ตรวจ token แล้วอยากได้ข้อมูล user
func (r *UserRepository) FindByID(id uint) (*models.User, error) {
	var user models.User
	if err := r.db.First(&user, id).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// FindAll คืนผู้ใช้ทุกคน — ใช้ในหน้า admin ตอนเลือกว่าจะจองแทนใคร
// (PasswordHash ไม่หลุดออกไปเพราะ struct ติด json:"-" ไว้แล้ว)
func (r *UserRepository) FindAll() ([]models.User, error) {
	var users []models.User
	err := r.db.Order("name").Find(&users).Error
	return users, err
}
