import { Router } from "express";
import { getPortalProfile, portalLogin, verifyPortalReceipt } from "../controllers/portal.controller.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();
router.post("/login", portalLogin);
router.use(protect, requireRole("student"));
router.get("/me", getPortalProfile);
router.get("/verify-receipt/:receiptNumber", verifyPortalReceipt);

export default router;
