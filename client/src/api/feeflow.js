import client from "./client";

export const login = (email, password) =>
  client.post("/auth/login", { email, password });

export const getDashboardSummary = () => client.get("/dashboard/summary");
export const getAnalyticsSummary = () => client.get("/analytics/summary");

export const getStudents = (batchId) =>
  client.get("/students", {
    params: batchId === undefined ? undefined : { batchId },
  });

export const createStudent = (payload) => client.post("/students", payload);

export const getBatches = () => client.get("/batches");

export const getStudentDues = (studentId) =>
  client.get(`/students/${studentId}/dues`);

export const createPayment = (payload) => client.post("/payments", payload);
export const getPayments = () => client.get("/payments");

export const voidPayment = (paymentId, reason) =>
  client.delete(`/payments/${paymentId}`, {
    data: reason ? { reason } : {},
  });

export const getAuditLogs = (params = {}) =>
  client.get("/audit-logs", { params });

export const getTodayFollowUps = () => client.get("/follow-ups/today");

export const createFollowUp = (payload) =>
  client.post("/follow-ups", payload);

export const getSchedules = () => client.get("/schedules");

export const createSchedule = (payload) => client.post("/schedules", payload);

export const getAvailableSubstitutes = (params) =>
  client.get("/schedules/substitutes", { params });
