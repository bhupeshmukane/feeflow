import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = "portal-integration-test-secret";
delete process.env.SMTP_HOST;
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;

const instituteId = "507f1f77bcf86cd799439011";
const studentId = "507f1f77bcf86cd799439012";
const student = {
  _id: studentId,
  studentCode: "FF-2026-0001",
  name: "Portal Student",
  email: "parent@example.test",
  phone: "555-0100",
  parentPhone: "555-0101",
  status: "active",
  instituteId,
  batchId: { _id: "507f1f77bcf86cd799439013", name: "JEE", subject: "Physics" }
};
const payment = {
  _id: "507f1f77bcf86cd799439014",
  studentId,
  instituteId,
  receiptNumber: "TXN-20260101-0001",
  amount: 100,
  mode: "cash",
  paidAt: new Date("2026-01-01"),
  status: "completed",
  save: jest.fn().mockResolvedValue(undefined)
};

const chain = (result) => ({
  select: jest.fn().mockResolvedValue(result),
  populate: jest.fn().mockResolvedValue(result),
  sort: jest.fn().mockReturnThis()
});

jest.unstable_mockModule("../models/Student.js", () => ({
  Student: {
    findOne: jest.fn((query) => query.studentCode
      ? Promise.resolve(
        query.studentCode === student.studentCode &&
          (query.$or.some((phone) => Object.values(phone)[0] === student.phone || Object.values(phone)[0] === student.parentPhone))
          ? student
          : null
      )
      : chain(student)),
    find: jest.fn()
  }
}));
jest.unstable_mockModule("../models/FeePlan.js", () => ({
  FeePlan: { findOne: jest.fn(() => chain({ totalFee: 500 })) }
}));
jest.unstable_mockModule("../models/Instalment.js", () => ({
  Instalment: { find: jest.fn(() => ({ sort: jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue([]) }) })) }
}));
jest.unstable_mockModule("../models/Payment.js", () => ({
  Payment: {
    find: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue([payment])
    })),
    findOne: jest.fn(() => chain(payment)),
    updateOne: jest.fn()
  }
}));
jest.unstable_mockModule("../models/Schedule.js", () => ({
  Schedule: { find: jest.fn(() => ({ sort: jest.fn().mockReturnValue({ select: jest.fn().mockResolvedValue([]) }) })) }
}));
jest.unstable_mockModule("../services/payment.service.js", () => ({
  recordPayment: jest.fn(async () => ({
    payment: { ...payment, save: jest.fn().mockResolvedValue(undefined) },
    allocations: [],
    auditLog: { _id: "audit-id" }
  })),
  voidPaymentById: jest.fn()
}));

const { default: app } = await import("../app.js");

const studentToken = jwt.sign({ role: "student", studentId, instituteId }, process.env.JWT_SECRET);
const staffToken = jwt.sign({
  role: "staff",
  userId: "507f1f77bcf86cd799439015",
  instituteId
}, process.env.JWT_SECRET);

describe("student portal integration", () => {
  test("logs in with a valid student ID and phone, rejecting invalid credentials", async () => {
    const valid = await request(app)
      .post("/api/portal/login")
      .send({ studentCode: student.studentCode, phone: student.phone });
    const invalid = await request(app)
      .post("/api/portal/login")
      .send({ studentCode: student.studentCode, phone: "wrong" });

    expect(valid.status).toBe(200);
    expect(valid.body.data.token).toBeTruthy();
    const parent = await request(app)
      .post("/api/portal/login")
      .send({ studentCode: student.studentCode, phone: student.parentPhone });
    expect(parent.status).toBe(200);
    expect(invalid.status).toBe(401);
  });

  test("returns only the portal profile and blocks student tokens from staff endpoints", async () => {
    const profile = await request(app)
      .get("/api/portal/me")
      .set("Authorization", `Bearer ${studentToken}`);
    const students = await request(app)
      .get("/api/students")
      .set("Authorization", `Bearer ${studentToken}`);
    const auditLogs = await request(app)
      .get("/api/audit-logs")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(profile.status).toBe(200);
    expect(profile.body.data.student.studentCode).toBe(student.studentCode);
    expect(profile.body.data).not.toHaveProperty("instituteId");
    expect(students.status).toBe(403);
    expect(auditLogs.status).toBe(403);
  });

  test("verifies receipt validity and voided status only within the student scope", async () => {
    const valid = await request(app)
      .get(`/api/portal/verify-receipt/${payment.receiptNumber}`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(valid.status).toBe(200);
    expect(valid.body.data.status).toBe("VALID");

    payment.status = "voided";
    const voided = await request(app)
      .get(`/api/portal/verify-receipt/${payment.receiptNumber}`)
      .set("Authorization", `Bearer ${studentToken}`);
    expect(voided.body.data.status).toBe("VOIDED");
    payment.status = "completed";
  });

  test("records payments successfully when SMTP is not configured", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    const response = await request(app)
      .post("/api/payments")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({ studentId, amount: 100, mode: "cash" });

    expect(response.status).toBe(201);
    expect(response.body.data.receiptEmailStatus).toBe("RECEIPT_EMAIL_LOGGED");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
