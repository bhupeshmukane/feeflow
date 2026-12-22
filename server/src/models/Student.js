import mongoose from "mongoose";
import { generateStudentCode } from "../services/identifiers.service.js";

const studentSchema = new mongoose.Schema(
  {
    studentCode: { type: String, unique: true, sparse: true, immutable: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, required: true, trim: true },
    parentPhone: { type: String, required: true, trim: true },
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    joinedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }
  },
  { timestamps: true }
);

studentSchema.pre("save", async function generateCode() {
  if (!this.studentCode) this.studentCode = await generateStudentCode(this.createdAt || new Date());
});

export const Student = mongoose.model("Student", studentSchema);
