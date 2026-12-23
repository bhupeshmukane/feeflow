import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { exportPayments, getAnalyticsSummary, getBatches, getPayments } from "../api/feeflow";
import ReceiptPrintView from "../components/ReceiptPrintView";
import EmptyState from "../components/ui/EmptyState";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import StatusPill from "../components/ui/StatusPill";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";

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

function Pagination({ page, pagination, isFetching, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <nav aria-label="Payment list pages" className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">
        Page <span className="tabular-nums">{pagination.page}</span> of{" "}
        <span className="tabular-nums">{pagination.totalPages}</span>
        <span className="hidden sm:inline"> · {pagination.total} payments</span>
      </p>
      <div className="flex gap-2">
        <button
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
          disabled={page <= 1 || isFetching}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          Previous
        </button>
        <button
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
          disabled={page >= pagination.totalPages || isFetching}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default function PaymentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [batch, setBatch] = useState("");
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const batchesQuery = useQuery({ queryKey: ["batches"], queryFn: getBatches });
  const instituteQuery = useQuery({
    queryKey: ["analyticsSummary"],
    queryFn: getAnalyticsSummary,
    enabled: user?.role === "owner" || user?.role === "staff",
  });
  const instituteName = instituteQuery.data?.data?.data?.instituteName || "FeeFlow";

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => setPage(1), [debouncedSearch, batch, status, mode, startDate, endDate]);

  const filters = {
    search: debouncedSearch || undefined,
    batch: batch || undefined,
    status: status || undefined,
    mode: mode || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    limit: 20,
  };
  const paymentsQuery = useQuery({
    queryKey: ["payments", filters],
    queryFn: () => getPayments(filters),
  });
  const payments = paymentsQuery.data?.data?.data ?? EMPTY_LIST;
  const pagination = paymentsQuery.data?.data?.pagination;

  const downloadCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const exportFilters = Object.fromEntries(
        Object.entries(filters).filter(([key]) => key !== "page" && key !== "limit"),
      );
      const response = await exportPayments(exportFilters);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "feeflow-payments.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Payment CSV downloaded.");
    } catch (error) {
      showToast(
        error.response?.data?.error?.message || "Unable to export payments. Please try again.",
        "error",
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-teal-700">Collections</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Payments</h1>
          <p className="mt-1 text-sm text-slate-600">Recent payments recorded for this institute.</p>
        </div>
        {user?.role === "owner" && (
          <button
            className="w-full rounded-lg border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 sm:w-auto"
            disabled={exporting}
            onClick={downloadCsv}
            type="button"
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        )}
      </header>

      <section aria-label="Payment filters" className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="sm:col-span-2 lg:col-span-3">
          <span className="sr-only">Search payments</span>
          <input
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search receipt, student, phone, or reference..."
            type="search"
            value={search}
          />
        </label>
        <select
          aria-label="Filter payments by batch"
          className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          disabled={batchesQuery.isLoading || batchesQuery.isError}
          onChange={(event) => setBatch(event.target.value)}
          value={batch}
        >
          <option value="">All batches</option>
          {(batchesQuery.data?.data?.data ?? EMPTY_LIST).map((item) => (
            <option key={item._id} value={item._id}>{item.name}</option>
          ))}
        </select>
        <select
          aria-label="Filter payments by status"
          className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          onChange={(event) => setStatus(event.target.value)}
          value={status}
        >
          <option value="">All statuses</option>
          <option value="completed">Paid</option>
          <option value="voided">Voided</option>
        </select>
        <select
          aria-label="Filter payments by mode"
          className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          onChange={(event) => setMode(event.target.value)}
          value={mode}
        >
          <option value="">All modes</option>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="card">Card</option>
        </select>
        <label className="min-w-0">
          <span className="mb-1 block text-xs font-medium text-slate-600">From date</span>
          <input
            aria-label="Payments from date"
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            onChange={(event) => setStartDate(event.target.value)}
            type="date"
            value={startDate}
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-xs font-medium text-slate-600">To date</span>
          <input
            aria-label="Payments to date"
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
            type="date"
            value={endDate}
          />
        </label>
      </section>
      {batchesQuery.isError && (
        <p className="mb-4 text-sm text-rose-700" role="alert">Unable to load batches for filtering.</p>
      )}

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
        <EmptyState title="No payments found" description="Try changing your search or filters." />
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
                    <p className="tabular-nums mt-1 break-all text-xs text-slate-500">
                      {payment.studentId?.studentCode || "Student ID unavailable"}
                    </p>
                  </div>
                  <StatusPill status={payment.status === "completed" ? "paid" : payment.status} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Amount</p>
                    <p className="tabular-nums font-bold text-slate-900">{money.format(payment.amount || 0)}</p>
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
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {["Receipt number", "Student", "Date", "Mode", "Amount", "Status", "Receipt"].map((heading) => (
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
                      <p className="tabular-nums text-xs text-slate-500">{payment.studentId?.studentCode || "—"}</p>
                      <p className="text-xs text-slate-500">{payment.studentId?.phone || "—"}</p>
                    </td>
                    <td className="tabular-nums px-4 py-4 text-slate-600">{formatDate(payment.paidAt || payment.createdAt)}</td>
                    <td className="px-4 py-4 capitalize text-slate-600">{payment.mode?.replaceAll("_", " ") || "—"}</td>
                    <td className="tabular-nums px-4 py-4 font-semibold text-slate-900">{money.format(payment.amount || 0)}</td>
                    <td className="px-4 py-4"><StatusPill status={payment.status === "completed" ? "paid" : payment.status} /></td>
                    <td className="px-4 py-4">
                      <button
                        className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        onClick={() => setSelectedReceipt(payment)}
                        type="button"
                      >
                        Print Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            isFetching={paymentsQuery.isFetching}
            onPageChange={setPage}
            page={page}
            pagination={pagination}
          />
        </>
      )}

      {selectedReceipt && (
        <ReceiptPrintView
          instituteName={instituteName}
          onClose={() => setSelectedReceipt(null)}
          payment={selectedReceipt}
          student={selectedReceipt.studentId}
        />
      )}
    </div>
  );
}
