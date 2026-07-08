// Navbar.jsx — แถบเมนูบนสุด: แสดงลิงก์ตามสถานะ login และ role
// (เมนู "จัดการห้อง" โผล่เฉพาะ admin)
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { isLoggedIn, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav style={{ display: 'flex', gap: '1rem', padding: '1rem', borderBottom: '1px solid #ccc' }}>
      <strong>ระบบจองห้องประชุม</strong>

      {isLoggedIn ? (
        <>
          <Link to="/calendar">ปฏิทินการจอง</Link>
          <Link to="/status">สถานะห้อง</Link>
          <Link to="/my-bookings">การจองของฉัน</Link>
          {/* เมนูสำหรับ admin เท่านั้น */}
          {isAdmin && <Link to="/admin/rooms">จัดการห้อง (Admin)</Link>}
          <span style={{ marginLeft: 'auto' }}>
            {user?.name} ({user?.role})
          </span>
          <button type="button" onClick={handleLogout}>ออกจากระบบ</button>
        </>
      ) : (
        <>
          <Link to="/login" style={{ marginLeft: 'auto' }}>เข้าสู่ระบบ</Link>
          <Link to="/register">สมัครสมาชิก</Link>
        </>
      )}
    </nav>
  );
}

export default Navbar;
