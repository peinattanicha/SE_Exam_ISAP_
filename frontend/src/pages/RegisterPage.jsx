// RegisterPage.jsx — หน้าสมัครสมาชิก (ใช้สไตล์ชุดเดียวกับหน้า Login — ดู index.css)
// flow: กรอกชื่อ/email/password → เรียก authApi.register → สำเร็จแล้วพาไปหน้า login
// (ผู้ใช้ใหม่ได้ role "normal_user" เสมอ — backend เป็นคนกำหนด)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/authApi';

function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/login'); // สมัครสำเร็จ → ให้ไป login ด้วยบัญชีที่เพิ่งสร้าง
    } catch (err) {
      // เคสหลักๆ: 409 email ซ้ำ / 400 input ไม่ผ่าน validation
      setError(err.response?.data?.error || 'สมัครสมาชิกไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>สมัครสมาชิก</h1>
          <p>สร้างบัญชีเพื่อใช้งานระบบจองห้องประชุม</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="name">ชื่อ-นามสกุล</label>
            <input
              id="name"
              type="text"
              placeholder=""
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="email">อีเมล</label>
            <input
              id="email"
              type="email"
              placeholder=""
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="password">รหัสผ่าน</label>
            <input
              id="password"
              type="password"
              placeholder="อย่างน้อย 6 ตัวอักษร"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'กำลังสมัคร...' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p className="auth-footer">
          มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
        </p>
      </div>
    </main>
  );
}

export default RegisterPage;
