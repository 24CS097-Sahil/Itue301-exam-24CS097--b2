# SwiftParcel — Courier Booking & Tracking System

**ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (Set A)**

SwiftParcel is a full-stack courier booking and parcel tracking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)** featuring JWT authentication, role-based access control, `node-cache` response caching, and asynchronous event-driven notifications via Node.js `EventEmitter`.

---

## Project Structure

```text
/
├── backend/
│   ├── config/db.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/cache.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## Setup & Run Instructions

### 1. MongoDB Setup & Seeding

1. Ensure MongoDB is running locally on port `27017` (or provide an Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_jwt_secret_here
   ```
3. Install backend dependencies and seed 4 hubs (1 inactive) + demo customer and agent accounts:
   ```bash
   cd backend
   npm install
   node seed.js
   ```
   - Demo Customer: `customer@swiftparcel.in` / `customer123` (`role: "customer"`)
   - Demo Agent: `agent@swiftparcel.in` / `agent123` (`role: "agent"`)

### 2. Backend Run Instructions

Start the Express API server using `node server.js` or `npm start`:

```bash
cd backend
npm start
# or: node server.js
```

The API runs on `http://localhost:5000` with base prefix `/api/v1`.

### 3. Frontend Run Instructions

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start Vite dev server (or build production bundle):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open the URL shown by Vite (default `http://localhost:5173`).

---

## Task 2: Lazy Loading Bundle-Size Evidence (`React.lazy` + `Suspense`)

`AgentPanel` was initially imported statically and then converted to `React.lazy(() => import('./pages/AgentPanel'))` wrapped in `<Suspense>`. Running `npm run build` produced:

| Build Configuration | Main JS Bundle (`index-*.js`) | Main Bundle Gzip | Separate `AgentPanel` Chunk |
| --- | --- | --- | --- |
| Before Lazy Loading | `239.10 kB` (`index-DXWD2Mk3.js`) | `80.18 kB` | None (bundled in main JS) |
| After Lazy Loading | `237.55 kB` (`index-DkoxxqIb.js`) | `80.14 kB` | `2.99 kB` (`AgentPanel-o-QxX2de.js`, gzip `1.27 kB`) |

---

## Task 3: Richardson Maturity Model Level

This API reaches **Level 2 (HTTP Verbs & Status Codes)** of the Richardson Maturity Model.
It exposes distinct resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`) paired with appropriate HTTP methods (`GET`, `POST`, `PATCH`) and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), without implementing Level 3 HATEOAS hypermedia links.

---

## Task 5(b): In-Memory Cache Response-Time Evidence (`GET /api/v1/hubs`)

Measured client-side end-to-end timings (with server-side handler timings in parentheses) across 3 cache `MISS` requests (after `PATCH /api/v1/hubs/:id` invalidation) and 3 subsequent cache `HIT` requests:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| Run 1 | 5.31 ms (4.02 ms) | 2.52 ms (0.83 ms) |
| Run 2 | 3.14 ms (2.14 ms) | 1.18 ms (0.44 ms) |
| Run 3 | 3.55 ms (2.61 ms) | 0.89 ms (0.32 ms) |
| **Average** | **4.00 ms (2.92 ms)** | **1.53 ms (0.53 ms)** |

Serving `GET /api/v1/hubs` from `node-cache` eliminated the MongoDB round-trip and cut average end-to-end latency by ~62% (and server handler time by ~82%) while maintaining fresh reads via invalidation on `PATCH /api/v1/hubs/:id`.

---

## Task 5(d): Horizontal Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 backend instances with per-process `node-cache` causes cache inconsistency because `PATCH /api/v1/hubs/:id` only deletes the cache entry on the single instance that handled the write, leaving the other two instances serving stale hub availability for up to 60 seconds. Likewise, an in-process `EventEmitter` isolates `parcel-booked` notifications to the originating process, meaning any crash or scale-in drops pending 2-second tasks and prevents separate worker instances from consuming events. To keep the API tier **stateless** behind a load balancer, replace `node-cache` with a shared external **Redis** cache so all instances read and invalidate one central key, and replace the in-process `EventEmitter` with a durable distributed message queue/broker (**BullMQ on Redis** or **RabbitMQ/Kafka**) processed by dedicated background workers.
