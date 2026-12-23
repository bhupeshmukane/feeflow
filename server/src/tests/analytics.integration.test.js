import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = "analytics-integration-test-secret";

const instituteA = "507f1f77bcf86cd799439011";
const instituteB = "507f1f77bcf86cd799439012";
const now = new Date();
const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
const paymentRows = [
  { instituteId: instituteA, amount: 1250, paidAt: now, status: "completed" },
  { instituteId: instituteA, amount: 500, paidAt: now, status: "voided" },
  { instituteId: instituteB, amount: 9000, paidAt: now, status: "completed" }
];
const instalmentRows = [
  { instituteId: instituteA, studentId: "student-a", studentName: "A Student", studentCode: "FF-A", amount: 800, paidAmount: 200, dueDate: new Date(now.getTime() - 86400000), active: true },
  { instituteId: instituteA, studentId: "inactive-a", studentName: "Inactive", studentCode: "FF-X", amount: 500, paidAmount: 0, dueDate: new Date(now.getTime() - 86400000), active: false },
  { instituteId: instituteB, studentId: "student-b", studentName: "B Student", studentCode: "FF-B", amount: 9900, paidAmount: 0, dueDate: new Date(now.getTime() - 86400000), active: true }
];
const recordsInstitute = (pipeline) => String(pipeline[0].$match.instituteId);

jest.unstable_mockModule("../models/Payment.js", () => ({
  Payment: {
    aggregate: jest.fn(async (pipeline) => {
      const instituteId = recordsInstitute(pipeline);
      const match = pipeline[0].$match;
      const records = paymentRows.filter((row) =>
        row.instituteId === instituteId &&
        !match.status.$nin.includes(row.status)
      );
      const grouped = new Map();
      for (const payment of records) {
        const key = `${payment.paidAt.getUTCFullYear()}-${String(payment.paidAt.getUTCMonth() + 1).padStart(2, "0")}`;
        const group = grouped.get(key) || { _id: key, total: 0, allTime: 0, thisMonth: 0 };
        group.total += payment.amount;
        group.allTime += payment.amount;
        if (key === monthKey) group.thisMonth += payment.amount;
        grouped.set(key, group);
      }
      return [...grouped.values()];
    })
  }
}));
jest.unstable_mockModule("../models/Instalment.js", () => ({
  Instalment: {
    aggregate: jest.fn(async (pipeline) => {
      const instituteId = recordsInstitute(pipeline);
      const records = instalmentRows.filter((row) => row.instituteId === instituteId && row.active);
      const overdueStudents = new Map();
      for (const row of records) {
        if (row.amount <= row.paidAmount || row.dueDate >= now) continue;
        const item = overdueStudents.get(row.studentId) || {
          _id: row.studentId,
          studentName: row.studentName,
          studentCode: row.studentCode,
          pendingAmount: 0
        };
        item.pendingAmount += row.amount - row.paidAmount;
        overdueStudents.set(row.studentId, item);
      }
      return [{
        totals: [{
          totalPending: records.reduce((sum, row) => sum + Math.max(0, row.amount - row.paidAmount), 0),
          overdueCount: overdueStudents.size
        }],
        overdueStudents: [...overdueStudents.values()]
      }];
    })
  }
}));
jest.unstable_mockModule("../models/Schedule.js", () => ({
  Schedule: {
    aggregate: jest.fn(async (pipeline) => [{
      todayClassCount: pipeline[0].$match.instituteId.toString() === instituteA ? 2 : 0
    }])
  }
}));
jest.unstable_mockModule("../models/AuditLog.js", () => ({
  AuditLog: {
    aggregate: jest.fn(async (pipeline) => {
      expect(pipeline[0].$match.instituteId.toString()).toBe(instituteA);
      return [{
        createdAt: now,
        actorName: "Owner A",
        actorRole: "owner",
        action: "PAYMENT_RECORDED",
        summary: "Recorded payment"
      }];
    })
  }
}));

const { default: app } = await import("../app.js");

const tokenFor = (role, instituteId = instituteA) => jwt.sign(
  { role, instituteId, userId: "507f1f77bcf86cd799439013" },
  process.env.JWT_SECRET
);

describe("analytics summary integration", () => {
  beforeEach(() => jest.clearAllMocks());

  test("returns only requesting institute totals and excludes voided payments", async () => {
    const response = await request(app)
      .get("/api/analytics/summary")
      .set("Authorization", `Bearer ${tokenFor("owner")}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      instituteName: "FeeFlow",
      collectedThisMonth: 1250,
      collectedAllTime: 1250,
      totalPending: 600,
      overdueCount: 1,
      todayClassCount: 2,
      monthlyTrend: expect.arrayContaining([{ month: expect.any(String), total: 1250 }]),
      overdueStudents: [{
        _id: "student-a",
        studentName: "A Student",
        studentCode: "FF-A",
        pendingAmount: 600
      }]
    });
    expect(response.body.data.recentAuditLogs[0]).not.toHaveProperty("metadata");
    for (const Model of [
      (await import("../models/Payment.js")).Payment,
      (await import("../models/Instalment.js")).Instalment,
      (await import("../models/Schedule.js")).Schedule
    ]) {
      const pipeline = Model.aggregate.mock.calls[0][0];
      expect(pipeline[0].$match.instituteId.toString()).toBe(instituteA);
    }
    const paymentMatch = (await import("../models/Payment.js")).Payment.aggregate.mock.calls[0][0][0].$match;
    expect(paymentMatch.status.$nin).toContain("voided");
    expect(paymentRows.some((row) => row.instituteId === instituteB)).toBe(true);
    expect(instalmentRows.find((row) => row.studentId === "inactive-a").active).toBe(false);
  });

  test("denies analytics access to a student portal token", async () => {
    const response = await request(app)
      .get("/api/analytics/summary")
      .set("Authorization", `Bearer ${tokenFor("student")}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
    const { Payment } = await import("../models/Payment.js");
    expect(Payment.aggregate).not.toHaveBeenCalled();
  });
});
