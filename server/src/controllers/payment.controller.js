import mongoose from "mongoose";
import { z } from "zod";
import { Payment } from "../models/Payment.js";
import { Student } from "../models/Student.js";
import { recordPayment, voidPaymentById } from "../services/payment.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendPaymentReceiptEmail } from "../services/mailer.js";
import { dateRange, escapeRegex, listQuerySchema } from "../utils/listQuery.js";

const paymentSchema = z.object({
  studentId: z.string(),
  amount: z.number().positive(),
  mode: z.enum(["cash", "upi", "bank_transfer", "card"]),
  reference: z.string().optional()
});

const voidPaymentSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

const parsePaymentListQuery = (query) => {
  const parsed = listQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid payment list filters", parsed.error.flatten());
  }
  if (parsed.data.status && !["completed", "voided"].includes(parsed.data.status)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid payment status");
  }
  if (parsed.data.mode && !["cash", "upi", "bank_transfer", "card"].includes(parsed.data.mode)) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid payment mode");
  }
  const batch = parsed.data.batch || parsed.data.batchId;
  if (batch && !mongoose.Types.ObjectId.isValid(batch)) {
    throw new AppError(400, "INVALID_ID", "Invalid batch ID");
  }
  return { ...parsed.data, batch };
};

const paymentFilterFor = async (filters, instituteId) => {
  const filter = { instituteId };
  const searchRegex = filters.search ? new RegExp(escapeRegex(filters.search), "i") : null;
  if (filters.batch || searchRegex) {
    const studentFilter = { instituteId };
    if (filters.batch) studentFilter.batchId = filters.batch;
    if (searchRegex) {
      studentFilter.$or = [
        { name: searchRegex },
        { studentCode: searchRegex },
        { phone: searchRegex }
      ];
    }
    const students = await Student.find(studentFilter).select("_id");
    const studentIds = students.map((student) => student._id);
    if (filters.batch && !searchRegex) {
      filter.studentId = { $in: studentIds };
    } else {
      filter.$or = [
        ...(searchRegex ? [
          { receiptNumber: searchRegex },
          { reference: searchRegex }
        ] : []),
        { studentId: { $in: studentIds } }
      ];
    }
  }
  if (filters.status) filter.status = filters.status;
  if (filters.mode) filter.mode = filters.mode;
  const paidAt = dateRange(filters);
  if (paidAt) filter.paidAt = paidAt;
  return filter;
};

const csvCell = (value) => {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

const csvRow = (values) => values.map(csvCell).join(",");

export const listPayments = asyncHandler(async (req, res) => {
  const filters = parsePaymentListQuery(req.query);
  const filter = await paymentFilterFor(filters, req.user.instituteId);
  const [payments, total] = await Promise.all([
    Payment.find(filter)
    .populate("studentId", "name phone studentCode")
    .populate("receivedBy", "name role")
      .sort({ paidAt: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit),
    Payment.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: payments,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit)
    }
  });
});

export const exportPayments = asyncHandler(async (req, res) => {
  const filters = parsePaymentListQuery(req.query);
  const filter = await paymentFilterFor(filters, req.user.instituteId);
  const payments = await Payment.find(filter)
    .populate("studentId", "name phone studentCode")
    .sort({ paidAt: -1 });
  const rows = [
    ["Receipt Number", "Student Code", "Student Name", "Phone", "Amount", "Mode", "Paid At", "Status", "Reference"],
    ...payments.map((payment) => [
      payment.receiptNumber,
      payment.studentId?.studentCode,
      payment.studentId?.name,
      payment.studentId?.phone,
      payment.amount,
      payment.mode,
      payment.paidAt?.toISOString(),
      payment.status,
      payment.reference
    ])
  ];
  res
    .type("text/csv")
    .attachment("feeflow-payments.csv")
    .send(rows.map(csvRow).join("\r\n"));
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
