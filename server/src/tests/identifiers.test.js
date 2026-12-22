import { jest } from "@jest/globals";

let sequence = 0;
jest.unstable_mockModule("../models/Sequence.js", () => ({
  Sequence: {
    findOneAndUpdate: jest.fn(async () => ({ value: ++sequence }))
  }
}));

const { Student } = await import("../models/Student.js");
const { Payment } = await import("../models/Payment.js");

const runPreSave = (Model, document) => Model.schema.s.hooks.execPre("save", document, []);

describe("generated identifiers", () => {
  beforeEach(() => {
    sequence = 0;
  });

  test("assigns a unique student code when saving a new student", async () => {
    const fields = {
      name: "Test Student",
      phone: "555-0100",
      parentPhone: "555-0101",
      batchId: "507f1f77bcf86cd799439011",
      instituteId: "507f1f77bcf86cd799439012"
    };
    const first = new Student(fields);
    const second = new Student(fields);

    await runPreSave(Student, first);
    await runPreSave(Student, second);

    expect(first.studentCode).toMatch(/^FF-\d{4}-0001$/);
    expect(second.studentCode).toMatch(/^FF-\d{4}-0002$/);
  });

  test("assigns an immutable receipt number when saving a payment", async () => {
    const payment = new Payment({
      studentId: "507f1f77bcf86cd799439011",
      amount: 100,
      mode: "cash",
      receivedBy: "507f1f77bcf86cd799439012",
      instituteId: "507f1f77bcf86cd799439013"
    });

    await runPreSave(Payment, payment);

    expect(payment.receiptNumber).toMatch(/^TXN-\d{8}-0001$/);
    expect(Payment.schema.path("receiptNumber").options.immutable).toBe(true);
    expect(Student.schema.path("studentCode").options.immutable).toBe(true);
  });
});
