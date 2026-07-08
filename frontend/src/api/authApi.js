// authApi.js — รวมฟังก์ชันเรียก API ที่เกี่ยวกับ authentication
// (หน้า page เรียกฟังก์ชันพวกนี้ ไม่เรียก axios ตรงๆ — แยก concern ให้ชัด)
import client from './client';

// สมัครสมาชิก — POST /api/auth/register
export async function register(name, email, password) {
  const response = await client.post('/auth/register', { name, email, password });
  return response.data;
}

// เข้าสู่ระบบ — POST /api/auth/login
// สำเร็จจะได้ { token, user } กลับมา ให้ส่งต่อเข้า AuthContext.login()
export async function login(email, password) {
  const response = await client.post('/auth/login', { email, password });
  return response.data;
}
