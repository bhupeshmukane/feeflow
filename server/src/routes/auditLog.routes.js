import { Router } from "express";
import { listAuditLogs } from "../controllers/auditLog.controller.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(protect, requireRole("owner"));
router.get("/", listAuditLogs);

export default router;
