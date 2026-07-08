// vite.config.js — ตั้งค่า Vite build tool ให้รองรับ React (JSX)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
