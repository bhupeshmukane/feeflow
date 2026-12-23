import { useQuery } from "@tanstack/react-query";
import { getPayments } from "../api/feeflow";
import EmptyState from "../components/ui/EmptyState";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import StatusPill from "../components/ui/StatusPill";

const EMPTY_LIST = [];
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

export default function PaymentsPage() {
  const paymentsQuery = useQuery({
    queryKey: ["payments"],
    queryFn: getPayments,
  });
  const payments = paymentsQuery.data?.data?.data ?? EMPTY_LIST;

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6">
        <p className="text-sm font-medium text-teal-700">Collections</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Payments</h1>
        <p className="mt-1 text-sm text-slate-600">Recent payments recorded for this institute.</p>
      </header>

      {paymentsQuery.isLoading && (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => <SkeletonLoader className="h-24" key={item} />)}
        </div>
      )}
      {paymentsQuery.isError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
          {paymentsQuery.error.response?.data?.error?.message ||
            paymentsQuery.error.response?.data?.message ||
            "Unable to load payment history."}
        </p>
      )}
      {paymentsQuery.isSuccess && payments.length === 0 && (
        <EmptyState
          title="No payments recorded"
          description="Payments recorded for students will appear here."
        />
      )}
      {paymentsQuery.isSuccess && payments.length > 0 && (
        <>
          <div className="space-y-3 md:hidden">
            {payments.map((payment) => (
              <article className="rounded-xl border border-slate-200 bg-white p-4" key={payment._id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-slate-900">
                      {payment.studentId?.name || "Student"}
                    </h2>
                    <p className="tabular-nums mt-1 break-all text-xs text-slate-500">
                      {payment.receiptNumber || "Receipt unavailable"}
                    </p>
                  </div>
                  <StatusPill status={payment.status === "completed" ? "paid" : payment.status} />
                </div>
                <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-xs text-slate-500">Amount</p>
                    <p className="tabular-nums font-bold text-slate-900">
                      {money.format(payment.amount || 0)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="capitalize text-sm text-slate-700">
                      {payment.mode?.replaceAll("_", " ") || "—"}
                    </p>
                    <p className="tabular-nums mt-1 text-xs text-slate-500">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {["Receipt number", "Student", "Date", "Mode", "Amount", "Status"].map((heading) => (
                    <th className="px-4 py-3.5 font-semibold" key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="tabular-nums px-4 py-4 font-medium text-slate-800">{payment.receiptNumber || "—"}</td>
                    <td className="px-4 py-4 text-slate-800">
                      <p className="font-semibold">{payment.studentId?.name || "Student"}</p>
                      <p className="text-xs text-slate-500">{payment.studentId?.phone || "—"}</p>
                    </td>
                    <td className="tabular-nums px-4 py-4 text-slate-600">{formatDate(payment.paidAt || payment.createdAt)}</td>
                    <td className="px-4 py-4 capitalize text-slate-600">{payment.mode?.replaceAll("_", " ") || "—"}</td>
                    <td className="tabular-nums px-4 py-4 font-semibold text-slate-900">{money.format(payment.amount || 0)}</td>
                    <td className="px-4 py-4"><StatusPill status={payment.status === "completed" ? "paid" : payment.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
