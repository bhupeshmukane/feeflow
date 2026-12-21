import { buildInstalmentSchedule } from "../services/feePlan.service.js";
import { computeAllocations } from "../services/payment.service.js";
import { hasTimeOverlap } from "../services/schedule.service.js";

describe("Fee Plan Instalment Engine", () => {
  test("splits total fee across instalments with zero rounding loss", () => {
    const schedule = buildInstalmentSchedule(10000, 3, "2026-01-01");
    expect(schedule).toHaveLength(3);
    expect(schedule.map((s) => s.amount)).toEqual([3333, 3333, 3334]);
    expect(schedule.reduce((a, b) => a + b.amount, 0)).toBe(10000);
  });

  test("rejects 0 or >24 instalments", () => {
    expect(() => buildInstalmentSchedule(10000, 0, "2026-01-01")).toThrow();
    expect(() => buildInstalmentSchedule(10000, 25, "2026-01-01")).toThrow();
  });
});

describe("Payment Allocation Engine (Oldest Unpaid First)", () => {
  const mockInstalments = [
    { _id: "inst1", amount: 4000, paidAmount: 0 },
    { _id: "inst2", amount: 4000, paidAmount: 0 },
    { _id: "inst3", amount: 4000, paidAmount: 0 }
  ];

  test("allocates ₹5,000 across ₹4,000 first instalment and ₹1,000 into second", () => {
    const result = computeAllocations(mockInstalments, 5000);
    expect(result).toEqual([
      { instalmentId: "inst1", applied: 4000, newPaid: 4000, newStatus: "paid" },
      { instalmentId: "inst2", applied: 1000, newPaid: 1000, newStatus: "partial" }
    ]);
  });

  test("rejects overpayment with PAYMENT_EXCEEDS_BALANCE", () => {
    expect(() => computeAllocations(mockInstalments, 15000)).toThrow("Payment exceeds the remaining balance.");
  });
});

describe("Timetable Clash Detection Engine", () => {
  test("detects overlapping time intervals", () => {
    expect(hasTimeOverlap("10:00", "11:00", "10:30", "11:30")).toBe(true);
    expect(hasTimeOverlap("10:00", "12:00", "10:30", "11:00")).toBe(true);
  });

  test("allows back-to-back classes", () => {
    expect(hasTimeOverlap("10:00", "11:00", "11:00", "12:00")).toBe(false);
  });

  test("allows non-overlapping slots", () => {
    expect(hasTimeOverlap("09:00", "10:00", "14:00", "15:00")).toBe(false);
  });
});
