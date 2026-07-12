// RoomBookingPage.jsx — หน้าจองห้องประชุม (ฟอร์มเต็มความกว้าง ฟิลด์เรียงหลายคอลัมน์)
// flow: เลือกขนาด/ห้อง → กรอกหัวข้อ → เลือกวัน เวลาเริ่ม เวลาจบ → กดจอง
// backend เป็นคนเช็คเวลาทับซ้อน — ถ้าชนกับการจองเดิมจะตอบ 409 พร้อมข้อความ error
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getRooms } from '../api/roomApi';
import { createBooking } from '../api/bookingApi';
import { roomTypeLabel } from '../utils/roomTypes';

function RoomBookingPage() {
  // อ่านวันที่จาก URL เช่น /booking?date=2026-07-11
  // (ปฏิทินส่งมาให้ตอนกดปุ่ม "จองห้องวันนี้") — ถ้าเข้าหน้านี้ตรงๆ จะได้ค่าว่างตามเดิม
  const [searchParams] = useSearchParams();
  const [rooms, setRooms] = useState([]);
  const [roomType, setRoomType] = useState(''); // ขนาดห้องที่เลือก — '' = ทุกขนาด
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(searchParams.get('date') || '');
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
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Room Booking</h1>
      </div>

      {/* ฟอร์มเต็มความกว้าง — ฟิลด์เรียงเป็น grid หลายคอลัมน์ (จอแคบจะตกบรรทัดเอง) */}
      <form className="booking-form" onSubmit={handleSubmit}>
        <div className="booking-grid">
          {/* ขั้นที่ 1: ต้องเลือกขนาดห้องก่อน — dropdown ห้องถึงจะเปิดให้เลือก */}
          <div className="form-field">
            <label htmlFor="roomType">ขนาดห้อง <span className="req">*</span></label>
            <select
              id="roomType"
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

          {/* ขั้นที่ 2: เลือกห้อง — ถูกล็อก (disabled) จนกว่าจะเลือกขนาดก่อน */}
          <div className="form-field">
            <label htmlFor="room">ห้องประชุม <span className="req">*</span></label>
            <select
              id="room"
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
            <label htmlFor="title">หัวข้อการประชุม <span className="req">*</span></label>
            <input
              id="title"
              type="text"
              placeholder=""
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="date">วันที่ <span className="req">*</span></label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          {/* จับคู่ เวลาเริ่ม-เวลาสิ้นสุด ให้อยู่ติดกันเสมอในช่องเดียวกันของ grid */}
          <div className="time-pair">
            <div className="form-field">
              <label htmlFor="start">เวลาเริ่ม <span className="req">*</span></label>
              <input
                id="start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="end">เวลาสิ้นสุด <span className="req">*</span></label>
              <input
                id="end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {error && <p className="auth-error">{error}</p>}
        {success && <p className="auth-success">{success}</p>}

        <div className="booking-actions">
          <button type="submit" className="auth-submit room-submit" disabled={loading}>
            {loading ? 'กำลังจอง...' : 'จองห้อง'}
          </button>
        </div>
      </form>
    </main>
  );
}

export default RoomBookingPage;
