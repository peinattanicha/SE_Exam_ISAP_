// ProtectedRoute.jsx — component ยามเฝ้าประตู: เช็คสิทธิ์ก่อนให้เข้าถึงหน้า
// วิธีใช้ (ดู App.jsx):
//   ต้อง login:        <ProtectedRoute><SomePage /></ProtectedRoute>
//   ต้องเป็น admin:    <ProtectedRoute requiredRole="admin_user"><AdminPage /></ProtectedRoute>
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ children, requiredRole }) {
  const { isLoggedIn, user } = useAuth();

  // ยังไม่ login → เด้งไปหน้า login
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  // ถ้าหน้านี้กำหนด role และ role ของผู้ใช้ไม่ตรง → เด้งกลับหน้าหลัก
  // หมายเหตุ: นี่คือการป้องกันฝั่ง UI เท่านั้น ของจริงต้องเช็คซ้ำที่ backend
  // (middleware AdminOnly) เสมอ เพราะ frontend ถูก bypass ได้
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
