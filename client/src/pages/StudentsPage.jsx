import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  createStudent,
  getBatches,
  getStudentDues,
  getStudents,
  voidPayment,
} from "../api/feeflow";
import PaymentModal from "../components/PaymentModal";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import StatusPill from "../components/ui/StatusPill";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";

const EMPTY_STUDENTS = [];
const numberFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

function formatAmount(value) {
  return numberFormat.format(value || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function getInstalmentStatus(instalment) {
  if (instalment.status === "paid") return "paid";
  if (
    instalment.paidAmount > 0 &&
    instalment.paidAmount < instalment.amount
  ) {
    return "partial";
  }
  if (
    instalment.dueDate &&
    new Date(instalment.dueDate).getTime() < Date.now() &&
    instalment.paidAmount < instalment.amount
  ) {
    return "overdue";
  }
  return instalment.status || "pending";
}

function getDuesPayload(response) {
  return response?.data?.data;
}

function AddStudentModal({ onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [email, setEmail] = useState("");
  const [batchId, setBatchId] = useState("");
  const batchesQuery = useQuery({
    queryKey: ["batches"],
    queryFn: getBatches,
  });
  const batches = batchesQuery.data?.data?.data ?? EMPTY_STUDENTS;

  const mutation = useMutation({
    mutationFn: createStudent,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["students"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] }),
      ]);
      showToast("Student added successfully.");
      onClose();
    },
  });

  const submit = (event) => {
    event.preventDefault();
    mutation.mutate({
      name: name.trim(),
      phone: phone.trim(),
      parentPhone: parentPhone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      batchId,
    });
  };

  return (
    <Modal className="max-w-lg" onClose={onClose} titleId="add-student-title">
        <h2 className="text-xl font-bold text-slate-900" id="add-student-title">
          Add student
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter the student details and assign a batch.
        </p>

        {batchesQuery.isLoading && (
          <p className="mt-4 text-sm text-slate-500">Loading batches...</p>
        )}
        {batchesQuery.isError && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {batchesQuery.error.response?.data?.error?.message ||
              "Unable to load batches. Please try again."}
          </p>
        )}

        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="student-name"
            >
              Student name
            </label>
            <input
              autoComplete="name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="student-name"
              minLength="2"
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="student-email"
            >
              Parent / student email (optional)
            </label>
            <input
              autoComplete="email"
              className="tabular-nums w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="student-email"
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              value={email}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="student-phone"
            >
              Phone
            </label>
            <input
              autoComplete="tel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="student-phone"
              onChange={(event) => setPhone(event.target.value)}
              required
              value={phone}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="student-parent-phone"
            >
              Parent phone
            </label>
            <input
              autoComplete="tel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="student-parent-phone"
              onChange={(event) => setParentPhone(event.target.value)}
              required
              value={parentPhone}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="student-batch"
            >
              Batch
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              disabled={batchesQuery.isLoading || batchesQuery.isError}
              id="student-batch"
              onChange={(event) => setBatchId(event.target.value)}
              required
              value={batchId}
            >
              <option value="">Select a batch</option>
              {batches.map((batch) => (
                <option key={batch._id} value={batch._id}>
                  {batch.name} · {batch.subject}
                </option>
              ))}
            </select>
            {batchesQuery.isSuccess && batches.length === 0 && (
              <p className="mt-1 text-xs text-amber-700">
                Create a batch before adding students.
              </p>
            )}
          </div>

          {mutation.isError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {mutation.error.response?.data?.error?.message ||
                "Unable to add student. Please check the details and try again."}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              disabled={mutation.isPending}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                mutation.isPending ||
                batchesQuery.isLoading ||
                batchesQuery.isError ||
                batches.length === 0
              }
              type="submit"
            >
              {mutation.isPending ? "Adding..." : "Add student"}
            </button>
          </div>
        </form>
    </Modal>
  );
}

