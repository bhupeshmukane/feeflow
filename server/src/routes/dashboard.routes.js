import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { getDashboardSummary } from "../controllers/dashboard.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));
router.get("/summary", getDashboardSummary);

export default router;
