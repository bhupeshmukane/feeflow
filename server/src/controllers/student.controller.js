import mongoose from "mongoose";
import { z } from "zod";
import { Batch } from "../models/Batch.js";
import { FeePlan } from "../models/FeePlan.js";
import { Instalment } from "../models/Instalment.js";
import { Payment } from "../models/Payment.js";
import { Student } from "../models/Student.js";
import { createFeePlanForStudent } from "../services/feePlan.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { escapeRegex, listQuerySchema } from "../utils/listQuery.js";

const studentFields = {
  name: z.string().trim().min(2),
  phone: z.string().trim().min(1),
  email: z.string().trim().email().optional().or(z.literal("")),
  parentPhone: z.string().trim().min(1),
  batchId: z.string(),
  joinedAt: z.string().optional(),
  status: z.enum(["active", "inactive"]).optional()
};

export const studentCreateSchema = z.object(studentFields).strict();
export const studentUpdateSchema = z.object(studentFields).partial().strict()
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

const feePlanSchema = z.object({
  totalFee: z.number().positive(),
  instalmentCount: z.number().int().min(1).max(24),
  startDate: z.string().min(1)
}).strict();

const ensureObjectId = (id, label) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, "INVALID_ID", `Invalid ${label} ID`);
  }
};

const ensureBatchInInstitute = async (batchId, instituteId) => {
  ensureObjectId(batchId, "batch");
  const batch = await Batch.findOne({ _id: batchId, instituteId }).select("_id");
  if (!batch) throw new AppError(404, "NOT_FOUND", "Batch not found");
};

export const listStudents = asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid student list filters", parsed.error.flatten());
  }
  const { search, batch, batchId, status, page, limit } = parsed.data;
  if (status && !["active", "inactive"].includes(status)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid student status");
  }
  const selectedBatch = batch || batchId;
  if (selectedBatch) ensureObjectId(selectedBatch, "batch");
  const filter = { instituteId: req.user.instituteId };
  if (selectedBatch) filter.batchId = selectedBatch;
  if (status) filter.status = status;
  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: searchRegex },
      { phone: searchRegex },
      { studentCode: searchRegex }
    ];
  }
  const [students, total] = await Promise.all([
    Student.find(filter)
    .populate("batchId", "name courseName")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Student.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: students,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
});

export const createStudent = asyncHandler(async (req, res) => {
  const parsed = studentCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid student data", parsed.error.flatten());
  }
  await ensureBatchInInstitute(parsed.data.batchId, req.user.instituteId);
  const student = await Student.create({
    ...parsed.data,
    instituteId: req.user.instituteId
  });
  res.status(201).json({ success: true, data: student });
});

export const getStudent = asyncHandler(async (req, res) => {
  ensureObjectId(req.params.studentId, "student");
  const student = await Student.findOne({
    _id: req.params.studentId,
    instituteId: req.user.instituteId
  }).populate("batchId", "name courseName");
  if (!student) throw new AppError(404, "NOT_FOUND", "Student not found");
  res.json({ success: true, data: student });
});

export const updateStudent = asyncHandler(async (req, res) => {
  ensureObjectId(req.params.studentId, "student");
  const parsed = studentUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid student update", parsed.error.flatten());
  }
  if (parsed.data.batchId) {
    await ensureBatchInInstitute(parsed.data.batchId, req.user.instituteId);
  }
  const student = await Student.findOneAndUpdate(
    { _id: req.params.studentId, instituteId: req.user.instituteId },
    parsed.data,
    { new: true, runValidators: true }
  );
  if (!student) throw new AppError(404, "NOT_FOUND", "Student not found");
  res.json({ success: true, data: student });
});

export const createFeePlan = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  ensureObjectId(studentId, "student");
  const parsed = feePlanSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid fee plan data", parsed.error.flatten());
  }
  const result = await createFeePlanForStudent({
    studentId,
    instituteId: req.user.instituteId,
    ...parsed.data
  });
  res.status(201).json({ success: true, data: result });
});

export const getStudentDues = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  ensureObjectId(studentId, "student");
  const student = await Student.findOne({
    _id: studentId,
    instituteId: req.user.instituteId
  }).populate("batchId", "name courseName");
  if (!student) throw new AppError(404, "NOT_FOUND", "Student not found");

  const scopedFilter = { studentId, instituteId: req.user.instituteId };
  const [feePlan, instalments, payments] = await Promise.all([
    FeePlan.findOne(scopedFilter).sort({ createdAt: -1 }),
    Instalment.find(scopedFilter).sort({ dueDate: 1 }),
    Payment.find(scopedFilter).sort({ createdAt: -1 })
  ]);
  const totalFee = instalments.reduce((sum, item) => sum + item.amount, 0);
  const totalPaid = instalments.reduce((sum, item) => sum + item.paidAmount, 0);
  const totalOverdue = instalments.reduce((sum, item) => {
    const remaining = item.amount - item.paidAmount;
    return remaining > 0 && new Date(item.dueDate) < new Date()
      ? sum + remaining
      : sum;
  }, 0);

  res.json({
    success: true,
    data: {
      student,
      feePlan,
      instalments,
      payments,
      summary: {
        totalFee: feePlan?.totalFee ?? totalFee,
        totalPaid,
        totalPending: totalFee - totalPaid,
        totalOverdue
      }
    }
  });
});
