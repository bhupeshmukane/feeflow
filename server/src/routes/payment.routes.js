import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { listPayments, createPayment, exportPayments, voidPayment } from "../controllers/payment.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));

router.get("/export", requireRole("owner"), exportPayments);
router.get("/", listPayments);
router.post("/", createPayment);
router.delete("/:paymentId", requireRole("owner"), voidPayment);

export default router;
