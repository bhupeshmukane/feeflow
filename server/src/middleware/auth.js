import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";

export const protect = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError(401, "UNAUTHORIZED", "Missing or invalid token"));
  }
  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      instituteId: decoded.instituteId,
      studentId: decoded.studentId
    };
    next();
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Token expired or invalid"));
  }
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError(
      403,
      "FORBIDDEN",
      `Forbidden: this action requires ${roles.join(" or ")} access`
    ));
  }
  next();
};
