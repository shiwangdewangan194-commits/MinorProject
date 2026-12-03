# Traffic Management System (TMS) Architecture

## 1. System Overview

TMS is a full-stack municipal enforcement monorepo built strictly on Node.js 20 + Express 4, raw parameterized MySQL 8 (`mysql2/promise`), and a React 18 + Vite 5 + Tailwind CSS v3 SPA (`client/`). It uses zero Python and zero ORMs.

```
[ Browser SPA (React 18 + Vite) ]
  ├─ AuthContext (single-flight CSRF + session state)
  ├─ useFetch (AbortController cleanup + normalized ApiError)
  └─ ErrorBoundary + ErrorState / EmptyState / Skeleton
           │  HTTP/JSON (+ X-CSRF-Token, HttpOnly connect.sid cookie)
           ▼
[ Express 4 App Factory (server/src/app.js) ]
  ├─ Request ID + Morgan logging
  ├─ Helmet CSP (environment-aware: no unsafe-inline/unsafe-eval scripts in prod)
  ├─ Strict CORS allowlist (env.ALLOWED_ORIGINS in all environments)
  ├─ express-session + ResilientSessionStore (MySQLStore w/ MemoryStore fallback)
  └─ /api/* Routes
           │
           ▼
[ Security & Validation Pipeline ]
  ├─ requireDb (cached status + 2s timed MySQL probe)
  ├─ requireLogin & requireRole('admin' | 'officer')
  ├─ verifyCsrf (crypto.timingSafeEqual on mutating methods)
  ├─ rejectUnknownFields & express-validator rules + validateIdParam(:id)
  └─ Per-account+IP rate limiters (Retry-After) & Multer magic-byte upload guards
           │
           ▼
[ Service Layer (server/src/services/) ]
  ├─ Typed AppError throws (4xx) & server-owned fine calculations
  ├─ MySQL atomic transactions (withTransaction) & audit logging
  └─ Provider-abstracted AI orchestration (Mock / Gemini) + statistical anomalies
           │
           ▼
[ Repository Layer (server/src/repositories/) ]
  └─ Parameterized SQL via db.pool.query(...) & connection handles -> MySQL 8.0
```

## 2. Backend Layering & Responsibilities

1. **Configuration & Lifecycle (`server/src/config/`, `server/src/server.js`)**
   - `env.js` is the single entry point for reading and validating environment variables (`PORT`, `DB_*`, `SESSION_SECRET >= 16`, `BCRYPT_ROUNDS >= 12`, `CLIENT_ORIGIN` multi-origin parsing, `COOKIE_SECURE`, AI configuration).
   - `db.js` configures the `mysql2` pool (`connectTimeout: 2000`), enforces a 2-second timeout race in `checkDbConnection()`, provides `withTransaction(fn)`, and exposes `closeDbConnections(sessionStore)` used by `server.js` during `SIGINT`/`SIGTERM` graceful shutdown (10s forced-exit timeout guard).
2. **Middleware Pipeline (`server/src/middleware/`)**
   - `csrf.js`: Issues 256-bit hex tokens in `req.session.csrfToken` and validates `X-CSRF-Token` using `crypto.timingSafeEqual`.
   - `rateLimit.js`: Applies `username:ip` keyed limits for `/auth/login` and `/auth/change-password`, and per-user hourly limits for AI routes, emitting `Retry-After` headers.
   - `errorHandler.js`: Maps known MySQL error codes (`ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW(_2)`, `ER_ROW_IS_REFERENCED(_2)`, `ER_DATA_TOO_LONG`, `ER_ACCESS_DENIED_ERROR`, `ECONNREFUSED`, `ETIMEDOUT`) and malformed JSON into clean `4xx`/`503` responses while hiding internal SQL text and stack traces on `500`/production responses.
   - `logger.js`: Redacts `passwordHash`, `password_hash`, `token`, `session`, cookies (`s%3A...`), 32+ char hex tokens, `Bearer` headers, `AI_API_KEY`, and raw request bodies.
