import { Batch } from "../models/Batch.js";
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

const validateTimeWindow = (startTime, endTime) => {
  if (toMinutes(startTime) >= toMinutes(endTime)) {
    throw new AppError(400, "VALIDATION_ERROR", "endTime must be after startTime");
  }
};

const getDaySchedules = async (instituteId, dayOfWeek) =>
  Schedule.find({ instituteId, dayOfWeek }).populate("batchId", "name");

const isScheduled = (teacherName, scheduledSlots, startTime, endTime) =>
  scheduledSlots.some(
    (slot) =>
      slot.teacherName === teacherName &&
      hasTimeOverlap(startTime, endTime, slot.startTime, slot.endTime),
  );

const availableTeachers = async ({
  instituteId,
  scheduledSlots,
  startTime,
  endTime,
  excludeTeacherName,
}) => {
  const teacherNames = await Batch.distinct("teacherName", { instituteId });
  return teacherNames
    .filter(
      (name) =>
        name &&
        name !== excludeTeacherName &&
        !isScheduled(name, scheduledSlots, startTime, endTime),
    )
    .sort((a, b) => a.localeCompare(b));
};

export const getAvailableSubstitutes = async ({
  instituteId,
  dayOfWeek,
  startTime,
  endTime,
}) => {
  validateTimeWindow(startTime, endTime);
  const scheduledSlots = await getDaySchedules(instituteId, dayOfWeek);
  return availableTeachers({
    instituteId,
    scheduledSlots,
    startTime,
    endTime,
  });
};

export const findScheduleClash = async ({
  instituteId,
  batchId,
  teacherName,
  roomName,
  dayOfWeek,
  startTime,
  endTime,
}) => {
  validateTimeWindow(startTime, endTime);

  const scheduledSlots = await getDaySchedules(instituteId, dayOfWeek);
  const conflict = scheduledSlots.find((slot) => {
    const sameBatch =
      String(slot.batchId?._id || slot.batchId) === String(batchId);
    return (
      hasTimeOverlap(startTime, endTime, slot.startTime, slot.endTime) &&
      (slot.teacherName === teacherName ||
        slot.roomName === roomName ||
        sameBatch)
    );
  });

  if (!conflict) return null;

  const conflictType =
    conflict.teacherName === teacherName
      ? "teacher"
      : conflict.roomName === roomName
        ? "room"
        : "batch";
  const conflictDescription = {
    teacher: `Teacher ${teacherName} is already scheduled`,
    room: `Room ${roomName} is already booked`,
    batch: "This batch already has a class",
  }[conflictType];

  const availableSubstitutes = await availableTeachers({
    instituteId,
    scheduledSlots,
    startTime,
    endTime,
    excludeTeacherName: teacherName,
  });

  return {
    message: `${conflictDescription} during ${conflict.startTime}-${conflict.endTime} on ${dayOfWeek}`,
    conflictType,
    conflictingSlot: {
      batch: conflict.batchId?.name || "Unknown batch",
      teacher: conflict.teacherName,
      room: conflict.roomName,
      weekday: conflict.dayOfWeek,
      startTime: conflict.startTime,
      endTime: conflict.endTime,
    },
    availableSubstitutes,
  };
};
