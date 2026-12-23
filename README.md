# FeeFlow — Multi-Tenant Operations & Fee Control Platform for Coaching Institutes

FeeFlow is a full-stack MERN application built for Indian coaching institutes to manage students, fee instalments, immutable payment receipts, clash-free class timetables, and a read-only Student/Parent Portal—all strictly isolated by `instituteId`.

## Live Architecture & Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Query (`@tanstack/react-query`), Recharts, responsive `AppShell` (desktop sidebar + mobile drawer, verified down to `375px`)
- **Backend:** Node.js, Express, MongoDB + Mongoose, JWT authentication (Owner, Staff, and read-only Student Portal roles), BCrypt password hashing
- **Testing & Quality:** Jest + Supertest integration test suite (**8 suites, 29 tests passing**), `oxlint` + Vite production builds

```text
feeflow/
├── client/                 # React + Vite SPA (AppShell, Dashboard, Students, Payments, Schedules, Portal)
├── server/                 # Express REST API, Mongoose models, tenant-scoped controllers, Jest/Supertest specs
├── docs/screenshots/       # Verified desktop & 375px responsive UI captures
└── CODE0_LOG.md            # Detailed log of CodeZero plan-before-execute tasks & manual verifications
