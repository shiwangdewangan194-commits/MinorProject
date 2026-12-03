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
│   │   │   ├── migrations/   # Numbered idempotent SQL migration files (001 - 008)
│   │   │   ├── schema.sql    # Complete master DDL schema
│   │   │   ├── seed.js       # Idempotent demo data (admins, officers, vehicles, violations, challans)
│   │   │   ├── migrate.js    # Idempotent migration runner tracking schema_migrations
│   │   │   └── check.js      # Diagnostic script printing table row counts
│   │   ├── middleware/       # Auth guard, CSRF guard, validator, rate-limiter, 404, error handling
│   │   ├── repositories/     # Raw parameterized SQL data-access layer (mysql2/promise)
│   │   ├── routes/           # Thin REST endpoints forwarding validated payloads to services
│   │   ├── services/         # Business logic, transactions, AppError throws, audit logging
│   │   ├── validators/       # Modular express-validator rules, ID param & common field checks
│   │   ├── utils/            # AppError, pagination helper, plate normalizer, money, redacted logger
│   │   └── tests/            # 23 Jest + Supertest suites (101 tests, >=90% services & middleware lines)
│   ├── scripts/              # AI smoke evaluation & benchmark-queries.js EXPLAIN harness
│   ├── .env.example
│   ├── eslint.config.js
│   ├── jest.config.js
│   └── package.json
├── client/                    # React 18 + Vite 5 + Tailwind CSS v3 Single Page App
│   ├── src/
│   │   ├── api/              # Axios instance with CSRF interceptor, AbortSignal forwarding, ApiError
│   │   ├── auth/             # AuthContext (single-flight CSRF sync), RequireAuth, RequireRole
│   │   ├── components/       # UI components, page sub-components, ErrorState, FormField, DataTable
│   │   ├── components/charts/# Recharts components (RevenueBar, ViolationDonut, PaidPie, OfficerBar)
│   │   ├── pages/            # Login, Dashboard, Vehicles, VehicleDetail, Violations, Challans, Receipt, Reports, Officers, Fines, AuditLog, AiInsights, NotFound
│   │   ├── hooks/            # Custom hooks: useFetch (AbortController), useDebounce, useCountUp, useViolationAi
│   │   ├── utils/            # Shared plate normalizer mirror, INR money formatter, motion variants
│   │   ├── styles/           # Tailwind CSS directives, design tokens & @media print styles
│   │   └── tests/            # Vitest + RTL suites (19 tests + axe-core a11y + bug regressions)
│   ├── eslint.config.js      # Flat ESLint with react-hooks + jsx-a11y recommended rules
│   ├── index.html
│   ├── vite.config.js        # Vite config with /api proxy, chunk splitting, and test pool
│   ├── tailwind.config.js    # Semantic color tokens and dark mode configuration
│   └── package.json
├── e2e/                       # Playwright E2E specs (AI flow + production CSP & responsive checks)
├── docs/                      # AUDIT.md, ARCHITECTURE.md, CHANGELOG.md, screenshots/, PDF report
├── shared/                    # Cross-package shared assets
│   └── plate-vectors.json    # Single source of truth for plate normalization vectors
├── presentation/              # 8-slide Academic Presentation Deck
│   ├── build_deck.js         # PptxGenJS presentation generator
│   ├── render_slides.js      # Headless Chrome script generating PDF and high-res PNGs
│   ├── tms_presentation.pptx # PowerPoint presentation (16:9, Cambria/Calibri)
│   ├── tms_presentation.pdf  # PDF version of presentation
│   └── slide_1.png – slide_8.png # Rendered slide screenshots
├── .prettierrc               # Shared Prettier code style configuration
├── playwright.config.js       # Playwright runner booting server in NODE_ENV=production
├── package.json               # Root monorepo scripts (lint, format:check, test, build, check)
├── .gitignore
├── .nvmrc                     # Pinned to Node.js 20
└── README.md                  # Comprehensive project documentation
```

---

## 💻 Tech Stack Specifications

| Layer                  | Technology                                         | Version      | Purpose                                                                |
| :--------------------- | :------------------------------------------------- | :----------- | :--------------------------------------------------------------------- |
| **Backend Runtime**    | Node.js                                            | 20 LTS       | High-performance asynchronous runtime                                  |
| **Backend Framework**  | Express                                            | 4.19         | REST API routing and middleware pipeline                               |
| **Database**           | MySQL                                              | 8.0 (InnoDB) | ACID relational storage with foreign keys and check constraints        |
| **DB Driver**          | `mysql2`                                           | ^3.11.5      | Connection pool with parameterized queries and transaction helpers     |
| **Sessions**           | `express-session`                                  | 1.18         | Secure HTTP-only session cookies with MySQL store                      |
| **Security**           | `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Latest       | Password hashing, security headers, rate limiting, and CSRF protection |
| **Validation**         | `express-validator`                                | 7.0          | Strict input sanitation, phone regex, and plate normalization          |
| **Frontend Framework** | React                                              | 18.3         | Declarative UI rendering                                               |
| **Build Tool**         | Vite                                               | 5.2          | Sub-second HMR dev server and optimized rollup production bundling     |
| **Routing**            | React Router                                       | 6.30         | Single-page client routing with protected auth layouts                 |
| **Styling**            | Tailwind CSS                                       | 3.4          | Utility-first responsive styling with dark-mode tokens                 |
| **Typography**         | `@fontsource/inter`                                | 5.3          | Self-hosted Inter font weights (400, 500, 600, 700)                    |
| **Animations**         | Framer Motion                                      | 11.2         | Hardware-accelerated transitions and drawer animations                 |
| **Data Viz**           | Recharts                                           | 2.12         | Accessible SVG charting with Rupee tooltips and table views            |
| **Testing**            | Jest + Supertest / Vitest                          | 29 / 1.6     | Backend API integration suites and frontend smoke tests                |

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

