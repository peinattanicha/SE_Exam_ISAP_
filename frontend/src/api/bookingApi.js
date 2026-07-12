// bookingApi.js — รวมฟังก์ชันเรียก API ที่เกี่ยวกับการจองห้อง
import client from './client';

// ดึงการจองทั้งหมด (ใช้ทำ Calendar Dashboard)
// options.from / options.to เป็น ISO string สำหรับกรองช่วงเวลา (optional)
// options.all = true (admin เท่านั้น): รวมรายการที่ถูกยกเลิกแล้วด้วย — ใช้ในหน้า Global Booking Management
export async function getBookings({ from, to, all } = {}) {
  const response = await client.get('/bookings', { params: { from, to, all } });
  return response.data;
}

// ดึงเฉพาะการจองของฉัน (หน้า My Bookings) — GET /api/bookings?mine=true
export async function getMyBookings() {
  const response = await client.get('/bookings', { params: { mine: true } });
  return response.data;
}

// สร้างการจองใหม่ — POST /api/bookings
// startTime/endTime ต้องเป็น ISO string เช่น new Date(...).toISOString()
// ถ้าเวลาทับซ้อนกับการจองเดิม backend จะตอบ 409 พร้อม error message
// userId (optional): admin ใช้ระบุว่าจองแทนผู้ใช้คนไหน — คนทั่วไปไม่ต้องส่ง
export async function createBooking(roomId, title, startTime, endTime, userId) {
  const response = await client.post('/bookings', {
    room_id: roomId,
    title,
    start_time: startTime,
    end_time: endTime,
    ...(userId ? { user_id: Number(userId) } : {}), // แนบ user_id เฉพาะตอนมีค่า
  });
  return response.data;
}

// ยกเลิกการจอง — DELETE /api/bookings/:id
// (normal_user ลบได้เฉพาะของตัวเอง / admin ลบได้ทุกรายการ — backend เป็นคนเช็ค)
export async function cancelBooking(id) {
  const response = await client.delete(`/bookings/${id}`);
  return response.data;
}
