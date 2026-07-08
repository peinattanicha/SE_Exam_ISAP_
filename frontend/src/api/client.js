// client.js — axios instance กลางของทั้งแอป
// ทุกไฟล์ใน src/api/ ต้อง import ตัวนี้ไปใช้ ห้ามสร้าง axios ใหม่เอง
// หน้าที่: ตั้ง base URL จาก .env + แนบ JWT token ให้ทุก request อัตโนมัติ
import axios from 'axios';

const client = axios.create({
  // อ่านจาก frontend/.env — ถ้าไม่ตั้งไว้ ใช้ค่า default สำหรับ dev
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
});

// interceptor: ก่อนส่งทุก request ให้แนบ header "Authorization: Bearer <token>"
// token ถูกเก็บใน localStorage โดย AuthContext ตอน login สำเร็จ
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default client;
