import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  createFollowUp,
  getStudents,
  getTodayFollowUps,
} from "../api/feeflow";

const EMPTY_LIST = [];
const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const channels = [
  { value: "call", label: "Call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "in_person", label: "In person" },
];

const outcomes = [
  { value: "promised", label: "Promised" },
  { value: "paid", label: "Paid" },
  { value: "not_reachable", label: "Not reachable" },
  { value: "disputed", label: "Disputed" },
];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function LogFollowUpModal({ students, onClose }) {
  const queryClient = useQueryClient();
  const [studentId, setStudentId] = useState("");
  const [channel, setChannel] = useState("call");
  const [outcome, setOutcome] = useState("promised");
  const [nextActionDate, setNextActionDate] = useState("");
  const [notes, setNotes] = useState("");

  const mutation = useMutation({
    mutationFn: createFollowUp,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["todayFollowUps"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] }),
      ]);
      onClose();
    },
  });

  const submit = (event) => {
    event.preventDefault();
    mutation.mutate({
      studentId,
      channel,
      outcome,
      ...(nextActionDate ? { nextActionDate } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        aria-labelledby="follow-up-modal-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        role="dialog"
      >
        <h2
          className="text-xl font-bold text-slate-900"
          id="follow-up-modal-title"
        >
          Log follow-up
        </h2>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="follow-up-student"
            >
              Student
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              id="follow-up-student"
              onChange={(event) => setStudentId(event.target.value)}
              required
              value={studentId}
            >
              <option value="">Select a student</option>
              {students.map((student) => (
                <option key={student._id} value={student._id}>
                  {student.name} — {student.phone}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="follow-up-channel"
              >
                Channel
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
                id="follow-up-channel"
                onChange={(event) => setChannel(event.target.value)}
                value={channel}
              >
                {channels.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="follow-up-outcome"
              >
                Outcome
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
                id="follow-up-outcome"
                onChange={(event) => setOutcome(event.target.value)}
                required
                value={outcome}
              >
                {outcomes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="follow-up-date"
            >
              Next follow-up date
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="follow-up-date"
              onChange={(event) => setNextActionDate(event.target.value)}
              type="date"
              value={nextActionDate}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="follow-up-notes"
            >
              Notes
            </label>
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
              id="follow-up-notes"
              onChange={(event) => setNotes(event.target.value)}
              rows="3"
              value={notes}
            />
          </div>

          {mutation.isError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {getErrorMessage(mutation.error, "Unable to log follow-up.")}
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
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              disabled={mutation.isPending || students.length === 0}
              type="submit"
            >
              {mutation.isPending ? "Saving..." : "Save follow-up"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function FollowUpsPage() {
  const [showForm, setShowForm] = useState(false);
  const followUpsQuery = useQuery({
    queryKey: ["todayFollowUps"],
    queryFn: getTodayFollowUps,
  });
  const studentsQuery = useQuery({
    queryKey: ["students"],
    queryFn: () => getStudents(),
  });

  const followUpData = followUpsQuery.data?.data?.data;
  const logs = followUpData?.recentLogs ?? EMPTY_LIST;
  const dueToday = followUpData?.dueToday ?? EMPTY_LIST;
  const students = studentsQuery.data?.data?.data ?? EMPTY_LIST;

  const studentsById = useMemo(
    () => new Map(students.map((student) => [student._id, student])),
    [students],
  );
  const duesByStudentId = useMemo(
    () => new Map(dueToday.map((entry) => [entry.student?._id, entry])),
    [dueToday],
  );
  const rows = useMemo(
    () => [
      ...dueToday.map((entry) => ({
        key: `due-${entry.student?._id}`,
        studentId: String(entry.student?._id),
        studentName: entry.student?.name || "Unknown",
        followUpDate: entry.oldestDueDate,
        status: "overdue",
        notes: `${entry.overdueCount} overdue instalment${entry.overdueCount === 1 ? "" : "s"} · ${entry.overdueAmount} outstanding`,
      })),
      ...logs.map((log) => {
        const studentId = log.studentId?._id || log.studentId;
        const student = studentsById.get(String(studentId));
        const dues = duesByStudentId.get(String(studentId));

        return {
          key: log._id,
          studentId: String(studentId),
          studentName: log.studentId?.name || student?.name || "Unknown",
          followUpDate: log.nextActionDate || log.createdAt,
          status: log.outcome,
          notes: log.notes || "—",
          dueContext: dues
            ? `${dues.overdueCount} overdue instalment${dues.overdueCount === 1 ? "" : "s"} · ${dues.overdueAmount}`
            : null,
        };
      }),
    ],
    [dueToday, duesByStudentId, logs, studentsById],
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-teal-700">Collections</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Follow-ups
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {dueToday.length} students have overdue instalments.
          </p>
        </div>
        <button
          className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          onClick={() => setShowForm(true)}
          type="button"
        >
          Log follow-up
        </button>
      </div>

      {(followUpsQuery.isLoading || studentsQuery.isLoading) && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading follow-ups...
        </p>
      )}
      {(followUpsQuery.isError || studentsQuery.isError) && (
        <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
          {getErrorMessage(
            followUpsQuery.error || studentsQuery.error,
            "Unable to load follow-ups.",
          )}
        </p>
      )}

      {followUpsQuery.isSuccess && studentsQuery.isSuccess && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {[
                  "Student name",
                  "Phone",
                  "Batch / due context",
                  "Follow-up date",
                  "Status",
                  "Notes",
                ].map((heading) => (
                  <th className="px-4 py-3.5 font-semibold" key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const student = studentsById.get(row.studentId);
                const context =
                  row.dueContext ||
                  (student?.batchId?.name ? `${student.batchId.name} batch` : "—");
                return (
                  <tr key={row.key}>
                    <td className="px-4 py-4 font-semibold text-slate-900">
                      {row.studentName}
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {student?.phone || "—"}
                    </td>
                    <td className="px-4 py-4 text-slate-600">{context}</td>
                    <td className="px-4 py-4 text-slate-600">
                      {formatDate(row.followUpDate)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                        {row.status?.replace("_", " ") || "—"}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-4 text-slate-600">
                      {row.notes}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-slate-500" colSpan="6">
                    No follow-up logs yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <LogFollowUpModal
          onClose={() => setShowForm(false)}
          students={students}
        />
      )}
    </div>
  );
}
