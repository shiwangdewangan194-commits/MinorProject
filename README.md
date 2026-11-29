# Traffic Management System (TMS) v2.0

> **A high-reliability, full-stack municipal traffic enforcement console for vehicle registration, automated fine calculation, challan lifecycle management, tamper-evident audit logging, and executive analytics.**

---

## 📌 Executive Summary

The **Traffic Management System (TMS)** provides municipal police departments and traffic transport authorities with a fast, secure, and user-friendly digital console to conduct traffic law enforcement. Designed for non-technical field officers and administrative supervisors on laptops and mobile devices, it replaces paper citations with an automated, auditable, and atomic digital workflow.

### Key Highlights & Architecture
- **Zero-Python, Zero-ORM Standard:** Built with Node.js 20 LTS, Express 4, React 18, Vite 5, Tailwind CSS v3, and MySQL 8.0 using raw parameterized SQL with connection pooling.
- **Dynamic Statutory Fines Schedule:** Fine tariffs are server-enforced and backed by a dynamic `fines` database table with in-memory caching and live admin modification capabilities.
- **Soft-Delete Vehicle Archival:** Vehicles with existing violation histories are protected against deletion via compliant archival (`archived_at`), retaining records for legal audit.
- **Tamper-Evident Audit Trail:** Every critical action (record creation, archival, fine tariff updates, bulk settlements, password changes) writes immutable JSON audit rows to `audit_log`.
- **Bulk Settlement Engine:** Allows batch collection of up to 50 challans in one operation with independent settlement processing and detailed pass/fail reporting.
- **Race-Safe Concurrency:** Conditional SQL updates (`UPDATE challans SET status = 'paid' WHERE id = ? AND status = 'unpaid'`) prevent double collection by concurrent officers.
- **Self-Hosted Design System:** Self-hosted Inter font (`@fontsource/inter`), responsive light/dark themes, accessible WCAG AA contrast tokens, and printable citations.
- **Quick Command Palette (`Ctrl+K`):** Instant keyboard navigation to records, challans, and administrative screens.
- **Degraded Offline Resilience:** Gracefully operates with status alerts if MySQL is unreachable, without infinite spinners or unhandled crashes.

---

## 🏛️ Monorepo Directory Structure

