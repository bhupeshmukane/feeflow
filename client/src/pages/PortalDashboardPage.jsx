import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPortalProfile, verifyPortalReceipt } from "../api/portal";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function amount(value) {
  return currency.format(value || 0);
}

function formatDate(value) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : dateTime.format(parsed);
}

function StatusBadge({ status }) {
  const color =
    status === "VALID" || status === "completed"
      ? "bg-emerald-50 text-emerald-700"
      : status === "VOIDED" || status === "voided"
        ? "bg-rose-50 text-rose-700"
        : "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>
      {status}
    </span>
  );
}

export default function PortalDashboardPage() {
  const navigate = useNavigate();
  const [receiptNumber, setReceiptNumber] = useState("");
  const profileQuery = useQuery({
    queryKey: ["portalProfile"],
    queryFn: getPortalProfile,
  });
  const verifyMutation = useMutation({ mutationFn: verifyPortalReceipt });
  const profile = profileQuery.data?.data?.data;

  const logout = () => {
    localStorage.removeItem("portalToken");
    navigate("/portal/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-indigo-600">
              FeeFlow Portal
            </p>
            <p className="text-sm text-slate-500">Student and parent account</p>
          </div>
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            onClick={logout}
            type="button"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
        {profileQuery.isLoading && (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Loading your account...
          </p>
        )}
        {profileQuery.isError && (
          <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
            {profileQuery.error.response?.data?.error?.message ||
              "Unable to load your portal details."}
          </p>
        )}
        {profile && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-indigo-600">Student profile</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">{profile.student.name}</h1>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                  {profile.student.studentCode}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                <span>{profile.student.email || "No email on file"}</span>
                <span>
                  {profile.student.batch?.name || "Batch unavailable"}
                  {profile.student.batch?.subject ? ` · ${profile.student.batch.subject}` : ""}
                </span>
              </div>
            </section>

            <section aria-label="Fee summary" className="grid gap-4 sm:grid-cols-3">
              {[
                ["Total fees", profile.summary.total],
                ["Paid", profile.summary.paid],
                ["Pending", profile.summary.pending],
              ].map(([label, value]) => (
                <article
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  key={label}
                >
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{amount(value)}</p>
                </article>
              ))}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Payment history</h2>
              {profile.payments.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No payments found.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-3 font-semibold">Receipt number</th>
                        <th className="px-3 py-3 font-semibold">Date</th>
                        <th className="px-3 py-3 font-semibold">Amount</th>
                        <th className="px-3 py-3 font-semibold">Mode</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profile.payments.map((payment) => (
                        <tr key={payment.receiptNumber}>
                          <td className="px-3 py-3 font-medium text-slate-800">
                            {payment.receiptNumber}
                          </td>
                          <td className="px-3 py-3 text-slate-600">{formatDate(payment.paidAt)}</td>
                          <td className="px-3 py-3 text-slate-700">{amount(payment.amount)}</td>
                          <td className="px-3 py-3 capitalize text-slate-600">
                            {payment.mode?.replace("_", " ")}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={payment.status === "voided" ? "VOIDED" : "VALID"} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Verify transaction number</h2>
              <form
                className="mt-3 flex flex-col gap-3 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  verifyMutation.mutate(receiptNumber.trim());
                }}
              >
                <input
                  aria-label="Transaction number"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  onChange={(event) => setReceiptNumber(event.target.value)}
                  placeholder="Enter TXN receipt number"
                  required
                  value={receiptNumber}
                />
                <button
                  className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={verifyMutation.isPending}
                  type="submit"
                >
                  {verifyMutation.isPending ? "Checking..." : "Verify"}
                </button>
              </form>
              {verifyMutation.data && (
                <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  Transaction status: <StatusBadge status={verifyMutation.data.data.data.status} />
                </p>
              )}
              {verifyMutation.isError && (
                <p className="mt-3 text-sm text-red-700" role="alert">
                  {verifyMutation.error.response?.data?.error?.message ||
                    "Unable to verify this transaction number."}
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Class schedule</h2>
              {profile.schedules.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No class schedule available.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-3 font-semibold">Day</th>
                        <th className="px-3 py-3 font-semibold">Time</th>
                        <th className="px-3 py-3 font-semibold">Teacher</th>
                        <th className="px-3 py-3 font-semibold">Room</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profile.schedules.map((schedule) => (
                        <tr key={`${schedule.dayOfWeek}-${schedule.startTime}-${schedule.teacherName}`}>
                          <td className="px-3 py-3 text-slate-700">{schedule.dayOfWeek}</td>
                          <td className="px-3 py-3 text-slate-700">
                            {schedule.startTime}–{schedule.endTime}
                          </td>
                          <td className="px-3 py-3 text-slate-600">{schedule.teacherName}</td>
                          <td className="px-3 py-3 text-slate-600">{schedule.roomName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
