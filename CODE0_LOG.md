# Code0 Usage & Engineering Log — FeeFlow

**Environment:** Parrot Security 7.5 (Linux, `7.1.13+parrot7-amd64`) · VS Code `v1.151.1` · `frigga.code0` (`v2.3.6`)  
**Repository:** FeeFlow (Full-stack MERN + Recharts + Jest/Supertest)

This log documents verified interactions with the Code0 VS Code extension while building, hardening, and upgrading FeeFlow to v3—covering high-value engineering catches, plan-before-execute milestones, manual verification fixes, and product defects observed during real development.

---

## Verified Code0 Usage Examples

### 1. Proactive Privilege-Escalation Catch During RBAC Planning
- **Task:** Implement `owner` vs. `staff` RBAC and an append-only `AuditLog` across backend and frontend.
- **What Code0 Did:** Before writing code, Code0 inspected the auth registration flow and paused to ask whether public registration should be locked down, noting that accepting client-supplied `role` or `instituteId` fields would let callers register as an `owner` in another institute.
- **Outcome:** Selected *"Lock registration"*. Public signup enforces server-controlled `role` and `instituteId` assignment.

### 2. Multi-Tenant IDOR & Mass-Assignment Hardening
- **Task:** Audit and harden student and payment endpoints under institute-scoped RBAC.
- **What Code0 Did:** Flagged strict institute scoping on student mutations and payment-to-student institute ownership checks, then patched the controllers/validators and added Jest + Supertest isolation specs (`3 suites, 12 tests` at that milestone).

### 3. Half-Open Interval Timetable Clash Detection & Weekly Grid Upgrade
- **Task:** Prevent teacher, room, and batch double-bookings on `POST /api/schedules` while allowing back-to-back classes, return free substitutes on `409 Conflict`, and later upgrade `SchedulesPage.jsx` with a Weekly Grid view.
- **What Code0 Did:** Implemented `[startTime, endTime)` overlap checks, `GET /api/schedules/substitutes`, List/Weekly Grid toggle, batch/teacher filters, a mobile day-selector, and an inline `409 Conflict` banner with clickable substitute-teacher pills while preserving existing schedule/substitute API behavior.

### 4. FeeFlow v2: Isolated Student/Parent Portal & Resilient Email Receipts
- **Task:** Add auto-generated `studentCode` and `receiptNumber`, a read-only Student/Parent Portal (`/portal/login`, `/portal`), receipt verification (`VALID`/`VOIDED`), and Nodemailer email receipts with a non-blocking fallback when SMTP env vars are unset.
- **What Code0 Did:** Delivered the v2 portal, enforced `403` isolation for `student` tokens on owner/staff routes (`6 suites, 21 tests`), and explicitly avoided running the generated backfill script against a live database.

### 5. FeeFlow v3: SaaS Design System & Tenant-Scoped Owner Analytics Dashboard
- **Task:** Refactor the UI into a light-neutral SaaS design system (`#F8FAFC` canvas, `#FFFFFF` cards, `#0F766E` accent, `AppShell`, `StatusPill`, `Toast`, `Modal`, `tabular-nums`) and build `GET /api/analytics/summary` with MongoDB aggregations, a 6-month Recharts chart, and one-click Overdue Reminder copy (`7 suites, 23 tests`).
- **Manual Verification Catch:** Static `vite build` succeeded, but browser testing at `http://localhost:5173/` surfaced a white-screen crash (`Uncaught ReferenceError: StatusPill is not defined` at `DashboardPage.jsx:170`) because Code0 emitted `<StatusPill />` without importing it. Added the missing default import manually and verified desktop and `375px` mobile rendering.

### 6. FeeFlow v3: Server-Side Search, Backward-Compatible Pagination, Safe CSV Export & Printable Receipts
- **Task:** Upgrade Students and Payments endpoints with validated search/filter/pagination params, regex metacharacter escaping, owner-only CSV export with formula-injection neutralization, and `@media print` receipts across `/payments` and `/portal`.
- **Architecture & Verification Review:** Approved sibling pagination (`{ success, data, pagination }`) to preserve backward compatibility with existing consumers. When 1 of 29 Jest tests initially failed, Code0 halted per the single-run limit instead of looping; independent inspection confirmed the controller's `$or` student-ID filter was accurate and only the test assertion nesting needed updating (**final suite: 8 suites, 29 tests passing**).

---

## Product & UI Defects Observed (STE / PM Findings)

1. **Internal Tool Directive Leak in Chat UI:** An internal system instruction (`"and do not call code0_answer: CodeZero records their answers. End your turn now..."`) rendered verbatim in the visible user chat stream during a clarifying-question turn.
2. **Stale Work-Item State / Plan Binding:** Running new prompts inside an existing thread left the Tasks panel bound to prior completed plans (e.g., `Add Student`, `feeflow-frontend-design-system.md`, `feeflow-owner-analytics.md`), and triggering *"Run all"* executed remaining tasks from an older work item instead of the newly requested feature.
3. **Silent Missing-Import Regression:** Generated JSX referenced an unimported local component (`StatusPill`), passing Vite production builds silently and crashing at runtime until caught by manual browser testing.
4. **Long-Thread Context Bloat & Latency:** Reusing an active thread (`19,815 earlier entries`, `126k tokens`) degraded response latency to `20m 5s` for a single clarifying-question turn.

---

## Key Product Recommendations for Code0

1. **Auto-Sync Work-Item Scope on New Plan Approval:** Automatically update or fork the active work item when a new plan is approved so *"Run all"* and the Tasks pane never execute or display stale plans.
2. **Pre-Delivery Undefined-Identifier Check:** Run a fast static check for unresolved JSX identifiers before marking a frontend task complete so missing imports never slip past Vite builds.
3. **One-Click Checkpoint Commits & Thread Reset Prompt:** Suggest a checkpoint commit and fresh thread once conversation history crosses a token/entry threshold.
