const statusStyles = {
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  valid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  partial: "bg-amber-50 text-amber-800 ring-amber-200",
  overdue: "bg-rose-50 text-rose-800 ring-rose-200",
  voided: "bg-slate-100 text-slate-700 ring-slate-300",
  pending: "bg-slate-100 text-slate-700 ring-slate-300",
};

const labels = {
  paid: "PAID",
  completed: "PAID",
  valid: "VALID",
  partial: "PARTIAL",
  overdue: "OVERDUE",
  voided: "VOIDED",
};

export default function StatusPill({ status }) {
  const normalized = String(status || "unknown").toLowerCase();
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide ring-1 ring-inset ${statusStyles[normalized] || statusStyles.pending}`}>
      {labels[normalized] || normalized.replaceAll("_", " ").toUpperCase()}
    </span>
  );
}
