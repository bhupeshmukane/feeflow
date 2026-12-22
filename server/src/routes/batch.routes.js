import { Router } from "express";
import { protect, requireRole } from "../middleware/auth.js";
import { listBatches, createBatch, getBatch, updateBatch, archiveBatch } from "../controllers/batch.controller.js";

const router = Router();
router.use(protect, requireRole("owner", "staff", "front_desk"));
router.get("/", listBatches);
router.post("/", requireRole("owner"), createBatch);
router.get("/:batchId", getBatch);
router.patch("/:batchId", requireRole("owner"), updateBatch);
router.delete("/:batchId", requireRole("owner"), archiveBatch);

export default router;
