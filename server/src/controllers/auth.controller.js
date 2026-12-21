import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { z } from "zod";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["owner", "front_desk"]).optional(),
  instituteId: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const signToken = (user) =>
  jwt.sign(
    { userId: user._id, role: user.role, instituteId: user.instituteId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

export const register = asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid registration data", parsed.error.flatten());
  }
  const { name, email, password, role = "owner", instituteId } = parsed.data;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError(409, "DUPLICATE_EMAIL", "Email is already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const instId = instituteId && mongoose.Types.ObjectId.isValid(instituteId)
    ? new mongoose.Types.ObjectId(instituteId)
    : new mongoose.Types.ObjectId();

  const user = await User.create({ name, email, passwordHash, role, instituteId: instId });
  res.status(201).json({
    success: true,
    data: {
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, instituteId: user.instituteId }
    }
  });
});

export const login = asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Email and password are required");

  const user = await User.findOne({ email: parsed.data.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
  }

  res.json({
    success: true,
    data: {
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, instituteId: user.instituteId }
    }
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId).select("-passwordHash");
  if (!user) throw new AppError(404, "NOT_FOUND", "User not found");
  res.json({ success: true, data: user });
});
