import mongoose from "mongoose";

const paymentAllocationSchema = new mongoose.Schema(
  {
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", required: true, index: true },
    instalmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Instalment", required: true },
    amount: { type: Number, required: true, min: 1 }
  },
  { timestamps: true }
);

export const PaymentAllocation = mongoose.model("PaymentAllocation", paymentAllocationSchema);
