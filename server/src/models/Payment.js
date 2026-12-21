import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    amount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ["cash", "upi", "bank_transfer", "card"], required: true },
    reference: { type: String, trim: true, default: "" },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    paidAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["completed", "voided"], default: "completed" },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true }
  },
  { timestamps: true }
);

paymentSchema.index({ instituteId: 1, paidAt: -1 });

export const Payment = mongoose.model("Payment", paymentSchema);
