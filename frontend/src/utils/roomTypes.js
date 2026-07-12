// roomTypes.js — ป้ายชื่อขนาดห้องที่ใช้แสดงผลทั้งระบบ (ที่เดียวจบ)
// ค่าใน database ยังเป็น small/medium/large เหมือนเดิม — เปลี่ยนเฉพาะข้อความที่ผู้ใช้เห็น
// อยากแก้จำนวนคนต่อขนาดห้อง แก้ที่ไฟล์นี้ไฟล์เดียว ทุกหน้าเปลี่ยนตาม
export const ROOM_TYPE_LABELS = {
  small: 'เล็ก (1 - 5 คน)',
  medium: 'กลาง (6 - 10 คน)',
  large: 'ใหญ่ (11 - 20 คน)',
};

// คืนป้ายชื่อของขนาดห้อง — ถ้าไม่รู้จักค่านั้นให้คืนค่าดิบไปตรงๆ
export function roomTypeLabel(type) {
  return ROOM_TYPE_LABELS[type] || type;
}