3. **Routes, Validators, Services, Repositories**
   - **Routes (`server/src/routes/`)**: Pure transport mapping HTTP request parameters to service calls with security guards (`requireDb`, `requireLogin`, `requireRole`, `verifyCsrf`, `rejectUnknownFields`).
   - **Validators (`server/src/validators/`)**: Reusable `validateIdParam` (`isInt({ min: 1 })`), normalized Indian vehicle plate check (`shared/plate-vectors.json`), 10-digit phone `[6-9]\d{9}`, CNIC check, fine bounds, and strict query filter rules.
   - **Services (`server/src/services/`)**: Own business rules (`AuthService` constant-time unknown-user dummy compare & prod demo blocking, `VehicleService` role-gated archival & violation-locked plate updates, `ViolationService` atomic violation+challan transaction & server-owned fines, `ChallanService` conditional race-safe payment, `StatsService` sanitized CSV export, `FinesService`, `OfficerService`, `AuditService`, `AiService`).
   - **Repositories (`server/src/repositories/`)**: Encapsulate all raw parameterized SQL queries (`vehicleRepo`, `violationRepo`, `challanRepo`, `officerRepo`, `finesRepo`, `auditRepo`, `statsRepo`, `aiRepo`).

## 3. Database & Query Indexing

- Migrations `001`–`008` in `server/src/db/migrations/` run idempotently via `schema_migrations`.
- `008_perf_indexes.sql` adds covering composite indexes (`idx_challans_status_paid`, `idx_challans_issued_status_amt`, `idx_violations_created_type_amt`, `idx_violations_type_officer_created`) validated on 10k vehicles + 50k violations/challans via `server/scripts/benchmark-queries.js`.
- Verified `EXPLAIN ANALYZE` improvements: dashboard weekly trend (`31.53 ms -> 1.14 ms`), recent activity (`38.69 ms -> 1.67 ms`), reports revenue (`56.73 ms -> 14.11 ms`), and reports violations (`57.73 ms -> 15.46 ms`).

## 4. AI Human-in-the-Loop Design

- **No Autonomous Writes:** `/api/ai/plate-read` and `/api/ai/suggest-violation` return advisory suggestions only; violations and challans are created strictly via officer confirmation on `POST /api/violations` using server-owned tariffs from the `fines` table.
- **Privacy & Hardening:** Plate uploads are memory-buffered (`<= 5 MB`), magic-byte verified, dimension checked (`<= 40 MP`), and stripped of EXIF/GPS metadata with `sharp` before calling the provider. Monthly request caps execute atomically in MySQL via `INSERT ... ON DUPLICATE KEY UPDATE`.
- **Statistical Anomalies:** `server/src/ai/anomaly.js` flags 24h/7d vehicle spikes, >= 14-day officer daily outliers (`> 3 SD`), and `>= 10` zone challans with `> 50%` unpaid dues purely as supervision signals.

## 5. Frontend Architecture

- **Auth & CSRF Sync (`AuthContext.jsx`):** Uses a single-flight `inFlightInitRef` around `GET /api/auth/me` so initial boot and React StrictMode never race on anonymous session cookies, with transparent one-time `CSRF_INVALID` token resync inside `login()`.
- **Data Fetching & Error Handling (`api/http.js`, `hooks/useFetch.js`, `ErrorBoundary.jsx`):** Every API call forwards Axios `{ signal }`; `useFetch` aborts in-flight requests on unmount/param change and exposes `{ data, loading, error, refetch, setData }`. `normalizeApiError` produces consistent `ApiError` objects mapped to inline `FormField` errors (`aria-invalid`, `aria-describedby`, `role="alert"`) and `ErrorState` retry banners across every page.
- **Responsive Modular UI:** Self-hosted `@fontsource/inter` fonts eliminate external font CDN dependencies under strict production CSP. Every page component is split below 300 lines with `DataTable` desktop tables and non-nested accessible mobile cards (`>= 360px` zero horizontal overflow).
