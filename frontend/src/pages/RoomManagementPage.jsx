// RoomManagementPage.jsx — หน้าจัดการห้องประชุม (admin เท่านั้น)
// ถูกกั้น 2 ชั้น: ProtectedRoute requiredRole ใน App.jsx + AdminOnly middleware ที่ backend
// โครงหน้า: ฟอร์มด้านบน = เพิ่มห้องใหม่ / ปุ่ม "แก้ไข" ในตาราง = เปิด popup (modal) แก้ไขห้องนั้น
import { useEffect, useState } from 'react';
import { getRooms, createRoom, updateRoom, deleteRoom } from '../api/roomApi';

const TYPE_LABELS = { small: 'เล็ก', medium: 'กลาง', large: 'ใหญ่' };

function RoomManagementPage() {
  const [rooms, setRooms] = useState([]);
  // ฟอร์มเพิ่มห้องใหม่ (ด้านบน)
  const [name, setName] = useState('');
  const [type, setType] = useState('small');
  // modal แก้ไข: editingRoom = ห้องที่กำลังแก้ (null = ปิด popup)
  const [editingRoom, setEditingRoom] = useState(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('small');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function loadRooms() {
    getRooms().then(setRooms).catch(console.error);
  }

  useEffect(() => {
    loadRooms();
  }, []);

  // ===== เพิ่มห้องใหม่ (ฟอร์มบน) =====
  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await createRoom(name, type);
      setSuccess(`เพิ่มห้อง "${name}" สำเร็จ`);
      setName('');
      setType('small');
      loadRooms();
    } catch (err) {
      setError(err.response?.data?.error || 'เพิ่มห้องไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  // ===== เปิด popup แก้ไข: เอาข้อมูลห้องแถวนั้นใส่ฟอร์มใน modal =====
  function openEditModal(room) {
    setEditingRoom(room);
    setEditName(room.name);
    setEditType(room.type);
    setError('');
    setSuccess('');
  }

  // ===== บันทึกจาก popup =====
  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await updateRoom(editingRoom.id, editName, editType);
      setSuccess(`แก้ไขห้อง "${editName}" สำเร็จ`);
      setEditingRoom(null); // ปิด popup
      loadRooms();
    } catch (err) {
      // error โชว์ใน popup เลย ไม่ปิดหน้าต่าง ให้แก้แล้วกดใหม่ได้
      setError(err.response?.data?.error || 'บันทึกไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(room) {
    if (!window.confirm(`ยืนยันลบห้อง "${room.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await deleteRoom(room.id);
      setSuccess(`ลบห้อง "${room.name}" แล้ว`);
      loadRooms();
    } catch (err) {
      setError(err.response?.data?.error || 'ลบไม่สำเร็จ');
    }
  }

  return (
    <main className="calendar-page">
      <div className="calendar-header">
        <h1>Room Management</h1>
      </div>

      {/* ===== ฟอร์มเพิ่มห้องใหม่ ===== */}
      <form className="room-form" onSubmit={handleCreate}>
        <strong>เพิ่มห้องประชุมใหม่</strong>
        <div className="room-form-fields">
          <input
            type="text"
            placeholder="ชื่อห้อง"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="small">เล็ก (small)</option>
            <option value="medium">กลาง (medium)</option>
            <option value="large">ใหญ่ (large)</option>
          </select>
          <button type="submit" className="auth-submit room-submit" disabled={loading}>
            {loading ? 'กำลังบันทึก...' : '+ เพิ่มห้อง'}
          </button>
        </div>
        {!editingRoom && error && <p className="auth-error">{error}</p>}
        {success && <p className="auth-success">{success}</p>}
      </form>

      {/* ===== ตารางรายชื่อห้อง ===== */}
      <table className="calendar-table">
        <thead>
          <tr>
            <th style={{ width: '60px' }}>ID</th>
            <th>ชื่อห้อง</th>
            <th style={{ width: '140px' }}>ขนาด</th>
            <th style={{ width: '160px' }}>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => (
            <tr key={room.id}>
              <td>{room.id}</td>
              <td style={{ textAlign: 'left' }}>{room.name}</td>
              <td>
                <span className={`day-chip chip-${room.type}`}>
                  {TYPE_LABELS[room.type] || room.type} ({room.type})
                </span>
              </td>
              <td>
                <button type="button" className="btn-plain" onClick={() => openEditModal(room)}>
                  แก้ไข
                </button>{' '}
                <button type="button" className="btn-danger" onClick={() => handleDelete(room)}>
                  ลบ
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {rooms.length === 0 && (
        <p className="calendar-empty">ยังไม่มีห้องในระบบ — เพิ่มห้องแรกได้จากฟอร์มด้านบน</p>
      )}

      {/* ===== popup แก้ไขห้อง — render เฉพาะตอน editingRoom มีค่า ===== */}
      {editingRoom && (
        // คลิกพื้นหลังมืด = ปิด popup (เช็คว่าคลิกที่ overlay จริงๆ ไม่ใช่ตัวกล่อง)
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingRoom(null);
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <h2>แก้ไขห้อง ID {editingRoom.id}</h2>
              <button type="button" onClick={() => setEditingRoom(null)} aria-label="ปิด">×</button>
            </div>

            <form className="auth-form" onSubmit={handleUpdate}>
              <div className="form-field">
                <label htmlFor="editName">ชื่อห้อง</label>
                <input
                  id="editName"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="editType">ขนาดห้อง</label>
                <select
                  id="editType"
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px', border: '1px solid #cfd4da', background: '#fff' }}
                >
                  <option value="small">เล็ก (small)</option>
                  <option value="medium">กลาง (medium)</option>
                  <option value="large">ใหญ่ (large)</option>
                </select>
              </div>

              {error && <p className="auth-error">{error}</p>}

              <div className="modal-actions">
                <button type="button" className="btn-plain" onClick={() => setEditingRoom(null)}>
                  ยกเลิก
                </button>
                <button type="submit" className="auth-submit room-submit" disabled={loading}>
                  {loading ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default RoomManagementPage;
