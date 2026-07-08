# ระบบจองห้องประชุม (Meeting Room Booking System)

เว็บแอปจองห้องประชุมของภาควิชา — มีผู้ใช้ 2 สิทธิ์ (normal_user / admin_user)
รองรับการจองห้องแบบกันเวลาทับซ้อน, ปฏิทินการจอง, สถานะห้องแบบ real-time และการจัดการห้องโดย admin

## Tech Stack

| ส่วน | เทคโนโลยี |
|---|---|
| Frontend | React (Vite), React Router, Axios — JavaScript ล้วน (ไม่ใช้ TypeScript) |
| Backend | Go + Gin framework, GORM (ORM) |
| Database | SQLite (ออกแบบให้ย้ายไป PostgreSQL ได้โดยแก้จุดเดียวใน `backend/database/database.go`) |
| Auth | JWT token-based + role middleware (normal_user / admin_user) |

## วิธีรันโปรเจกต์

ต้องมี: [Go 1.22+](https://go.dev/dl/) และ [Node.js 18+](https://nodejs.org/)

### 1. รัน Backend

```bash
cd backend
cp .env.example .env    # Windows: copy .env.example .env
go mod tidy             # ดาวน์โหลด dependencies (ครั้งแรกครั้งเดียว)
go run .
```

Server จะรันที่ `http://localhost:8080` และสร้างไฟล์ `booking.db` (SQLite) ให้อัตโนมัติ

### 2. รัน Frontend (เปิด terminal อีกอัน)

```bash
cd frontend
cp .env.example .env    # Windows: copy .env.example .env
npm install             # ครั้งแรกครั้งเดียว
npm run dev
```

เปิดเบราว์เซอร์ที่ URL ที่ Vite แสดง (ปกติ `http://localhost:5173`)

> หมายเหตุ: ผู้ใช้ที่สมัครผ่านหน้าเว็บจะได้ role `normal_user` เสมอ
> ถ้าต้องการ admin ให้แก้ role ในตาราง `users` เป็น `admin_user` โดยตรง
> (หรือเขียน seed script ในขั้นถัดไป)

## Environment Variables

### backend/.env

| ตัวแปร | ความหมาย | ค่าตัวอย่าง |
|---|---|---|
| `PORT` | พอร์ตของ backend server | `8080` |
| `DB_PATH` | ที่อยู่ไฟล์ SQLite | `booking.db` |
| `JWT_SECRET` | secret สำหรับเซ็น JWT (production ต้องเปลี่ยน) | `long-random-string` |

### frontend/.env

| ตัวแปร | ความหมาย | ค่าตัวอย่าง |
|---|---|---|
| `VITE_API_BASE_URL` | URL ของ backend API | `http://localhost:8080/api` |

## โครงสร้างโปรเจกต์

```
.
├── backend/                  # Go API server (แยกเป็น layer ชัดเจน)
│   ├── main.go               # จุดเริ่มต้น: โหลด config → ต่อ DB → start server
│   ├── config/               # โหลดค่า .env มารวมไว้ที่เดียว
│   ├── models/               # GORM schema: User, Room, Booking (+ relations)
│   ├── database/             # เชื่อมต่อ SQLite + auto-migrate (จุดเดียวที่ต้องแก้ถ้าย้ายไป PostgreSQL)
│   ├── repository/           # Data access layer — DB query ทั้งหมดอยู่ที่นี่เท่านั้น
│   ├── handlers/             # HTTP layer — รับ request, validate, เรียก repository, ตอบ JSON
│   ├── middleware/           # AuthRequired (ตรวจ JWT) + AdminOnly (ตรวจ role)
│   └── routes/               # ผูก URL ↔ handler ↔ middleware (ดูสิทธิ์ทุก endpoint ได้ที่นี่)
│
└── frontend/                 # React app (Vite)
    └── src/
        ├── api/              # ฟังก์ชันเรียก backend ทั้งหมด (axios) — หน้า page ห้ามเรียก axios ตรงๆ
        ├── context/          # AuthContext: เก็บ token + user + role แชร์ทั้งแอป
        ├── components/       # ProtectedRoute (ยามเช็คสิทธิ์ก่อนเข้าหน้า), Navbar
        └── pages/            # หน้าแต่ละหน้า: Login, Register, Calendar, Status, MyBookings, RoomManagement
```

หลักการสำคัญ: **handler ห้าม query DB ตรงๆ** (ต้องผ่าน repository) และ **page ห้ามเรียก axios ตรงๆ** (ต้องผ่าน `src/api/`)

## API Endpoints

| Method | Path | สิทธิ์ | หน้าที่ |
|---|---|---|---|
| POST | `/api/auth/register` | public | สมัครสมาชิก (ได้ role normal_user) |
| POST | `/api/auth/login` | public | เข้าสู่ระบบ รับ JWT token |
| GET | `/api/rooms` | login | รายชื่อห้องทั้งหมด |
| GET | `/api/rooms/status` | login | สถานะห้องปัจจุบัน (ว่าง/ไม่ว่าง) สำหรับ dashboard |
| POST | `/api/rooms` | admin | เพิ่มห้อง |
| PUT | `/api/rooms/:id` | admin | แก้ไขห้อง |
| DELETE | `/api/rooms/:id` | admin | ลบห้อง |
| GET | `/api/bookings` | login | การจองทั้งหมด (`?mine=true` เฉพาะของฉัน, `?from=&to=` กรองช่วงเวลา) |
| POST | `/api/bookings` | login | จองห้อง — backend เช็คเวลาทับซ้อนให้ (ตอบ 409 ถ้าทับ) |
| DELETE | `/api/bookings/:id` | login | ยกเลิกการจอง (เจ้าของหรือ admin เท่านั้น) |

## สิ่งที่ยังเป็น TODO (ขั้นถัดไป)

- ห่อการเช็คเวลาทับซ้อน + insert booking ใน transaction เดียวกัน (กัน race condition) — ดู comment ใน `backend/handlers/booking_handler.go`
- หน้า Calendar: ตาราง ห้อง x เวลา พร้อมมุมมอง วัน/สัปดาห์/เดือน
- Business rule ตอนลบห้องที่มี booking ค้างอยู่
- Unit tests, CSS/styling, seed script สำหรับสร้าง admin คนแรก
