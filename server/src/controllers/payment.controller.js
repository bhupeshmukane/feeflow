import mongoose from "mongoose";
import { z } from "zod";
import { Payment } from "../models/Payment.js";
import { recordPayment, voidPaymentById } from "../services/payment.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const paymentSchema = z.object({
  studentId: z.string(),
  amount: z.number().positive(),
  mode: z.enum(["cash", "upi", "bank_transfer", "card"]),
  reference: z.string().optional()
});

const voidPaymentSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

export const listPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ instituteId: req.user.instituteId })
    .populate("studentId", "name phone")
    .populate("receivedBy", "name role")
    .sort({ paidAt: -1 });
  res.json({ success: true, data: payments });
});

export const createPayment = asyncHandler(async (req, res) => {
  const parsed = paymentSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid payment data", parsed.error.flatten());
  }
  if (!mongoose.Types.ObjectId.isValid(parsed.data.studentId)) {
    throw new AppError(400, "INVALID_ID", "Invalid student ID");
  }

  const result = await recordPayment({
    ...parsed.data,
    receivedBy: req.user.userId,
    instituteId: req.user.instituteId
  });

  res.status(201).json({ success: true, data: result });
});

export const voidPayment = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.paymentId)) {
    throw new AppError(400, "INVALID_ID", "Invalid payment ID");
  }
  const parsed = voidPaymentSchema.safeParse(req.body || {});
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid payment void reason");
  }
  const payment = await voidPaymentById({
    paymentId: req.params.paymentId,
    instituteId: req.user.instituteId,
    actorId: req.user.userId,
    reason: parsed.data.reason
  });
  res.json({ success: true, data: payment });
});
