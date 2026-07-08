// AuthContext.jsx — เก็บสถานะ login (token + ข้อมูล user) ไว้ที่เดียว แชร์ให้ทุก component
// component ไหนอยากรู้ว่า login อยู่ไหม / เป็น admin ไหม ให้เรียก useAuth()
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

// key ที่ใช้เก็บใน localStorage — เก็บไว้เพื่อให้ refresh หน้าแล้วยัง login อยู่
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

// AuthProvider ห่อทั้งแอป (ดู main.jsx) เพื่อให้ทุกหน้าเข้าถึงสถานะ login ได้
export function AuthProvider({ children }) {
  // อ่านค่าเริ่มต้นจาก localStorage (ถ้าเคย login ค้างไว้)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(USER_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  // เรียกหลัง login สำเร็จ — เก็บ token + user ทั้งใน state และ localStorage
  function login(newToken, newUser) {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }

  // เรียกตอน logout — ล้างทุกอย่าง
  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }

  const value = {
    token,
    user,
    isLoggedIn: !!token,
    isAdmin: user?.role === 'admin_user',
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// useAuth — hook สำหรับดึงสถานะ login ไปใช้ใน component ใดก็ได้
// ตัวอย่าง: const { user, isAdmin, logout } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
