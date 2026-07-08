// MyBookingsPage.jsx — หน้า "การจองของฉัน" (placeholder)
//
// เป้าหมายของหน้านี้ (implement ในขั้นถัดไป):
//   - แสดงรายการจองของผู้ใช้ที่ login อยู่ (ห้อง, หัวข้อ, วันเวลา)
//   - มีปุ่มยกเลิกการจองแต่ละรายการ พร้อม confirm dialog ก่อนลบจริง
//
// ข้อมูลที่ต้องใช้:
//   - getMyBookings()      → รายการจองของตัวเอง (backend กรองจาก JWT ให้แล้ว)
//   - cancelBooking(id)    → ยกเลิกการจอง แล้วโหลดรายการใหม่
import { useEffect, useState } from 'react';
import { getMyBookings, cancelBooking } from '../api/bookingApi';

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);

  function loadBookings() {
    getMyBookings().then(setBookings).catch(console.error);
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleCancel(id) {
    // confirm ก่อนลบ กันมือลั่น
    if (!window.confirm('ยืนยันยกเลิกการจองนี้?')) return;
    try {
      await cancelBooking(id);
      loadBookings(); // โหลดรายการใหม่หลังลบสำเร็จ
    } catch (err) {
      alert(err.response?.data?.error || 'ยกเลิกไม่สำเร็จ');
    }
  }

  return (
    <main style={{ padding: '1rem' }}>
      <h1>การจองของฉัน (My Bookings)</h1>
      <ul>
        {/* placeholder: list ง่ายๆ — ขั้นถัดไปทำเป็นตารางพร้อม format วันเวลาสวยๆ */}
        {bookings.map((b) => (
          <li key={b.id}>
            {b.title} — {b.room?.name} ({new Date(b.start_time).toLocaleString('th-TH')} ถึง{' '}
            {new Date(b.end_time).toLocaleString('th-TH')}){' '}
            <button type="button" onClick={() => handleCancel(b.id)}>ยกเลิก</button>
          </li>
        ))}
      </ul>
      {bookings.length === 0 && <p>ยังไม่มีการจอง</p>}
    </main>
  );
}

export default MyBookingsPage;
