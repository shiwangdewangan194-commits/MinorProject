# TMS AI — College Presentation & Live Demonstration Guide

## 1. Project Introduction

**TMS AI (Intelligent Traffic Management System)** is a full-stack municipal traffic enforcement, challan management, and AI-assisted analytics platform built with **React 18, Vite, Tailwind CSS, Node.js, Express, MySQL 8.0, Tesseract.js OCR, and Google Gemini 2.5 Flash**.

## 2. Problem Statement

Traditional paper-based or static traffic citation systems suffer from:

- Manual license plate transcription errors during field stops.
- Inconsistent fine calculations or manual tariff errors.
- Lack of real-time visibility into repeat offenders, unpaid challan hotspots, and overdue revenue.
- No natural-language interface for supervisors or field officers to query live enforcement data quickly.

## 3. Proposed Solution

TMS AI combines a race-safe transactional MySQL backend with human-in-the-loop AI capabilities:

- **Server-owned statutory fines** and **atomic MySQL transactions** (`violation` + `challan` created together).
- **Race-condition-proof challan payments** (`WHERE id = ? AND status = 'unpaid'`).
- **Dual-engine OCR (`tesseract.js` + Gemini Vision fallback)** with EXIF/GPS privacy stripping.
- **Grounded AI Copilot Chatbot**, **AI Violation Classifier**, **Explainable Vehicle Risk Scoring (0–100)**, and **Statistical Anomaly Detection**.

## 4. Main Modules

- **Admin Modules:** Executive Dashboard + AI Briefing, Analytics & CSV Reports, Officer & Zone Management, Dynamic Fines Schedule, Immutable Audit Trail, AI Insights Hub.
- **Officer Modules:** Field Dashboard, Vehicle Registry & History, Violations Issuance with AI OCR & AI Suggestion, Challan Settlement (single & bulk up to 50) + Printable Official Receipts, AI Copilot.

## 5. AI Features Architecture

| Feature                     | Endpoint                         | Engine                                                             | Safety / Grounding Rule                                                                          |
| :-------------------------- | :------------------------------- | :----------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| **AI Number Plate Scanner** | `POST /api/ai/plate-read`        | `tesseract.js` local OCR + Gemini Vision fallback                  | EXIF stripped via `sharp`; `>=70%` shows _"AI read, please verify"_; never auto-creates vehicles |
| **AI Violation Suggestion** | `POST /api/ai/suggest-violation` | Gemini `gemini-2.5-flash`                                          | Restricted to active `fines` categories; fine amount always server-computed                      |
| **AI Copilot Chatbot**      | `POST /api/ai/chat`              | Gemini `gemini-2.5-flash` + parameterized MySQL snapshot           | Never executes arbitrary SQL; respects Admin vs Officer permissions                              |
| **AI Vehicle Risk Scoring** | `GET /api/ai/vehicle-risk/:id`   | Deterministic MySQL scoring engine (0–100)                         | Works even if Gemini quota is exhausted; includes administrative indicator disclaimer            |
| **AI Executive Briefing**   | `GET /api/ai/summary`            | Gemini `gemini-2.5-flash` on aggregate counts                      | Zero PII sent to Gemini; 1-hour cache invalidated on new citations/payments                      |
| **Anomaly & Risk Insights** | `GET /api/ai/insights`           | Statistical engine (24h/7d spikes, officer outliers, unpaid zones) | Admin-only; advisory signals only                                                                |

## 6. Database Explanation

- **`admins`**: Admins and field officers with `bcrypt` hashed passwords, badge numbers, and assigned traffic zones.
- **`vehicles`**: Registered vehicles with normalized Indian plates (`XX-00-XX-0000`), soft-delete `archived_at`.
- **`violations`** & **`challans`**: 1:1 transactional citations linked via foreign keys (`ON DELETE RESTRICT` / `CASCADE`).
- **`fines`**: Dynamic statutory fine schedule cached in memory and reloaded on update.
- **`audit_log`**: Immutable JSON trail of creations, payments, archival, fine changes, and AI actions.
- **`ai_usage`** & **`ai_events`**: Atomic monthly AI quota counters and officer feedback telemetry (`accepted`/`rejected`/`edited`).

## 7. Live Demonstration Sequence (5–7 Minutes)

1. **Login Page (`/login`):** Show role-based access (Field Officer vs Supervisor Admin) and sign in as **Officer**.
2. **AI Plate Scanner & Violation Suggestion (`/violations`):**
   - Upload a plate image (`clear.png`) → show local OCR reading `KA-01-AB-1234` with confidence score.
   - Click **Suggest with AI** → enter _"Motorcycle rider without helmet"_ → accept suggestion (`No Helmet — ₹500`) and issue challan.
3. **AI Copilot Chatbot (Floating Button):**
   - Ask `"Check KA-01-AB-1234"` → click **Inspect KA-01-AB-1234** action button.
4. **AI Vehicle Risk Profile (`/vehicles/:id`):**
   - Show the `0–100` risk score, contributing factors, and recommendation.
5. **Challan Settlement & Receipt (`/challans`):**
   - Settle an unpaid challan (or bulk-pay) and open the printable receipt.
6. **Switch to Supervisor Admin (`admin`):**
   - Show **Dashboard** (`AI Executive Briefing` + live KPIs across 105+ vehicles and 160+ challans).
   - Open **AI Insights** (`/ai-insights`) → show AI accuracy feedback cards and detected anomaly alerts.
   - Open **Reports** (`/reports`) and **Audit Trail** (`/audit`) → show charts, CSV export, and immutable audit entries.

## 8. Future Scope

- Live CCTV/ANPR RTSP stream integration for automated junction monitoring.
- Citizen self-service UPI payment portal via signed QR links on printed challans.
- Multi-city federated analytics and automated e-notice SMS/WhatsApp dispatch.
