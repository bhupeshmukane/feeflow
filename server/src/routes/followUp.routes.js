import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { getTodayFollowUps, createFollowUp } from "../controllers/followUp.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));

router.get("/today", getTodayFollowUps);
router.post("/", createFollowUp);

export default router;
