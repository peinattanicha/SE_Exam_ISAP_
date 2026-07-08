// RoomStatusDashboardPage.jsx — หน้าสถานะห้องแบบ real-time (placeholder)
//
// เป้าหมายของหน้านี้ (implement ในขั้นถัดไป):
//   - แสดงการ์ดของทุกห้อง: ชื่อห้อง + ประเภท (เล็ก/กลาง/ใหญ่) + สถานะ (ว่าง/ไม่ว่าง)
//   - ถ้าห้องไม่ว่าง แสดงหัวข้อการประชุมและเวลาที่จะว่าง
//   - refresh ข้อมูลอัตโนมัติทุก 30 วินาที (polling — ดู setInterval ด้านล่าง)
//
// ข้อมูลที่ต้องใช้: getRoomStatus() → [{ room, is_occupied, current_booking }]
import { useEffect, useState } from 'react';
import { getRoomStatus } from '../api/roomApi';

// ช่วงเวลา polling (มิลลิวินาที) — ปรับได้ตามความเหมาะสม
const REFRESH_INTERVAL_MS = 30000;

function RoomStatusDashboardPage() {
  const [statuses, setStatuses] = useState([]);

  useEffect(() => {
    // โหลดครั้งแรกทันที แล้วตั้ง interval ให้โหลดซ้ำเรื่อยๆ
    function loadStatus() {
      getRoomStatus().then(setStatuses).catch(console.error);
    }
    loadStatus();
    const timer = setInterval(loadStatus, REFRESH_INTERVAL_MS);

    // cleanup: หยุด interval เมื่อออกจากหน้านี้ (กัน memory leak)
    return () => clearInterval(timer);
  }, []);

  return (
    <main style={{ padding: '1rem' }}>
      <h1>สถานะห้องปัจจุบัน (Real-time Status)</h1>
      <ul>
        {/* placeholder: list ง่ายๆ ก่อน — ขั้นถัดไปเปลี่ยนเป็นการ์ดสีเขียว(ว่าง)/แดง(ไม่ว่าง) */}
        {statuses.map((s) => (
          <li key={s.room.id}>
            {s.room.name} ({s.room.type}) — {s.is_occupied ? 'ไม่ว่าง' : 'ว่าง'}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default RoomStatusDashboardPage;