```
tms/
├── server/                    # Node.js 20 + Express 4 REST API
│   ├── src/
│   │   ├── app.js            # Express app factory (testable, no hardcoded listen)
│   │   ├── server.js         # Starts HTTP server & handles graceful SIGINT/SIGTERM shutdown
│   │   ├── config/           # Validated env config, MySQL pool, fines registry & cache
│   │   ├── db/
│   │   │   ├── migrations/   # Numbered idempotent SQL migration files (001 - 005)
│   │   │   ├── schema.sql    # Complete master DDL schema
│   │   │   ├── seed.js       # Idempotent demo data (admins, officers, vehicles, violations, challans)
│   │   │   ├── migrate.js    # Idempotent migration runner tracking schema_migrations
│   │   │   └── check.js      # Diagnostic script printing table row counts
│   │   ├── middleware/       # Auth guard, CSRF guard, validator, rate-limiter, error handling
│   │   ├── routes/           # REST endpoints: auth, dashboard, vehicles, violations, challans, fines, audit, reports
│   │   ├── services/         # Business services (vehicle, violation, challan, stats, officer, fines, audit)
│   │   ├── utils/            # Plate normalizer, INR money formatter, challan number generator, redacted logger
│   │   └── tests/            # 18 Jest + Supertest suites (47 tests passing)
│   ├── .env.example
│   ├── eslint.config.js
│   ├── jest.config.js
│   └── package.json
├── client/                    # React 18 + Vite 5 + Tailwind CSS v3 Single Page App
│   ├── src/
│   │   ├── api/              # Axios instance with CSRF interceptor & resource modules
│   │   ├── auth/             # AuthContext, RequireAuth, RequireRole components
│   │   ├── components/       # UI components (Layout, Topbar, Sidebar, StatCard, DataTable, Drawer, Modal, etc.)
│   │   ├── components/charts/# Recharts components (RevenueBar, ViolationDonut, PaidPie, OfficerBar)
│   │   ├── pages/            # Login, Dashboard, Vehicles, VehicleDetail, Violations, Challans, Receipt, Reports, Officers, Fines, AuditLog, NotFound
│   │   ├── hooks/            # Custom hooks: useFetch, useDebounce, useCountUp
│   │   ├── utils/            # Shared plate normalizer mirror, INR money formatter, motion variants
│   │   ├── styles/           # Tailwind CSS directives, design tokens & @media print styles
│   │   └── tests/            # Vitest + React Testing Library smoke tests (7 tests passing)
│   ├── index.html
│   ├── vite.config.js        # Vite config with /api proxy, chunk splitting, and test pool
│   ├── tailwind.config.js    # Semantic color tokens and dark mode configuration
│   └── package.json
├── shared/                    # Cross-package shared assets
│   └── plate-vectors.json    # Shared test vectors verified identically on server & client
├── presentation/              # 8-slide Academic Presentation Deck
│   ├── build_deck.js         # PptxGenJS presentation generator
│   ├── render_slides.js      # Headless Chrome script generating PDF and high-res PNGs
│   ├── tms_presentation.pptx # PowerPoint presentation (16:9, Cambria/Calibri)
│   ├── tms_presentation.pdf  # PDF version of presentation
│   └── slide_1.png – slide_8.png # Rendered slide screenshots
├── package.json               # Root monorepo orchestration
├── .gitignore
├── .nvmrc                     # Pinned to Node.js 20
└── README.md                  # Comprehensive project documentation
```

---

## 💻 Tech Stack Specifications

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Node.js | 20 LTS | High-performance asynchronous runtime |
| **Backend Framework**| Express | 4.19 | REST API routing and middleware pipeline |
| **Database** | MySQL | 8.0 (InnoDB) | ACID relational storage with foreign keys and check constraints |
| **DB Driver** | `mysql2` | ^3.11.5 | Connection pool with parameterized queries and transaction helpers |
| **Sessions** | `express-session` | 1.18 | Secure HTTP-only session cookies with MySQL store |
| **Security** | `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Latest | Password hashing, security headers, rate limiting, and CSRF protection |
| **Validation** | `express-validator` | 7.0 | Strict input sanitation, phone regex, and plate normalization |
| **Frontend Framework**| React | 18.3 | Declarative UI rendering |
| **Build Tool** | Vite | 5.2 | Sub-second HMR dev server and optimized rollup production bundling |
| **Routing** | React Router | 6.30 | Single-page client routing with protected auth layouts |
| **Styling** | Tailwind CSS | 3.4 | Utility-first responsive styling with dark-mode tokens |
| **Typography** | `@fontsource/inter` | 5.3 | Self-hosted Inter font weights (400, 500, 600, 700) |
| **Animations** | Framer Motion | 11.2 | Hardware-accelerated transitions and drawer animations |
| **Data Viz** | Recharts | 2.12 | Accessible SVG charting with Rupee tooltips and table views |
| **Testing** | Jest + Supertest / Vitest | 29 / 1.6 | Backend API integration suites and frontend smoke tests |

---

## 📋 Prerequisites

1. **Node.js 20 LTS** (verify with `node -v`).
2. **npm 9+ or 10+** (included with Node.js).
3. **MySQL Server 8.0+** (running on port `3306`).
4. Modern web browser (Chrome, Firefox, Edge, Safari).

---

## 🚀 Exact Setup & Execution Commands

### Step 1: Install All Dependencies
From the monorepo root:
```bash
npm run install:all
```
*(Or install in packages individually: `cd server && npm install`, `cd ../client && npm install`, `cd ../presentation && npm install`)*

---

### Step 2: Configure Server Environment
Navigate to `server/` and create `.env` from `.env.example`:
```bash
cd server
copy .env.example .env     # Windows PowerShell / CMD
# or: cp .env.example .env  # Linux / macOS
```

Fill in your local MySQL credentials:
```ini
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
SESSION_SECRET=tms_super_secret_session_key_production_2026_xyz
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=tms
NODE_ENV=development
```

---

### Step 3: Run Database Migrations & Seed Demo Data
Execute the idempotent migration runner:
```bash
cd server
npm run migrate
```
*The runner applies `001_initial.sql` through `005_indexes.sql`, creates the `schema_migrations` audit table, and idempotently loads demo dataset.*

To verify table row counts:
```bash
npm run db:check
```

> **Degraded Mode Notice:** If MySQL is not running locally, the server safely boots in **Degraded Mode** (`{ status: "degraded", db: "down" }`). The frontend shows a persistent `DbStatusBanner` with diagnostic instructions, allowing UI review and testing without crashes.

---

### Step 4: Start Applications
From the root monorepo directory:
```bash
npm run dev
```
*Runs backend on `http://localhost:5000` and frontend on `http://localhost:5173` concurrently.*

