import { FeePlan } from "../models/FeePlan.js";
import { Instalment } from "../models/Instalment.js";
import { Student } from "../models/Student.js";
import { AppError } from "../utils/AppError.js";

export const buildInstalmentSchedule = (totalFee, instalmentCount, startDate) => {
  if (!Number.isInteger(instalmentCount) || instalmentCount < 1 || instalmentCount > 24) {
    throw new AppError(400, "VALIDATION_ERROR", "Instalment count must be between 1 and 24");
  }
  if (totalFee <= 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Total fee must be positive");
  }

  const baseAmount = Math.floor(totalFee / instalmentCount);
  const remainder = totalFee - baseAmount * instalmentCount;
  const start = new Date(startDate);

  const schedule = [];
  for (let i = 0; i < instalmentCount; i++) {
    const dueDate = new Date(start);
    dueDate.setMonth(dueDate.getMonth() + i);
    const amount = i === instalmentCount - 1 ? baseAmount + remainder : baseAmount;
    schedule.push({ dueDate, amount, paidAmount: 0, status: "pending" });
  }

  return schedule;
};

export const createFeePlanForStudent = async ({
  studentId,
  instituteId,
  totalFee,
  instalmentCount,
  startDate
}) => {
  const student = await Student.findOne({ _id: studentId, instituteId });
  if (!student) throw new AppError(404, "NOT_FOUND", "Student not found");

  const existingActive = await FeePlan.findOne({ studentId, instituteId, status: "active" });
  if (existingActive) {
    throw new AppError(409, "VALIDATION_ERROR", "Student already has an active fee plan");
  }

  const schedule = buildInstalmentSchedule(totalFee, instalmentCount, startDate);

  const feePlan = await FeePlan.create({
    studentId,
    instituteId,
    totalFee,
    instalmentCount,
    startDate
  });

  const instalments = await Instalment.insertMany(
    schedule.map((item) => ({
      ...item,
      studentId,
      feePlanId: feePlan._id,
      instituteId
    }))
  );

  return { feePlan, instalments };
};
