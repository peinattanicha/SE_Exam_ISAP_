// main.jsx — จุดเริ่มต้นของ React app: render <App /> ลงใน <div id="root">
// ห่อด้วย BrowserRouter (routing) และ AuthProvider (สถานะ login แชร์ทั้งแอป)
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
