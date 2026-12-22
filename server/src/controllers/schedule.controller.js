import mongoose from "mongoose";
import { z } from "zod";
import { Batch } from "../models/Batch.js";
import { Schedule } from "../models/Schedule.js";
import {
  findScheduleClash,
  getAvailableSubstitutes,
} from "../services/schedule.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { writeAuditLog } from "../services/auditLog.service.js";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleSchema = z.object({
  batchId: z.string(),
  teacherName: z.string().min(2),
  roomName: z.string().min(1),
  dayOfWeek: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  startTime: z.string().regex(timeRegex, "Use HH:MM 24h format"),
  endTime: z.string().regex(timeRegex, "Use HH:MM 24h format")
});

const availabilitySchema = z.object({
  weekday: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  startTime: z.string().regex(timeRegex, "Use HH:MM 24h format"),
  endTime: z.string().regex(timeRegex, "Use HH:MM 24h format")
});

export const getSubstitutes = asyncHandler(async (req, res) => {
  const parsed = availabilitySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid substitute availability window", parsed.error.flatten());
  }

  const availableSubstitutes = await getAvailableSubstitutes({
    instituteId: req.user.instituteId,
    dayOfWeek: parsed.data.weekday,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime
  });
  res.json({ success: true, data: { availableSubstitutes } });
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
  const batch = await Batch.findOne({
    _id: parsed.data.batchId,
    instituteId: req.user.instituteId
  }).select("_id");
  if (!batch) throw new AppError(404, "NOT_FOUND", "Batch not found");

  const clash = await findScheduleClash({
    instituteId: req.user.instituteId,
    ...parsed.data
  });

  if (clash) {
    return res.status(409).json({
      success: false,
      message: clash.message,
      conflictType: clash.conflictType,
      conflictingSlot: clash.conflictingSlot,
      availableSubstitutes: clash.availableSubstitutes
    });
  }

  const schedule = await Schedule.create({
    ...parsed.data,
    instituteId: req.user.instituteId
  });
  await writeAuditLog({
    instituteId: req.user.instituteId,
    actorId: req.user.userId,
    actorRole: req.user.role,
    action: "SCHEDULE_CREATED",
    entityType: "Schedule",
    entityId: schedule._id,
    summary: `Created schedule for ${schedule.dayOfWeek} ${schedule.startTime}-${schedule.endTime}`,
    metadata: {
      batchId: schedule.batchId,
      teacherName: schedule.teacherName,
      roomName: schedule.roomName,
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime
    }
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
