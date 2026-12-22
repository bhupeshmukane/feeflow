import jwt from "jsonwebtoken";
import { z } from "zod";
import { FeePlan } from "../models/FeePlan.js";
import { Instalment } from "../models/Instalment.js";
import { Payment } from "../models/Payment.js";
import { Schedule } from "../models/Schedule.js";
import { Student } from "../models/Student.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const portalLoginSchema = z.object({
  studentCode: z.string().trim().min(1),
  phone: z.string().trim().min(1)
}).strict();

export const portalLogin = asyncHandler(async (req, res) => {
  const parsed = portalLoginSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Student ID and phone are required");
  const student = await Student.findOne({
    studentCode: parsed.data.studentCode,
    $or: [{ phone: parsed.data.phone }, { parentPhone: parsed.data.phone }],
    status: "active"
  });
  if (!student) throw new AppError(401, "UNAUTHORIZED", "Invalid student ID or phone number");

  const token = jwt.sign(
    { role: "student", studentId: student._id, instituteId: student.instituteId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.PORTAL_JWT_EXPIRES_IN || "1d" }
  );
  res.json({ success: true, data: { token } });
});

export const getPortalProfile = asyncHandler(async (req, res) => {
  const student = await Student.findOne({
    _id: req.user.studentId,
    instituteId: req.user.instituteId,
    status: "active"
  }).populate("batchId", "name subject");
  if (!student) throw new AppError(404, "NOT_FOUND", "Student not found");

  const scopedFilter = { studentId: student._id, instituteId: student.instituteId };
  const [feePlan, instalments, payments, schedules] = await Promise.all([
    FeePlan.findOne(scopedFilter).sort({ createdAt: -1 }).select("totalFee"),
    Instalment.find(scopedFilter).sort({ dueDate: 1 }).select("dueDate amount paidAmount status"),
    Payment.find(scopedFilter)
      .select("receiptNumber amount paidAt mode status")
      .sort({ paidAt: -1 }),
    Schedule.find({ batchId: student.batchId?._id, instituteId: student.instituteId })
      .sort({ dayOfWeek: 1, startTime: 1 })
      .select("teacherName roomName dayOfWeek startTime endTime")
  ]);
  const totalPaid = instalments.reduce((sum, item) => sum + item.paidAmount, 0);
  const totalFee = feePlan?.totalFee ?? instalments.reduce((sum, item) => sum + item.amount, 0);

  res.json({
    success: true,
    data: {
      student: {
        studentCode: student.studentCode,
        name: student.name,
        email: student.email,
        batch: student.batchId ? { name: student.batchId.name, subject: student.batchId.subject } : null
      },
      summary: { total: totalFee, paid: totalPaid, pending: Math.max(0, totalFee - totalPaid) },
      instalments,
      payments,
      schedules
    }
  });
});

export const verifyPortalReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    receiptNumber: req.params.receiptNumber,
    studentId: req.user.studentId,
    instituteId: req.user.instituteId
  }).select("status");
  const status = !payment ? "INVALID" : payment.status === "voided" ? "VOIDED" : "VALID";
  res.json({ success: true, data: { receiptNumber: req.params.receiptNumber, status } });
});
