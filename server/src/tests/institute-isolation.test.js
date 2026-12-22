import { jest } from "@jest/globals";

jest.unstable_mockModule("../models/Student.js", () => ({
  Student: { findOne: jest.fn() }
}));
jest.unstable_mockModule("../models/Instalment.js", () => ({
  Instalment: { find: jest.fn() }
}));
jest.unstable_mockModule("../models/Payment.js", () => ({
  Payment: { create: jest.fn() }
}));
jest.unstable_mockModule("../models/PaymentAllocation.js", () => ({
  PaymentAllocation: { create: jest.fn() }
}));
jest.unstable_mockModule("../services/auditLog.service.js", () => ({
  writeAuditLog: jest.fn()
}));

const { Student } = await import("../models/Student.js");
const { Instalment } = await import("../models/Instalment.js");
const { Payment } = await import("../models/Payment.js");
const { recordPayment } = await import("../services/payment.service.js");
const {
  studentCreateSchema,
  studentUpdateSchema
} = await import("../controllers/student.controller.js");

describe("student input schemas", () => {
  test("rejects client-supplied institute and protected student fields", () => {
    const result = studentCreateSchema.safeParse({
      name: "Student Name",
      phone: "555-0100",
      parentPhone: "555-0101",
      batchId: "507f1f77bcf86cd799439011",
      instituteId: "507f1f77bcf86cd799439012"
    });

    expect(result.success).toBe(false);
  });

  test("allows only explicitly supported student update fields", () => {
    expect(studentUpdateSchema.safeParse({ status: "inactive" }).success).toBe(true);
    expect(studentUpdateSchema.safeParse({ instituteId: "another-institute" }).success).toBe(false);
    expect(studentUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe("payment institute isolation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects a student outside the institute before searching instalments or writing payments", async () => {
    const scopedLookup = { select: jest.fn().mockResolvedValue(null) };
    Student.findOne.mockReturnValue(scopedLookup);

    await expect(
      recordPayment({
        studentId: "student-from-another-institute",
        amount: 100,
        mode: "cash",
        receivedBy: "staff-id",
        instituteId: "institute-id"
      })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "NOT_FOUND",
      message: "Student not found"
    });

    expect(Student.findOne).toHaveBeenCalledWith({
      _id: "student-from-another-institute",
      instituteId: "institute-id"
    });
    expect(Instalment.find).not.toHaveBeenCalled();
    expect(Payment.create).not.toHaveBeenCalled();
  });
});
