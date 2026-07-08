// RoomManagementPage.jsx — หน้าจัดการห้องประชุม (admin เท่านั้น — บังคับโดย ProtectedRoute
// ใน App.jsx และซ้ำอีกชั้นที่ backend ด้วย middleware AdminOnly)
//
// เป้าหมายของหน้านี้ (implement ในขั้นถัดไป):
//   - ตารางรายชื่อห้องทั้งหมด พร้อมปุ่มแก้ไข/ลบ
//   - ฟอร์มเพิ่มห้องใหม่: ชื่อห้อง + ประเภท (small/medium/large)
//   - แก้ไขห้อง: updateRoom(id, name, type)
//
// ข้อมูลที่ต้องใช้: getRooms / createRoom / updateRoom / deleteRoom จาก roomApi.js
import { useEffect, useState } from 'react';
import { getRooms, createRoom, deleteRoom } from '../api/roomApi';

function RoomManagementPage() {
  const [rooms, setRooms] = useState([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomType, setNewRoomType] = useState('small');

  function loadRooms() {
    getRooms().then(setRooms).catch(console.error);
  }

  useEffect(() => {
    loadRooms();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await createRoom(newRoomName, newRoomType);
      setNewRoomName('');
      loadRooms();
    } catch (err) {
      alert(err.response?.data?.error || 'เพิ่มห้องไม่สำเร็จ');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('ยืนยันลบห้องนี้?')) return;
    try {
      await deleteRoom(id);
      loadRooms();
    } catch (err) {
      alert(err.response?.data?.error || 'ลบห้องไม่สำเร็จ');
    }
  }

  return (
    <main style={{ padding: '1rem' }}>
      <h1>จัดการห้องประชุม (Admin)</h1>

      {/* ฟอร์มเพิ่มห้องใหม่ */}
      <form onSubmit={handleCreate} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          type="text"
          placeholder="ชื่อห้อง"
          value={newRoomName}
          onChange={(e) => setNewRoomName(e.target.value)}
          required
        />
        <select value={newRoomType} onChange={(e) => setNewRoomType(e.target.value)}>
          <option value="small">เล็ก (small)</option>
          <option value="medium">กลาง (medium)</option>
          <option value="large">ใหญ่ (large)</option>
        </select>
        <button type="submit">เพิ่มห้อง</button>
      </form>

      {/* รายชื่อห้อง — TODO(next): เพิ่มปุ่มแก้ไข (เปิดฟอร์ม แล้วเรียก updateRoom) */}
      <ul>
        {rooms.map((room) => (
          <li key={room.id}>
            {room.name} ({room.type}){' '}
            <button type="button" onClick={() => handleDelete(room.id)}>ลบ</button>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default RoomManagementPage;
