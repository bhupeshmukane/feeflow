# FeeFlow

### Multi-Tenant Operations, Fee Ledger & Timetable Control Platform for Coaching Institutes

[![Stack](https://img.shields.io/badge/Stack-MERN%20%2B%20Vite%20%2B%20Recharts-0F766E?style=for-the-badge)](https://github.com/bhupeshmukane/feeflow)
[![Tests](https://img.shields.io/badge/Integration%20Tests-8%20Suites%20%7C%2029%20Passing-16A34A?style=for-the-badge)](#automated-test-coverage-8-suites--29-tests)
[![Security](https://img.shields.io/badge/Security-Multi--Tenant%20RBAC%20%26%20CSV%20Guard-0F172A?style=for-the-badge)](#security--engineering-highlights)
[![UI](https://img.shields.io/badge/Responsive-Desktop%20%26%20375px%20Mobile-0F766E?style=for-the-badge)](#complete-visual-walkthrough)
[![Release](https://img.shields.io/badge/Release-v3--sde--submitted-334155?style=for-the-badge)](https://github.com/bhupeshmukane/feeflow/releases/tag/v3-sde-submitted)

<p>
<a href="#complete-visual-walkthrough">Visual Walkthrough</a> ·
<a href="#security--engineering-highlights">Security & Engineering</a> ·
<a href="#system-architecture">Architecture</a> ·
<a href="#automated-test-coverage-8-suites--29-tests">Test Coverage</a> ·
<a href="#api-reference">API Reference</a> ·
<a href="#quick-start">Quick Start</a> ·
<a href="#codezero-friggacode0-engineering-log">CodeZero Log</a>
</p>

<br />

<img src="docs/screenshots/dashboard.png" alt="FeeFlow Owner Analytics Dashboard" width="100%" />

<sub><b>Owner Analytics Dashboard</b> — Tenant-scoped MongoDB aggregations, 6-month collection trend, overdue reminder copy action, and live audit trail.</sub>

</div>

---

## Why FeeFlow

Indian coaching institutes often juggle spreadsheets for fee instalments, WhatsApp threads for payment reminders, and ad-hoc timetables that double-book teachers and classrooms. **FeeFlow** unifies these workflows into a single multi-tenant MERN platform built around strict data isolation and operational accountability:

| Pillar | What FeeFlow Delivers |
| :--- | :--- |
| **Strict Multi-Tenancy & RBAC** | Every query, MongoDB aggregation, and CSV export is scoped by `req.user.instituteId` with enforced **Owner**, **Staff**, and **Student Portal** boundaries (`403` isolation). |
| **Immutable Fee Ledger & Receipts** | Auto-generated `studentCode` and `receiptNumber`, void-not-delete accounting, `@media print` receipts with `VALID`/`VOIDED` stamps, and owner-only formula-safe CSV export. |
| **Clash-Free Scheduling** | Half-open `[startTime, endTime)` overlap detection stops room/teacher/batch double-bookings while allowing back-to-back classes, paired with instant `409 Conflict` substitute-teacher pills. |
| **Verified Full-Stack Quality** | **8 Jest + Supertest suites (29 tests)**, `0` lint errors, clean Vite production build, and a light-neutral SaaS UI verified down to `375px` mobile width. |

---

## Complete Visual Walkthrough

Every core workflow across **Owner**, **Staff**, and **Student/Parent** personas is live and verified below:

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/unified-login_page.png" alt="Unified Login Page" width="100%" />
<br />
<b>1. Unified Role-Aware Authentication</b><br />
<sub>Separate Owner/Staff and Student/Parent access paths backed by BCrypt hashing, signed JWTs, and locked registration preventing role or institute spoofing.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/students_list.png" alt="Students Directory" width="100%" />
<br />
<b>2. Students Directory (Search, Filters & Pagination)</b><br />
<sub>Debounced regex-escaped server-side search, batch/status filters, semantic <code>StatusPill</code> badges, and backward-compatible pagination (<code>limit ≤ 100</code>).</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/payments-receipt.png" alt="Payments Ledger and Printable Receipt" width="100%" />
<br />
<b>3. Payments Ledger & Printable Receipts</b><br />
<sub>Tabular INR alignment, payment mode/date filtering, void tracking, and clean <code>@media print</code> receipts showing institute name, <code>receiptNumber</code>, <code>studentCode</code>, and status stamp.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/export_data.png" alt="Owner-Only Safe CSV Export" width="100%" />
<br />
<b>4. Owner-Only Formula-Safe CSV Export</b><br />
<sub><code>GET /api/payments/export</code> restricted strictly to Owners (<code>403</code> for Staff/Students), neutralizing Excel formula injection (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>, tab, CR).</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/schedules-grid.png" alt="Weekly Schedule Grid and Conflict Banner" width="100%" />
<br />
<b>5. Weekly Timetable Grid & 409 Conflict Resolution</b><br />
<sub>List / Mon–Sun Weekly Grid toggle, batch/teacher filters, half-open overlap detection, and an inline <code>409 Conflict</code> banner with clickable substitute-teacher pills.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/student-parent-dashboard.png" alt="Student and Parent Portal" width="100%" />
<br />
<b>6. Read-Only Student & Parent Portal (<code>/portal</code>)</b><br />
<sub>Isolated family view to check instalments, verify receipt authenticity (<code>VALID</code> / <code>VOIDED</code>), and print receipts—blocked (<code>403</code>) from all internal admin routes.</sub>
</td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/mobile-375px.png" alt="FeeFlow 375px Mobile Responsive Layout" width="320" />
<br />
<b>7. Mobile Responsive Layout (<code>375px</code> Viewport)</b><br />
<sub>Collapsible navigation drawer, stacked data cards, day-selectable mobile timetable, and zero horizontal overflow across small viewports.</sub>
</div>

---

## Security & Engineering Highlights

- **Cross-Tenant IDOR Prevention:** All student mutations, payment writes, analytics pipelines, and exports verify ownership against `req.user.instituteId`—never trusting client-supplied tenant or role fields.
- **Role-Based Access Control Matrix:**
- **Owner:** Full operational access, analytics, payment voiding, audit logs, and CSV export.
- **Staff:** Daily student, payment, and schedule operations; blocked (`403`) from owner-only CSV export.
- **Student / Parent Portal:** Read-only access to own fee history and receipt verification; blocked (`403`) from `/api/analytics/*`, `/api/students/*`, `/api/payments/*`, and `/api/schedules/*`.
- **Input & Export Hardening:**
- **CSV Formula Neutralization:** Cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are safely prefixed with `'` before streaming `text/csv`.
- **Regex DoS / Special-Char Escaping:** User search strings are escaped before MongoDB `$regex` compilation.
- **Bounded Backward-Compatible Pagination:** Responses return `{ success, data, pagination: { page, limit, total, totalPages } }` with `limit` clamped to `100`, keeping legacy consumers intact.
- **Half-Open Timetable Engine:** Uses `[startTime, endTime)` interval math so a `10:00–11:00` class and `11:00–12:00` class never false-conflict, while genuine overlaps return `409 Conflict` with conflict details and available substitutes.
- **Resilient Email Receipts:** Nodemailer receipt delivery degrades cleanly when SMTP credentials are omitted in local/dev environments so payment recording never blocks.

---

## System Architecture

```mermaid
flowchart TB
subgraph Client["React + Vite SPA (client/)"]
direction LR
AdminUI["Owner & Staff App<br/>Dashboard · Students · Payments · Weekly Grid"]
PortalUI["Student / Parent Portal<br/>/portal · Receipt Verify · @media print"]
SharedUI["Shared UI & State<br/>AppShell (375px) · TanStack Query · Recharts"]
end

subgraph API["Express REST API (server/src/)"]
direction LR
Auth["Auth & RBAC Middleware<br/>JWT · Owner / Staff / Student"]
Ctrl["Tenant-Scoped Controllers<br/>req.user.instituteId Isolation"]
Utils["Engines & Security Guards<br/>Half-Open Clash · Regex Escape · CSV Guard"]
Auth --> Ctrl --> Utils
end

subgraph Data["Persistence & Side Effects"]
direction LR
DB[("MongoDB + Mongoose<br/>Institutes · Users · Students<br/>Payments · Schedules · AuditLogs")]
Mail["Nodemailer Receipts<br/>Non-Blocking SMTP Fallback"]
end

Client -->|"REST API + Bearer JWT"| Auth
Ctrl -->|"instituteId-Scoped Queries & Pipelines"| DB
Ctrl -.->|"Optional Receipt Email"| Mail

style Client fill:#F8FAFC,stroke:#CBD5E1,stroke-width:1.5px,color:#0F172A
style API fill:#F0FDFA,stroke:#0F766E,stroke-width:1.5px,color:#0F172A
style Data fill:#F8FAFC,stroke:#CBD5E1,stroke-width:1.5px,color:#0F172A
style AdminUI fill:#FFFFFF,stroke:#CBD5E1,color:#0F172A
style PortalUI fill:#FFFFFF,stroke:#CBD5E1,color:#0F172A
style SharedUI fill:#FFFFFF,stroke:#CBD5E1,color:#0F172A
style Auth fill:#FFFFFF,stroke:#0F766E,color:#0F172A
style Ctrl fill:#FFFFFF,stroke:#0F766E,color:#0F172A
style Utils fill:#FFFFFF,stroke:#0F766E,color:#0F172A
style DB fill:#0F172A,stroke:#0F172A,color:#FFFFFF
style Mail fill:#FFFFFF,stroke:#94A3B8,color:#0F172A
```
