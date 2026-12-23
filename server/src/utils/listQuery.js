import { z } from "zod";

const queryNumber = (defaultValue, maximum) => z.preprocess(
  (value) => value === undefined ? defaultValue : Number(value),
  z.number().int().positive().transform((value) => maximum ? Math.min(value, maximum) : value)
);

const validDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

export const listQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  batch: z.string().optional(),
  batchId: z.string().optional(),
  status: z.string().optional(),
  mode: z.string().optional(),
  startDate: validDate.optional(),
  endDate: validDate.optional(),
  page: queryNumber(1),
  limit: queryNumber(20, 100)
}).strict().refine(
  ({ startDate, endDate }) => !startDate || !endDate || new Date(startDate) <= new Date(endDate),
  { message: "startDate must be on or before endDate", path: ["startDate"] }
);

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const dateRange = ({ startDate, endDate }) => {
  if (!startDate && !endDate) return undefined;
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) end.setUTCHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
};
