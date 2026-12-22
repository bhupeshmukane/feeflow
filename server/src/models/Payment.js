import mongoose from "mongoose";
import { generateReceiptNumber } from "../services/identifiers.service.js";

const paymentSchema = new mongoose.Schema(
  {
    receiptNumber: { type: String, unique: true, sparse: true, immutable: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    amount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ["cash", "upi", "bank_transfer", "card"], required: true },
    reference: { type: String, trim: true, default: "" },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    paidAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["completed", "voided"], default: "completed" },
    receiptEmailStatus: {
      type: String,
      enum: ["NOT_REQUESTED", "PENDING", "RECEIPT_EMAIL_SENT", "RECEIPT_EMAIL_LOGGED", "FAILED"],
      default: "NOT_REQUESTED"
    },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true }
  },
  { timestamps: true }
);

paymentSchema.pre("save", async function generateReceipt() {
  if (!this.receiptNumber) this.receiptNumber = await generateReceiptNumber(this.paidAt || new Date());
});

paymentSchema.index({ instituteId: 1, paidAt: -1 });

export const Payment = mongoose.model("Payment", paymentSchema);
