import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    instalmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Instalment" },
    channel: { type: String, enum: ["call", "whatsapp", "in_person"], default: "call" },
    outcome: { type: String, enum: ["promised", "paid", "not_reachable", "disputed"], required: true },
    notes: { type: String, trim: true, default: "" },
    nextActionDate: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }
  },
  { timestamps: true }
);

export const FollowUp = mongoose.model("FollowUp", followUpSchema);