Or run in separate terminal tabs:
```bash
# Terminal 1: Backend API
cd server && npm run dev

# Terminal 2: Frontend Client
cd client && npm run dev
```

Open your browser to: **`http://localhost:5173`**

---

## 🔐 Default Login Credentials

| Role | Username | Password | Full Name | Badge No | Zone | System Privileges |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Chief Controller Sharma | ADM-001 | Headquarters | Full access, Reports, Fines Schedule, Audit Log, Officer Management, Demo Reset |
| **Officer** | `officer_rajesh` | `officer123` | Rajesh Kumar | POL-101 | Central Traffic Zone | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_priya` | `officer123` | Priya Singh | POL-102 | Cyber Corridor Zone | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_amit` | `officer123` | Amit Verma | POL-103 | Airport Expressway | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |

---

## ⚖️ Business Rules & Integrity Guarantees

1. **Server-Owned Fine Tariffs:**
   Fine calculations are strictly performed on the backend via the `fines` schedule table. Client-supplied amounts are ignored.
   - Over Speeding: **₹1,500**
   - Signal Jump: **₹1,000**
   - Drunk Driving: **₹5,000**
   - No Helmet: **₹500**
   - No Seatbelt: **₹800**
   - Wrong Parking: **₹300**
2. **Standard Plate Normalization:**
   Plates are sanitized, uppercased, and normalized to `XX-00-XX-0000` (e.g., `ka 01 ab 1234` → `KA-01-AB-1234`). Both server and client mirror identical validation logic against shared test vectors.
3. **Owner Contact Validation:**
   Phone numbers must be exactly 10 digits starting with 6, 7, 8, or 9.
4. **Atomic Challan Generation:**
   Violations and challans are booked inside an atomic MySQL transaction (`withTransaction`). If challan insertion fails, the violation rolls back automatically.
5. **Race-Condition-Proof Payments:**
   Payments utilize conditional SQL updates:
   ```sql
   UPDATE challans SET status = 'paid', paid_at = NOW() WHERE id = ? AND status = 'unpaid';
   ```
   If two officers attempt payment on the same citation concurrently, exactly one succeeds and the other receives a `409 Conflict`.
6. **Vehicle Soft-Delete Archival:**
   Vehicles with logged violations cannot be deleted for legal audit retention. Clicking delete triggers an archive action (`archived_at`), hiding the vehicle from default searches while preserving historical audit trails.
7. **Redacted Logging:**
   The server logger automatically sanitizes sensitive fields (`password`, `currentPassword`, `newPassword`, session IDs, tokens) and prevents logging full request bodies.
8. **Sanitized CSV Exports:**
   CSV reports include a UTF-8 BOM (`\uFEFF`) and sanitize potential spreadsheet formula injection characters (`=`, `+`, `-`, `@`).

