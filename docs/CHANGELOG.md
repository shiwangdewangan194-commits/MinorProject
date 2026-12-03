# Refactoring Changelog (`tms_v2` Engineering Pass)

All changes were executed on branch `main` starting from baseline snapshot `806d76c`. No environment secret values appear in code or documentation.

## Phase 1 — Pre-Edit Audit (`d1dd391`)

- **`docs/AUDIT.md`:** Produced verified pre-edit audit across all routes (`requireLogin`, `requireRole`, `verifyCsrf`, `rejectUnknownFields`, validators), `:id` params, services, duplication, SQL error handling, CORS/CSP/session/logger security, and frontend page bug/state gaps.

## Phase 2 — Backend Architecture, Validation, Repositories & Performance Indexes (`d9aa3a7`)

- **`server/src/utils/appError.js`:** Added operational `AppError` class and HTTP status factory helpers (`badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`, `serviceUnavailable`, etc.).
- **`server/src/utils/pagination.js`:** Centralized clamped pagination (`parsePagination`) and SQL LIKE escaping (`escapeLikeString`).
- **`server/src/validators/`:** Created modular validator suite (`auth.js`, `challan.js`, `common.js`, `fines.js`, `officer.js`, `params.js`, `vehicle.js`, `violation.js`, `index.js`) including `validateIdParam` (`isInt({ min: 1 })`); converted `server/src/utils/validators.js` into a re-export wrapper.
- **`shared/plate-vectors.json`:** Consolidated as the single shared test vector file; removed duplicates in `server/src/utils/plate-vectors.json` and `client/src/utils/plate-vectors.json`.
- **`server/src/repositories/`:** Extracted parameterized SQL queries out of services into `aiRepo.js`, `auditRepo.js`, `challanRepo.js`, `finesRepo.js`, `officerRepo.js`, `statsRepo.js`, `vehicleRepo.js`, and `violationRepo.js`.
- **`server/src/db/migrations/008_perf_indexes.sql` & `server/scripts/benchmark-queries.js`:** Added composite indexes (`idx_challans_status_paid`, `idx_challans_issued_status_amt`, `idx_violations_created_type_amt`, `idx_violations_type_officer_created`) and an automated `EXPLAIN ANALYZE` 10k-vehicle / 50k-violation benchmark harness.

## Phase 3 — Security & Operational Hardening (`44a1ee8` + fixes)

- **`server/src/config/env.js` & `server/.env.example`:** Centralized all `process.env` reads, enforced `SESSION_SECRET >= 16` and `BCRYPT_ROUNDS >= 12`, added `ALLOWED_ORIGINS` multi-origin parsing and `COOKIE_SECURE` / `SESSION_COOKIE_NAME` cookie option helpers.
- **`server/src/app.js`:** Configured environment-aware Helmet CSP (`script-src 'self'` with zero `'unsafe-inline'`/`'unsafe-eval'` in production), strict `ALLOWED_ORIGINS` CORS across all environments (`403 CORS_NOT_ALLOWED`), and production static SPA fallback serving `client/dist/` (fixed relative path `../../client/dist`).
- **`server/src/middleware/csrf.js`:** Replaced plain string compare with constant-time `crypto.timingSafeEqual` (`safeCompareStrings`).
- **`server/src/middleware/rateLimit.js`:** Scoped `loginLimiter` and new `changePasswordLimiter` by `${username}:${req.ip}` with explicit `Retry-After` response headers.
- **`server/src/middleware/errorHandler.js`:** Added safe mapping for `ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW(_2)`, `ER_ROW_IS_REFERENCED(_2)`, `ER_DATA_TOO_LONG`, `ER_ACCESS_DENIED_ERROR`, `ECONNREFUSED`, `ETIMEDOUT`, `PROTOCOL_CONNECTION_LOST`, malformed JSON (`entity.parse.failed`), and generic masked `500` responses without leaking SQL or stack traces.
- **`server/src/utils/logger.js`:** Added camelCase `passwordHash`, `s%3A...` session cookie, >= 32 hex token, `AI_API_KEY`, and raw body redaction.
- **`server/src/config/db.js` & `server/src/server.js`:** Added 2000ms pool connect/probe timeout (`checkDbConnection`) and clean HTTP + MySQL pool + session store teardown (`gracefulShutdown`).
- **`server/src/services/authService.js`, routes & services:** Added constant-time unknown-user dummy `bcrypt.compare`, blocked degraded demo login in production, added Multer `fields: 5` cap on `routes/ai.js`, and aligned routes as thin dispatchers over services & repositories.

## Phase 4 — Frontend Refactoring, Bug Fixes, Resilience & Accessibility (`3a0a529` + fixes)

