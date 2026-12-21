import mongoose from "mongoose";

const feePlanSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    totalFee: { type: Number, required: true, min: 1 },
    instalmentCount: { type: Number, required: true, min: 1, max: 24 },
    startDate: { type: Date, required: true },
    status: { type: String, enum: ["active", "completed", "cancelled"], default: "active" },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }
  },
  { timestamps: true }
);

export const FeePlan = mongoose.model("FeePlan", feePlanSchema);
