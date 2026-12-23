import { Router } from "express";
import { getAnalyticsSummary } from "../controllers/analytics.controller.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(protect, requireRole("owner", "staff"));
router.get("/summary", getAnalyticsSummary);

export default router;
