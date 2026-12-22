import "dotenv/config";
import { connectDB } from "../config/db.js";
import { Student } from "../models/Student.js";

const run = async () => {
  await connectDB();
  const students = await Student.find({
    $or: [
      { studentCode: { $exists: false } },
      { studentCode: null },
      { studentCode: "" }
    ]
  }).sort({ createdAt: 1 });

  for (const student of students) await student.save();
  console.log(JSON.stringify({ event: "student_code_backfill_complete", updated: students.length }));
  process.exit(0);
};

run().catch((error) => {
  console.error("Student code backfill failed:", error.message);
  process.exit(1);
});
