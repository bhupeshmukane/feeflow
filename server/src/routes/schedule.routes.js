import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { listSchedules, createSchedule, deleteSchedule } from "../controllers/schedule.controller.js";

const router = Router();
router.use(protect);

router.get("/", listSchedules);
router.post("/", requireRole("owner"), createSchedule);
router.delete("/:scheduleId", requireRole("owner"), deleteSchedule);

export default router;
