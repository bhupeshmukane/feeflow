import mongoose from "mongoose";
import { z } from "zod";
import { Batch } from "../models/Batch.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const batchSchema = z.object({
  name: z.string().min(2),
  subject: z.string().min(2),
  teacherName: z.string().min(2),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  defaultFee: z.number().nonnegative()
});

export const listBatches = asyncHandler(async (req, res) => {
  const batches = await Batch.find({ instituteId: req.user.instituteId }).sort({ createdAt: -1 });
  res.json({ success: true, data: batches });
});

export const createBatch = asyncHandler(async (req, res) => {
  const parsed = batchSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Invalid batch data", parsed.error.flatten());
  const batch = await Batch.create({ ...parsed.data, instituteId: req.user.instituteId });
  res.status(201).json({ success: true, data: batch });
});

export const getBatch = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.batchId)) throw new AppError(400, "INVALID_ID", "Invalid batch ID");
  const batch = await Batch.findOne({ _id: req.params.batchId, instituteId: req.user.instituteId });
  if (!batch) throw new AppError(404, "NOT_FOUND", "Batch not found");
  res.json({ success: true, data: batch });
});

export const updateBatch = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.batchId)) throw new AppError(400, "INVALID_ID", "Invalid batch ID");
  const batch = await Batch.findOneAndUpdate(
    { _id: req.params.batchId, instituteId: req.user.instituteId },
    req.body,
    { new: true, runValidators: true }
  );
  if (!batch) throw new AppError(404, "NOT_FOUND", "Batch not found");
  res.json({ success: true, data: batch });
});

export const archiveBatch = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.batchId)) throw new AppError(400, "INVALID_ID", "Invalid batch ID");
  const batch = await Batch.findOneAndUpdate(
    { _id: req.params.batchId, instituteId: req.user.instituteId },
    { status: "archived" },
    { new: true }
  );
  if (!batch) throw new AppError(404, "NOT_FOUND", "Batch not found");
  res.json({ success: true, data: batch });
});