- **`client/index.html`:** Removed external Google Fonts stylesheet links so production strict CSP loads self-hosted `@fontsource/inter` cleanly.
- **`client/src/api/` & `client/src/hooks/useFetch.js`:** Added `ApiError`, `normalizeApiError`, `getApiErrorMessage`, `getApiFieldErrors`, `{ signal }` cancellation across API modules, and `useFetch` automatic `AbortController` cleanup.
- **`client/src/auth/AuthContext.jsx` & `client/src/pages/Login.jsx`:** Fixed duplicate `/api/auth/me` race causing intermittent `CSRF_INVALID` errors on login by centralizing single-flight initialization and adding automatic one-time CSRF resync inside `login()`.
- **`client/src/components/ErrorState.jsx`, `FormField.jsx`, `Modal.jsx`, `Layout.jsx`, `App.jsx`, `CommandPalette.jsx`:** Added per-route `<ErrorBoundary>`, accessible `aria-invalid` / `aria-describedby` / `role="alert"` inline form errors, unified `ErrorState` with `Retry`, and `CommandPalette` request aborting. Removed dead `Badge.jsx`, `KpiCard.jsx`, and `MoneyText.jsx`.
- **`client/src/components/DataTable.jsx`, `ChallanColumns.jsx`, `VehicleColumns.jsx`:** Replaced clickable wrapper `<div onClick>` elements and nested `role="button"` mobile cards with dedicated accessible `View Details` action buttons and per-button `stopPropagation`.
- **Page bug fixes & modular splits (< 300 lines/file):** Fixed `Fines.jsx` (`violation_type`/`is_active` replacing broken `type`/`isActive`), `Officers.jsx` (`PageHeader` props + `ConfirmDialog` `message`/`confirmLabel`), `Reports.jsx` (valid `violations`/`challans` CSV exports replacing `summary`), and `AuditLog.jsx` (`actor` query param & uppercase actions). Extracted focused subcomponents under `components/ai/`, `components/challans/`, `components/dashboard/`, `components/login/`, `components/officers/`, `components/reports/`, `components/topbar/`, `components/vehicles/`, `components/violations/`, and `components/Sidebar.jsx` data mapping.

## Phase 5 — Tooling, Comprehensive Tests, Playwright & Documentation

- **`client/eslint.config.js`, `.prettierrc`, `.prettierignore`, `package.json`, `server/jest.config.js`:** Enabled `eslint-plugin-jsx-a11y`, Prettier formatting checks (`format` / `format:check`), Jest `>= 80%` line coverage thresholds on `src/services/` and `src/middleware/`, and root `npm run check`.
- **`server/src/tests/securityHardening.test.js` & `servicesCoverage.test.js`:** Added tests for session rotation, CORS/CSP/Secure cookies, CSRF timing-safe validation, `:id` params, `username+IP` rate limits + `Retry-After`, SQL/500 redaction, logger sanitization, 2s DB timeout, transaction rollback, child-process `SIGTERM` shutdown, and service edge cases (101 total backend tests).
- **`client/src/tests/frontendQuality.test.jsx`:** Added Vitest coverage for `useFetch` cancellation, `RequireRole`, `Dashboard` retry recovery, inline form ARIA errors, and Fines/Officers/Reports/AuditLog regressions (19 total frontend tests).
- **`playwright.config.js`, `e2e/start-prod-server.js`, `e2e/ai-flow.spec.js`, `e2e/responsive-and-csp.spec.js`:** Verified built client under `NODE_ENV=production` strict CSP (`0` CSP errors, `0` page errors) and zero horizontal overflow across `360px`, `768px`, and `1440px` viewports with screenshots archived in `docs/screenshots/`.
- **`README.md`, `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`:** Updated architecture, security, test, benchmark, and `npm audit --omit=dev` documentation.

## Bug-Fix Audit Pass

- **`server/src/db/migrate.js`:** Migrations now run statement-by-statement and tolerate "column/index already exists" (MySQL errno 1060/1061). Databases created from `schema.sql` (which already contains the later columns/indexes) previously failed on `002_archive.sql`. Removed the pointless transaction around auto-committing DDL; the migration connection now uses UTC like the app pool.
- **`server/src/config/db.js`:** Every pooled connection now sets `time_zone = '+00:00'` so `NOW()` matches the "store UTC" contract; transaction rollback failures no longer mask the original error.
- **`server/src/repositories/officerRepo.js`:** `FOREIGN_KEY_CHECKS` is always restored after a demo-data reset (even on failure) so a pooled connection is never left with FK checks off. Password-change session invalidation now matches the exact user id (user 1 no longer logs out users 10, 11, ...) and keeps the caller's own session.
- **`server/src/services/challanService.js` / `auditService.js`:** Bulk-pay audit rows no longer overflow `audit_log.entity_id VARCHAR(100)` (which silently dropped the audit entry for larger batches); `entity_id` is capped defensively.
- **`server/src/services/finesService.js`:** `is_active: "false"` (string) now really deactivates a fine instead of being coerced to `true`.
- **`server/src/services/violationService.js`:** Violations can no longer be recorded against an archived vehicle via `vehicle_id`.
- **`server/src/services/statsService.js`:** CSV timestamps are parsed as UTC and shown in Asia/Kolkata (matching the UI) instead of being read as server-local time.
- **`server/src/validators/auth.js`:** Non-string passwords are rejected with 400 instead of crashing bcrypt with a 500.
- **`server/src/db/seed.js`:** Seed hashing no longer blocks the event loop (`bcrypt.hash` instead of `hashSync`).
- **`client/src/api/http.js`:** A wrong *current password* (HTTP 401 `INVALID_PASSWORD`) no longer force-redirects the user to `/login`; only real session expiry does.
- **`client/src/utils/format.js` + pages:** Zone-less API timestamps are treated as UTC; Audit Log, Fines and Vehicle summary now use the shared IST formatters.
