import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = "list-export-integration-test-secret";

const instituteA = "507f1f77bcf86cd799439011";
const instituteB = "507f1f77bcf86cd799439012";
const batchA = "507f1f77bcf86cd799439013";
const studentA = {
  _id: "507f1f77bcf86cd799439014",
  instituteId: instituteA,
  batchId: batchA,
  studentCode: "FF-A",
  name: "=HYPERLINK(\"bad\")",
  phone: "555-0101",
  status: "active"
};
const studentB = {
  ...studentA,
  _id: "507f1f77bcf86cd799439015",
  instituteId: instituteB,
  studentCode: "FF-B",
  name: "Other Tenant"
};
const paymentA = {
  _id: "507f1f77bcf86cd799439016",
  instituteId: instituteA,
  studentId: studentA,
  receiptNumber: "TXN-A",
  amount: 125,
  mode: "cash",
  paidAt: new Date("2026-01-02T00:00:00.000Z"),
  status: "completed",
  reference: "+formula"
};
const paymentB = { ...paymentA, _id: "507f1f77bcf86cd799439017", instituteId: instituteB, studentId: studentB };
const studentQueries = [];
const paymentQueries = [];

class Query {
  constructor(rows) {
    this.rows = rows;
  }
  populate() { return this; }
  sort() { return this; }
  skip() { return this; }
  limit() { return Promise.resolve(this.rows); }
  select() { return Promise.resolve(this.rows); }
  then(resolve, reject) { return Promise.resolve(this.rows).then(resolve, reject); }
}

jest.unstable_mockModule("../models/Student.js", () => ({
  Student: {
    find: jest.fn((filter) => {
      studentQueries.push(filter);
      return new Query([studentA, studentB].filter((student) =>
        String(student.instituteId) === String(filter.instituteId)
      ));
    }),
    countDocuments: jest.fn(async (filter) => {
      studentQueries.push(filter);
      return filter.instituteId === instituteA ? 5 : 1;
    })
  }
}));
jest.unstable_mockModule("../models/Payment.js", () => ({
  Payment: {
    find: jest.fn((filter) => {
      paymentQueries.push(filter);
      return new Query([paymentA, paymentB].filter((payment) =>
        String(payment.instituteId) === String(filter.instituteId)
      ));
    }),
    countDocuments: jest.fn(async (filter) => {
      paymentQueries.push(filter);
      return filter.instituteId === instituteA ? 3 : 1;
    })
  }
}));
jest.unstable_mockModule("../services/payment.service.js", () => ({
  recordPayment: jest.fn(),
  voidPaymentById: jest.fn()
}));

const { default: app } = await import("../app.js");

const tokenFor = (role, instituteId = instituteA) => jwt.sign(
  { role, instituteId, userId: "507f1f77bcf86cd799439018" },
  process.env.JWT_SECRET
);

describe("tenant-scoped list and payment export endpoints", () => {
  beforeEach(() => {
    studentQueries.length = 0;
    paymentQueries.length = 0;
  });

  test("student listing validates search, caps page size, and returns compatible pagination metadata", async () => {
    const response = await request(app)
      .get(`/api/students?search=${encodeURIComponent(".*")}&batchId=${batchA}&page=2&limit=1000`)
      .set("Authorization", `Bearer ${tokenFor("owner")}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.pagination).toEqual({ page: 2, limit: 100, total: 5, totalPages: 1 });
    expect(studentQueries[0].instituteId).toBe(instituteA);
    expect(studentQueries[0].$or[0].name.source).toBe("\\.\\*");
    expect(studentQueries[0].batchId).toBe(batchA);
  });

  test("payment listing applies tenant scope, search filters, and bounded pagination", async () => {
    const response = await request(app)
      .get("/api/payments?search=TXN-A&page=1&limit=500&mode=cash")
      .set("Authorization", `Bearer ${tokenFor("staff")}`);

    expect(response.status).toBe(200);
    expect(response.body.data.map((payment) => payment.receiptNumber)).toEqual(["TXN-A"]);
    expect(response.body.pagination).toEqual({ page: 1, limit: 100, total: 3, totalPages: 1 });
    expect(paymentQueries[0].instituteId).toBe(instituteA);
    expect(paymentQueries[0].mode).toBe("cash");
    expect(paymentQueries[0].$or[0].receiptNumber.source).toBe("TXN-A");
    expect(paymentQueries[0].$or[0].receiptNumber.flags).toBe("i");
    expect(paymentQueries[0].$or[2].studentId.$in).toEqual([studentA._id]);
    expect(paymentQueries[0].instituteId).not.toBe(instituteB);
  });

  test("payment export returns CSV and neutralizes formula-leading cells", async () => {
    const response = await request(app)
      .get("/api/payments/export")
      .set("Authorization", `Bearer ${tokenFor("owner")}`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/text\/csv/);
    expect(response.headers["content-disposition"]).toContain("feeflow-payments.csv");
    expect(response.text.split("\r\n")[0]).toBe(
      '"Receipt Number","Student Code","Student Name","Phone","Amount","Mode","Paid At","Status","Reference"'
    );
    expect(response.text).toContain("\"'=HYPERLINK(\"\"bad\"\")\"");
    expect(response.text).toContain("\"'+formula\"");
    expect(response.text).toContain("\"125\"");
    expect(paymentQueries[0].instituteId).toBe(instituteA);
    expect(response.text).not.toContain("FF-B");
  });

  test.each(["staff", "student"])("denies %s from payment export", async (role) => {
    const response = await request(app)
      .get("/api/payments/export")
      .set("Authorization", `Bearer ${tokenFor(role)}`);

    expect(response.status).toBe(403);
    expect(paymentQueries).toHaveLength(0);
  });

  test("rejects invalid filters instead of broadening the query", async () => {
    const response = await request(app)
      .get("/api/payments?status=unknown")
      .set("Authorization", `Bearer ${tokenFor("owner")}`);

    expect(response.status).toBe(400);
    expect(paymentQueries).toHaveLength(0);
  });
});
