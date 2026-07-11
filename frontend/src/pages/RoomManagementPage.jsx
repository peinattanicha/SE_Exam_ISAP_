// RoomManagementPage.jsx — หน้าจัดการห้องประชุม (admin เท่านั้น)
// ถูกกั้น 2 ชั้น: ProtectedRoute requiredRole ใน App.jsx + AdminOnly middleware ที่ backend
// ความสามารถ: เพิ่มห้อง (ชื่อ + ขนาด เล็ก/กลาง/ใหญ่), แก้ไขห้องเดิม, ลบห้อง
// ฟอร์มเดียวใช้ทั้ง "เพิ่ม" และ "แก้ไข" — ดูที่ editingId: null = โหมดเพิ่ม, มีค่า = โหมดแก้ไข
import { useEffect, useState } from 'react';
import { getRooms, createRoom, updateRoom, deleteRoom } from '../api/roomApi';

// ป้ายชื่อขนาดห้องภาษาไทย ใช้แสดงในตาราง
const TYPE_LABELS = { small: 'เล็ก', medium: 'กลาง', large: 'ใหญ่' };

function RoomManagementPage() {
  const [rooms, setRooms] = useState([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('small');
  const [editingId, setEditingId] = useState(null); // id ห้องที่กำลังแก้ไข (null = กำลังเพิ่มใหม่)
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function loadRooms() {
    getRooms().then(setRooms).catch(console.error);
  }

  useEffect(() => {
    loadRooms();
  }, []);

  // ล้างฟอร์มกลับสู่โหมด "เพิ่มห้องใหม่"
  function resetForm() {
    setEditingId(null);
    setName('');
    setType('small');
  }

  // กดปุ่ม "แก้ไข" ที่แถวไหน → เอาข้อมูลห้องนั้นมาใส่ฟอร์ม แล้วสลับเป็นโหมดแก้ไข
  function startEdit(room) {
    setEditingId(room.id);
    setName(room.name);
    setType(room.type);
    setError('');
    setSuccess('');
  }

  // submit ฟอร์ม — โหมดเพิ่มเรียก createRoom / โหมดแก้ไขเรียก updateRoom
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (editingId) {
        await updateRoom(editingId, name, type);
        setSuccess(`แก้ไขห้อง "${name}" สำเร็จ`);
      } else {
        await createRoom(name, type);
        setSuccess(`เพิ่มห้อง "${name}" สำเร็จ`);
      }
      resetForm();
      loadRooms();
    } catch (err) {
      // เคสหลัก: 409 ชื่อห้องซ้ำ / 403 ไม่ใช่ admin
      setError(err.response?.data?.error || 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(room) {
    if (!window.confirm(`ยืนยันลบห้อง "${room.name}"? การจองของห้องนี้จะไม่แสดงในปฏิทินอีก`)) return;
    setError('');
    setSuccess('');
    try {
      await deleteRoom(room.id);
      setSuccess(`ลบห้อง "${room.name}" แล้ว`);
      // ถ้ากำลังแก้ไขห้องที่เพิ่งถูกลบ ให้ล้างฟอร์มด้วย
      if (editingId === room.id) resetForm();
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

      {/* ===== ฟอร์ม เพิ่ม/แก้ไข ห้อง ===== */}
      <form className="room-form" onSubmit={handleSubmit}>
        <strong>{editingId ? `แก้ไขห้อง #${editingId}` : 'เพิ่มห้องประชุมใหม่'}</strong>

        <div className="room-form-fields">
          <input
            type="text"
            placeholder="ชื่อห้อง เช่น ห้องประชุม A"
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
            {loading ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : '+ เพิ่มห้อง'}
          </button>
          {/* ปุ่มยกเลิกโผล่เฉพาะโหมดแก้ไข */}
          {editingId && (
            <button type="button" className="btn-plain" onClick={resetForm}>
              ยกเลิก
            </button>
          )}
        </div>

        {error && <p className="auth-error">{error}</p>}
        {success && <p className="auth-success">{success}</p>}
      </form>

      {/* ===== ตารางรายชื่อห้องทั้งหมด ===== */}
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
                {/* ป้ายสีเดียวกับปฏิทิน: เขียว/เหลือง/ฟ้า ตามขนาด */}
                <span className={`day-chip chip-${room.type}`}>
                  {TYPE_LABELS[room.type] || room.type} ({room.type})
                </span>
              </td>
              <td>
                <button type="button" className="btn-plain" onClick={() => startEdit(room)}>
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

      {rooms.length === 0 && <p className="calendar-empty">ยังไม่มีห้องในระบบ — เพิ่มห้องแรกได้จากฟอร์มด้านบน</p>}
    </main>
  );
}

export default RoomManagementPage;
