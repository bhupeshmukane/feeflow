import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
  {
    batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
    teacherName: { type: String, required: true, trim: true },
    roomName: { type: String, required: true, trim: true },
    dayOfWeek: {
      type: String,
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      required: true
    },
    startTime: { type: String, required: true }, // "HH:MM" 24-hour format
    endTime: { type: String, required: true },
    instituteId: { type: mongoose.Schema.Types.ObjectId, required: true }
  },
  { timestamps: true }
);

scheduleSchema.index({ instituteId: 1, teacherName: 1, dayOfWeek: 1 });
scheduleSchema.index({ instituteId: 1, roomName: 1, dayOfWeek: 1 });
scheduleSchema.index({ instituteId: 1, batchId: 1, dayOfWeek: 1 });

export const Schedule = mongoose.model("Schedule", scheduleSchema);