function StudentDetail({ student, onClose, onRecordPayment }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const duesQuery = useQuery({
    queryKey: ["studentDues", student._id],
    queryFn: () => getStudentDues(student._id),
  });

  const voidMutation = useMutation({
    mutationFn: voidPayment,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["studentDues", student._id],
        }),
        queryClient.invalidateQueries({ queryKey: ["students"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] }),
      ]);
    },
  });

  const dues = getDuesPayload(duesQuery.data);

  const handleVoid = (payment) => {
    const confirmed = window.confirm(
      `Void payment ${payment.receiptNumber || "without a receipt number"} for ${formatAmount(payment.amount)}?`,
    );
    if (!confirmed) return;
    const reason = window.prompt("Optional reason for voiding this payment:") ?? "";
    voidMutation.mutate({ paymentId: payment._id, reason: reason.trim() });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/40">
      <section
        aria-labelledby="student-detail-title"
        aria-modal="true"
        className="flex h-full w-full max-w-3xl flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-xl"
        role="dialog"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-7">
          <div>
            <p className="text-sm font-medium text-teal-700">Student details</p>
            <h2
              className="mt-1 text-xl font-bold text-slate-900"
              id="student-detail-title"
            >
              {student.name}
            </h2>
            {student.studentCode && (
              <span className="tabular-nums mt-2 inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 ring-1 ring-inset ring-teal-200">
                {student.studentCode}
              </span>
            )}
            <p className="mt-1 text-sm text-slate-500">{student.phone}</p>
          </div>
          <div className="flex gap-2">
            <button
            className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              onClick={onRecordPayment}
              type="button"
            >
              Record payment
            </button>
            <button
              aria-label="Close student details"
              className="rounded-lg border border-slate-300 px-3 py-2 text-slate-600 hover:bg-slate-50"
              onClick={onClose}
              type="button"
            >
              Close
            </button>
          </div>
        </div>

        {duesQuery.isLoading && (
          <p className="p-7 text-sm text-slate-500">Loading student dues...</p>
        )}
        {duesQuery.isError && (
          <p className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
            {duesQuery.error.response?.data?.message ||
              "Unable to load student dues."}
          </p>
        )}

        {dues && (
          <div className="space-y-8 p-5 sm:p-7">
            <section aria-label="Student fee summary" className="grid grid-cols-3 gap-3">
              {[
                ["Total fee", dues.summary?.totalFee ?? dues.feePlan?.totalFee ?? 0],
                [
                  "Paid",
                  dues.summary?.totalPaid ??
                    dues.instalments.reduce(
                      (sum, instalment) => sum + instalment.paidAmount,
                      0,
                    ),
                ],
                [
                  "Pending",
                  dues.summary?.totalPending ??
                    dues.instalments.reduce(
                      (sum, instalment) =>
                        sum + instalment.amount - instalment.paidAmount,
                      0,
                    ),
                ],
              ].map(([label, amount]) => (
                <article
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4"
                  key={label}
                >
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">
                    {formatAmount(amount)}
                  </p>
                </article>
              ))}
            </section>

            <section>
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Instalment schedule
              </h3>
              {dues.instalments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  No instalments found.
                </p>
              ) : (
                <>
                <div className="space-y-2 md:hidden">
                  {dues.instalments.map((instalment) => (
                    <article className="rounded-lg border border-slate-200 bg-white p-3" key={instalment._id}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums text-sm font-medium">{formatDate(instalment.dueDate)}</span>
                        <StatusPill status={getInstalmentStatus(instalment)} />
                      </div>
                      <div className="tabular-nums mt-2 flex justify-between text-sm text-slate-600">
                        <span>Amount {formatAmount(instalment.amount)}</span>
                        <span>Paid {formatAmount(instalment.paidAmount)}</span>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Due date</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Paid</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dues.instalments.map((instalment) => (
                        <tr key={instalment._id}>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {formatDate(instalment.dueDate)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {formatAmount(instalment.amount)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {formatAmount(instalment.paidAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={getInstalmentStatus(instalment)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </section>

            <section>
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Payment history
              </h3>
              {dues.payments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                  No payments recorded.
                </p>
              ) : (
                <>
                <div className="space-y-2 md:hidden">
                  {dues.payments.map((payment) => (
                    <article className="rounded-lg border border-slate-200 bg-white p-3" key={payment._id}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="tabular-nums break-all text-xs font-semibold text-slate-800">{payment.receiptNumber || "—"}</p>
                          <p className="tabular-nums mt-1 text-sm font-bold">{formatAmount(payment.amount)}</p>
                        </div>
                        <StatusPill status={payment.status === "completed" ? "paid" : payment.status} />
                      </div>
                      <div className="tabular-nums mt-2 flex justify-between gap-2 text-xs text-slate-500">
                        <span className="capitalize">{payment.mode?.replace("_", " ") || "—"}</span>
                        <span>{formatDate(payment.paidAt || payment.createdAt)}</span>
                      </div>
                      {user?.role === "owner" && payment.status !== "voided" && (
                        <button
                          className="mt-3 w-full rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-50"
                          disabled={voidMutation.isPending}
                          onClick={() => handleVoid(payment)}
                          type="button"
                        >Void payment</button>
                      )}
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Receipt #</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Mode</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dues.payments.map((payment) => (
                        <tr key={payment._id}>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {payment.receiptNumber || "—"}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {formatAmount(payment.amount)}
                          </td>
                          <td className="px-4 py-3 capitalize text-slate-700">
                            {payment.mode?.replace("_", " ") || "—"}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-slate-700">
                            {formatDate(payment.paidAt || payment.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusPill status={payment.status === "completed" ? "paid" : payment.status} />
                          </td>
                          <td className="px-4 py-3">
                            {user?.role === "owner" && payment.status !== "voided" && (
                              <button
                                className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                disabled={voidMutation.isPending}
                                onClick={() => handleVoid(payment)}
                                type="button"
                              >
                                Void
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
              {voidMutation.isError && (
                <p className="mt-3 text-sm text-red-700" role="alert">
                  {voidMutation.error.response?.data?.message ||
                    "Unable to void payment. Please try again."}
                </p>
              )}
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [batch, setBatch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const batchesQuery = useQuery({ queryKey: ["batches"], queryFn: getBatches });
  const batches = batchesQuery.data?.data?.data ?? EMPTY_STUDENTS;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debouncedSearch, batch, status]);

  const listFilters = {
    search: debouncedSearch || undefined,
    batch: batch || undefined,
    status: status || undefined,
    page,
    limit: 20,
  };

  const studentsQuery = useQuery({
    queryKey: ["students", listFilters],
    queryFn: () => getStudents(listFilters),
  });

  const students = studentsQuery.data?.data?.data ?? EMPTY_STUDENTS;
  const filteredStudents = students;
  const pagination = studentsQuery.data?.data?.pagination;

  const duesQueries = useQueries({
    queries: filteredStudents.map((student) => ({
      queryKey: ["studentDues", student._id],
      queryFn: () => getStudentDues(student._id),
    })),
  });

  const handleOpenDetails = (student) => {
    setSelectedStudent(student);
    setShowPaymentModal(false);
  };

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-teal-700">Directory</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Students
          </h1>
        </div>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(16rem,1fr)_14rem_12rem_auto]">
          <label>
            <span className="sr-only">Search students by name, phone, or student ID</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, phone, or ID..."
              type="search"
              value={search}
            />
          </label>
          <select
            aria-label="Filter students by batch"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            disabled={batchesQuery.isLoading || batchesQuery.isError}
            onChange={(event) => setBatch(event.target.value)}
            value={batch}
          >
            <option value="">All batches</option>
            {batches.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </select>
          <select
            aria-label="Filter students by status"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            onChange={(event) => setStatus(event.target.value)}
            value={status}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button
            className="whitespace-nowrap rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 sm:col-span-2 lg:col-span-1"
            onClick={() => setShowAddStudentModal(true)}
            type="button"
          >
            + Add Student
          </button>
      </div>
      {batchesQuery.isError && (
        <p className="mb-4 text-sm text-rose-700" role="alert">
          Unable to load batches for filtering.
        </p>
      )}

      {studentsQuery.isLoading && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <SkeletonLoader className="h-28" key={item} />)}
        </div>
      )}
      {studentsQuery.isError && (
        <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
          {studentsQuery.error.response?.data?.message ||
            "Unable to load students."}
        </p>
      )}
      {studentsQuery.isSuccess && filteredStudents.length > 0 && (
        <>
        <div className="space-y-3 md:hidden">
          {filteredStudents.map((student, index) => {
            const dues = getDuesPayload(duesQueries[index]?.data);
            const instalments = dues?.instalments || [];
            const totalFee = dues?.feePlan?.totalFee ?? instalments.reduce((sum, item) => sum + item.amount, 0);
            const paid = instalments.reduce((sum, item) => sum + item.paidAmount, 0);
            return (
              <article className="rounded-xl border border-slate-200 bg-white p-4" key={student._id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-slate-900">{student.name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{student.batchId?.name || "—"} · {student.phone}</p>
                    <p className="tabular-nums mt-1 text-xs text-teal-800">{student.studentCode || "—"}</p>
                  </div>
                  <StatusPill status={student.status} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-sm">
                  <div><p className="text-xs text-slate-500">Total</p><p className="tabular-nums font-semibold">{formatAmount(totalFee)}</p></div>
                  <div><p className="text-xs text-slate-500">Paid</p><p className="tabular-nums font-semibold">{formatAmount(paid)}</p></div>
                  <div><p className="text-xs text-slate-500">Pending</p><p className="tabular-nums font-semibold">{formatAmount(Math.max(totalFee - paid, 0))}</p></div>
                </div>
                <button
                  className="mt-3 w-full rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50"
                  onClick={() => handleOpenDetails(student)}
                  type="button"
                >
                  View dues
                </button>
              </article>
            );
          })}
        </div>
        <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {[
                  "Student name",
                  "Student ID",
                  "Batch",
                  "Phone",
                  "Total fee",
                  "Paid",
                  "Pending",
                  "Status",
                  "",
                ].map((heading) => (
                  <th className="px-4 py-3.5 font-semibold" key={heading || "action"}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student, index) => {
                const dues = getDuesPayload(duesQueries[index]?.data);
                const instalments = dues?.instalments || [];
                const totalFee =
                  dues?.feePlan?.totalFee ??
                  instalments.reduce((sum, item) => sum + item.amount, 0);
                const paid = instalments.reduce(
                  (sum, item) => sum + item.paidAmount,
                  0,
                );
                const pending = Math.max(totalFee - paid, 0);

                return (
                  <tr
                    className="transition hover:bg-slate-50"
                    key={student._id}
                  >
                    <td className="px-4 py-4 font-semibold text-slate-900">
                      {student.name}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      <span className="tabular-nums">{student.studentCode || "—"}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {student.batchId?.name || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {student.phone || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <span className="tabular-nums">{duesQueries[index]?.isLoading ? "…" : formatAmount(totalFee)}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <span className="tabular-nums">{duesQueries[index]?.isLoading ? "…" : formatAmount(paid)}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <span className="tabular-nums">{duesQueries[index]?.isLoading ? "…" : formatAmount(pending)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={student.status} />
                    </td>
                    <td className="px-4 py-4">
                      <button
                        className="whitespace-nowrap rounded-lg border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50"
                        onClick={() => handleOpenDetails(student)}
                        type="button"
                      >
                        View dues
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
      {studentsQuery.isSuccess && pagination?.totalPages > 1 && (
        <nav aria-label="Student list pages" className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Page <span className="tabular-nums">{pagination.page}</span> of{" "}
            <span className="tabular-nums">{pagination.totalPages}</span>
            <span className="hidden sm:inline"> · {pagination.total} students</span>
          </p>
          <div className="flex gap-2">
            <button
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              disabled={page <= 1 || studentsQuery.isFetching}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              type="button"
            >
              Previous
            </button>
            <button
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
              disabled={page >= pagination.totalPages || studentsQuery.isFetching}
              onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
              type="button"
            >
              Next
            </button>
          </div>
        </nav>
      )}
      {studentsQuery.isSuccess && filteredStudents.length === 0 && (
        <EmptyState
          title={search ? "No students match your search" : "No students yet"}
          description={search ? "Try another name, phone, or student ID." : "Students added to this institute will appear here."}
        />
      )}

      {selectedStudent && (
        <StudentDetail
          onClose={() => {
            setSelectedStudent(null);
            setShowPaymentModal(false);
          }}
          onRecordPayment={() => setShowPaymentModal(true)}
          student={selectedStudent}
        />
      )}
      {selectedStudent && showPaymentModal && (
        <PaymentModal
          onClose={() => setShowPaymentModal(false)}
          student={selectedStudent}
        />
      )}
      {showAddStudentModal && (
        <AddStudentModal onClose={() => setShowAddStudentModal(false)} />
      )}
    </div>
  );
}
