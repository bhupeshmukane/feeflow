import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createSchedule, getBatches, getSchedules } from "../api/feeflow";

const EMPTY_LIST = [];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function CreateScheduleModal({ batches, onClose }) {
  const queryClient = useQueryClient();
  const [batchId, setBatchId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("Mon");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const mutation = useMutation({
    mutationFn: createSchedule,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["schedules"] });
      onClose();
    },
  });

  const submit = (event) => {
    event.preventDefault();
    mutation.mutate({
      batchId,
      teacherName: teacherName.trim(),
      roomName: roomName.trim(),
      dayOfWeek,
      startTime,
      endTime,
    });
  };

  const conflict = mutation.error?.response?.status === 409
    ? mutation.error.response.data
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        aria-labelledby="create-schedule-title"
        aria-modal="true"
        className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
        role="dialog"
      >
        <h2 className="text-xl font-bold text-slate-900" id="create-schedule-title">
          Create class schedule
        </h2>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div>
            <label
              className="mb-1.5 block text-sm font-medium text-slate-700"
              htmlFor="schedule-batch"
            >
              Batch
            </label>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
              id="schedule-batch"
              onChange={(event) => setBatchId(event.target.value)}
              required
              value={batchId}
            >
              <option value="">Select a batch</option>
              {batches.map((batch) => (
                <option key={batch._id} value={batch._id}>
                  {batch.name} · {batch.subject}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="schedule-teacher"
              >
                Teacher
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="schedule-teacher"
                minLength="2"
                onChange={(event) => setTeacherName(event.target.value)}
                required
                value={teacherName}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="schedule-room"
              >
                Room
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="schedule-room"
                onChange={(event) => setRoomName(event.target.value)}
                required
                value={roomName}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="schedule-day"
              >
                Day
              </label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
                id="schedule-day"
                onChange={(event) => setDayOfWeek(event.target.value)}
                value={dayOfWeek}
              >
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="schedule-start"
              >
                Start time
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="schedule-start"
                onChange={(event) => setStartTime(event.target.value)}
                required
                type="time"
                value={startTime}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-sm font-medium text-slate-700"
                htmlFor="schedule-end"
              >
                End time
              </label>
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
                id="schedule-end"
                onChange={(event) => setEndTime(event.target.value)}
                required
                type="time"
                value={endTime}
              />
            </div>
          </div>

          {mutation.isError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {conflict ? (
                <span>
                  {conflict.message} Conflict: {conflict.conflictType} —{" "}
                  {conflict.conflictingSlot?.batch} /{" "}
                  {conflict.conflictingSlot?.teacher} /{" "}
                  {conflict.conflictingSlot?.room},{" "}
                  {conflict.conflictingSlot?.weekday}{" "}
                  {conflict.conflictingSlot?.startTime}–
                  {conflict.conflictingSlot?.endTime}.
                </span>
              ) : (
                getErrorMessage(
                  mutation.error,
                  "Unable to create schedule. Please try again.",
                )
              )}
              {conflict?.availableSubstitutes?.length > 0 && (
                <span className="mt-3 block">
                  <span className="mb-2 block font-semibold">
                    Available substitute teachers:
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {conflict.availableSubstitutes.map((teacher) => (
                      <button
                        className="rounded-full border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                        key={teacher}
                        onClick={() => setTeacherName(teacher)}
                        type="button"
                      >
                        {teacher}
                      </button>
                    ))}
                  </span>
                </span>
              )}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              disabled={mutation.isPending}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              disabled={mutation.isPending || batches.length === 0}
              type="submit"
            >
              {mutation.isPending ? "Creating..." : "Create schedule"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function SchedulesPage() {
  const [showForm, setShowForm] = useState(false);
  const schedulesQuery = useQuery({
    queryKey: ["schedules"],
    queryFn: getSchedules,
  });
  const batchesQuery = useQuery({
    queryKey: ["batches"],
    queryFn: getBatches,
  });

  const schedules = schedulesQuery.data?.data?.data ?? EMPTY_LIST;
  const batches = batchesQuery.data?.data?.data ?? EMPTY_LIST;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-indigo-600">Timetable</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Class schedules
          </h1>
        </div>
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          disabled={batchesQuery.isLoading || batches.length === 0}
          onClick={() => setShowForm(true)}
          type="button"
        >
          Create schedule
        </button>
      </div>

      {(schedulesQuery.isLoading || batchesQuery.isLoading) && (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading schedules...
        </p>
      )}
      {(schedulesQuery.isError || batchesQuery.isError) && (
        <p className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
          {getErrorMessage(
            schedulesQuery.error || batchesQuery.error,
            "Unable to load schedules.",
          )}
        </p>
      )}

      {schedulesQuery.isSuccess && batchesQuery.isSuccess && (
        <section aria-label="Class timetable" className="grid gap-4 md:grid-cols-2">
          {schedules.map((schedule) => (
            <article
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              key={schedule._id}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {schedule.batchId?.name || "Batch"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {schedule.batchId?.subject || "Class schedule"}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {schedule.dayOfWeek}
                </span>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-slate-500">Time</dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {schedule.startTime}–{schedule.endTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Teacher</dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {schedule.teacherName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Room</dt>
                  <dd className="mt-1 font-semibold text-slate-800">
                    {schedule.roomName}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
          {schedules.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500 md:col-span-2">
              No class schedules yet.
            </p>
          )}
        </section>
      )}

      {showForm && (
        <CreateScheduleModal
          batches={batches}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}
