# EcoReward (ECO)

**AI-Powered Smart Waste Management & Circular Recycling Rewards Platform**

EcoReward connects citizens, EV collection fleets, municipal waste authorities, and administrators on a unified smart recycling grid. Citizens earn **EcoPoints** and redeem rewards or UPI payouts for household recyclables while municipalities gain real-time ward analytics, illegal dump reporting, and ESG traceability.

- **Live Web App:** [https://eco-liart-eta.vercel.app/](https://eco-liart-eta.vercel.app/)
- **Deployment Guide:** [DEPLOYMENT.md](./DEPLOYMENT.md)

---

## Multi-Role Portals

| Portal | Route | Capabilities |
| :--- | :--- | :--- |
| **Citizen** | `/dashboard` | Schedule doorstep pickups, AI waste scanning, EcoPoints wallet, UPI payout requests, EcoStore, leaderboard, community challenges, illegal dump reporting, ESG portal |
| **EV Driver** | `/driver` | Assigned pickup routes, QR verification & weighing, live GPS navigation, gate pass, battery telematics, shift & earnings tracking |
| **Municipality** | `/municipality/dashboard` | Ward-level solid waste command center, GIS waste heatmap, citizen grievance resolution, support hub |
| **Admin HQ** | `/admin` | Platform analytics, user & driver management, pickup oversight, coupon & reward configuration, system settings |

---

## Key Features

- **Doorstep EV Pickup Scheduling:** Schedule waste pickups with address management, slot selection, and real-time driver status updates over WebSockets (`Socket.IO`).
- **AI Waste Classification:** Optional Google Gemini integration to scan and categorize recyclables (`Plastic`, `Paper`, `Metal`, `Glass`, `Organic`, `E-Waste`).
- **EcoPoints Wallet & Rewards:** Atomic server-side point accounting, EcoStore item redemption, coupon generation, daily spin cooldowns, and pending-review UPI payout requests.
- **Live Tracking & GIS Mapping:** Interactive maps via Leaflet and optional Google Maps integration for pickup routing and municipal heatmaps.
- **PWA & Web Push Notifications:** Offline-ready Progressive Web App with service worker caching and scheduled Web Push reminders using VAPID keys.
- **Carbon & ESG Reporting:** Metrics, recycling journey traceability, and exportable carbon certificates derived directly from completed pickup records.

---

## Tech Stack

- **Frontend:** React 18, React Router 7, Vite 8, Tailwind CSS, Framer Motion, Axios, Socket.IO Client, Leaflet / React Google Maps, jsPDF, Vitest + Testing Library
- **Backend:** Node.js (ESM), Express, MongoDB & Mongoose, Socket.IO, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`, `web-push`, `multer`
- **Testing:** Node built-in test runner + `supertest` + `mongodb-memory-server` (backend), Vitest + jsdom (frontend)
- **Hosting:** Vercel (Frontend Vite build + Serverless `/api` handler) & MongoDB Atlas

---

## Repository Structure

```text
eco/
├── api/                  # Root Vercel serverless entry point
├── backend/              # Express API, Mongoose models, controllers, middleware & tests
│   ├── config/           # DB, CORS, JWT, env, and Socket.IO setup
│   ├── controllers/      # Route handlers for auth, user, driver, admin, municipality, store, support
│   ├── middleware/       # Auth, caching, compression, security sanitization, uploads
│   ├── models/           # Mongoose schemas and indexes
│   ├── routes/           # Express API routes
│   ├── services/         # AI, notifications, web push, and morning scheduler
│   ├── tests/            # Security and functional integration tests
│   └── utils/            # Database seed utility
├── frontend/             # React + Vite web application (PWA)
│   ├── api/              # Vercel frontend-mounted serverless wrapper
│   ├── public/           # Icons, manifest, service worker, robots.txt, sitemap.xml
│   ├── scripts/          # Vercel build API dependency prep script
│   └── src/              # Pages, components, context providers, utilities & Vitest suites
├── DEPLOYMENT.md         # Production deployment steps (Vercel / Render / MongoDB Atlas)
└── vercel.json           # Vercel rewrite rules for /api and SPA routing
```

---

## Security Architecture

- **Password Security:** Passwords hashed with `bcryptjs` (`select: false` on schema, stripped from JSON responses) and minimum 8-character enforcement.
- **Token Isolation:** Explicit `typ` claims separate `access` session tokens from short-lived single-use `reset` tokens.
- **Request Hardening:** `helmet` security headers, NoSQL operator sanitization (`$`, `.`), allow-listed CORS origins, and dedicated rate limits on `/api/` and auth routes.
- **Strict Production Defaults:** `JWT_SECRET` fails closed in production if missing, and seeded demo shortcuts stay disabled unless `ALLOW_DEMO_LOGINS=true` is explicitly configured.

---

## Local Development Setup

### 1. Prerequisites
- Node.js 18+ and npm
- MongoDB Atlas URI or local MongoDB instance

### 2. Configure Environment Variables
Copy the example templates and fill in your local values (never commit `.env` files):

- **Backend:** copy `backend/.env.example` to `backend/.env`
  - Required: `MONGODB_URI`, `JWT_SECRET`
  - Optional: `GEMINI_API_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL`, `CORS_ORIGINS`, `ALLOW_DEMO_LOGINS`
- **Frontend:** copy `frontend/.env.example` to `frontend/.env`
  - Optional: `VITE_API_BASE_URL`, `VITE_GOOGLE_MAPS_API_KEY`

### 3. Install Dependencies & Run

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (in a separate terminal)
cd frontend
npm install
npm run dev
```

*(Optional)* Seed sample collections into a fresh database:

```bash
npm --prefix backend run seed
```

---

## Testing & Verification

```bash
# Run backend security & functional test suites (26 tests)
npm --prefix backend test

# Run frontend unit & component tests (21 tests)
npm --prefix frontend test

# Run frontend production build
npm --prefix frontend run build
```
