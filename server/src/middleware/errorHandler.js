export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_SERVER_ERROR";
  const message = err.message || "Something went wrong";
  const payload = { success: false, error: { code, message } };
  if (err.details) payload.error.details = err.details;
  res.status(statusCode).json(payload);
};
