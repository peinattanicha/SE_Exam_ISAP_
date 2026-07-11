// BookingManagementPage.jsx — Global Booking Management (admin เท่านั้น)
// admin เห็นการจองของผู้ใช้ทุกคนในระบบ และลบ/ยกเลิกได้ทุกรายการ
// ใช้ API เดิมทั้งหมด: getBookings() ดึงทุกรายการ / cancelBooking(id) —
// backend เช็ค role จาก token เองว่าเป็น admin จึงลบของคนอื่นได้ (ดู DeleteBooking ใน booking_handler.go)
import { useEffect, useState } from 'react';
import { getBookings, cancelBooking } from '../api/bookingApi';

function BookingManagementPage() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState('');

  function loadBookings() {
    getBookings().then(setBookings).catch(console.error);
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleDelete(booking) {
    if (!window.confirm(`ยืนยันลบการจอง "${booking.title}" ของ ${booking.user?.name}?`)) return;
    try {
      await cancelBooking(booking.id);
      setMessage(`ลบการจอง "${booking.title}" แล้ว`);
      loadBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'ลบไม่สำเร็จ');
    }
  }

  function formatDateTime(iso) {
    return new Date(iso).toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Global Booking Management</h1>
      </div>

      {message && <p className="auth-success">{message}</p>}

      <table className="calendar-table">
        <thead>
          <tr>
            <th style={{ width: '50px' }}>ID</th>
            <th>ผู้จอง</th>
            <th>ห้อง</th>
            <th>หัวข้อการประชุม</th>
            <th>เริ่ม</th>
            <th>สิ้นสุด</th>
            <th style={{ width: '80px' }}>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.id}</td>
              <td>{b.user?.name}</td>
              <td>
                <span className={`day-chip chip-${b.room?.type || 'small'}`}>
                  {b.room?.name} ({b.room?.type})
                </span>
              </td>
              <td style={{ textAlign: 'left' }}>{b.title}</td>
              <td>{formatDateTime(b.start_time)}</td>
              <td>{formatDateTime(b.end_time)}</td>
              <td>
                <button type="button" className="btn-danger" onClick={() => handleDelete(b)}>
                  ลบ
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {bookings.length === 0 && <p className="calendar-empty">ยังไม่มีการจองในระบบ</p>}
    </main>
  );
}

export default BookingManagementPage;
