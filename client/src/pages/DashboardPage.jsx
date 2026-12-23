import StatusPill from "../components/ui/StatusPill";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAnalyticsSummary } from "../api/feeflow";
import EmptyState from "../components/ui/EmptyState";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";

const EMPTY_LIST = [];
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatAmount(value) {
  return money.format(value || 0);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

function getErrorMessage(error) {
  return error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    "Unable to load analytics. Please try again.";
}

function KpiCard({ label, value }) {
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-sm font-medium text-slate-600">{label}</h2>
      <p className="tabular-nums mt-3 break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {value}
      </p>
    </article>
  );
}

export default function DashboardPage() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const hasAnalyticsAccess = user?.role === "owner" || user?.role === "staff";
  const analyticsQuery = useQuery({
    queryKey: ["analyticsSummary"],
    queryFn: getAnalyticsSummary,
    enabled: hasAnalyticsAccess,
  });
  const analytics = analyticsQuery.data?.data?.data;
  const overdueStudents = analytics?.overdueStudents ?? EMPTY_LIST;
  const monthlyTrend = analytics?.monthlyTrend ?? EMPTY_LIST;
  const recentAuditLogs = analytics?.recentAuditLogs ?? EMPTY_LIST;

  const copyReminder = async (student) => {
    const text = `Hello ${student.studentName}, this is a polite reminder that ${formatAmount(student.pendingAmount)} in fees is currently overdue. Please contact us if you have already made this payment. Thank you.`;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.");
      }
      await navigator.clipboard.writeText(text);
      showToast(`Reminder copied for ${student.studentName}.`);
    } catch (error) {
      showToast(error.message || "Unable to copy the reminder.", "error");
    }
  };

  if (!hasAnalyticsAccess) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
        Analytics access is available to owners and staff.
      </p>
    );
  }

  if (analyticsQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <div>
          <p className="text-sm font-medium text-teal-700">Overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Analytics dashboard</h1>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <SkeletonLoader className="h-28" key={item} />)}
        </div>
        <SkeletonLoader className="h-80" />
      </div>
    );
  }

  if (analyticsQuery.isError) {
    return (
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-5 text-2xl font-bold text-slate-900">Analytics dashboard</h1>
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
          {getErrorMessage(analyticsQuery.error)}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-teal-700">Overview</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Analytics dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">{analytics.instituteName || "FeeFlow"}</p>
        </div>
        <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
          Classes today: <span className="tabular-nums font-bold text-slate-900">{analytics.todayClassCount}</span>
        </p>
      </header>

      <section aria-label="Collection key performance indicators" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Collected this month" value={formatAmount(analytics.collectedThisMonth)} />
        <KpiCard label="Collected all time" value={formatAmount(analytics.collectedAllTime)} />
        <KpiCard label="Total pending" value={formatAmount(analytics.totalPending)} />
        <KpiCard label="Overdue students" value={String(analytics.overdueCount || 0)} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Collection trend</h2>
          <p className="mt-1 text-sm text-slate-500">Collections over the last six months</p>
        </div>
        {monthlyTrend.length > 0 ? (
          <div className="h-64 w-full sm:h-80" role="img" aria-label="Bar chart of collections by month">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 12 }} axisLine={{ stroke: "#CBD5E1" }} tickLine={false} />
                <YAxis
                  width={62}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => new Intl.NumberFormat("en-IN", { notation: "compact" }).format(value)}
                />
                <Tooltip formatter={(value) => [formatAmount(value), "Collected"]} />
                <Bar dataKey="total" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState title="No collection trend yet" description="Collection totals will appear after payments are recorded." />
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Overdue follow-ups</h2>
              <p className="mt-1 text-sm text-slate-500">Copy a polite reminder for a student with overdue fees.</p>
            </div>
            <StatusPill status="overdue" />
          </div>
          {overdueStudents.length === 0 ? (
            <EmptyState title="No overdue students" description="There are no active students with overdue instalments." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {overdueStudents.map((student) => (
                <li className="flex min-w-0 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between" key={student._id}>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{student.studentName}</p>
                    <p className="tabular-nums mt-0.5 break-all text-xs text-slate-500">{student.studentCode}</p>
                    <p className="tabular-nums mt-1 text-sm font-semibold text-slate-800">
                      Pending {formatAmount(student.pendingAmount)}
                    </p>
                  </div>
                  <button
                    className="w-full shrink-0 rounded-lg border border-teal-200 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50 focus-visible:outline-teal-700 sm:w-auto"
                    onClick={() => copyReminder(student)}
                    type="button"
                  >
                    Copy reminder
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Recent audit activity</h2>
          {recentAuditLogs.length === 0 ? (
            <EmptyState title="No recent activity" description="Audited actions will appear here." />
          ) : (
            <ol className="space-y-4">
              {recentAuditLogs.map((entry, index) => (
                <li className="border-l-2 border-teal-700 pl-3" key={`${entry.createdAt}-${index}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-teal-900 ring-1 ring-inset ring-teal-200">
                      {entry.action?.replaceAll("_", " ")}
                    </span>
                    <time className="tabular-nums text-xs text-slate-500" dateTime={entry.createdAt}>
                      {formatDate(entry.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-800">{entry.summary}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{entry.actorName} · {entry.actorRole}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
