import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { listStudents, createStudent, getStudent, updateStudent, createFeePlan, getStudentDues } from "../controllers/student.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));
router.get("/", listStudents);
router.post("/", createStudent);
router.get("/:studentId", getStudent);
router.patch("/:studentId", updateStudent);
router.post("/:studentId/fee-plan", requireRole("owner"), createFeePlan);
router.get("/:studentId/dues", getStudentDues);

export default router;
