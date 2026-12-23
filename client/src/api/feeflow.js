import client from "./client";

export const login = (email, password) =>
  client.post("/auth/login", { email, password });

export const getDashboardSummary = () => client.get("/dashboard/summary");
export const getAnalyticsSummary = () => client.get("/analytics/summary");

export const getStudents = (filters) =>
  client.get("/students", {
    params: typeof filters === "string" ? { batchId: filters } : filters,
  });

export const getAllStudents = async () => {
  let page = 1;
  let totalPages = 1;
  let response;
  const students = [];

  while (page <= totalPages) {
    response = await getStudents({ page, limit: 100 });
    students.push(...(response.data.data ?? []));
    totalPages = response.data.pagination?.totalPages ?? page;
    page += 1;
  }

  return {
    ...response,
    data: { ...response.data, data: students },
  };
};

export const createStudent = (payload) => client.post("/students", payload);

export const getBatches = () => client.get("/batches");

export const getStudentDues = (studentId) =>
  client.get(`/students/${studentId}/dues`);

export const createPayment = (payload) => client.post("/payments", payload);
export const getPayments = (params = {}) => client.get("/payments", { params });

export const exportPayments = (params = {}) =>
  client.get("/payments/export", { params, responseType: "blob" });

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
