import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getPortalProfile, verifyPortalReceipt } from "../api/portal";
import ReceiptPrintView from "../components/ReceiptPrintView";
import EmptyState from "../components/ui/EmptyState";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import StatusPill from "../components/ui/StatusPill";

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

export default function PortalDashboardPage() {
  const navigate = useNavigate();
  const [receiptNumber, setReceiptNumber] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState(null);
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
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-teal-700">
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
            <SkeletonLoader className="h-28" />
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
              <p className="text-sm font-medium text-teal-700">Student profile</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">{profile.student.name}</h1>
                <span className="tabular-nums break-all rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-900 ring-1 ring-inset ring-teal-200">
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
                  <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{amount(value)}</p>
                </article>
              ))}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Payment history</h2>
              {profile.payments.length === 0 ? (
                <EmptyState title="No payments found" description="Your receipts will appear here after payments are recorded." />
              ) : (
                <>
                <div className="mt-4 space-y-3 md:hidden">
                  {profile.payments.map((payment) => (
                    <article className="rounded-lg border border-slate-200 p-3" key={payment.receiptNumber}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="tabular-nums min-w-0 break-all text-xs font-semibold text-slate-800">{payment.receiptNumber}</p>
                        <StatusPill status={payment.status === "voided" ? "voided" : "valid"} />
                      </div>
                      <p className="tabular-nums mt-2 text-lg font-bold text-slate-900">{amount(payment.amount)}</p>
                      <div className="tabular-nums mt-1 flex justify-between gap-2 text-xs text-slate-500">
                        <span className="capitalize">{payment.mode?.replace("_", " ")}</span>
                        <span>{formatDate(payment.paidAt)}</span>
                      </div>
                      <button
                        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        onClick={() => setSelectedReceipt(payment)}
                        type="button"
                      >
                        Print Receipt
                      </button>
                    </article>
                  ))}
                </div>
                <div className="mt-4 hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-3 font-semibold">Receipt number</th>
                        <th className="px-3 py-3 font-semibold">Date</th>
                        <th className="px-3 py-3 font-semibold">Amount</th>
                        <th className="px-3 py-3 font-semibold">Mode</th>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-3 py-3 font-semibold">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profile.payments.map((payment) => (
                        <tr key={payment.receiptNumber}>
                          <td className="px-3 py-3 font-medium text-slate-800">
                            {payment.receiptNumber}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-slate-600">{formatDate(payment.paidAt)}</td>
                          <td className="tabular-nums px-3 py-3 text-slate-700">{amount(payment.amount)}</td>
                          <td className="px-3 py-3 capitalize text-slate-600">
                            {payment.mode?.replace("_", " ")}
                          </td>
                          <td className="px-3 py-3">
                            <StatusPill status={payment.status === "voided" ? "voided" : "valid"} />
                          </td>
                          <td className="px-3 py-3">
                            <button
                              className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              onClick={() => setSelectedReceipt(payment)}
                              type="button"
                            >
                              Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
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
                  className="tabular-nums min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                  onChange={(event) => setReceiptNumber(event.target.value)}
                  placeholder="Enter TXN receipt number"
                  required
                  value={receiptNumber}
                />
                <button
                  className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                  disabled={verifyMutation.isPending}
                  type="submit"
                >
                  {verifyMutation.isPending ? "Checking..." : "Verify"}
                </button>
              </form>
              {verifyMutation.data && (
                <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  Transaction status: <StatusPill status={verifyMutation.data.data.data.status.toLowerCase()} />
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
                <EmptyState title="No class schedule available" />
              ) : (
                <>
                <div className="mt-4 space-y-2 md:hidden">
                  {profile.schedules.map((schedule) => (
                    <article className="rounded-lg border border-slate-200 p-3" key={`${schedule.dayOfWeek}-${schedule.startTime}-${schedule.teacherName}`}>
                      <div className="flex justify-between gap-2">
                        <p className="font-semibold text-slate-900">{schedule.dayOfWeek}</p>
                        <p className="tabular-nums text-sm text-slate-700">{schedule.startTime}–{schedule.endTime}</p>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{schedule.teacherName} · {schedule.roomName}</p>
                    </article>
                  ))}
                </div>
                <div className="mt-4 hidden overflow-x-auto md:block">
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
                </>
              )}
            </section>
          </>
        )}
      </div>
      {selectedReceipt && (
        <ReceiptPrintView
          instituteName="FeeFlow"
          onClose={() => setSelectedReceipt(null)}
          payment={selectedReceipt}
          student={profile?.student}
        />
      )}
    </main>
  );
}
