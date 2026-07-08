// RegisterPage.jsx — หน้าสมัครสมาชิก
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
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await register(name, email, password);
      navigate('/login'); // สมัครสำเร็จ → ให้ไป login ด้วยบัญชีที่เพิ่งสร้าง
    } catch (err) {
      // เคสหลักๆ: 409 email ซ้ำ / 400 input ไม่ผ่าน validation
      setError(err.response?.data?.error || 'สมัครสมาชิกไม่สำเร็จ');
    }
  }

  return (
    <main style={{ padding: '1rem' }}>
      <h1>สมัครสมาชิก</h1>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.5rem', maxWidth: '320px' }}>
        <input
          type="text"
          placeholder="ชื่อ-นามสกุล"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="อีเมล"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <button type="submit">สมัครสมาชิก</button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>
      <p>
        มีบัญชีอยู่แล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
      </p>
    </main>
  );
}

export default RegisterPage;
