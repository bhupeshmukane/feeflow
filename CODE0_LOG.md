# Code0 Usage & Engineering Log — FeeFlow

**Environment:** Parrot OS Security Edition (Linux) · VS Code · Code0 Extension  
**Repository:** FeeFlow (Full-stack MERN + Jest/Supertest)

This log documents verified interactions with the Code0 VS Code extension while building, hardening, and testing FeeFlow—covering high-value engineering catches, workflow execution, and product/UI defects observed during real development.

---

## Verified Code0 Usage Examples

### 1. Proactive Privilege-Escalation Catch During RBAC Planning
* **Task:** Implement `owner` vs. `staff` RBAC and an append-only `AuditLog` across backend and frontend.
* **What Code0 Did:** Before writing code, Code0 inspected the existing auth registration flow and paused to ask whether public registration should be locked down, noting that accepting client-supplied `role` or `instituteId` fields would allow callers to register as an `owner` inside another institute.
* **Outcome:** Selected *"Lock registration"*. Public signup now forces server-controlled `role` and `instituteId` assignment.
* **Assessment:** High-leverage security catch. Catching a tenant-hopping vulnerability during the planning phase prevented shipping a broken multi-tenant auth boundary.

### 2. Multi-Tenant IDOR & Mass-Assignment Hardening
* **Task:** Audit and harden student and payment endpoints under institute-scoped RBAC.
* **What Code0 Did:** Flagged two high-severity authorization issues and presented a prioritized fix menu:
1. Student operations needed strict institute scoping and rejection of client-supplied protected fields.
2. Payment recording needed to verify that the target student belonged to the caller's institute before executing any payment writes.
* **Outcome:** Approved fixing both. Code0 patched the controllers/validators and added Jest + Supertest isolation tests (`3 suites, 12 tests passing` at that milestone).
* **Assessment:** Strong signal for engineering rigor—Code0 didn't just add routes; it verified tenant boundaries and backed them with automated tests.

### 3. Half-Open Interval Timetable Clash Detection & Substitute Suggestions
* **Task:** Prevent teacher, room, and batch double-bookings on `POST /api/schedules` while allowing back-to-back classes, and return free substitute teachers on `409 Conflict`.
* **What Code0 Did:** Implemented `[startTime, endTime)` half-open interval overlap checks, added `GET /api/schedules/substitutes`, wired clickable substitute teacher pills into `SchedulesPage.jsx`, and added Supertest coverage for adjacent slots, teacher clashes, and room clashes (`4 suites, 15 tests passing`).
* **Assessment:** Clean end-to-end execution across API, tests, and React UI in a single approved plan (`2m 19s`, 16k tokens).

### 4. FeeFlow v2: Isolated Student/Parent Portal & Resilient Email Receipts
* **Task:** Add auto-generated `studentCode` and `receiptNumber`, a read-only Student/Parent Portal (`/portal/login`, `/portal`), receipt verification (`VALID`/`VOIDED`), and Nodemailer email receipts with a non-blocking fallback when SMTP env vars are unset.
* **What Code0 Did:** Delivered the full-stack v2 feature set, enforced `403` isolation for `student` tokens on all owner/staff routes, expanded tests to `6 suites / 21 tests passing`, and generated a student-code backfill script—explicitly warning that the backfill script was not executed against the live database and should be run deliberately before rollout.
* **Assessment:** Responsible operational hygiene on database migrations and clean verification reporting.

### 5. Product & UI Defects Observed (STE / PM Findings)
* **Bug — Stale Work-Item Label / State Mismatch:** After completing the `+ Add Student` modal and then running the separate **FeeFlow v2** prompt, Code0's Tasks panel kept the work item labeled **`Add Student`** even though the approved plan and completed tasks were for **FeeFlow v2**. Code0 itself noted the status mismatch in its completion summary.
* **Friction — Repetitive Unresolved Lint Noise:** Across multiple runs, Code0 accurately reported the existing React Fast Refresh warning in `AuthContext.jsx` but did not offer a one-click option to resolve or suppress it alongside the task.
* **Friction — Uncommitted Work Visibility:** When multiple sequential plans ran on `main`, the *Changes* panel accumulated 40+ modified files without prompting for a checkpoint commit between approved plans.

---

## Key Product Recommendations for Code0

1. **Auto-Sync Work-Item Titles on Plan Approval:** When a new plan is approved within an existing thread, update the work-item label (or prompt to split into a new work item) so task history never drifts out of sync with the executed plan.
2. **Optional Checkpoint Commits Between Plans:** Offer a one-click *"Commit checkpoint"* action right after a plan passes its verification commands so multi-step sessions stay cleanly reversible.
3. **Inline Security-Finding Export:** Code0's pre-execution security catches (like the registration privilege escalation and IDOR fixes above) are a major differentiator—surfacing them in a dedicated *"Security Decisions"* summary per plan would make them easy to review in PRs.
