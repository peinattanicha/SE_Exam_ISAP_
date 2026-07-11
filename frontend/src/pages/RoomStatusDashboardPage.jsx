// RoomStatusDashboardPage.jsx — สถานะห้องประชุมแบบ real-time (ตารางรายห้อง)
// แถวเขียวอ่อน = ห้องว่าง / แถวเทาเข้ม = กำลังใช้งาน (พร้อมบอกว่าใครใช้ ถึงกี่โมง)
// ข้อมูลจาก GET /api/rooms/status และ refresh อัตโนมัติทุก 30 วินาที (polling)
import { useEffect, useState } from 'react';
import { getRoomStatus } from '../api/roomApi';

// ช่วงเวลา refresh อัตโนมัติ (มิลลิวินาที)
const REFRESH_INTERVAL_MS = 30000;

const TYPE_LABELS = { small: 'เล็ก', medium: 'กลาง', large: 'ใหญ่' };

function RoomStatusDashboardPage() {
  const [statuses, setStatuses] = useState([]);

  useEffect(() => {
    function loadStatus() {
      getRoomStatus().then(setStatuses).catch(console.error);
    }
    loadStatus();
    const timer = setInterval(loadStatus, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer); // หยุด polling เมื่อออกจากหน้า
  }, []);

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Real-time Room Status</h1>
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
                  {TYPE_LABELS[s.room.type] || s.room.type} ({s.room.type})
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
