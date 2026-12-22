# FeeFlow

**An owner-control layer for Indian coaching institutes.**

Coaching institutes rarely fail because they lack another bloated ERP. They lose money and trust to silent front-desk fee leakage, unverified payment voids, and manual timetable clashes. FeeFlow is built specifically as a lightweight, auditable control layer that enforces strict role boundaries, immutable transaction trails, and server-side schedule integrity.

---

## Core Capabilities

### 1. Multi-Tenant Isolation & Security Hardening
* **Strict Tenant Scoping:** Every student, batch, payment, follow-up, schedule, and audit query is scoped to `req.user.instituteId`.
* **Locked Public Registration:** Public signup creates an `owner` inside a new institute; client-supplied `role` or `instituteId` fields are rejected server-side to prevent privilege escalation and tenant-hopping.
* **IDOR & Mass-Assignment Protection:** Student mutations reject protected fields and verify batch ownership; payment recording verifies that the target student belongs to the caller's institute before writing.

### 2. Role-Based Access Control (RBAC) & Append-Only Audit Trail
* **`owner` vs. `staff` Separation:** Front-desk staff can collect fees and manage follow-ups, but cannot void payments (`DELETE /api/payments/:id` returns `403 Forbidden`) or access `/api/audit-logs`.
* **Immutable Audit Log:** Every `PAYMENT_RECORDED`, `PAYMENT_VOIDED` (with optional reason), and `SCHEDULE_CREATED` event is written to an append-only `AuditLog` collection with actor metadata and timestamps—no update or delete routes exist.

### 3. Timetable Clash Detection & Substitute Suggestions
* **Half-Open Interval Checks (`[startTime, endTime)`):** Adjacent classes (e.g., `10:00–11:00` followed by `11:00–12:00`) are permitted, while overlapping slots on the same weekday are blocked.
* **Three-Way Conflict Detection:** Checks for **teacher**, **room**, and **batch** double-bookings.
* **One-Click Resolution:** On conflict, `POST /api/schedules` returns `409 Conflict` with the conflicting slot details and a list of free teachers in the same institute (`GET /api/schedules/substitutes`). The UI renders these as clickable pills to resolve clashes immediately.

### 4. Student / Parent Read-Only Portal & Receipt Verification (v2)
* **Unique Identifiers:** Students receive an auto-generated `studentCode` (e.g., `FF-2026-0001`), and every payment generates an immutable `receiptNumber` (`TXN-YYYYMMDD-XXXX`).
* **Isolated Portal Auth:** Students/parents log in at `/portal/login` using `studentCode` + registered `phone` to receive a scoped `student` JWT. Student tokens are strictly blocked (`403`) from all owner/staff APIs.
* **Receipt Verification:** Parents can verify any transaction number to confirm whether it is `VALID` or `VOIDED`.
* **Resilient Email Receipts:** Uses Nodemailer to email payment receipts when `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are configured, and falls back to structured logging without blocking payments when SMTP credentials are absent.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, TanStack Query, Axios |
| **Backend** | Node.js, Express, Mongoose, Zod, JWT, bcryptjs, Nodemailer |
| **Database** | MongoDB Atlas |
| **Testing** | Jest, Supertest (6 suites, 21 integration tests) |

---

## Local Setup

### Prerequisites
* Node.js 18+
* MongoDB Atlas connection string (or local MongoDB instance)

### 1. Backend
```bash
cd server
npm install
