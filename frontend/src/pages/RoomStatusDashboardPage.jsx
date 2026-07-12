// RoomStatusDashboardPage.jsx — สถานะห้องประชุมแบบ real-time (ตารางรายห้อง)
// แถวเขียวอ่อน = ห้องว่าง / แถวเทาเข้ม = กำลังใช้งาน (พร้อมบอกว่าใครใช้ ถึงกี่โมง)
// ข้อมูลจาก GET /api/rooms/status และ refresh อัตโนมัติทุก 30 วินาที (polling)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRoomStatus } from '../api/roomApi';
import { roomTypeShort } from '../utils/roomTypes';

// ช่วงเวลา refresh อัตโนมัติ (มิลลิวินาที)
const REFRESH_INTERVAL_MS = 30000;

function RoomStatusDashboardPage() {
  const [statuses, setStatuses] = useState([]);
  const [now, setNow] = useState(new Date()); // นาฬิกาปัจจุบัน เดินทุกวินาที

  useEffect(() => {
    function loadStatus() {
      getRoomStatus().then(setStatuses).catch(console.error);
    }
    loadStatus();
    const timer = setInterval(loadStatus, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer); // หยุด polling เมื่อออกจากหน้า
  }, []);

  // นาฬิกาบนการ์ด Current Time — อัปเดตทุก 1 วินาที
  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clock);
  }, []);

  // ตัวเลขสรุปบน dashboard — คำนวณสดจากข้อมูลสถานะที่มีอยู่แล้ว
  const totalRooms = statuses.length;
  const occupiedRooms = statuses.filter((s) => s.is_occupied).length;
  const availableRooms = totalRooms - occupiedRooms;

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Real-time Room Status</h1>
      </div>

      {/* ===== Dashboard สรุปภาพรวม: เวลา / จำนวนห้อง / ว่าง / ไม่ว่าง ===== */}
      <div className="stat-strip">
        <div className="stat-card">
          <span className="stat-label">Current Time :</span>
          <div className="stat-clock">
            <small>{now.toLocaleDateString('th-TH')}</small>
            <strong>{now.toLocaleTimeString('th-TH')}</strong>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Room</span>
          <strong className="stat-number">{totalRooms}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Available</span>
          <strong className="stat-number stat-green">{availableRooms}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Occupied</span>
          <strong className="stat-number stat-red">{occupiedRooms}</strong>
        </div>
        <Link to="/booking" className="book-room-btn stat-book-btn">+ Book a Room</Link>
      </div>

      <table className="calendar-table status-table">
        <thead>
          <tr>
            <th style={{ width: '60px' }}>ลำดับ</th>
            <th>ชื่อห้อง</th>
            <th style={{ width: '130px' }}>ขนาดห้อง</th>
            <th style={{ width: '120px' }}>สถานะ</th>
            <th>การประชุมปัจจุบัน</th>
            <th style={{ width: '160px' }}>ใช้งานถึงเวลา</th>
          </tr>
        </thead>
        <tbody>
          {statuses.map((s, index) => (
            <tr key={s.room.id} className={s.is_occupied ? 'row-busy' : 'row-free'}>
              <td>{index + 1}</td>
              <td style={{ textAlign: 'left' }}>{s.room.name}</td>
              <td>
                <span className={`day-chip chip-${s.room.type}`}>
                  {roomTypeShort(s.room.type)}
                </span>
              </td>
              <td>
                <strong>{s.is_occupied ? 'กำลังใช้งาน' : 'ว่าง'}</strong>
              </td>
              {/* ห้องไม่ว่าง → บอกว่าประชุมอะไรอยู่ และจะว่างเมื่อไหร่ */}
              <td style={{ textAlign: 'left' }}>
                {s.is_occupied ? s.current_booking?.title : '-'}
              </td>
              <td>{s.is_occupied ? formatTime(s.current_booking?.end_time) : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {statuses.length === 0 && (
        <p className="calendar-empty">ยังไม่มีห้องในระบบ — ให้ admin เพิ่มห้องที่เมนู Room Management ก่อน</p>
      )}
    </main>
  );
}

export default RoomStatusDashboardPage;
