// LoginPage.jsx — หน้าเข้าสู่ระบบ
// flow: กรอก email/password → เรียก authApi.login → เก็บ token+user ลง AuthContext → ไปหน้า calendar
// สไตล์ทั้งหมดอยู่ใน index.css (section "Auth pages")
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login as loginApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); // toggle ดู/ซ่อนรหัสผ่าน
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false); // กันกดปุ่มซ้ำระหว่างรอ API
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginApi(email, password);
      login(data.token, data.user); // เก็บสถานะ login ไว้ใน context + localStorage
      navigate('/calendar');
    } catch (err) {
      // backend ตั้งใจตอบข้อความรวม "invalid email or password" โดยไม่บอกว่าผิดอันไหน
      // (security: ไม่ใบ้ว่า email ไหนมีอยู่ในระบบ)
      setError(err.response?.data?.error || 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>ระบบจองห้องประชุม</h1>
          <p>เข้าสู่ระบบเพื่อเริ่มจองห้อง</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">อีเมล</label>
            <input
              id="email"
              type="email"
              placeholder=""
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">รหัสผ่าน</label>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <label className="show-password">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            แสดงรหัสผ่าน
          </label>

          {/* กล่อง error โผล่เฉพาะตอน login พลาด */}
          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <p className="auth-footer">
          ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link>
        </p>
      </div>
    </main>
  );
}

export default LoginPage;
