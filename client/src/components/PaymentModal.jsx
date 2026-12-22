import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createPayment } from "../api/feeflow";

const paymentModes = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
];

export default function PaymentModal({ student, onClose }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("cash");
  const [reference, setReference] = useState("");

  const paymentMutation = useMutation({
    mutationFn: createPayment,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["students"] }),
        queryClient.invalidateQueries({
          queryKey: ["studentDues", student._id],
        }),
        queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] }),
      ]);
      onClose();
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    paymentMutation.mutate({
      studentId: student._id,
      amount: Number(amount),
      mode,
      ...(reference.trim() ? { reference: reference.trim() } : {}),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !paymentMutation.isPending) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="payment-modal-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-xl font-bold text-slate-900"
              id="payment-modal-title"
            >
              Record payment
            </h2>
            <p className="mt-1 text-sm text-slate-500">{student.name}</p>
          </div>
          <button
            aria-label="Close payment form"
            className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100"
            disabled={paymentMutation.isPending}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="payment-amount"
            >
              Amount
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              id="payment-amount"
              min="0.01"
              onChange={(event) => setAmount(event.target.value)}
              required
              step="0.01"
              type="number"
              value={amount}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="payment-mode"
            >
              Payment mode
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              id="payment-mode"
              onChange={(event) => setMode(event.target.value)}
              value={mode}
            >
              {paymentModes.map((paymentMode) => (
                <option key={paymentMode.value} value={paymentMode.value}>
                  {paymentMode.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="payment-reference"
            >
              Reference (optional)
            </label>
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              id="payment-reference"
              onChange={(event) => setReference(event.target.value)}
              value={reference}
            />
          </div>

          {paymentMutation.isError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {paymentMutation.error.response?.data?.message ||
                "Unable to record payment. Please try again."}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              disabled={paymentMutation.isPending}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={paymentMutation.isPending}
              type="submit"
            >
              {paymentMutation.isPending ? "Recording..." : "Record payment"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
