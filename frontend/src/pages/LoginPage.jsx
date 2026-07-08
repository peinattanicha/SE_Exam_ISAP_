// LoginPage.jsx — หน้าเข้าสู่ระบบ
// flow: กรอก email/password → เรียก authApi.login → เก็บ token+user ลง AuthContext → ไปหน้า calendar
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login as loginApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await loginApi(email, password);
      login(data.token, data.user); // เก็บสถานะ login ไว้ใน context + localStorage
      navigate('/calendar');
    } catch (err) {
      // backend ตอบ 401 พร้อม { error: "..." } เมื่อ email/รหัสผ่านผิด
      setError(err.response?.data?.error || 'เข้าสู่ระบบไม่สำเร็จ');
    }
  }

  return (
    <main style={{ padding: '1rem' }}>
      <h1>เข้าสู่ระบบ</h1>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.5rem', maxWidth: '320px' }}>
        <input
          type="email"
          placeholder="อีเมล"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="รหัสผ่าน"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">เข้าสู่ระบบ</button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>
      <p>
        ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link>
      </p>
    </main>
  );
}

export default LoginPage;
