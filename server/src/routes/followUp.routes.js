import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getTodayFollowUps, createFollowUp } from "../controllers/followUp.controller.js";

const router = Router();
router.use(protect);

router.get("/today", getTodayFollowUps);
router.post("/", createFollowUp);

export default router;
