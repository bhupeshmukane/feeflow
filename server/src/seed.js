import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Batch } from "./models/Batch.js";
import { Student } from "./models/Student.js";
import { FeePlan } from "./models/FeePlan.js";
import { Instalment } from "./models/Instalment.js";
import { Payment } from "./models/Payment.js";
import { PaymentAllocation } from "./models/PaymentAllocation.js";
import { FollowUp } from "./models/FollowUp.js";
import { Schedule } from "./models/Schedule.js";
import { AuditLog } from "./models/AuditLog.js";
import { createFeePlanForStudent } from "./services/feePlan.service.js";
import { recordPayment } from "./services/payment.service.js";

const run = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Batch.deleteMany({}),
    Student.deleteMany({}),
    FeePlan.deleteMany({}),
    Instalment.deleteMany({}),
    Payment.deleteMany({}),
    PaymentAllocation.deleteMany({}),
    FollowUp.deleteMany({}),
    Schedule.deleteMany({}),
    AuditLog.deleteMany({})
  ]);

  const instituteId = new mongoose.Types.ObjectId();
  const passwordHash = await bcrypt.hash("password123", 10);

  const [owner, desk] = await User.create([
    { name: "Rohan Deshmukh", email: "owner@feeflow.in", passwordHash, role: "owner", instituteId },
    { name: "Sneha Kulkarni", email: "desk@feeflow.in", passwordHash, role: "front_desk", instituteId },
    { name: "FeeFlow Staff", email: "staff@feeflow.in", passwordHash, role: "staff", instituteId }
  ]);

  const batches = await Batch.create([
    { name: "JEE Physics 2027", subject: "Physics", teacherName: "Prof. Arvind Nair", startDate: new Date("2026-09-01"), defaultFee: 30000, instituteId },
    { name: "NEET Biology Morning", subject: "Biology", teacherName: "Dr. Meera Joshi", startDate: new Date("2026-09-15"), defaultFee: 24000, instituteId },
    { name: "MHT-CET Maths Evening", subject: "Mathematics", teacherName: "Prof. Rajesh Patil", startDate: new Date("2026-10-01"), defaultFee: 18000, instituteId }
  ]);

  const studentNames = [
    "Aarav Sharma", "Diya Patil", "Kabir Verma", "Ananya Iyer",
    "Vihaan Joshi", "Ishita Kulkarni", "Riya Deshpande", "Arjun Mehta",
    "Tanvi Rao", "Siddharth Nair", "Prisha Sawant", "Omkar Jadhav"
  ];

  const students = await Student.create(
    studentNames.map((name, i) => ({
      name,
      email: `parent${i + 1}@feeflow.in`,
      phone: `98200100${String(i).padStart(2, "0")}`,
      parentPhone: `98200200${String(i).padStart(2, "0")}`,
      batchId: batches[i % batches.length]._id,
      instituteId
    }))
  );

  const twoMonthsAgo = new Date();
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

  for (let i = 0; i < students.length; i++) {
    const batch = batches[i % batches.length];
    await createFeePlanForStudent({
      studentId: students[i]._id,
      instituteId,
      totalFee: batch.defaultFee,
      instalmentCount: 3,
      startDate: twoMonthsAgo.toISOString()
    });
  }

  await recordPayment({ studentId: students[0]._id, amount: 12000, mode: "upi", reference: "UPI-8821", receivedBy: desk._id, instituteId });
  await recordPayment({ studentId: students[1]._id, amount: 8000, mode: "cash", reference: "RCPT-102", receivedBy: desk._id, instituteId });
  await recordPayment({ studentId: students[2]._id, amount: 18000, mode: "bank_transfer", reference: "NEFT-449", receivedBy: owner._id, instituteId });
  await recordPayment({ studentId: students[3]._id, amount: 5000, mode: "upi", reference: "UPI-9104", receivedBy: desk._id, instituteId });

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 4);
  await FollowUp.create([
    { studentId: students[4]._id, channel: "call", outcome: "promised", notes: "Parent promised payment by Friday", nextActionDate: nextWeek, createdBy: desk._id, instituteId },
    { studentId: students[5]._id, channel: "whatsapp", outcome: "not_reachable", notes: "No reply on WhatsApp reminder", createdBy: desk._id, instituteId }
  ]);

  await Schedule.create([
    { batchId: batches[0]._id, teacherName: "Prof. Arvind Nair", roomName: "Room 101", dayOfWeek: "Mon", startTime: "09:00", endTime: "10:30", instituteId },
    { batchId: batches[1]._id, teacherName: "Dr. Meera Joshi", roomName: "Room 102", dayOfWeek: "Mon", startTime: "09:00", endTime: "10:30", instituteId },
    { batchId: batches[2]._id, teacherName: "Prof. Rajesh Patil", roomName: "Room 101", dayOfWeek: "Mon", startTime: "10:30", endTime: "12:00", instituteId }
  ]);

  console.log("Seed complete!");
  console.log("Owner login: owner@feeflow.in / password123");
  console.log("Front desk login: desk@feeflow.in / password123");
  console.log("Staff login: staff@feeflow.in / password123");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