---

## 📡 REST API Reference

All endpoints are prefixed with `/api`. Protected endpoints require an active session cookie.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | System status (`ok` or `degraded`), database connectivity |
| `GET` | `/api/auth/me` | Public | Returns active user and sets CSRF token cookie |
| `POST` | `/api/auth/login` | Public | Authenticates credentials with role verification |
| `POST` | `/api/auth/logout` | Authenticated | Clears session cookie and invalidates session |
| `POST` | `/api/auth/change-password` | Authenticated | Updates password (min 8 chars) and clears active sessions |
| `GET` | `/api/dashboard/stats` | Authenticated | Summary counts: vehicles, violations, paid/unpaid challans, revenue |
| `GET` | `/api/vehicles` | Authenticated | List vehicles with search, pagination, and `includeArchived` toggle |
| `GET` | `/api/vehicles/:id` | Authenticated | Vehicle profile with detailed metrics |
| `GET` | `/api/vehicles/:id/history` | Authenticated | Vehicle citation history (violations, challans, totals) |
| `POST` | `/api/vehicles` | Authenticated | Register new vehicle with normalized plate |
| `PUT` | `/api/vehicles/:id` | Authenticated | Update vehicle profile (plate immutable if violations exist) |
| `POST` | `/api/vehicles/:id/archive` | Authenticated | Soft-delete / archive vehicle |
| `POST` | `/api/vehicles/:id/restore` | Authenticated | Restore archived vehicle |
| `DELETE` | `/api/vehicles/:id` | Authenticated | Permanently delete vehicle (blocked if violations exist) |
| `GET` | `/api/violations` | Authenticated | Filtered violations feed (pagination, type, officer, date range) |
| `POST` | `/api/violations` | Authenticated | Book violation and generate challan atomically |
| `GET` | `/api/challans` | Authenticated | Filter challans by status (`paid`, `unpaid`, `overdue`), search, date |
| `GET` | `/api/challans/:id` | Authenticated | Challan details for citation receipt |
| `POST` | `/api/challans/:id/pay` | Authenticated | Settle challan with race-condition prevention |
| `POST` | `/api/challans/bulk-pay` | Authenticated | Bulk settle up to 50 challans with pass/fail breakdown |
| `GET` | `/api/notifications` | Authenticated | Unsettled overdue counts (>30 days) and today violations |
| `GET` | `/api/reports/summary` | **Admin Only** | Date-range filtered revenue, donut, pie, and officer metrics |
| `GET` | `/api/reports/export.csv` | **Admin Only** | Download sanitized CSV summary or challans export |
| `GET` | `/api/officers` | **Admin Only** | List officers, badge numbers, patrol zones, and metrics |
| `POST` | `/api/officers` | **Admin Only** | Create field officer account |
| `PUT` | `/api/officers/:id/zone` | **Admin Only** | Update officer patrol zone inline |
| `DELETE` | `/api/officers/:id` | **Admin Only** | Delete officer (blocked if citations logged) |
| `GET` | `/api/fines` | **Admin Only** | List statutory fines schedule |
| `PUT` | `/api/fines/:type` | **Admin Only** | Update fine amount (₹1 – ₹1,00,000) or toggle active status |
| `GET` | `/api/audit` | **Admin Only** | Search and filter immutable system audit log |
| `POST` | `/api/admin/reset` | **Admin Only** | Reset database back to default demonstration dataset |

---

## 🧪 Testing & Verification Results

### Backend Test Suite (Jest + Supertest)
```bash
cd server && npm test
```
- **Test Suites:** 18 passed, 18 total
- **Tests:** 47 passed, 47 total
- **Coverage:** Authentication, Role Authorization, Dynamic Fines, Vehicle Archival, Audit Logs, Concurrency & Race-Conditions, CSV Injection Defense, COALESCE Defaults, Redacted Logger, and Shared Plate Vectors.

