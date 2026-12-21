import { Schedule } from "../models/Schedule.js";
import { AppError } from "../utils/AppError.js";

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const hasTimeOverlap = (startA, endA, startB, endB) => {
  const sA = toMinutes(startA);
  const eA = toMinutes(endA);
  const sB = toMinutes(startB);
  const eB = toMinutes(endB);
  return sA < eB && sB < eA;
};

export const findScheduleClash = async ({
  instituteId,
  batchId,
  teacherName,
  roomName,
  dayOfWeek,
  startTime,
  endTime,
  excludeScheduleId = null
}) => {
  if (toMinutes(startTime) >= toMinutes(endTime)) {
    throw new AppError(400, "VALIDATION_ERROR", "endTime must be after startTime");
  }

  const query = {
    instituteId,
    dayOfWeek,
    $or: [{ teacherName }, { roomName }, { batchId }]
  };
  if (excludeScheduleId) {
    query._id = { $ne: excludeScheduleId };
  }

  const candidates = await Schedule.find(query).populate("batchId", "name");

  for (const slot of candidates) {
    if (hasTimeOverlap(startTime, endTime, slot.startTime, slot.endTime)) {
      const reasons = [];
      if (slot.teacherName === teacherName) reasons.push(`Teacher ${teacherName} is already booked`);
      if (slot.roomName === roomName) reasons.push(`Room ${roomName} is already booked`);
      if (String(slot.batchId?._id || slot.batchId) === String(batchId)) {
        reasons.push("Batch already has a class at this time");
      }
      return { conflict: slot, reasons };
    }
  }

  return null;
};
