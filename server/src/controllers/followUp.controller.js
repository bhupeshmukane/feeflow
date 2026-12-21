import mongoose from "mongoose";
import { z } from "zod";
import { FollowUp } from "../models/FollowUp.js";
import { Instalment } from "../models/Instalment.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const followUpSchema = z.object({
  studentId: z.string(),
  instalmentId: z.string().optional(),
  channel: z.enum(["call", "whatsapp", "in_person"]).optional(),
  outcome: z.enum(["promised", "paid", "not_reachable", "disputed"]),
  notes: z.string().optional(),
  nextActionDate: z.string().optional()
});

export const getTodayFollowUps = asyncHandler(async (req, res) => {
  const now = new Date();
  const overdueInstalments = await Instalment.find({
    instituteId: req.user.instituteId,
    status: { $in: ["pending", "partial"] },
    dueDate: { $lt: now }
  })
    .populate("studentId", "name phone parentPhone batchId")
    .sort({ dueDate: 1 });

  const byStudent = new Map();
  for (const inst of overdueInstalments) {
    if (!inst.studentId) continue;
    const sid = String(inst.studentId._id);
    const remaining = inst.amount - inst.paidAmount;
    if (remaining <= 0) continue;

    if (!byStudent.has(sid)) {
      byStudent.set(sid, {
        student: inst.studentId,
        overdueAmount: 0,
        oldestDueDate: inst.dueDate,
        overdueCount: 0
      });
    }
    const entry = byStudent.get(sid);
    entry.overdueAmount += remaining;
    entry.overdueCount += 1;
  }

  const recentLogs = await FollowUp.find({ instituteId: req.user.instituteId })
    .populate("studentId", "name")
    .populate("createdBy", "name")
    .sort({ createdAt: -1 })
    .limit(30);

  res.json({
    success: true,
    data: {
      dueToday: Array.from(byStudent.values()),
      recentLogs
    }
  });
});

export const createFollowUp = asyncHandler(async (req, res) => {
  const parsed = followUpSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid follow-up data", parsed.error.flatten());
  }
  if (!mongoose.Types.ObjectId.isValid(parsed.data.studentId)) {
    throw new AppError(400, "INVALID_ID", "Invalid student ID");
  }

  const log = await FollowUp.create({
    ...parsed.data,
    createdBy: req.user.userId,
    instituteId: req.user.instituteId
  });
  res.status(201).json({ success: true, data: log });
});
