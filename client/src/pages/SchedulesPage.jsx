import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { createSchedule, getBatches, getSchedules } from "../api/feeflow";
import Modal from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";

const EMPTY_LIST = [];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const batchColors = [
  "border-l-sky-600 bg-sky-50",
  "border-l-emerald-600 bg-emerald-50",
  "border-l-amber-600 bg-amber-50",
  "border-l-rose-600 bg-rose-50",
  "border-l-teal-600 bg-teal-50",
  "border-l-orange-600 bg-orange-50",
  "border-l-cyan-700 bg-cyan-50",
  "border-l-lime-700 bg-lime-50",
];

function getBatchColor(batchId, batches) {
  const index = batches.findIndex((batch) => batch._id === batchId);
  return batchColors[(index < 0 ? 0 : index) % batchColors.length];
}

function ScheduleCard({ schedule, batches, compact = false }) {
  return (
    <article
      className={`rounded-lg border border-slate-200 border-l-4 p-3 shadow-sm ${getBatchColor(schedule.batchId?._id, batches)}`}
      key={schedule._id}
    >
      <h3 className="font-semibold text-slate-900">
        {schedule.batchId?.name || "Batch"}
      </h3>
      <p className="mt-0.5 text-xs text-slate-600">
        {schedule.startTime}–{schedule.endTime}
      </p>
      <p className={`mt-2 text-sm text-slate-700 ${compact ? "" : "border-t border-slate-300/60 pt-2"}`}>
        {schedule.teacherName}
      </p>
      <p className="mt-0.5 text-xs text-slate-600">{schedule.roomName}</p>
    </article>
  );
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function CreateScheduleModal({ batches, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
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
      showToast("Class schedule created.");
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
  const conflictingSlot = conflict?.conflictingSlot;

  return (
    <Modal
      className="max-w-xl"
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
      titleId="create-schedule-title"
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
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                id="schedule-end"
                onChange={(event) => setEndTime(event.target.value)}
                required
                type="time"
                value={endTime}
              />
            </div>
          </div>

          {conflict && (
            <section
              aria-label="Schedule conflict"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
              role="alert"
            >
              <h3 className="font-bold">This schedule overlaps an existing class</h3>
              <p className="mt-1">
                {conflict.message} The{" "}
                <span className="font-semibold capitalize">{conflict.conflictType}</span>{" "}
                conflict is {conflictingSlot?.startTime}–{conflictingSlot?.endTime}{" "}
                on {conflictingSlot?.weekday}.
              </p>
              <p className="mt-1 text-amber-900">
                {conflictingSlot?.batch} · {conflictingSlot?.teacher} · Room{" "}
                {conflictingSlot?.room}
              </p>
              {conflict.availableSubstitutes?.length > 0 && (
                <div className="mt-3">
                  <p className="mb-2 font-semibold">Available substitute teachers</p>
                  <div className="flex flex-wrap gap-2">
                    {conflict.availableSubstitutes.map((teacher) => (
                      <button
                        className="rounded-full border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        key={teacher}
                        onClick={() => setTeacherName(teacher)}
                        type="button"
                      >
                        {teacher}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
          {mutation.isError && !conflict && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {getErrorMessage(
                mutation.error,
                "Unable to create schedule. Please try again.",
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
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              disabled={mutation.isPending || batches.length === 0}
              type="submit"
            >
              {mutation.isPending ? "Creating..." : "Create schedule"}
            </button>
          </div>
        </form>
    </Modal>
  );
}

export default function SchedulesPage() {
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState("list");
  const [batchFilter, setBatchFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [selectedDay, setSelectedDay] = useState("Mon");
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
  const teachers = useMemo(
    () => [...new Set(schedules.map((schedule) => schedule.teacherName).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b)),
    [schedules],
  );
  const filteredSchedules = useMemo(
    () => schedules
      .filter((schedule) =>
        (!batchFilter || schedule.batchId?._id === batchFilter) &&
        (!teacherFilter || schedule.teacherName === teacherFilter))
      .sort((a, b) =>
        days.indexOf(a.dayOfWeek) - days.indexOf(b.dayOfWeek) ||
        a.startTime.localeCompare(b.startTime)),
    [batchFilter, schedules, teacherFilter],
  );
  const schedulesByDay = useMemo(
    () => Object.fromEntries(days.map((day) => [
      day,
      filteredSchedules.filter((schedule) => schedule.dayOfWeek === day),
    ])),
    [filteredSchedules],
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-teal-700">Timetable</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Class schedules
          </h1>
        </div>
        <button
          className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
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
        <div>
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                <span className="mb-1 block">Batch</span>
                <select
                  className="w-full min-w-40 rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                  onChange={(event) => setBatchFilter(event.target.value)}
                  value={batchFilter}
                >
                  <option value="">All batches</option>
                  {batches.map((batch) => (
                    <option key={batch._id} value={batch._id}>{batch.name}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                <span className="mb-1 block">Teacher</span>
                <select
                  className="w-full min-w-40 rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                  onChange={(event) => setTeacherFilter(event.target.value)}
                  value={teacherFilter}
                >
                  <option value="">All teachers</option>
                  {teachers.map((teacher) => (
                    <option key={teacher} value={teacher}>{teacher}</option>
                  ))}
                </select>
              </label>
            </div>
            <div aria-label="Schedule view" className="inline-flex self-start rounded-lg border border-slate-300 p-1 sm:self-auto" role="group">
              {[
                ["list", "List"],
                ["grid", "Weekly Grid"],
              ].map(([value, label]) => (
                <button
                  aria-pressed={view === value}
                  className={`rounded-md px-3 py-2 text-sm font-semibold ${view === value ? "bg-teal-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                  key={value}
                  onClick={() => setView(value)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <section aria-label="Class timetable">
            {filteredSchedules.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">
                {schedules.length === 0
                  ? "No class schedules yet."
                  : "No schedules match the selected filters."}
              </p>
            ) : view === "list" ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSchedules.map((schedule) => (
                  <div key={schedule._id}>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {schedule.dayOfWeek}
                    </div>
                    <ScheduleCard batches={batches} schedule={schedule} />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="mb-4 md:hidden">
                  <label className="block text-sm font-medium text-slate-700" htmlFor="timetable-day">
                    Choose a day
                  </label>
                  <select
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5"
                    id="timetable-day"
                    onChange={(event) => setSelectedDay(event.target.value)}
                    value={selectedDay}
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                  <div aria-label={`${selectedDay} schedules`} className="mt-3 space-y-3">
                    {schedulesByDay[selectedDay].length > 0 ? (
                      schedulesByDay[selectedDay].map((schedule) => (
                        <ScheduleCard
                          batches={batches}
                          compact
                          key={schedule._id}
                          schedule={schedule}
                        />
                      ))
                    ) : (
                      <p className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
                        No classes scheduled for {selectedDay}.
                      </p>
                    )}
                  </div>
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <div className="grid min-w-[980px] grid-cols-7 gap-2">
                    {days.map((day) => (
                      <section
                        aria-label={`${day} schedules`}
                        className="min-h-48 rounded-xl border border-slate-200 bg-slate-50 p-2"
                        key={day}
                      >
                        <h2 className="mb-2 border-b border-slate-200 pb-2 text-center text-sm font-bold text-slate-700">
                          {day}
                        </h2>
                        <div className="space-y-2">
                          {schedulesByDay[day].map((schedule) => (
                            <ScheduleCard
                              batches={batches}
                              compact
                              key={schedule._id}
                              schedule={schedule}
                            />
                          ))}
                          {schedulesByDay[day].length === 0 && (
                            <p className="py-3 text-center text-xs text-slate-400">No classes</p>
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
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
