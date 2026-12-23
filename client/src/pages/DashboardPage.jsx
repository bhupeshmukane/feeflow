import { useQuery } from "@tanstack/react-query";
import { getDashboardSummary, getTodayFollowUps } from "../api/feeflow";

const numberFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const metrics = [
  {
    key: "totalCollected",
    label: "Total Collected",
    format: (value) => numberFormat.format(value || 0),
    color: "text-slate-900",
  },
  {
    key: "totalPending",
    label: "Total Pending",
    format: (value) => numberFormat.format(value || 0),
    color: "text-slate-900",
  },
  {
    key: "totalOverdue",
    label: "Overdue Amount",
    format: (value) => numberFormat.format(value || 0),
    color: "text-slate-900",
  },
];

function QueryMessage({ children, isError, isLoading }) {
  if (isLoading) {
    return (
      <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        Loading dashboard...
      </p>
    );
  }

  if (isError) {
    return (
      <p
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
        role="alert"
      >
        {children}
      </p>
    );
  }

  return null;
}

export default function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ["dashboardSummary"],
    queryFn: getDashboardSummary,
  });
  const followUpsQuery = useQuery({
    queryKey: ["today-follow-ups"],
    queryFn: getTodayFollowUps,
  });

  const isLoading = summaryQuery.isLoading || followUpsQuery.isLoading;
  const isError = summaryQuery.isError || followUpsQuery.isError;

  if (isLoading || isError) {
    return (
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <QueryMessage isError={isError} isLoading={isLoading}>
          {summaryQuery.error?.response?.data?.message ||
            followUpsQuery.error?.response?.data?.message ||
            "Unable to load dashboard data. Please try again."}
        </QueryMessage>
      </div>
    );
  }

  const summary = summaryQuery.data.data.data;
  const todayFollowUps = followUpsQuery.data.data.data.dueToday?.length || 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-7">
        <p className="text-sm font-medium text-teal-700">Overview</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
      </div>

      <section
        aria-label="Dashboard key performance indicators"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map(({ key, label, format, color }) => (
          <article
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            key={key}
          >
            <h2 className="text-sm font-medium text-slate-500">{label}</h2>
            <p className={`mt-3 text-2xl font-bold tracking-tight ${color}`}>
              {format(summary[key])}
            </p>
          </article>
        ))}
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-medium text-slate-500">
            Today&apos;s Follow-ups
          </h2>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {todayFollowUps}
          </p>
        </article>
      </section>
    </div>
  );
}
