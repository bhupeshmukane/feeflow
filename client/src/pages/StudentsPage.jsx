import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  createStudent,
  getBatches,
  getStudentDues,
  getStudents,
  voidPayment,
} from "../api/feeflow";
import PaymentModal from "../components/PaymentModal";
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

function StatusBadge({ status }) {
  const colors = {
    active: "bg-emerald-50 text-emerald-700",
    inactive: "bg-slate-100 text-slate-600",
    paid: "bg-emerald-50 text-emerald-700",
    partial: "bg-amber-50 text-amber-700",
    overdue: "bg-rose-50 text-rose-700",
    pending: "bg-slate-100 text-slate-600",
    completed: "bg-emerald-50 text-emerald-700",
    voided: "bg-rose-50 text-rose-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${colors[status] || "bg-slate-100 text-slate-600"}`}
    >
      {status || "unknown"}
    </span>
  );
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        aria-labelledby="add-student-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        role="dialog"
      >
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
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
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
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
      </section>
    </div>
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
      `Void payment ${payment.reference || "without a receipt number"} for ${formatAmount(payment.amount)}?`,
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
        className="flex h-full w-full max-w-3xl flex-col overflow-y-auto bg-white shadow-2xl"
        role="dialog"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-7">
          <div>
            <p className="text-sm font-medium text-indigo-600">Student details</p>
            <h2
              className="mt-1 text-xl font-bold text-slate-900"
              id="student-detail-title"
            >
              {student.name}
            </h2>
            {student.studentCode && (
              <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {student.studentCode}
              </span>
            )}
            <p className="mt-1 text-sm text-slate-500">{student.phone}</p>
          </div>
          <div className="flex gap-2">
            <button
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
                  <p className="mt-1 text-lg font-bold text-slate-900">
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
                <div className="overflow-x-auto rounded-xl border border-slate-200">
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
                          <td className="px-4 py-3 text-slate-700">
                            {formatDate(instalment.dueDate)}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {formatAmount(instalment.amount)}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {formatAmount(instalment.paidAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={getInstalmentStatus(instalment)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
                <div className="overflow-x-auto rounded-xl border border-slate-200">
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
                          <td className="px-4 py-3 text-slate-700">
                            {payment.receiptNumber || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {formatAmount(payment.amount)}
                          </td>
                          <td className="px-4 py-3 capitalize text-slate-700">
                            {payment.mode?.replace("_", " ") || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {formatDate(payment.paidAt || payment.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={payment.status} />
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
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);

  const studentsQuery = useQuery({
    queryKey: ["students"],
    queryFn: () => getStudents(),
  });

  const students = studentsQuery.data?.data?.data ?? EMPTY_STUDENTS;
  const filteredStudents = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return students;
    return students.filter(
      (student) =>
        student.name?.toLowerCase().includes(normalizedSearch) ||
        student.phone?.toLowerCase().includes(normalizedSearch),
    );
  }, [search, students]);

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
          <p className="text-sm font-medium text-indigo-600">Directory</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Students
          </h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="w-full sm:w-72">
            <span className="sr-only">Search students by name or phone</span>
            <input
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or phone..."
              type="search"
              value={search}
            />
          </label>
          <button
            className="whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            onClick={() => setShowAddStudentModal(true)}
            type="button"
          >
            + Add Student
          </button>
        </div>
      </div>

      {studentsQuery.isLoading && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading students...
        </p>
      )}
      {studentsQuery.isError && (
        <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
          {studentsQuery.error.response?.data?.message ||
            "Unable to load students."}
        </p>
      )}
      {studentsQuery.isSuccess && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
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
                      {student.studentCode || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {student.batchId?.name || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {student.phone || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {duesQueries[index]?.isLoading ? "…" : formatAmount(totalFee)}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {duesQueries[index]?.isLoading ? "…" : formatAmount(paid)}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      {duesQueries[index]?.isLoading ? "…" : formatAmount(pending)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={student.status} />
                    </td>
                    <td className="px-4 py-4">
                      <button
                        className="whitespace-nowrap rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                        onClick={() => handleOpenDetails(student)}
                        type="button"
                      >
                        View dues
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-slate-500" colSpan="9">
                    {search ? "No students match your search." : "No students found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
