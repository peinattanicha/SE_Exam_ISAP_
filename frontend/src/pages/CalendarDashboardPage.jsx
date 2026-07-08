// CalendarDashboardPage.jsx — หน้าปฏิทินการจอง (placeholder)
//
// เป้าหมายของหน้านี้ (implement ในขั้นถัดไป):
//   - แสดงตาราง "ห้อง x เวลา" ว่าห้องไหนถูกจองช่วงไหนบ้าง
//   - สลับมุมมองได้: รายวัน / รายสัปดาห์ / รายเดือน
//   - คลิกช่องว่างเพื่อเปิดฟอร์มจองห้อง (เรียก bookingApi.createBooking)
//
// ข้อมูลที่ต้องใช้:
//   - getRooms()                    → รายชื่อห้อง (แกนตั้งของตาราง)
//   - getBookings({ from, to })     → การจองในช่วงที่กำลังแสดง (เติมลงช่องตาราง)
//
// TODO(next): เพิ่ม state สำหรับ view mode (day/week/month) และช่วงวันที่ที่เลือก
// แล้วคำนวณ from/to ส่งให้ getBookings
import { useEffect, useState } from 'react';
import { getRooms } from '../api/roomApi';
import { getBookings } from '../api/bookingApi';

function CalendarDashboardPage() {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);

  // โหลดข้อมูลครั้งแรกที่เปิดหน้า — ตอนนี้ดึงทั้งหมดมาก่อน ยังไม่กรองช่วงเวลา
  useEffect(() => {
    getRooms().then(setRooms).catch(console.error);
    getBookings().then(setBookings).catch(console.error);
  }, []);

  return (
    <main style={{ padding: '1rem' }}>
      <h1>ปฏิทินการจอง (Calendar Dashboard)</h1>
      <p>
        {/* placeholder: แสดงจำนวนข้อมูลที่โหลดได้ เพื่อยืนยันว่าต่อ API สำเร็จ */}
        โหลดแล้ว: {rooms.length} ห้อง, {bookings.length} การจอง
      </p>
      {/* TODO(next): แทนที่ข้อความด้านบนด้วยตาราง ห้อง x เวลา พร้อมปุ่มสลับ วัน/สัปดาห์/เดือน */}
    </main>
  );
}

export default CalendarDashboardPage;
