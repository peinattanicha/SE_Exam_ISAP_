// Package models — ไฟล์นี้: ตาราง rooms (ห้องประชุม)
// ห้องมี 3 ประเภท: small / medium / large
package models

// ค่าคงที่ของประเภทห้อง
const (
	RoomTypeSmall  = "small"
	RoomTypeMedium = "medium"
	RoomTypeLarge  = "large"
)

// Room แทนห้องประชุมหนึ่งห้อง
type Room struct {
	ID   uint   `gorm:"primaryKey" json:"id"`
	Name string `gorm:"uniqueIndex;not null" json:"name"`
	Type string `gorm:"not null" json:"type"` // small | medium | large

	// Relation: ห้อง 1 ห้อง มีได้หลาย booking (one-to-many)
	Bookings []Booking `gorm:"foreignKey:RoomID" json:"-"`
}
