import mongoose from "mongoose";
import { z } from "zod";
import { Schedule } from "../models/Schedule.js";
import { findScheduleClash } from "../services/schedule.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleSchema = z.object({
  batchId: z.string(),
  teacherName: z.string().min(2),
  roomName: z.string().min(1),
  dayOfWeek: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  startTime: z.string().regex(timeRegex, "Use HH:MM 24h format"),
  endTime: z.string().regex(timeRegex, "Use HH:MM 24h format")
});

export const listSchedules = asyncHandler(async (req, res) => {
  const schedules = await Schedule.find({ instituteId: req.user.instituteId })
    .populate("batchId", "name subject")
    .sort({ dayOfWeek: 1, startTime: 1 });
  res.json({ success: true, data: schedules });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid schedule data", parsed.error.flatten());
  }
  if (!mongoose.Types.ObjectId.isValid(parsed.data.batchId)) {
    throw new AppError(400, "INVALID_ID", "Invalid batch ID");
  }

  const clash = await findScheduleClash({
    instituteId: req.user.instituteId,
    ...parsed.data
  });

  if (clash) {
    throw new AppError(409, "SCHEDULE_CLASH", clash.reasons.join("; "), {
      conflictingSlot: clash.conflict
    });
  }

  const schedule = await Schedule.create({
    ...parsed.data,
    instituteId: req.user.instituteId
  });
  res.status(201).json({ success: true, data: schedule });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.scheduleId)) {
    throw new AppError(400, "INVALID_ID", "Invalid schedule ID");
  }
  const deleted = await Schedule.findOneAndDelete({
    _id: req.params.scheduleId,
    instituteId: req.user.instituteId
  });
  if (!deleted) throw new AppError(404, "NOT_FOUND", "Schedule not found");
  res.json({ success: true, data: deleted });
});
