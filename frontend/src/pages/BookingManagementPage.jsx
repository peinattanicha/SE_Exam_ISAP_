// BookingManagementPage.jsx — Global Booking Management (admin เท่านั้น)
// ความสามารถตามโจทย์:
//   1. เพิ่มการจอง "แทนผู้ใช้คนไหนก็ได้" — ฟอร์มด้านบน เลือกผู้จองจาก dropdown
//   2. ลบ/ยกเลิกการจองของผู้ใช้ทุกคน — ปุ่มลบท้ายแถว
// ทั้งสองอย่าง backend เช็ค role admin จาก token ซ้ำอีกชั้นเสมอ
import { useEffect, useState } from 'react';
import { getBookings, createBooking, cancelBooking } from '../api/bookingApi';
import { getRooms } from '../api/roomApi';
import { getUsers } from '../api/userApi';
import { roomTypeLabel, roomTypeShort } from '../utils/roomTypes';

// สถานะการจองเทียบกับเวลาปัจจุบัน (logic ชุดเดียวกับหน้า My Bookings)
// เพิ่มเคสพิเศษของหน้านี้: ถ้ามี deleted_at = รายการที่ถูกยกเลิกไปแล้ว (soft delete)
function getStatus(booking) {
  if (booking.deleted_at) return 'cancelled';
  const now = new Date();
  if (new Date(booking.end_time) <= now) return 'past';
  if (new Date(booking.start_time) <= now) return 'active';
  return 'upcoming';
}

const STATUS_LABELS = {
  cancelled: 'ยกเลิกแล้ว',
  past: 'เสร็จสิ้น',
  active: 'กำลังใช้งาน',
  upcoming: 'กำลังมาถึง',
};

