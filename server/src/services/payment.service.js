import { Instalment } from "../models/Instalment.js";
import { Payment } from "../models/Payment.js";
import { PaymentAllocation } from "../models/PaymentAllocation.js";
import { Student } from "../models/Student.js";
import { AppError } from "../utils/AppError.js";
import { writeAuditLog } from "./auditLog.service.js";

export const computeAllocations = (unpaidInstalments, paymentAmount) => {
  if (paymentAmount <= 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Payment amount must be positive");
  }

  const totalRemaining = unpaidInstalments.reduce(
    (sum, inst) => sum + (inst.amount - inst.paidAmount),
    0
  );

  if (totalRemaining === 0) {
    throw new AppError(400, "INSTALMENT_ALREADY_PAID", "Student has no unpaid balance");
  }

  if (paymentAmount > totalRemaining) {
    throw new AppError(400, "PAYMENT_EXCEEDS_BALANCE", "Payment exceeds the remaining balance.", {
      remaining: totalRemaining
    });
  }

  let left = paymentAmount;
  const allocations = [];

  for (const inst of unpaidInstalments) {
    if (left <= 0) break;
    const due = inst.amount - inst.paidAmount;
    if (due <= 0) continue;

    const applied = Math.min(left, due);
    const newPaid = inst.paidAmount + applied;
    const newStatus = newPaid >= inst.amount ? "paid" : "partial";

    allocations.push({
      instalmentId: inst._id,
      applied,
      newPaid,
      newStatus
    });

    left -= applied;
  }

  return allocations;
};

export const recordPayment = async ({ studentId, amount, mode, reference, receivedBy, instituteId }) => {
  const student = await Student.findOne({ _id: studentId, instituteId }).select("_id email");
  if (!student) {
    throw new AppError(404, "NOT_FOUND", "Student not found");
  }

  const unpaidInstalments = await Instalment.find({
    studentId,
    instituteId,
    status: { $in: ["pending", "partial"] }
  }).sort({ dueDate: 1 });

  const allocations = computeAllocations(unpaidInstalments, amount);

  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  const receiptEmailStatus = student.email
    ? process.env.NODE_ENV === "test" || !smtpConfigured
      ? "RECEIPT_EMAIL_LOGGED"
      : "PENDING"
    : "NOT_REQUESTED";
  const payment = await Payment.create({
    studentId,
    amount,
    mode,
    reference,
    receivedBy,
    instituteId,
    receiptEmailStatus
  });

  for (const alloc of allocations) {
    await PaymentAllocation.create({
      paymentId: payment._id,
      instalmentId: alloc.instalmentId,
      amount: alloc.applied
    });

    await Instalment.findByIdAndUpdate(alloc.instalmentId, {
      paidAmount: alloc.newPaid,
      status: alloc.newStatus
    });
  }

  const auditLog = await writeAuditLog({
    instituteId,
    actorId: receivedBy,
    action: "PAYMENT_RECORDED",
    entityType: "Payment",
    entityId: payment._id,
    summary: `Recorded payment of ${amount}`,
    metadata: {
      studentId,
      amount,
      mode,
      reference: reference || "",
      receiptNumber: payment.receiptNumber,
      receiptEmailStatus,
      allocations
    }
  });

  return { payment, allocations, auditLog };
};

export const voidPaymentById = async ({ paymentId, instituteId, actorId, reason }) => {
  const payment = await Payment.findOne({ _id: paymentId, instituteId });
  if (!payment) throw new AppError(404, "NOT_FOUND", "Payment not found");
  if (payment.status === "voided") {
    throw new AppError(400, "VALIDATION_ERROR", "Payment is already voided");
  }

  const allocations = await PaymentAllocation.find({ paymentId: payment._id });

  for (const alloc of allocations) {
    const inst = await Instalment.findById(alloc.instalmentId);
    if (!inst) continue;

    const restoredPaid = Math.max(0, inst.paidAmount - alloc.amount);
    const restoredStatus =
      restoredPaid === 0 ? "pending" : restoredPaid < inst.amount ? "partial" : "paid";

    inst.paidAmount = restoredPaid;
    inst.status = restoredStatus;
    await inst.save();
  }

  payment.status = "voided";
  await payment.save();

  await writeAuditLog({
    instituteId,
    actorId,
    action: "PAYMENT_VOIDED",
    entityType: "Payment",
    entityId: payment._id,
    summary: `Voided payment of ${payment.amount}`,
    metadata: { studentId: payment.studentId, amount: payment.amount },
    reason
  });

  return payment;
};
