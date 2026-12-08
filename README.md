# MediSlot — Clinic Appointment Booking System (ITUE301 Set B)

Full-stack MERN application built for the **ITUE301: Advanced Web Development Frameworks** Open-Book Practical Examination.

---

## Project Structure

```text
medislot/
├── backend/         # Express.js REST API, Mongoose models, JWT auth, node-cache, EventEmitter
├── frontend/        # React (Vite) SPA with Router, AuthContext, AppointmentCard, lazy DoctorPanel
├── .env.example     # Environment variable template (root + per-app)
└── README.md
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017`) or provide a MongoDB Atlas URI.
2. Copy `backend/.env.example` to `backend/.env` and set:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   ```
3. Seed sample doctors (including an unavailable doctor) and test accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded login credentials for quick testing:
   - **Patient:** `patient@medislot.com` / `Patient@123` (`role: patient`)
   - **Doctor:** `doctor@medislot.com` / `Doctor@123` (`role: doctor`)

### 2. Backend Start
The backend starts using `node server.js` or `npm start`:
```bash
cd backend
npm start
# or: node server.js
```
Server runs at `http://localhost:5000`.

### 3. Frontend Start
1. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000`).
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
Frontend runs at `http://localhost:5173`.

---

## API Overview (`/api/v1/`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`role` forced to `patient`, password hashed with bcrypt) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with consultation fees (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle doctor availability and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment, compute server-side fee, detect slot clashes, emit `appointment-booked` |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments sorted newest first |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if non-owner, `400` if not `booked`) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status strictly forward (`booked -> checked-in -> in-consultation -> completed`) |

### Richardson Maturity Model Assessment (Task 3)
This API reaches **Level 2 (HTTP Verbs & Status Codes)** of the Richardson Maturity Model: endpoints represent distinct domain resources (`/api/v1/doctors`, `/api/v1/appointments/:id/cancel`) rather than a single RPC tunnel, and operations use semantic HTTP methods (`GET`, `POST`, `PATCH`) paired with accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It stops short of Level 3 because responses do not embed hypermedia (HATEOAS) `_links` for state transitions.

---

## Task 2: Lazy Loading Bundle-Size Comparison

Measured with `npm run build` (`vite build`) before and after converting `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense>`:

| Build State | Main JS Bundle | Lazy `DoctorPanel` Chunk | Total JS Chunks |
| :--- | :--- | :--- | :--- |
| **Before** (static import) | `dist/assets/index-BFPnWupG.js` — **288.26 kB** (`89.37 kB` gzip) | None (bundled into main JS) | 1 |
| **After** (`React.lazy` + `Suspense`) | `dist/assets/index-CRuiNldX.js` — **282.56 kB** (`88.68 kB` gzip) | `dist/assets/DoctorPanel-CJwX1gIr.js` — **7.76 kB** (`2.66 kB` gzip) | 2 |

Patients visiting `/`, `/book`, or `/my-appointments` no longer download `DoctorPanel` upfront; `DoctorPanel-*.js` is fetched on demand only when `/doctor` is opened.

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

Measured across 3 uncached (`X-Cache: MISS`) and 3 cached (`X-Cache: HIT`) requests against local MongoDB:

| Request # | Cache `MISS` (ms) | Cache `HIT` (ms) |
| :--- | :--- | :--- |
| Run 1 | 5.20 ms | 1.22 ms |
| Run 2 | 2.66 ms | 0.97 ms |
| Run 3 | 2.13 ms | 0.84 ms |
| **Average** | **3.33 ms** | **1.01 ms** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` reduced average response time from **3.33 ms** to **1.01 ms** (~70% faster locally) by eliminating MongoDB network round-trips and query deserialization, with even greater savings under remote database latency or peak morning traffic.

---

## Task 5(d): Multi-Instance Scaling Analysis

Running 3 backend instances behind a load balancer breaks in-process state and naive check-then-act booking because the instances share neither RAM nor atomic request ordering: **`node-cache`** becomes inconsistent across nodes (invalidating `doctors:all` on Instance A leaves stale doctor availability on Instances B and C) and should be replaced with a shared external cache like **Redis**. Similarly, the in-process **`EventEmitter`** only notifies listeners on the emitting instance and loses pending reminders on a crash, so it should be replaced with a durable distributed message queue such as **BullMQ (Redis) or RabbitMQ**. Finally, two concurrent `POST /appointments` requests hitting different instances can both pass `findOne()` before either inserts, causing a double-booked slot; this must be prevented atomically at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`status: { $ne: 'cancelled' }`). Moving cache, queues, and concurrency locks out of Node memory into shared infrastructure achieves **stateless service design**, allowing any backend instance to serve any request safely.

---

## Submission Verification
- Verified full-stack booking, cancellation, doctor queue progression, `node-cache` `MISS`/`HIT` headers, `EventEmitter` non-blocking logs, and lazy-loaded `DoctorPanel` chunk (`npm run build` & `npm run preview`).