function BookingManagementPage() {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  // ฟอร์มจองแทนผู้ใช้
  const [userId, setUserId] = useState('');
  const [roomType, setRoomType] = useState(''); // ขนาดห้องที่เลือก — '' = ทุกขนาด
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function loadBookings() {
    // all: true = ขอรายการรวมที่ถูกยกเลิกแล้วด้วย (เฉพาะหน้า admin นี้)
    getBookings({ all: true }).then(setBookings).catch(console.error);
  }

  // โหลดข้อมูลประกอบฟอร์มครั้งเดียว: รายการจอง + ห้อง + ผู้ใช้ทุกคน
  useEffect(() => {
    loadBookings();
    getRooms().then(setRooms).catch(console.error);
    getUsers().then(setUsers).catch(console.error);
  }, []);

  // จองแทนผู้ใช้: ส่ง user_id เพิ่มไปกับ createBooking — backend เช็คว่าเราเป็น admin
  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);
    if (start >= end) {
      setError('เวลาเริ่มต้องมาก่อนเวลาสิ้นสุด');
      return;
    }

    setLoading(true);
    try {
      await createBooking(Number(roomId), title, start.toISOString(), end.toISOString(), userId);
      const bookedFor = users.find((u) => u.id === Number(userId));
      setMessage(`จองแทน "${bookedFor?.name}" สำเร็จ`);
      setTitle('');
      setStartTime('');
      setEndTime('');
      loadBookings();
    } catch (err) {
      // เคสสำคัญ: 409 = เวลาทับซ้อน — กติกาเดียวกับการจองปกติ admin ก็จองชนไม่ได้
      setError(err.response?.data?.error || 'จองไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(booking) {
    if (!window.confirm(`ยืนยันลบการจอง "${booking.title}" ของ ${booking.user?.name}?`)) return;
    setError('');
    setMessage('');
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

      {/* ===== ฟอร์มเพิ่มการจองแทนผู้ใช้ ===== */}
      <form className="booking-form" onSubmit={handleCreate}>
        <strong>เพิ่มการจองแทนผู้ใช้</strong>
        <div className="booking-grid">
          <div className="form-field">
            <label htmlFor="gbUser">จองในนามของ <span className="req">*</span></label>
            <select id="gbUser" value={userId} onChange={(e) => setUserId(e.target.value)} required>
              <option value="">— เลือกผู้ใช้ —</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          {/* ขั้นที่ 1: ต้องเลือกขนาดห้องก่อน — dropdown ห้องถึงจะเปิดให้เลือก (เหมือนหน้า Room Booking) */}
          <div className="form-field">
            <label htmlFor="gbType">ขนาดห้อง <span className="req">*</span></label>
            <select
              id="gbType"
              value={roomType}
              onChange={(e) => {
                setRoomType(e.target.value);
                setRoomId(''); // เปลี่ยนขนาดแล้วล้างห้องที่เคยเลือก กันเลือกห้องผิดขนาดค้างไว้
              }}
              required
            >
              <option value="">— เลือกขนาดห้อง —</option>
              <option value="small">เล็ก (1 - 5 คน)</option>
              <option value="medium">กลาง (6 - 10 คน)</option>
              <option value="large">ใหญ่ (11 - 20 คน)</option>
            </select>
          </div>

          {/* ขั้นที่ 2: เลือกห้อง — ล็อกไว้จนกว่าจะเลือกขนาดก่อน */}
          <div className="form-field">
            <label htmlFor="gbRoom">ห้องประชุม <span className="req">*</span></label>
            <select
              id="gbRoom"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              disabled={!roomType}
              required
            >
              <option value="">
                {roomType ? '— เลือกห้อง —' : '— เลือกขนาดห้องก่อน —'}
              </option>
              {rooms
                .filter((room) => room.type === roomType)
                .map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name} — {roomTypeLabel(room.type)}
                  </option>
                ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="gbTitle">หัวข้อการประชุม <span className="req">*</span></label>
            <input
              id="gbTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="gbDate">วันที่ <span className="req">*</span></label>
            <input
              id="gbDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="time-pair">
            <div className="form-field">
              <label htmlFor="gbStart">เวลาเริ่ม <span className="req">*</span></label>
              <input
                id="gbStart"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="gbEnd">เวลาสิ้นสุด <span className="req">*</span></label>
              <input
                id="gbEnd"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}
        {message && <p className="auth-success">{message}</p>}

        <div className="booking-actions">
          <button type="submit" className="auth-submit room-submit" disabled={loading}>
            {loading ? 'กำลังจอง...' : '+ เพิ่มการจอง'}
          </button>
        </div>
      </form>

      {/* ===== ตารางการจองทุกคนในระบบ ===== */}
      <table className="calendar-table">
        <thead>
          <tr>
            <th style={{ width: '50px' }}>ID</th>
            <th>ผู้จอง</th>
            <th>ห้อง</th>
            <th>หัวข้อการประชุม</th>
            <th>เริ่ม</th>
            <th>สิ้นสุด</th>
            <th style={{ width: '110px' }}>สถานะ</th>
            <th style={{ width: '80px' }}>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => {
            const status = getStatus(b);
            return (
              // รายการที่ยกเลิกแล้ว → แถวสีเทา และไม่มีปุ่มลบ (เก็บไว้เป็นประวัติ)
              <tr key={b.id} className={status === 'cancelled' ? 'row-cancelled' : ''}>
                <td>{b.id}</td>
                <td>{b.user?.name}</td>
                <td>
                  <span className={`day-chip chip-${b.room?.type || 'small'}`}>
                    {b.room?.name} — {roomTypeShort(b.room?.type)}
                  </span>
                </td>
                <td style={{ textAlign: 'left' }}>{b.title}</td>
                <td>{formatDateTime(b.start_time)}</td>
                <td>{formatDateTime(b.end_time)}</td>
                <td>
                  <strong className={`st-${status}`}>{STATUS_LABELS[status]}</strong>
                </td>
                <td>
                  {/* ปุ่มลบมีเฉพาะรายการที่ยังไม่จบ (กำลังใช้งาน/กำลังมาถึง)
                      — รายการที่เสร็จสิ้นหรือยกเลิกแล้ว เก็บเป็นประวัติ */}
                  {status !== 'cancelled' && status !== 'past' && (
                    <button type="button" className="btn-danger" onClick={() => handleDelete(b)}>
                      ลบ
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {bookings.length === 0 && <p className="calendar-empty">ยังไม่มีการจองในระบบ</p>}
    </main>
  );
}

export default BookingManagementPage;
