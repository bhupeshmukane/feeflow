import { Payment } from "../models/Payment.js";
import { Instalment } from "../models/Instalment.js";
import { Student } from "../models/Student.js";
import { Batch } from "../models/Batch.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const instituteId = req.user.instituteId;
  const now = new Date();

  const [payments, instalments, studentCount, batchCount] = await Promise.all([
    Payment.find({ instituteId, status: "completed" }),
    Instalment.find({ instituteId }),
    Student.countDocuments({ instituteId, status: "active" }),
    Batch.countDocuments({ instituteId, status: "active" })
  ]);

  const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);
  let totalOverdue = 0;
  let totalPending = 0;

  for (const inst of instalments) {
    const remaining = inst.amount - inst.paidAmount;
    if (remaining <= 0) continue;
    totalPending += remaining;
    if (new Date(inst.dueDate) < now) {
      totalOverdue += remaining;
    }
  }

  res.json({
    success: true,
    data: {
      totalCollected,
      totalOverdue,
      totalPending,
      studentCount,
      batchCount
    }
  });
});
