// roomApi.js — รวมฟังก์ชันเรียก API ที่เกี่ยวกับห้องประชุม
import client from './client';

// ดึงรายชื่อห้องทั้งหมด — GET /api/rooms
export async function getRooms() {
  const response = await client.get('/rooms');
  return response.data;
}

// ดึงสถานะห้องปัจจุบัน (ว่าง/ไม่ว่าง) — GET /api/rooms/status
// ใช้ในหน้า Real-time Status Dashboard
export async function getRoomStatus() {
  const response = await client.get('/rooms/status');
  return response.data;
}

// เพิ่มห้องใหม่ (admin only) — POST /api/rooms
// type ต้องเป็น 'small' | 'medium' | 'large'
export async function createRoom(name, type) {
  const response = await client.post('/rooms', { name, type });
  return response.data;
}

// แก้ไขห้อง (admin only) — PUT /api/rooms/:id
export async function updateRoom(id, name, type) {
  const response = await client.put(`/rooms/${id}`, { name, type });
  return response.data;
}

// ลบห้อง (admin only) — DELETE /api/rooms/:id
export async function deleteRoom(id) {
  const response = await client.delete(`/rooms/${id}`);
  return response.data;
}
