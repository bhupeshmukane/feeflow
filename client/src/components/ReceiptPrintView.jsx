import Modal from "./ui/Modal";
import StatusPill from "./ui/StatusPill";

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

export default function ReceiptPrintView({
  payment,
  student,
  instituteName = "FeeFlow",
  onClose,
}) {
  const status = payment.status === "voided" ? "voided" : "valid";

  return (
    <Modal className="max-w-xl receipt-modal" onClose={onClose} titleId="receipt-title">
      <div className="receipt-print-content">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          Payment receipt
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900" id="receipt-title">
          {instituteName}
        </h2>
        <div className="mt-6 grid gap-4 border-y border-slate-200 py-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Receipt number</p>
            <p className="tabular-nums mt-1 break-all font-semibold text-slate-900">
              {payment.receiptNumber || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Student ID</p>
            <p className="tabular-nums mt-1 break-all font-semibold text-slate-900">
              {student?.studentCode || payment.studentId?.studentCode || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Student</p>
            <p className="mt-1 font-semibold text-slate-900">
              {student?.name || payment.studentId?.name || "Student"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Payment mode</p>
            <p className="mt-1 capitalize text-slate-900">
              {payment.mode?.replaceAll("_", " ") || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Date</p>
            <p className="tabular-nums mt-1 text-slate-900">
              {formatDate(payment.paidAt || payment.createdAt)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Amount</p>
            <p className="tabular-nums mt-1 text-xl font-bold text-slate-900">
              {money.format(payment.amount || 0)}
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-700">Transaction status</p>
          <StatusPill status={status} />
        </div>
      </div>
      <div className="receipt-print-actions mt-7 flex justify-end gap-3">
        <button
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={onClose}
          type="button"
        >
          Close
        </button>
        <button
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          onClick={() => window.print()}
          type="button"
        >
          Print receipt
        </button>
      </div>
    </Modal>
  );
}
