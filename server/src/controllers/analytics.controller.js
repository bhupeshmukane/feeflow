import mongoose from "mongoose";
import { z } from "zod";
import { AuditLog } from "../models/AuditLog.js";
import { Instalment } from "../models/Instalment.js";
import { Payment } from "../models/Payment.js";
import { Schedule } from "../models/Schedule.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const querySchema = z.object({}).strict();
const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

const utcMonthStart = (date, offset = 0) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));

const toMonthKey = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

const buildMonthlyTrend = (now, paymentsByMonth) =>
  Array.from({ length: 6 }, (_, index) => {
    const date = utcMonthStart(now, index - 5);
    return {
      month: monthLabel.format(date),
      total: paymentsByMonth.get(toMonthKey(date)) || 0
    };
  });

export const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Analytics summary does not accept query parameters");
  if (!mongoose.Types.ObjectId.isValid(req.user.instituteId)) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid institute identity");
  }

  const instituteId = new mongoose.Types.ObjectId(req.user.instituteId);
  const now = new Date();
  const monthStart = utcMonthStart(now);
  const sixMonthStart = utcMonthStart(now, -5);
  const todayWeekday = dayLabels[now.getUTCDay()];

  const paymentsPipeline = [
    { $match: { instituteId, status: { $nin: ["voided", "VOIDED"] } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$paidAt", timezone: "UTC" } },
        total: { $sum: "$amount" },
        allTime: { $sum: "$amount" },
        thisMonth: {
          $sum: { $cond: [{ $gte: ["$paidAt", monthStart] }, "$amount", 0] }
        }
      }
    }
  ];
  const instalmentsPipeline = [
    { $match: { instituteId } },
    {
      $lookup: {
        from: "students",
        let: { studentId: "$studentId" },
        pipeline: [
          {
            $match: {
              $expr: { $and: [{ $eq: ["$_id", "$$studentId"] }, { $eq: ["$instituteId", instituteId] }] },
              status: "active"
            }
          },
          { $project: { name: 1, studentCode: 1 } }
        ],
        as: "student"
      }
    },
    { $unwind: "$student" },
    {
      $project: {
        studentId: 1,
        student: "$student",
        remaining: { $max: [{ $subtract: ["$amount", "$paidAmount"] }, 0] },
        dueDate: 1
      }
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalPending: { $sum: "$remaining" },
              overdueStudentIds: {
                $addToSet: {
                  $cond: [
                    { $and: [{ $gt: ["$remaining", 0] }, { $lt: ["$dueDate", now] }] },
                    "$studentId",
                    null
                  ]
                }
              }
            }
          },
          { $project: { totalPending: 1, overdueCount: { $size: { $setDifference: ["$overdueStudentIds", [null]] } } } }
        ],
        overdueStudents: [
          { $match: { remaining: { $gt: 0 }, dueDate: { $lt: now } } },
          {
            $group: {
              _id: "$studentId",
              studentName: { $first: "$student.name" },
              studentCode: { $first: "$student.studentCode" },
              pendingAmount: { $sum: "$remaining" }
            }
          },
          { $sort: { pendingAmount: -1, studentName: 1 } }
        ]
      }
    }
  ];
  const schedulePipeline = [
    { $match: { instituteId, dayOfWeek: todayWeekday } },
    { $count: "todayClassCount" }
  ];
  const auditPipeline = [
    { $match: { instituteId } },
    { $sort: { createdAt: -1 } },
    { $limit: 5 },
    { $project: { _id: 0, createdAt: 1, actorName: 1, actorRole: 1, action: 1, summary: 1 } }
  ];

  const [paymentRows, instalmentRows, scheduleRows, recentAuditLogs] = await Promise.all([
    Payment.aggregate(paymentsPipeline),
    Instalment.aggregate(instalmentsPipeline),
    Schedule.aggregate(schedulePipeline),
    AuditLog.aggregate(auditPipeline)
  ]);
  const collectionRows = paymentRows.filter((row) => row._id && row._id >= toMonthKey(sixMonthStart));
  const paymentsByMonth = new Map(collectionRows.map((row) => [row._id, row.total]));
  const currentMonthKey = toMonthKey(monthStart);
  const collectionTotals = paymentRows.reduce(
    (totals, row) => ({
      collectedAllTime: totals.collectedAllTime + row.allTime,
      collectedThisMonth: totals.collectedThisMonth + (row._id === currentMonthKey ? row.thisMonth : 0)
    }),
    { collectedThisMonth: 0, collectedAllTime: 0 }
  );
  const analytics = instalmentRows[0] || {};
  const totals = analytics.totals?.[0] || { totalPending: 0, overdueCount: 0 };

  res.json({
    success: true,
    data: {
      instituteName: "FeeFlow",
      ...collectionTotals,
      totalPending: totals.totalPending || 0,
      overdueCount: totals.overdueCount || 0,
      monthlyTrend: buildMonthlyTrend(now, paymentsByMonth),
      todayClassCount: scheduleRows[0]?.todayClassCount || 0,
      overdueStudents: analytics.overdueStudents || [],
      recentAuditLogs
    }
  });
});
