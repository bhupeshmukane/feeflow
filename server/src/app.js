import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import batchRoutes from "./routes/batch.routes.js";
import studentRoutes from "./routes/student.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import followUpRoutes from "./routes/followUp.routes.js";
import scheduleRoutes from "./routes/schedule.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import auditLogRoutes from "./routes/auditLog.routes.js";
import portalRoutes from "./routes/portal.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { AppError } from "./utils/AppError.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/portal", portalRoutes);
app.use("/api/analytics", analyticsRoutes);

app.use((req, res, next) => {
  next(new AppError(404, "NOT_FOUND", `Route ${req.originalUrl} not found`));
});

app.use(errorHandler);

export default app;
