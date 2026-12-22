import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import {
  createSchedule,
  deleteSchedule,
  getSubstitutes,
  listSchedules
} from "../controllers/schedule.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));

router.get("/", listSchedules);
router.get("/substitutes", getSubstitutes);
router.post("/", requireRole("owner"), createSchedule);
router.delete("/:scheduleId", requireRole("owner"), deleteSchedule);

export default router;