_(Or install in packages individually: `cd server && npm install`, `cd ../client && npm install`, `cd ../presentation && npm install`)_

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
SESSION_SECRET=change-this-to-a-long-random-secret-string-123456789
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=minorproject
NODE_ENV=development
BCRYPT_ROUNDS=12
# COOKIE_SECURE=false   # Set only for local plain-HTTP production previews
```

---

### Step 3: Run Database Migrations & Seed Demo Data

Execute the idempotent migration runner:

```bash
cd server
npm run migrate
```

_The runner applies `001_initial.sql` through `008_perf_indexes.sql`, creates the `schema_migrations` audit table, adds covering performance indexes, and idempotently loads the demo dataset._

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

_Runs backend on `http://localhost:5000` and frontend on `http://localhost:5173` concurrently._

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

| Role        | Username         | Password     | Full Name               | Badge No | Zone         | System Privileges                                                                |
| :---------- | :--------------- | :----------- | :---------------------- | :------- | :----------- | :------------------------------------------------------------------------------- |
| **Admin**   | `admin`          | `admin123`   | Chief Controller Sharma | ADM-001  | Headquarters | Full access, Reports, Fines Schedule, Audit Log, Officer Management, Demo Reset  |
| **Officer** | `officer_rajesh` | `officer123` | Rajesh Kumar            | OFF-101  | North Zone   | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_priya`  | `officer123` | Priya Singh             | OFF-102  | South Zone   | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_amit`   | `officer123` | Amit Verma              | OFF-103  | Central Zone | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_neha`   | `officer123` | Neha Gupta              | OFF-104  | East Zone    | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |
| **Officer** | `officer_vikram` | `officer123` | Vikram Deshmukh         | OFF-105  | West Zone    | Vehicle Registry, Book Violations, Single/Bulk Challan Settlement, Receipt Print |

---

## ⚖️ Business Rules & Integrity Guarantees

1. **Server-Owned Fine Tariffs (6 Statutory Categories):**
   Fine calculations are strictly performed on the backend via the `fines` schedule table. Client-supplied amounts are ignored.
   - Over Speeding: **₹1,500**
   - Signal Jump: **₹1,000**
   - Drunk Driving: **₹5,000**
   - No Seatbelt: **₹800**
   - No Helmet: **₹500**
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

| Method   | Endpoint                    | Access         | Description                                                           |
| :------- | :-------------------------- | :------------- | :-------------------------------------------------------------------- |
| `GET`    | `/api/health`               | Public         | System status (`ok` or `degraded`), database connectivity             |
| `GET`    | `/api/auth/me`              | Public         | Returns active user and sets CSRF token cookie                        |
| `POST`   | `/api/auth/login`           | Public         | Authenticates credentials with role verification                      |
| `POST`   | `/api/auth/logout`          | Authenticated  | Clears session cookie and invalidates session                         |
| `POST`   | `/api/auth/change-password` | Authenticated  | Updates password (min 8 chars) and clears active sessions             |
| `GET`    | `/api/dashboard/stats`      | Authenticated  | Summary counts: vehicles, violations, paid/unpaid challans, revenue   |
| `GET`    | `/api/vehicles`             | Authenticated  | List vehicles with search, pagination, and `includeArchived` toggle   |
| `GET`    | `/api/vehicles/:id`         | Authenticated  | Vehicle profile with detailed metrics                                 |
| `GET`    | `/api/vehicles/:id/history` | Authenticated  | Vehicle citation history (violations, challans, totals)               |
| `POST`   | `/api/vehicles`             | Authenticated  | Register new vehicle with normalized plate                            |
| `PUT`    | `/api/vehicles/:id`         | Authenticated  | Update vehicle profile (plate immutable if violations exist)          |
| `POST`   | `/api/vehicles/:id/archive` | Authenticated  | Soft-delete / archive vehicle                                         |
| `POST`   | `/api/vehicles/:id/restore` | Authenticated  | Restore archived vehicle                                              |
| `DELETE` | `/api/vehicles/:id`         | Authenticated  | Permanently delete vehicle (blocked if violations exist)              |
| `GET`    | `/api/violations`           | Authenticated  | Filtered violations feed (pagination, type, officer, date range)      |
| `POST`   | `/api/violations`           | Authenticated  | Book violation and generate challan atomically                        |
| `GET`    | `/api/challans`             | Authenticated  | Filter challans by status (`paid`, `unpaid`, `overdue`), search, date |
| `GET`    | `/api/challans/:id`         | Authenticated  | Challan details for citation receipt                                  |
| `POST`   | `/api/challans/:id/pay`     | Authenticated  | Settle challan with race-condition prevention                         |
| `POST`   | `/api/challans/bulk-pay`    | Authenticated  | Bulk settle up to 50 challans with pass/fail breakdown                |
| `GET`    | `/api/notifications`        | Authenticated  | Unsettled overdue counts (>30 days) and today violations              |
| `GET`    | `/api/reports/summary`      | **Admin Only** | Date-range filtered revenue, donut, pie, and officer metrics          |
| `GET`    | `/api/reports/export.csv`   | **Admin Only** | Download sanitized CSV summary or challans export                     |
| `GET`    | `/api/officers`             | **Admin Only** | List officers, badge numbers, patrol zones, and metrics               |
| `POST`   | `/api/officers`             | **Admin Only** | Create field officer account                                          |
| `PUT`    | `/api/officers/:id/zone`    | **Admin Only** | Update officer patrol zone inline                                     |
| `DELETE` | `/api/officers/:id`         | **Admin Only** | Delete officer (blocked if citations logged)                          |
| `GET`    | `/api/fines`                | **Admin Only** | List statutory fines schedule                                         |
| `PUT`    | `/api/fines/:type`          | **Admin Only** | Update fine amount (₹1 – ₹1,00,000) or toggle active status           |
| `GET`    | `/api/audit`                | **Admin Only** | Search and filter immutable system audit log                          |
| `POST`   | `/api/admin/reset`          | **Admin Only** | Reset database back to default demonstration dataset                  |

---

## 🧪 Testing, Quality Gates & Benchmarks

### Full Monorepo Verification

From the repository root:

```bash
npm run check
```

Executes ESLint across server & client (with `eslint-plugin-react-hooks` and `eslint-plugin-jsx-a11y`), Prettier format checking (`npm run format:check`), Jest + Vitest test suites (`npm test`), and the production Vite bundle build (`npm run build`).

### Backend Test Suite & Coverage (Jest + Supertest)

```bash
cd server && npm run test:coverage
```

- **Test Suites:** 23 passed, 23 total
- **Tests:** 101 passed, 101 total
- **Coverage Thresholds Enforced:** `>= 80%` line coverage across `src/services/` and `src/middleware/` (`90.57%` services, `90.82%` middleware).
- **Security & Resilience Covered:** Session rotation on login, cookie clearing on logout, CORS rejection (`403`), environment-aware CSP & Secure cookies in production, timing-safe CSRF, `:id` param validation, per-`username+IP` auth rate limiters with `Retry-After`, SQL error mapping & 500 redaction, DB 2s health timeout, transaction rollback, and `SIGTERM` graceful shutdown.

### Frontend Tests & Accessibility (Vitest + ESLint a11y + Playwright)

```bash
cd client && npm run lint && npm test
npx playwright test
```

- **Vitest Suites:** 3 passed, 19 tests (shared plate vectors, Indian currency formatting, role gating, `useFetch` `AbortController` cleanup, `ErrorState` Retry, `axe-core` accessibility, and page regression tests for Fines/Officers/Reports/AuditLog).
- **ESLint:** Server (`eslint .`) and Client (`react-hooks` + `jsx-a11y` recommended) pass with **0 errors and 0 warnings**.
- **Playwright Production & Responsive Suite:** Launches Express in `NODE_ENV=production` serving `client/dist/` (with `script-src 'self'` strict CSP), verifies **0 CSP errors**, **0 page errors**, full AI workflow, and **0 horizontal overflow** at `360px`, `768px`, and `1440px` across all pages.

### Database Indexing Benchmark

```bash
node server/scripts/benchmark-queries.js
```

Seeds an isolated temporary database (`tms_benchmark_tmp`) with 10,000 vehicles and 50,000 violations/challans, verifies `EXPLAIN ANALYZE` plans before and after `008_perf_indexes.sql`, and drops the temporary schema on completion.

### Dependency Audit Advisory (`npm audit --omit=dev`)

- **`server`:** 1 high advisory on `sharp <= 0.35.5-rc.1` (upstream fix requires breaking major upgrade to `sharp@0.35.6`).
- **`client`:** 2 advisories (1 moderate, 1 high) on `react-router` / `react-router-dom` 6.x (upstream fix requires major upgrade to `react-router-dom@7.18.7`). Note: Express API does not invoke SSR hydration APIs from the advisory and Vite SPA stays on React Router v6 per stack rules.

---

## 📊 Presentation Deck, Architecture & Documentation

- **Pre-Refactor Audit Report:** [`docs/AUDIT.md`](./docs/AUDIT.md)
- **System Architecture Guide:** [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- **Refactor Changelog:** [`docs/CHANGELOG.md`](./docs/CHANGELOG.md)
- **PowerPoint Presentation:** [`presentation/tms_presentation.pptx`](./presentation/tms_presentation.pptx)
- **Printable PDF:** [`presentation/tms_presentation.pdf`](./presentation/tms_presentation.pdf)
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

| Problem                                         | Root Cause                                                         | Solution                                                                                                                     |
| :---------------------------------------------- | :----------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| **`Database is offline` yellow banner appears** | MySQL is not running or credentials in `server/.env` are incorrect | Verify MySQL is active on port 3306. Check `DB_USER` and `DB_PASSWORD` in `server/.env`. Run `npm run migrate` in `server/`. |
| **Port 5000 or 5173 is already in use**         | Another local process is occupying that port                       | On Windows: `netstat -ano \| findstr :5000`, then `taskkill /PID <PID> /F`. Or change `PORT` in `server/.env`.               |
| **403 Forbidden on Login**                      | Attempted to sign in on the wrong role tab                         | Switch to the matching role tab (**Field Officer** vs **Supervisor Admin**) for your credentials.                            |
| **409 Conflict on Vehicle Deletion**            | The vehicle has existing citations on record                       | The system prevents deletion to preserve audit history. The UI offers to archive the vehicle instead.                        |
| **Double Payment Conflict (409)**               | Challan was already settled by another officer                     | Refresh the Challans table to see the updated payment timestamp and receipt.                                                 |

---

---

## 🤖 AI Features

TMS AI integrates five human-in-the-loop AI capabilities across the entire enforcement console, engineered with strict privacy, cost controls, and graceful degradation:

1. **Feature A — License Plate Reader (OCR) (`POST /api/ai/plate-read`):**
   - **What it does:** Officers can click **Scan plate from photo** on the Violations page or inside the AI Copilot chatbot to upload or capture a vehicle image (JPEG, PNG, or WebP up to 5 MB). The server validates actual file magic bytes, strips all EXIF/GPS/device metadata in memory using `sharp`, calls the configured vision provider, and normalises the detected plate to Indian format (`XX-00-XX-0000`). If confidence is >= 70%, the plate field is pre-filled with an **"AI read, please verify"** badge.
   - **What it does NOT do:** It never stores images on disk or in the database, never creates a violation automatically, and never guesses silently when confidence is below 70% or the format is invalid.

2. **Feature B — Violation Category Suggestion (`POST /api/ai/suggest-violation`):**
   - **What it does:** Officers can click **Suggest with AI** and type a 3–300 character field description. The server passes only the description and active violation type names to the provider, validates the returned type against the active `fines` table, and displays the suggested type, server-computed fine, and short reason. The officer can click **Use this** or **Ignore**.
   - **What it does NOT do:** The AI model never sets or overrides fine amounts; fines always come from the server `fines` table.

3. **Feature C — Statistical Anomaly & Smart Risk Detection (`GET /api/ai/insights`, Admin Only):**
   - **What it does:** Pure statistical & risk analysis (zero external AI calls, cached 5 minutes) displayed on `/ai-insights`:
     - _Vehicle Spike:_ Flags vehicles with 3+ violations in 24 hours, or 7-day counts exceeding 3 standard deviations above the fleet mean (requires >= 10 vehicles).
     - _Officer Daily Outlier:_ Flags daily challan counts exceeding 3 standard deviations above an officer's 30-day mean (requires >= 14 active days per officer).
     - _Unpaid Concentration & Fleet Risk:_ Flags zones where unpaid challans exceed 50% (min 10 challans), high-severity unpaid challans, and elevated fleet unpaid ratios.
   - **What it does NOT do:** Flags are advisory signals (`"review recommended"`), never conclusions of wrongdoing.

4. **Feature D — Dashboard Executive Summary (`GET /api/ai/summary`, Admin Only):**
   - Sends only aggregate counts and totals (never personal data) to produce a 3-sentence summary cached for 1 hour.

5. **Feature E — TMS AI Copilot Chatbot & Vehicle Risk Scoring (`POST /api/ai/chat`, `GET /api/ai/vehicle-risk/:id`):**
   - **AI Copilot Widget:** Persistent floating AI assistant across every page that answers live questions about vehicle plates, unpaid challans, statutory fine rates, violation classification, and traffic anomalies—with clickable navigation actions and inline plate photo OCR scanning.
   - **AI Vehicle Risk Profile:** Computes a 0–100 risk score (`Low`, `Moderate`, `High`, `Critical`) and enforcement recommendation on each Vehicle Detail page.

### AI Setup (Live Gemini 2.5 Flash + Local Tesseract OCR)

Configure these variables in `server/.env`:

```env
AI_PROVIDER=gemini        # 'gemini' (live Gemini + local Tesseract OCR), 'local' (local OCR only), or 'mock' (deterministic demo)
AI_API_KEY=               # Paste your Google Gemini API key locally; never commit or expose to frontend
AI_MODEL=gemini-2.5-flash # Vision & text model identifier
AI_MONTHLY_LIMIT=200      # Per-user monthly AI request cap
```

- **Local OCR (`tesseract.js`):** Runs directly in Node.js (with `sharp` grayscale/contrast preprocessing and EXIF/GPS stripping) for `AI_PROVIDER=local` or `AI_PROVIDER=gemini` (falling back to Gemini Vision if local OCR confidence is below 70%). Even if Gemini quota is exhausted, local OCR continues operating.
- **College Presentation Guide:** See [`docs/COLLEGE_PRESENTATION_GUIDE.md`](./docs/COLLEGE_PRESENTATION_GUIDE.md) for the live demo script and Q&A notes.

---

## ☁️ Production Deployment (Vercel + Render + Managed Cloud MySQL)

1. **Managed Cloud MySQL (Aiven / TiDB Cloud / Railway / Azure MySQL):**
   - Create database `minorproject` and obtain `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`.
   - Enable `DB_SSL=true` in Render backend environment variables.
2. **Backend on Render (using [`render.yaml`](./render.yaml)):**
   - Root Directory: `server` | Build Command: `npm install` | Start Command: `npm run migrate && npm start` | Health Check: `/api/health`.
   - Configure secrets in Render Dashboard: `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=minorproject`, `DB_SSL=true`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none`, `AI_PROVIDER=gemini`, `AI_MODEL=gemini-2.5-flash`, `AI_API_KEY=<your-gemini-key>`.
   - _Free-tier note:_ Render free web services spin down after 15 minutes of inactivity (~30–50s cold start). Open `/api/health` 1 minute before your college presentation so the instance is warm.
