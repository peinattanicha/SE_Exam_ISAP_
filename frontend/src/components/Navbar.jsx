// Navbar.jsx — เมนูหลักของแอป รูปแบบ sidebar แถบมืดฝั่งซ้าย
// ใช้ NavLink แทน Link เพราะ NavLink จะเติม class "active" ให้เมนูของหน้าที่เปิดอยู่
// อัตโนมัติ → เอาไปทำไฮไลต์สีฟ้าใน CSS ได้ (.sidebar-menu a.active)
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { isLoggedIn, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside className="sidebar">
      {/* ชื่อระบบ บนสุดของแถบ */}
      <div className="sidebar-brand">ระบบจองห้องประชุม</div>

      {/* เมนูหลัก — แสดงตามสถานะ login และ role */}
      <nav className="sidebar-menu">
        {isLoggedIn ? (
          <>
            {/* ===== สิทธิ์การใช้งานพื้นฐาน — ทุก role เห็นเหมือนกัน ===== */}
            <NavLink to="/calendar">Calendar Dashboard</NavLink>
            <NavLink to="/status">Real-time Room Status</NavLink>
            <NavLink to="/booking">Room Booking</NavLink>
            <NavLink to="/my-bookings">My Bookings</NavLink>

            {/* ===== เมนูเพิ่มเฉพาะ admin ===== */}
            {isAdmin && (
              <>
                <NavLink to="/admin/bookings">Global Booking Management</NavLink>
                <NavLink to="/admin/rooms">Room Management</NavLink>
              </>
            )}
          </>
        ) : (
          <>
            <NavLink to="/login">เข้าสู่ระบบ</NavLink>
            <NavLink to="/register">สมัครสมาชิก</NavLink>
          </>
        )}
      </nav>

      {/* ส่วนล่างสุด: ข้อมูลผู้ใช้ + ปุ่มออกจากระบบ (โผล่เฉพาะตอน login แล้ว) */}
      {isLoggedIn && (
        <div className="sidebar-footer">
          <p className="sidebar-user">
            {user?.name}
            <small>{user?.role}</small>
          </p>
          <button type="button" onClick={handleLogout}>ออกจากระบบ</button>
        </div>
      )}
    </aside>
  );
}

export default Navbar;
