import mongoose from "mongoose";
import { z } from "zod";
import { Payment } from "../models/Payment.js";
import { Student } from "../models/Student.js";
import { recordPayment, voidPaymentById } from "../services/payment.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendPaymentReceiptEmail } from "../services/mailer.js";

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

  const student = await Student.findOne({
    _id: result.payment.studentId,
    instituteId: req.user.instituteId
  }).select("name studentCode email");
  const emailStatus = result.payment.receiptEmailStatus ||
    (student?.email ? "PENDING" : "NOT_REQUESTED");
  result.payment.receiptEmailStatus = emailStatus;

  if (student?.email) {
    const receiptEmail = sendPaymentReceiptEmail({
      to: student.email,
      studentName: student.name,
      studentCode: student.studentCode,
      amount: result.payment.amount,
      mode: result.payment.mode,
      receiptNumber: result.payment.receiptNumber,
      paidAt: result.payment.paidAt,
      instituteName: process.env.INSTITUTE_NAME || "FeeFlow"
    });
    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    if (process.env.NODE_ENV === "test" || !smtpConfigured) {
      try {
        const { delivered } = await receiptEmail;
        result.payment.receiptEmailStatus = delivered ? "RECEIPT_EMAIL_SENT" : "RECEIPT_EMAIL_LOGGED";
      } catch (error) {
        result.payment.receiptEmailStatus = "FAILED";
        console.error(JSON.stringify({
          event: "payment_receipt_email_failed",
          receiptNumber: result.payment.receiptNumber,
          message: error.message
        }));
      }
    } else {
      void receiptEmail
        .then(async ({ delivered }) => {
          await Payment.updateOne(
            { _id: result.payment._id, instituteId: req.user.instituteId },
            { $set: { receiptEmailStatus: delivered ? "RECEIPT_EMAIL_SENT" : "RECEIPT_EMAIL_LOGGED" } }
          );
        })
        .catch(async (error) => {
          console.error(JSON.stringify({
            event: "payment_receipt_email_failed",
            receiptNumber: result.payment.receiptNumber,
            message: error.message
          }));
          await Payment.updateOne(
            { _id: result.payment._id, instituteId: req.user.instituteId },
            { $set: { receiptEmailStatus: "FAILED" } }
          );
        });
    }
  }

  await result.payment.save();
  res.status(201).json({
    success: true,
    data: { ...result, receiptEmailStatus: result.payment.receiptEmailStatus }
  });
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
