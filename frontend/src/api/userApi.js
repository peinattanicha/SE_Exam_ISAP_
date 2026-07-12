// userApi.js — รวมฟังก์ชันเรียก API ที่เกี่ยวกับรายชื่อผู้ใช้ (admin เท่านั้น)
import client from './client';

// ดึงผู้ใช้ทุกคน — GET /api/users (backend กั้นด้วย AdminOnly)
// ใช้ในหน้า Global Booking Management ตอนเลือกว่าจะจองแทนใคร
export async function getUsers() {
  const response = await client.get('/users');
  return response.data;
}
