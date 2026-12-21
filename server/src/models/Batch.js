import mongoose from "mongoose";

const batchSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    teacherName: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    defaultFee: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["active", "archived"], default: "active" },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true }
  },
  { timestamps: true }
);

export const Batch = mongoose.model("Batch", batchSchema);
