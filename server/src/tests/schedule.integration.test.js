import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

process.env.JWT_SECRET = "schedule-integration-test-secret";

const slots = [];
const teacherNames = ["Teacher One", "Teacher Two", "Teacher Three"];

const scheduleMatches = (schedule, query) =>
  schedule.instituteId === query.instituteId &&
  schedule.dayOfWeek === query.dayOfWeek;

jest.unstable_mockModule("../models/Schedule.js", () => ({
  Schedule: {
    find: jest.fn((query) => ({
      populate: jest.fn().mockResolvedValue(
        slots.filter((slot) => scheduleMatches(slot, query)),
      ),
    })),
    create: jest.fn(async (fields) => {
      const schedule = { _id: `schedule-${slots.length + 1}`, ...fields };
      slots.push(schedule);
      return schedule;
    }),
  },
}));

jest.unstable_mockModule("../models/Batch.js", () => ({
  Batch: {
    distinct: jest.fn(async () => teacherNames),
    findOne: jest.fn(() => ({
      select: jest.fn().mockResolvedValue({ _id: "batch-found" }),
    })),
  },
}));

jest.unstable_mockModule("../services/auditLog.service.js", () => ({
  writeAuditLog: jest.fn().mockResolvedValue({}),
}));

const { default: app } = await import("../app.js");

const instituteId = "507f1f77bcf86cd799439011";
const ownerToken = jwt.sign(
  {
    userId: "507f1f77bcf86cd799439012",
    instituteId,
    role: "owner",
  },
  process.env.JWT_SECRET,
);

const createScheduleRequest = (fields) =>
  request(app)
    .post("/api/schedules")
    .set("Authorization", `Bearer ${ownerToken}`)
    .send({
      batchId: "507f1f77bcf86cd799439013",
      teacherName: "Teacher One",
      roomName: "Room 1",
      dayOfWeek: "Mon",
      startTime: "10:00",
      endTime: "11:00",
      ...fields,
    });

describe("schedule timetable integration", () => {
  beforeEach(() => {
    slots.length = 0;
  });

  test("allows adjacent non-overlapping slots", async () => {
    const first = await createScheduleRequest({
      batchId: "507f1f77bcf86cd799439013",
      teacherName: "Teacher One",
      roomName: "Room 1",
      startTime: "10:00",
      endTime: "11:00",
    });
    const next = await createScheduleRequest({
      batchId: "507f1f77bcf86cd799439014",
      teacherName: "Teacher Two",
      roomName: "Room 2",
      startTime: "11:00",
      endTime: "12:00",
    });

    expect(first.status).toBe(201);
    expect(next.status).toBe(201);
  });

  test("returns teacher conflict details and available substitute suggestions", async () => {
    slots.push({
      _id: "existing",
      instituteId,
      batchId: { _id: "batch-existing", name: "Existing Batch" },
      teacherName: "Teacher One",
      roomName: "Room 1",
      dayOfWeek: "Mon",
      startTime: "10:00",
      endTime: "11:00",
    });

    const response = await createScheduleRequest({
      batchId: "507f1f77bcf86cd799439014",
      roomName: "Room 2",
      startTime: "10:30",
      endTime: "11:30",
    });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      success: false,
      conflictType: "teacher",
      conflictingSlot: {
        batch: "Existing Batch",
        teacher: "Teacher One",
        room: "Room 1",
        weekday: "Mon",
        startTime: "10:00",
        endTime: "11:00",
      },
      availableSubstitutes: ["Teacher Three", "Teacher Two"],
    });
    expect(response.body.message).toMatch(/already scheduled/);
  });

  test("returns a room conflict when the room overlaps", async () => {
    slots.push({
      _id: "existing",
      instituteId,
      batchId: { _id: "batch-existing", name: "Existing Batch" },
      teacherName: "Teacher One",
      roomName: "Room 1",
      dayOfWeek: "Mon",
      startTime: "10:00",
      endTime: "11:00",
    });

    const response = await createScheduleRequest({
      batchId: "507f1f77bcf86cd799439014",
      teacherName: "Teacher Two",
      roomName: "Room 1",
      startTime: "10:30",
      endTime: "11:30",
    });

    expect(response.status).toBe(409);
    expect(response.body.conflictType).toBe("room");
    expect(response.body.conflictingSlot.room).toBe("Room 1");
  });
});