3. **Frontend on Vercel (using [`client/vercel.json`](./client/vercel.json)):**
   - Root Directory: `client` | Framework Preset: `Vite` | Build Command: `npm run build` | Output Directory: `dist`.
   - Environment variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`.
   - Never add `AI_API_KEY` or MySQL credentials to Vercel environment variables.

### AI Troubleshooting Table

| Symptom / Error                                         | Cause                                                                     | Resolution                                                                                    |
| :------------------------------------------------------ | :------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------- |
| **Buttons disabled: "AI assistance is not configured"** | `AI_PROVIDER` / `AI_API_KEY` not set in `server/.env`                     | Set `AI_PROVIDER=mock` for demos or configure `AI_PROVIDER=gemini` with a valid `AI_API_KEY`. |
| **413 File Too Large**                                  | Uploaded photo exceeds 5 MB                                               | Resize or capture a smaller photo (<= 5 MB).                                                  |
| **400 Invalid Image**                                   | Non-image file or mismatched magic bytes                                  | Upload a genuine JPEG, PNG, or WebP image.                                                    |
| **429 AI_RATE_LIMITED / AI_MONTHLY_LIMIT**              | Hourly rate limit (20 scans/hr, 60 suggestions/hr) or monthly cap reached | Wait for the window to reset or enter the plate/violation manually.                           |
| **504 AI_TIMEOUT / 502 AI_PROVIDER_ERROR**              | Upstream provider took > 15 seconds or returned an error                  | Click Retry or proceed with manual entry.                                                     |

### Database

TMS uses **MySQL 8.0** (`mysql2/promise` with raw parameterised SQL and versioned SQL migrations in `server/src/db/migrations/`). Accordingly, AI telemetry tables (`ai_usage` and `ai_events`) are stored in MySQL via `006_ai_tables.sql` and `007_ai_metrics_columns.sql` rather than Mongoose/MongoDB. Monthly usage caps are enforced atomically in a single SQL statement (`INSERT ... ON DUPLICATE KEY UPDATE request_count = IF(request_count < ?, request_count + 1, request_count)`).

### Live Verification & Tuning

- **Smoke-test script:** `node server/scripts/ai-smoke.js` runs 3 synthetic plate-read fixtures (`server/scripts/fixtures/clear.png`, `blurred.png`, `no_plate.png`) and 10 violation-suggestion cases (`server/scripts/fixtures/descriptions.json`) against the live Gemini API when `AI_PROVIDER=gemini` and `AI_API_KEY` are set in `server/.env`. If unconfigured, it exits cleanly without printing any secret.
- **Adding more fixtures:** Place generated or public-domain plate images in `server/scripts/fixtures/` and append test descriptions to `server/scripts/fixtures/descriptions.json` (never commit real personal vehicle photos).
- **Live run status:** Live Gemini verification was not executed in this environment because no live `AI_API_KEY` was supplied; all endpoints and prompts were verified against `MockProvider` and unit/integration test suites.

### Privacy

- **Personal data exclusion:** Owner names, phone numbers, CNICs, and vehicle plate numbers are never included in `summarizeDashboard` or `GET /api/ai/insights` prompts — only aggregated counts, totals, zone names, and violation category names are sent.
- **Image privacy:** `sharp` strips all EXIF, GPS, and device metadata from uploaded plate images in memory before passing buffers to any provider. Images are never written to disk or stored in MySQL.
- **Feedback telemetry:** `ai_events` stores only `type`, `outcome` (`accepted`, `rejected`, `edited`), `confidence`, and `suggested_type` — never officer free-text descriptions or raw model outputs.

---

## ⚖️ Limitations and Ethics

- **Accuracy is not guaranteed:** OCR accuracy depends heavily on lighting, camera angle, motion blur, and plate cleanliness; text suggestions depend on description clarity.
- **Human-in-the-loop mandate:** AI outputs are strictly advisory. Officers must visually verify scanned plates and confirm violation categories before issuing any citation. AI is not legal evidence.
- **Bias & false positives:** Statistical anomaly rules (standard deviations and unpaid percentages) can surface false positives due to legitimate enforcement drives or small sample sizes. All insights are labeled as supervision signals, not findings of wrongdoing.
- **Privacy & zero training:** Personal fields (owner name, phone, CNIC) are never sent to external AI providers, image EXIF/GPS metadata is stripped before transmission, and operational TMS data is never used to train AI models.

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
