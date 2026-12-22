import { z } from "zod";
import { AuditLog } from "../models/AuditLog.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const actionSchema = z.enum([
  "PAYMENT_RECORDED",
  "PAYMENT_VOIDED",
  "SCHEDULE_CREATED"
]);

export const listAuditLogs = asyncHandler(async (req, res) => {
  const parsedAction = req.query.action
    ? actionSchema.safeParse(req.query.action)
    : null;
  if (parsedAction && !parsedAction.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid audit log action filter");
  }

  const filter = { instituteId: req.user.instituteId };
  if (parsedAction) filter.action = parsedAction.data;

  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: logs });
});
