// MyBookingsPage.jsx — รายการจองของฉัน (ตารางสไตล์ระบบงานราชการ)
// แถวเขียวอ่อน = การประชุมที่จบไปแล้ว (ดูอย่างเดียว)
// แถวขาว = กำลังใช้งาน/ยังมาไม่ถึง — ยกเลิกได้
// ข้อมูลจาก GET /api/bookings?mine=true (backend กรองจาก JWT ว่าเป็นของใคร)
import { useEffect, useState } from 'react';
import { getMyBookings, cancelBooking } from '../api/bookingApi';

const TYPE_LABELS = { small: 'เล็ก', medium: 'กลาง', large: 'ใหญ่' };

// คืนสถานะของ booking เทียบกับเวลาปัจจุบัน: past / active / upcoming
function getStatus(booking) {
  const now = new Date();
  if (new Date(booking.end_time) <= now) return 'past';
  if (new Date(booking.start_time) <= now) return 'active';
  return 'upcoming';
}

const STATUS_LABELS = {
  past: 'เสร็จสิ้น',
  active: 'กำลังใช้งาน',
  upcoming: 'กำลังมาถึง',
};

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState('');

  function loadBookings() {
    getMyBookings().then(setBookings).catch(console.error);
  }

  useEffect(() => {
    loadBookings();
  }, []);

  async function handleCancel(booking) {
    if (!window.confirm(`ยืนยันยกเลิกการจอง "${booking.title}"?`)) return;
    setMessage('');
    try {
      await cancelBooking(booking.id);
      setMessage(`ยกเลิกการจอง "${booking.title}" แล้ว`);
      loadBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'ยกเลิกไม่สำเร็จ');
    }
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString('th-TH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  }

  // เรียงรายการที่ยังไม่จบไว้บนสุด (ใกล้ถึงก่อน) ตามด้วยรายการที่จบแล้ว (ล่าสุดก่อน)
  const sorted = [...bookings].sort((a, b) => {
    const aPast = getStatus(a) === 'past';
    const bPast = getStatus(b) === 'past';
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast
      ? new Date(b.start_time) - new Date(a.start_time)
      : new Date(a.start_time) - new Date(b.start_time);
  });

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>My Bookings</h1>
      </div>

      {message && <p className="auth-success">{message}</p>}

      <table className="calendar-table status-table">
        <thead>
          <tr>
            <th style={{ width: '60px' }}>ลำดับ</th>
            <th style={{ width: '120px' }}>วันที่</th>
            <th style={{ width: '130px' }}>เวลา</th>
            <th>ห้องประชุม</th>
            <th>หัวข้อการประชุม</th>
            <th style={{ width: '120px' }}>สถานะ</th>
            <th style={{ width: '110px' }}>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((b, index) => {
            const status = getStatus(b);
            return (
              <tr key={b.id} className={status === 'past' ? 'row-done' : ''}>
                <td>{index + 1}</td>
                <td>{formatDate(b.start_time)}</td>
                <td>
                  {formatTime(b.start_time)} - {formatTime(b.end_time)}
                </td>
                <td>
                  <span className={`day-chip chip-${b.room?.type || 'small'}`}>
                    {b.room?.name} ({TYPE_LABELS[b.room?.type] || b.room?.type})
                  </span>
                </td>
                <td style={{ textAlign: 'left' }}>{b.title}</td>
                <td>
                  <strong className={`st-${status}`}>{STATUS_LABELS[status]}</strong>
                </td>
                <td>
                  {/* ยกเลิกได้เฉพาะรายการที่ยังไม่จบ — รายการที่ผ่านไปแล้วเก็บเป็นประวัติ */}
                  {status !== 'past' && (
                    <button type="button" className="btn-danger" onClick={() => handleCancel(b)}>
                      ยกเลิก
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {bookings.length === 0 && (
        <p className="calendar-empty">ยังไม่มีการจอง — เริ่มจองห้องได้ที่เมนู Room Booking</p>
      )}
    </main>
  );
}

export default MyBookingsPage;
