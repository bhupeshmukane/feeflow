import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getAuditLogs } from "../api/feeflow";

const EMPTY_LOGS = [];
const actions = [
  { value: "", label: "All actions" },
  { value: "PAYMENT_RECORDED", label: "Payment recorded" },
  { value: "PAYMENT_VOIDED", label: "Payment voided" },
  { value: "SCHEDULE_CREATED", label: "Schedule created" },
];

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

function actionLabel(action) {
  return actions.find((option) => option.value === action)?.label || action;
}

function metadataDetails(metadata) {
  if (!metadata || Object.keys(metadata).length === 0) return null;
  return Object.entries(metadata)
    .map(([key, value]) => {
      const printable =
        typeof value === "object" && value !== null
          ? JSON.stringify(value)
          : String(value);
      return `${key}: ${printable}`;
    })
    .join(" · ");
}

export default function AuditLogPage() {
  const [action, setAction] = useState("");
  const logsQuery = useQuery({
    queryKey: ["auditLogs", action],
    queryFn: () => getAuditLogs(action ? { action } : undefined),
  });
  const logs = logsQuery.data?.data?.data ?? EMPTY_LOGS;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-teal-700">Administration</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Audit trail
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            A chronological record of payment and schedule activity.
          </p>
        </div>
        <label className="text-sm font-medium text-slate-700">
          <span className="sr-only">Filter audit logs by action</span>
          <select
            className="min-w-52 rounded-lg border border-slate-300 bg-white px-3 py-2.5"
            onChange={(event) => setAction(event.target.value)}
            value={action}
          >
            {actions.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {logsQuery.isLoading && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading audit trail...
        </p>
      )}
      {logsQuery.isError && (
        <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
          {logsQuery.error.response?.data?.message ||
            "Unable to load audit trail."}
        </p>
      )}
      {logsQuery.isSuccess && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {["Timestamp", "Actor & role", "Action", "Summary", "Reason / details"].map(
                  (heading) => (
                    <th className="px-4 py-3.5 font-semibold" key={heading}>
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">
                      {log.actorName}
                    </p>
                    <span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-600">
                      {log.actorRole}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex whitespace-nowrap rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 ring-1 ring-inset ring-teal-200">
                      {actionLabel(log.action)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-700">{log.summary}</td>
                  <td className="max-w-sm px-4 py-4 text-slate-600">
                    {log.reason && <p>{log.reason}</p>}
                    {metadataDetails(log.metadata) && (
                      <p className={log.reason ? "mt-1 text-xs text-slate-500" : ""}>
                        {metadataDetails(log.metadata)}
                      </p>
                    )}
                    {!log.reason && !metadataDetails(log.metadata) && "—"}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td className="px-4 py-10 text-center text-slate-500" colSpan="5">
                    No audit events found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