### Backend Linting
```bash
cd server && npm run lint
```
- **Result:** 0 errors, 0 warnings

### Frontend Smoke Tests (Vitest)
```bash
cd client && npm test
```
- **Test Files:** 1 passed, 1 total
- **Tests:** 7 passed, 7 total
- **Coverage:** Shared plate vectors, Indian currency formatting (`₹9,000` and `₹1,00,000`), role tab switching, FinePreview calculation, DataTable empty/error states, and Pagination controls.

### Frontend Linting & Production Build
```bash
cd client && npm run lint
cd client && npm run build
```
- **Lint Result:** 0 errors, 0 warnings
- **Build Result:** Production bundle built cleanly with manual chunk splitting (`vendor`, `charts`, `motion`, `index`).

---

## 📊 Presentation Deck & Visual Assets

The project includes an 8-slide presentation deck:
- **PowerPoint Presentation:** [`presentation/tms_presentation.pptx`](file:///C:/Users/dewan/.gemini/antigravity/scratch/tms/presentation/tms_presentation.pptx)
- **Printable PDF:** [`presentation/tms_presentation.pdf`](file:///C:/Users/dewan/.gemini/antigravity/scratch/tms/presentation/tms_presentation.pdf)
- **High-Resolution Slide Images:** `presentation/slide_1.png` through `presentation/slide_8.png`

### Slide Directory:
1. **Title & Governance:** Project identity, academic affiliation, student group details.
2. **The Problem & Municipal Challenge:** Paper-based enforcement leakage vs. digital governance.
3. **Full-Stack Architecture & Data Flow:** Component relationships from client to transactional MySQL.
4. **Key Features & Role-Based Access:** Field Officer vs. Supervisor Admin functional matrix and demo credentials.
5. **Database Design & ER Model:** Relational schema, integrity constraints, and foreign key cascades.
6. **Technical Highlights & Concurrency:** Atomic transactions, dynamic fines, and race-safe updates.
7. **Verification & Quality Standards:** 100% test pass rate, 0 lint warnings, accessible UI/UX.
8. **Academic Leadership & References:** Mentorship, project team, and engineering standards.

To rebuild the presentation:
```bash
cd presentation
node build_deck.js
node render_slides.js
```

---

## ❓ Troubleshooting FAQ

| Problem | Root Cause | Solution |
| :--- | :--- | :--- |
| **`Database is offline` yellow banner appears** | MySQL is not running or credentials in `server/.env` are incorrect | Verify MySQL is active on port 3306. Check `DB_USER` and `DB_PASSWORD` in `server/.env`. Run `npm run migrate` in `server/`. |
| **Port 5000 or 5173 is already in use** | Another local process is occupying that port | On Windows: `netstat -ano \| findstr :5000`, then `taskkill /PID <PID> /F`. Or change `PORT` in `server/.env`. |
| **403 Forbidden on Login** | Attempted to sign in on the wrong role tab | Switch to the matching role tab (**Field Officer** vs **Supervisor Admin**) for your credentials. |
| **409 Conflict on Vehicle Deletion** | The vehicle has existing citations on record | The system prevents deletion to preserve audit history. The UI offers to archive the vehicle instead. |
| **Double Payment Conflict (409)** | Challan was already settled by another officer | Refresh the Challans table to see the updated payment timestamp and receipt. |

---

## 🎓 Academic Leadership & Credits

- **Institution:** Shri Shankaracharya Technical Campus, Bhilai (C.G.)
- **Affiliated University:** Chhattisgarh Swami Vivekanand Technical University (CSVTU)
- **Department:** Department of Computer Science & Engineering
- **Head of Department:** Dr. Samta Gajbhiye
- **Project Guide:** Mrs. Monika Vishwakarma

### Project Investigators
- **Shiwang Dewangan** (Roll No: 242505070038)
- **Tanishq Kaur** (Roll No: 242505070042)
- **Prithak Khobragade** (Roll No: 242505070033)
