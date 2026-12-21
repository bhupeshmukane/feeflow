import mongoose from "mongoose";

const instalmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    feePlanId: { type: mongoose.Schema.Types.ObjectId, ref: "FeePlan", required: true },
    dueDate: { type: Date, required: true },
    amount: { type: Number, required: true, min: 1 },
    paidAmount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["pending", "partial", "paid"], default: "pending" },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true }
  },
  { timestamps: true }
);

instalmentSchema.index({ studentId: 1, dueDate: 1 });
instalmentSchema.index({ instituteId: 1, status: 1, dueDate: 1 });

export const Instalment = mongoose.model("Instalment", instalmentSchema);
