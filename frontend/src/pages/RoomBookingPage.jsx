// RoomBookingPage.jsx — หน้าจองห้องประชุม
// flow: เลือกห้อง → กรอกหัวข้อประชุม → เลือกวัน เวลาเริ่ม เวลาจบ → กดจอง
// backend เป็นคนเช็คเวลาทับซ้อน — ถ้าชนกับการจองเดิมจะตอบ 409 พร้อมข้อความ error
import { useEffect, useState } from 'react';
import { getRooms } from '../api/roomApi';
import { createBooking } from '../api/bookingApi';

function RoomBookingPage() {
  const [rooms, setRooms] = useState([]);
  const [roomType, setRoomType] = useState(''); // ขนาดห้องที่เลือก — '' = ทุกขนาด
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // โหลดรายชื่อห้องมาใส่ dropdown ตอนเปิดหน้า
  useEffect(() => {
    getRooms().then(setRooms).catch(console.error);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    // แปลง วัน + เวลา ให้เป็น ISO string (RFC3339) ตามที่ backend ต้องการ
    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    // validate ฝั่งหน้าเว็บก่อนยิง API (เพื่อ UX — ของจริง backend เช็คซ้ำอยู่แล้ว)
    if (start >= end) {
      setError('เวลาเริ่มต้องมาก่อนเวลาสิ้นสุด');
      return;
    }

    setLoading(true);
    try {
      await createBooking(Number(roomId), title, start.toISOString(), end.toISOString());
      setSuccess('จองห้องสำเร็จ! ดูรายการได้ที่หน้า My Bookings');
      // เคลียร์ฟอร์มให้พร้อมจองรายการถัดไป
      setTitle('');
      setStartTime('');
      setEndTime('');
    } catch (err) {
      // เคสสำคัญ: 409 = เวลาทับซ้อนกับการจองเดิมในห้องนี้
      setError(err.response?.data?.error || 'จองไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>จองห้องประชุม</h1>
          <p>เลือกห้อง วัน และช่วงเวลาที่ต้องการ</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {/* เลือกขนาดห้องก่อน → dropdown ห้องด้านล่างจะกรองเฉพาะขนาดนั้น */}
          <div className="form-field">
            <label htmlFor="roomType">ขนาดห้อง</label>
            <select
              id="roomType"
              value={roomType}
              onChange={(e) => {
                setRoomType(e.target.value);
                setRoomId(''); // เปลี่ยนขนาดแล้วล้างห้องที่เคยเลือก กันเลือกห้องผิดขนาดค้างไว้
              }}
              style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px', border: '1px solid #cfd4da' }}
            >
              <option value="">ทุกขนาด</option>
              <option value="small">เล็ก (small)</option>
              <option value="medium">กลาง (medium)</option>
              <option value="large">ใหญ่ (large)</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="room">ห้องประชุม</label>
            <select
              id="room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              required
              style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px', border: '1px solid #cfd4da' }}
            >
              <option value="">— เลือกห้อง —</option>
              {/* กรองตามขนาดที่เลือก ('' = แสดงทุกห้อง) */}
              {rooms
                .filter((room) => !roomType || room.type === roomType)
                .map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name} ({room.type})
                  </option>
                ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="title">หัวข้อการประชุม</label>
            <input
              id="title"
              type="text"
              placeholder="เช่น ประชุมโปรเจกต์กลุ่ม 3"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="date">วันที่</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="start">เวลาเริ่ม</label>
            <input
              id="start"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="end">เวลาสิ้นสุด</label>
            <input
              id="end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'กำลังจอง...' : 'จองห้อง'}
          </button>
        </form>
      </div>
    </main>
  );
}

export default RoomBookingPage;
