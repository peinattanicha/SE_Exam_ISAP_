// App.jsx — กำหนด route ทั้งหมดของแอป
// route ไหนต้อง login / ต้องเป็น admin ให้ห่อด้วย <ProtectedRoute>
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CalendarDashboardPage from './pages/CalendarDashboardPage';
import RoomBookingPage from './pages/RoomBookingPage';
import RoomStatusDashboardPage from './pages/RoomStatusDashboardPage';
import MyBookingsPage from './pages/MyBookingsPage';
import RoomManagementPage from './pages/RoomManagementPage';
import BookingManagementPage from './pages/BookingManagementPage';

function App() {
  return (
    // layout หลัก: sidebar อยู่ซ้าย เนื้อหาแต่ละหน้าอยู่ขวา (ดู .app-layout ใน index.css)
    <div className="app-layout">
      <Navbar />
      <div className="app-content">
        <Routes>
        {/* ----- public routes: เข้าได้โดยไม่ต้อง login ----- */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* ----- protected routes: ต้อง login ก่อน ----- */}
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <CalendarDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/booking"
          element={
            <ProtectedRoute>
              <RoomBookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/status"
          element={
            <ProtectedRoute>
              <RoomStatusDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />

        {/* ----- admin-only route: ต้องเป็น admin_user เท่านั้น ----- */}
        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute requiredRole="admin_user">
              <BookingManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/rooms"
          element={
            <ProtectedRoute requiredRole="admin_user">
              <RoomManagementPage />
            </ProtectedRoute>
          }
        />

        {/* เข้าหน้าแรก → พาไปหน้า calendar (ถ้ายังไม่ login ProtectedRoute จะเด้งไป /login เอง) */}
        <Route path="/" element={<Navigate to="/calendar" replace />} />
        <Route path="*" element={<p>404 — ไม่พบหน้านี้</p>} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
