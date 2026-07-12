// CalendarDashboardPage.jsx — ปฏิทินรายเดือน (แบบ Google Calendar)
// โครงหน้า:
//   - แถบสถานะห้องปัจจุบัน (ว่าง/ไม่ว่าง) ด้านบน
//   - ปฏิทินเดือน: กริด อาทิตย์-เสาร์ / การจองแสดงเป็นป้ายสีตามขนาดห้อง
//     (เขียว=small, เหลือง=medium, ฟ้า=large)
//   - คลิกวันไหน → กล่อง "Details day" โผล่ฝั่งขวา แสดงว่าวันนั้นช่วงเวลาไหน
//     ห้องไหน (ขนาดอะไร) ถูกจองบ้าง
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRoomStatus } from '../api/roomApi';
import { getBookings } from '../api/bookingApi';
import { roomTypeLabel, roomTypeShort } from '../utils/roomTypes';

// แปลง Date -> "2026-07-10" (ใช้เทียบวันกันทั้งไฟล์)
// สำคัญ: ห้ามใช้ toISOString() เพราะมันแปลงเป็นเวลา UTC ก่อน
// เวลาไทย UTC+7 จะทำให้วันเพี้ยนถอยหลังไปหนึ่งวัน (เที่ยงคืนวันที่ 1 → 17:00 ของวันที่ 30)
// จึงประกอบ string จากปี/เดือน/วัน ตามเวลาท้องถิ่นตรงๆ แทน
function toDateStr(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// สร้างช่องของกริดเดือน: 42 ช่อง (6 สัปดาห์) เริ่มจากวันอาทิตย์ของสัปดาห์แรก
// แต่ละช่องเก็บ { dateStr, inMonth } — inMonth ไว้ทำสีจางให้วันของเดือนข้างเคียง
function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const start = new Date(firstDay);
  start.setDate(1 - firstDay.getDay()); // ถอยไปวันอาทิตย์ก่อนหน้า (อาทิตย์ = 0)
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { dateStr: toDateStr(d), inMonth: d.getMonth() === month };
  });
}

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

// ชื่อเดือนสำหรับ dropdown (index ตรงกับค่า month ของ JavaScript: 0 = มกราคม)
const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

function CalendarDashboardPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-11
  const [bookings, setBookings] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null); // วันที่ถูกคลิก — null = ยังไม่คลิก
  // แถบสถานะห้อง: ค่าเริ่มต้นโชว์เฉพาะห้องที่ไม่ว่าง (กันรกเมื่อห้องเยอะ)
  const [showAllRooms, setShowAllRooms] = useState(false);

  const grid = buildMonthGrid(year, month);
  const today = toDateStr(new Date());

  // แถบสถานะห้องปัจจุบัน: โหลดทันที + refresh ทุก 60 วิ
  useEffect(() => {
    function loadStatus() {
      getRoomStatus().then(setStatuses).catch(console.error);
    }
    loadStatus();
    const timer = setInterval(loadStatus, 60000);
    return () => clearInterval(timer);
  }, []);

  // โหลดการจองของช่วงที่กริดแสดง (รวมวันหัว-ท้ายของเดือนข้างเคียง)
  // รันใหม่เมื่อเปลี่ยนเดือน/ปี
  useEffect(() => {
    const from = new Date(`${grid[0].dateStr}T00:00:00`);
    const to = new Date(`${grid[41].dateStr}T23:59:59`);
    getBookings({ from: from.toISOString(), to: to.toISOString() })
      .then(setBookings)
      .catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month]);

  // การจองทั้งหมดของวันหนึ่งๆ เรียงตามเวลาเริ่ม
  function bookingsOn(dateStr) {
    const dayStart = new Date(`${dateStr}T00:00:00`);
    const dayEnd = new Date(`${dateStr}T23:59:59`);
    return bookings
      .filter((b) => new Date(b.start_time) < dayEnd && new Date(b.end_time) > dayStart)
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
  }

  // เลื่อนเดือน: ไปหน้า(+1) / ถอยหลัง(-1) — ข้ามปีให้อัตโนมัติ
  function shiftMonth(step) {
    const d = new Date(year, month + step, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDay(null); // เปลี่ยนเดือนแล้วปิดกล่องรายละเอียด
  }

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  }

  // ตัวเลือกปีใน dropdown: ย้อนหลัง 1 ปี ถึงล่วงหน้า 3 ปี จากปีปัจจุบัน
  const yearOptions = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 1 + i);

  const selectedBookings = selectedDay ? bookingsOn(selectedDay) : [];

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Calendar Dashboard</h1>
        <Link to="/booking" className="book-room-btn">+ Book a Room</Link>
      </div>

      {/* แถบสถานะห้องปัจจุบัน — ออกแบบรองรับกรณีห้องเยอะ:
          สรุปตัวเลขรวม + โชว์เฉพาะห้องที่ "ไม่ว่าง" เป็นค่าเริ่มต้น
          อยากเห็นครบทุกห้องค่อยกดปุ่มขยาย */}
      <div className="status-strip">
        {/* การ์ดสรุป: ทั้งหมด / ว่าง / ไม่ว่าง */}
        <div className="status-summary">
          <span>ทั้งหมด <strong>{statuses.length}</strong></span>
          <span className="sum-open">ว่าง <strong>{statuses.filter((s) => !s.is_occupied).length}</strong></span>
          <span className="sum-busy">ไม่ว่าง <strong>{statuses.filter((s) => s.is_occupied).length}</strong></span>
        </div>

        {/* การ์ดรายห้อง: ปกติโชว์เฉพาะห้องที่กำลังใช้งาน / กดขยายเห็นหมด */}
        {(showAllRooms ? statuses : statuses.filter((s) => s.is_occupied)).map((s) => (
          <div key={s.room.id} className={`status-card ${s.is_occupied ? 'busy' : 'open'}`}>
            <span className="status-dot" />
            <div>
              <strong>{s.room.name}</strong>
              <small>
                {roomTypeLabel(s.room.type)} — {s.is_occupied ? `ไม่ว่าง: ${s.current_booking?.title}` : 'ว่าง'}
              </small>
            </div>
          </div>
        ))}

        {/* ทุกห้องว่าง + ยังไม่ขยาย → บอกสั้นๆ แทนที่จะโชว์การ์ดว่างเป็นสิบใบ */}
        {!showAllRooms && statuses.every((s) => !s.is_occupied) && statuses.length > 0 && (
          <span className="status-all-free">ทุกห้องว่างขณะนี้</span>
        )}

        {statuses.length > 0 && (
          <button
            type="button"
            className="btn-plain status-toggle"
            onClick={() => setShowAllRooms(!showAllRooms)}
          >
            {showAllRooms ? 'ย่อ' : `ดูทุกห้อง (${statuses.length})`}
          </button>
        )}
      </div>

      <div className="month-layout">
        {/* ===== ปฏิทินเดือน ===== */}
        <div className="month-panel">
          {/* หัวปฏิทิน: เลื่อนเดือน + ชื่อเดือน */}
          <div className="month-nav">
            <button type="button" onClick={() => shiftMonth(-1)}>←</button>
            <button type="button" onClick={() => shiftMonth(1)}>→</button>
            <button
              type="button"
              className="today-btn"
              onClick={() => {
                setYear(now.getFullYear());
                setMonth(now.getMonth());
                setSelectedDay(today);
              }}
            >
              Today
            </button>
            {/* กระโดดไปเดือน/ปีไหนก็ได้ทันที ไม่ต้องกดเลื่อนทีละเดือน */}
            <select
              className="month-select"
              value={month}
              onChange={(e) => {
                setMonth(Number(e.target.value));
                setSelectedDay(null);
              }}
            >
              {THAI_MONTHS.map((name, i) => (
                <option key={name} value={i}>{name}</option>
              ))}
            </select>
            <select
              className="month-select"
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setSelectedDay(null);
              }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y + 543}</option> // แสดงเป็น พ.ศ.
              ))}
            </select>
            {/* คำอธิบายสีป้าย = ขนาดห้อง */}
            <span className="legend">
              <i className="chip-small" /> เล็ก (1 - 5 คน)
              <i className="chip-medium" /> กลาง (6 - 10 คน)
              <i className="chip-large" /> ใหญ่ (11 - 20 คน)
            </span>
          </div>

          {/* หัวคอลัมน์ อา-ส */}
          <div className="month-grid month-weekdays">
            {WEEKDAYS.map((d) => (
              <div key={d} className="weekday-cell">{d}</div>
            ))}
          </div>

          {/* ช่องวัน 42 ช่อง — คลิกเพื่อเปิดรายละเอียดวันนั้น */}
          <div className="month-grid">
            {grid.map(({ dateStr, inMonth }) => {
              const dayBookings = bookingsOn(dateStr);
              const classes = [
                'day-cell',
                inMonth ? '' : 'out-month',
                dateStr === today ? 'is-today' : '',
                dateStr === selectedDay ? 'is-selected' : '',
              ].join(' ');
              return (
                <div key={dateStr} className={classes} onClick={() => setSelectedDay(dateStr)}>
                  <span className="day-number">{Number(dateStr.slice(8, 10))}</span>
                  {/* แสดงป้ายจองสูงสุด 3 อัน ที่เหลือสรุปเป็น +N */}
                  {dayBookings.slice(0, 3).map((b) => (
                    <span key={b.id} className={`day-chip chip-${b.room?.type || 'small'}`}>
                      {b.room?.name}
                    </span>
                  ))}
                  {dayBookings.length > 3 && (
                    <span className="day-more">+{dayBookings.length - 3} เพิ่มเติม</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ===== กล่องรายละเอียดวัน — โผล่เมื่อคลิกวันในปฏิทิน ===== */}
        {selectedDay && (
          <aside className="day-details">
            <div className="day-details-head">
              <h2>
                {new Date(`${selectedDay}T00:00:00`).toLocaleDateString('th-TH', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </h2>
              <button type="button" onClick={() => setSelectedDay(null)} aria-label="ปิด">×</button>
            </div>

            {selectedBookings.length === 0 && (
              <p className="day-details-empty">วันนี้ยังไม่มีการจอง — ทุกห้องว่างทั้งวัน</p>
            )}

            {selectedBookings.map((b) => (
              <div key={b.id} className="detail-card">
                <span className={`detail-time chip-${b.room?.type || 'small'}`}>
                  {formatTime(b.start_time)} - {formatTime(b.end_time)}
                </span>
                {/* บรรทัด 1: ชื่อการประชุม / บรรทัด 2: ผู้จอง / บรรทัด 3: ห้อง + ป้ายขนาด */}
                <strong>{b.title}</strong>
                <small>{b.user?.name}</small>
                <span className="detail-room">
                  {b.room?.name}{' '}
                  <span className={`day-chip chip-${b.room?.type || 'small'}`}>
                    {roomTypeShort(b.room?.type)}
                  </span>
                </span>
              </div>
            ))}

            {/* ส่งวันที่ที่เลือกไปกับ URL → หน้า Room Booking อ่านไปเติมช่องวันที่ให้อัตโนมัติ */}
            <Link to={`/booking?date=${selectedDay}`} className="book-room-btn small-btn">
              + จองห้องวันนี้
            </Link>
          </aside>
        )}
      </div>
    </main>
  );
}

export default CalendarDashboardPage;
