"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import {
  createCalendarEventAction,
  deleteCalendarEventAction,
  updateCalendarEventAction,
  type CalendarEventFormInput,
} from "@/lib/actions/calendar";
import {
  addDaysToKey,
  dateKeyOf,
  expandOccurrences,
  formatOccurrenceDate,
  formatOccurrenceDateLong,
  formatOccurrenceTime,
  recurrenceLabel,
  weekdayListLabel,
  weekdayOfDateKey,
} from "@/lib/calendar-utils";
import {
  WEEKDAY_SHORT,
  type CalendarEventRecord,
  type CalendarOccurrence,
  type PublicUser,
  type SessionUser,
  type TaskRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** Monday-first chip order for the weekday picker. */
const WEEKDAY_CHIP_ORDER = [1, 2, 3, 4, 5, 6, 0];
const GRID_WEEKDAY_HEADER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function localTodayKey() {
  return format(new Date(), "yyyy-MM-dd");
}

function monthKeyOf(dateKey: string) {
  return dateKey.slice(0, 7);
}

function monthLabel(monthKey: string) {
  return format(parseISO(`${monthKey}-01`), "MMMM yyyy");
}

/** First grid cell (a Monday) for the month containing monthKey. */
function gridStartKey(monthKey: string) {
  const first = `${monthKey}-01`;
  const offset = (weekdayOfDateKey(first) + 6) % 7;
  return addDaysToKey(first, -offset);
}

function isUrl(value: string) {
  return /^https?:\/\//i.test(value.trim());
}

/* ------------------------------------------------------------------ */
/* Event form (create / edit) — leaders only, enforced again server-side */
/* ------------------------------------------------------------------ */

type FormState = {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  location: string;
  notes: string;
  recurrence: "none" | "weekly";
  weekdays: number[];
  weekdaysTouched: boolean;
  repeatUntil: string;
};

function formFromEvent(event: CalendarEventRecord): FormState {
  return {
    title: event.title,
    date: dateKeyOf(event.startsAt),
    startTime: event.startsAt.slice(11, 16),
    endTime: event.endsAt.slice(11, 16),
    allDay: event.allDay,
    location: event.location,
    notes: event.notes,
    recurrence: event.recurrence,
    weekdays: event.weekdays,
    weekdaysTouched: true,
    repeatUntil: event.repeatUntil ?? "",
  };
}

function blankForm(date: string): FormState {
  return {
    title: "",
    date,
    startTime: "09:00",
    endTime: "10:00",
    allDay: false,
    location: "",
    notes: "",
    recurrence: "none",
    weekdays: [weekdayOfDateKey(date)],
    weekdaysTouched: false,
    repeatUntil: "",
  };
}

function EventFormModal({
  open,
  editing,
  initial,
  onClose,
}: {
  open: boolean;
  editing: CalendarEventRecord | null;
  initial: FormState;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);

  // Re-seed whenever a different create/edit target is opened.
  const [seedKey, setSeedKey] = useState("");
  const nextSeed = `${editing?.id ?? "new"}:${initial.date}`;
  if (open && seedKey !== nextSeed) {
    setSeedKey(nextSeed);
    setForm(initial);
  }

  function patch(part: Partial<FormState>) {
    setForm((current) => ({ ...current, ...part }));
  }

  function changeDate(date: string) {
    setForm((current) => ({
      ...current,
      date,
      weekdays: current.weekdaysTouched ? current.weekdays : [weekdayOfDateKey(date || current.date)],
    }));
  }

  function toggleWeekday(day: number) {
    setForm((current) => {
      const has = current.weekdays.includes(day);
      const weekdays = has ? current.weekdays.filter((d) => d !== day) : [...current.weekdays, day];
      return { ...current, weekdays, weekdaysTouched: true };
    });
  }

  async function submit() {
    if (!form.title.trim()) {
      toast.error("Give the event a title.");
      return;
    }
    if (!form.date) {
      toast.error("Pick a date.");
      return;
    }
    if (!form.allDay && form.endTime <= form.startTime) {
      toast.error("The end time must be after the start time.");
      return;
    }
    if (form.recurrence === "weekly" && form.weekdays.length === 0) {
      toast.error("Pick at least one weekday for a weekly event.");
      return;
    }
    const payload: CalendarEventFormInput = {
      title: form.title,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      allDay: form.allDay,
      location: form.location || undefined,
      notes: form.notes || undefined,
      recurrence: form.recurrence,
      weekdays: form.weekdays,
      repeatUntil: form.recurrence === "weekly" && form.repeatUntil ? form.repeatUntil : null,
    };
    setSaving(true);
    try {
      const result = editing
        ? await updateCalendarEventAction({ id: editing.id, event: payload })
        : await createCalendarEventAction(payload);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(editing ? "Event updated." : "Event created — the team has been notified.");
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={editing ? "Edit event" : "New event"} onClose={onClose}>
      <div className="space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        <div>
          <Label htmlFor="event-title">Title</Label>
          <Input
            id="event-title"
            value={form.title}
            onChange={(event) => patch({ title: event.target.value })}
            placeholder="Staff meeting"
            maxLength={200}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="event-date">Date</Label>
            <Input
              id="event-date"
              type="date"
              value={form.date}
              onChange={(event) => changeDate(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="event-start">Start</Label>
            <Input
              id="event-start"
              type="time"
              value={form.startTime}
              disabled={form.allDay}
              onChange={(event) => patch({ startTime: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="event-end">End</Label>
            <Input
              id="event-end"
              type="time"
              value={form.endTime}
              disabled={form.allDay}
              onChange={(event) => patch({ endTime: event.target.value })}
            />
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ulo-ink">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[#c9a227]"
            checked={form.allDay}
            onChange={(event) => patch({ allDay: event.target.checked })}
          />
          All day
        </label>
        <div>
          <Label htmlFor="event-repeat">Repeat</Label>
          <Select
            id="event-repeat"
            value={form.recurrence}
            onChange={(event) => patch({ recurrence: event.target.value as FormState["recurrence"] })}
          >
            <option value="none">Does not repeat</option>
            <option value="weekly">Weekly</option>
          </Select>
        </div>
        {form.recurrence === "weekly" ? (
          <div className="space-y-3 rounded-xl border border-ulo-line bg-ulo-mist/50 p-3">
            <div>
              <p className="mb-1.5 text-sm font-medium text-ulo-ink">On these days</p>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_CHIP_ORDER.map((day) => {
                  const active = form.weekdays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWeekday(day)}
                      className={cn(
                        "min-h-9 cursor-pointer rounded-full border px-3 text-xs font-medium transition",
                        active
                          ? "border-ulo-gold bg-ulo-gold text-white"
                          : "border-ulo-line bg-ulo-card text-ulo-ink/70 hover:border-ulo-gold/50",
                      )}
                    >
                      {WEEKDAY_SHORT[day]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Label htmlFor="event-until">Repeat until (optional)</Label>
              <Input
                id="event-until"
                type="date"
                value={form.repeatUntil}
                min={form.date || undefined}
                onChange={(event) => patch({ repeatUntil: event.target.value })}
              />
              <p className="mt-1 text-xs text-ulo-ink/50">Leave empty to repeat with no end date.</p>
            </div>
            {editing ? (
              <p className="text-xs font-medium text-amber-700">
                This is a weekly series — saving edits the whole series.
              </p>
            ) : null}
          </div>
        ) : null}
        <div>
          <Label htmlFor="event-location">Location or meeting link (optional)</Label>
          <Input
            id="event-location"
            value={form.location}
            onChange={(event) => patch({ location: event.target.value })}
            placeholder="Office, or paste a meeting link"
            maxLength={300}
          />
        </div>
        <div>
          <Label htmlFor="event-notes">Notes (optional)</Label>
          <Textarea
            id="event-notes"
            value={form.notes}
            onChange={(event) => patch({ notes: event.target.value })}
            rows={3}
            maxLength={2000}
          />
        </div>
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-ulo-line px-4 py-3 sm:px-5">
        <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="button" onClick={() => void submit()} disabled={saving}>
          {saving ? "Saving…" : editing ? "Save changes" : "Create event"}
        </Button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Board                                                                */
/* ------------------------------------------------------------------ */

export function CalendarBoard({
  user,
  events,
  tasks,
  people,
}: {
  user: SessionUser;
  events: CalendarEventRecord[];
  tasks: TaskRecord[];
  people: PublicUser[];
}) {
  const router = useRouter();
  const canManage = user.role === "admin" || user.role === "manager";
  const today = localTodayKey();
  const [month, setMonth] = useState(() => monthKeyOf(today));
  const [selectedDay, setSelectedDay] = useState(today);
  const [detail, setDetail] = useState<CalendarOccurrence | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formTarget, setFormTarget] = useState<
    | { mode: "create"; date: string }
    | { mode: "edit"; event: CalendarEventRecord }
    | null
  >(null);

  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);

  const gridStart = gridStartKey(month);
  const gridEnd = addDaysToKey(gridStart, 41);
  const gridDays = useMemo(
    () => Array.from({ length: 42 }, (_, index) => addDaysToKey(gridStart, index)),
    [gridStart],
  );

  const occurrencesByDay = useMemo(() => {
    const map = new Map<string, CalendarOccurrence[]>();
    for (const occurrence of expandOccurrences(events, gridStart, gridEnd)) {
      const list = map.get(occurrence.date) ?? [];
      list.push(occurrence);
      map.set(occurrence.date, list);
    }
    return map;
  }, [events, gridStart, gridEnd]);

  const upcoming = useMemo(
    () => expandOccurrences(events, today, addDaysToKey(today, 60)).slice(0, 12),
    [events, today],
  );

  const selectedOccurrences = occurrencesByDay.get(selectedDay) ?? [];
  const selectedTasks = useMemo(
    () => tasks.filter((task) => task.dueDate === selectedDay),
    [tasks, selectedDay],
  );

  function shiftMonth(delta: number) {
    const base = parseISO(`${month}-01`);
    const next = new Date(base.getFullYear(), base.getMonth() + delta, 1);
    setMonth(format(next, "yyyy-MM"));
  }

  function selectDay(key: string) {
    setSelectedDay(key);
    if (monthKeyOf(key) !== month) setMonth(monthKeyOf(key));
  }

  async function removeEvent(event: CalendarEventRecord) {
    setDeleting(true);
    try {
      const result = await deleteCalendarEventAction({ id: event.id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(event.recurrence === "weekly" ? "Series deleted." : "Event deleted.");
      setDetail(null);
      setConfirmingDelete(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const detailCreator = detail ? peopleById.get(detail.event.createdById) : null;
  const detailSeries = detail ? recurrenceLabel(detail.event) : null;

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ulo-ink/45">Schedule</p>
            <h1 className="mt-1 font-heading text-2xl font-semibold text-ulo-ink sm:text-3xl">Calendar</h1>
            <p className="mt-1 hidden text-sm text-ulo-ink/65 sm:block">
              Meetings and events for the whole house.{" "}
              {canManage ? "You can create and manage events." : "HR and management create events — you can view everything here."}
            </p>
          </div>
          {canManage ? (
            <Button
              type="button"
              className="min-h-11 px-4"
              onClick={() => setFormTarget({ mode: "create", date: selectedDay })}
            >
              <Plus size={16} />
              New event
            </Button>
          ) : null}
        </div>
      </motion.div>

      <section className="rounded-2xl border border-ulo-line bg-ulo-card p-3 shadow-sm sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <Button
              type="button"
              variant="secondary"
              className="min-h-10 min-w-10 px-0"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft size={18} />
            </Button>
            <h2 className="truncate px-1 font-heading text-base font-semibold text-ulo-ink sm:text-lg">
              {monthLabel(month)}
            </h2>
            <Button
              type="button"
              variant="secondary"
              className="min-h-10 min-w-10 px-0"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 shrink-0 px-3 text-xs"
            onClick={() => {
              setSelectedDay(today);
              setMonth(monthKeyOf(today));
            }}
          >
            Today
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {GRID_WEEKDAY_HEADER.map((label) => (
            <div key={label} className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ulo-ink/45">
              {label}
            </div>
          ))}
          {gridDays.map((key) => {
            const dayOccurrences = occurrencesByDay.get(key) ?? [];
            const inMonth = monthKeyOf(key) === month;
            const isToday = key === today;
            const isSelected = key === selectedDay;
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectDay(key)}
                className={cn(
                  "flex min-h-16 cursor-pointer flex-col items-stretch gap-1 rounded-lg p-1 text-left ring-1 ring-inset transition sm:min-h-20 sm:rounded-xl sm:p-1.5",
                  inMonth ? "bg-ulo-card ring-ulo-line/70" : "bg-transparent opacity-40 ring-transparent",
                  isSelected && "ring-2 ring-ulo-gold",
                  "active:scale-[0.98]",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-6 w-6 items-center justify-center self-start rounded-full text-xs font-medium text-ulo-ink",
                    isToday && "bg-ulo-gold font-semibold text-white",
                  )}
                >
                  {Number(key.slice(8, 10))}
                </span>
                <span className="hidden w-full flex-col gap-1 sm:flex">
                  {dayOccurrences.slice(0, 2).map((occurrence) => (
                    <span
                      key={occurrence.key}
                      className="block w-full truncate rounded-md bg-ulo-navy px-1.5 py-0.5 text-[11px] font-medium leading-tight text-white"
                    >
                      {occurrence.startTime ? `${occurrence.startTime} ` : ""}
                      {occurrence.event.title}
                    </span>
                  ))}
                  {dayOccurrences.length > 2 ? (
                    <span className="px-1 text-[11px] font-medium text-ulo-ink/55">
                      +{dayOccurrences.length - 2} more
                    </span>
                  ) : null}
                </span>
                {dayOccurrences.length > 0 ? (
                  <span className="flex gap-0.5 px-0.5 sm:hidden">
                    {dayOccurrences.slice(0, 3).map((occurrence) => (
                      <span key={occurrence.key} className="h-1.5 w-1.5 rounded-full bg-ulo-gold" />
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm">
          <h2 className="font-heading text-lg font-semibold text-ulo-ink">
            {formatOccurrenceDate(selectedDay)}
          </h2>
          <p className="mt-0.5 text-xs text-ulo-ink/55">
            {selectedOccurrences.length === 0 && selectedTasks.length === 0
              ? "Nothing scheduled this day."
              : `${selectedOccurrences.length} event${selectedOccurrences.length === 1 ? "" : "s"}${selectedTasks.length ? ` · ${selectedTasks.length} task${selectedTasks.length === 1 ? "" : "s"} due` : ""}`}
          </p>
          <div className="mt-3 space-y-2">
            {selectedOccurrences.map((occurrence) => (
              <button
                key={occurrence.key}
                type="button"
                onClick={() => {
                  setDetail(occurrence);
                  setConfirmingDelete(false);
                }}
                className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-ulo-line bg-ulo-card px-3 py-3 text-left shadow-sm transition hover:border-ulo-gold/40 active:scale-[0.99]"
              >
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-ulo-gold" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-snug text-ulo-ink">
                    {occurrence.event.title}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ulo-ink/55">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {formatOccurrenceTime(occurrence)}
                    </span>
                    {occurrence.event.recurrence === "weekly" ? (
                      <span className="inline-flex items-center gap-1">
                        <Repeat size={12} />
                        {weekdayListLabel(occurrence.event.weekdays)}
                      </span>
                    ) : null}
                    {occurrence.event.location ? (
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPin size={12} />
                        <span className="truncate">{occurrence.event.location}</span>
                      </span>
                    ) : null}
                  </span>
                </span>
              </button>
            ))}
            {selectedTasks.map((task) => (
              <Link
                key={task.id}
                href="/tasks"
                className="flex items-start gap-3 rounded-xl border border-dashed border-ulo-line bg-ulo-mist/40 px-3 py-3 transition hover:border-ulo-gold/40"
              >
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-snug text-ulo-ink">{task.title}</span>
                  <span className="mt-0.5 block text-xs text-ulo-ink/55">Task due this day</span>
                </span>
                <Badge tone="slate">{task.priority}</Badge>
              </Link>
            ))}
            {selectedOccurrences.length === 0 && selectedTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ulo-line bg-ulo-card/70 px-3 py-6 text-center text-sm text-ulo-ink/55">
                Pick another day, or check the upcoming list.
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-ulo-ink">
              <CalendarDays size={18} />
              Upcoming
            </h2>
            <span className="text-xs text-ulo-ink/50">Next 60 days</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-ulo-ink/60">No events coming up.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((occurrence) => (
                <li key={occurrence.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setDetail(occurrence);
                      setConfirmingDelete(false);
                      selectDay(occurrence.date);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-ulo-line/80 px-3 py-2.5 text-left text-sm transition hover:bg-ulo-mist active:bg-ulo-mist"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-ulo-gold" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ulo-ink">{occurrence.event.title}</span>
                        {occurrence.event.recurrence === "weekly" ? (
                          <span className="block text-[11px] text-ulo-ink/50">
                            Weekly · {weekdayListLabel(occurrence.event.weekdays)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-ulo-ink/55">
                      {formatOccurrenceDate(occurrence.date)}
                      <span className="block">{formatOccurrenceTime(occurrence)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Event detail */}
      <Modal
        open={detail !== null}
        title={detail?.event.title ?? "Event"}
        onClose={() => setDetail(null)}
      >
        {detail ? (
          <div className="space-y-3 overflow-y-auto px-4 py-4 text-sm sm:px-5">
            <p className="font-medium text-ulo-ink">
              {formatOccurrenceDateLong(detail.date)} · {formatOccurrenceTime(detail)}
            </p>
            {detailSeries ? (
              <p className="flex items-center gap-1.5 text-ulo-ink/65">
                <Repeat size={14} />
                {detailSeries}
                {detail.event.repeatUntil ? ` · until ${formatOccurrenceDate(detail.event.repeatUntil)}` : " · no end date"}
              </p>
            ) : null}
            {detail.event.location ? (
              <p className="flex items-start gap-1.5 text-ulo-ink/75">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                {isUrl(detail.event.location) ? (
                  <a
                    href={detail.event.location}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all font-medium text-ulo-gold underline"
                  >
                    {detail.event.location}
                  </a>
                ) : (
                  detail.event.location
                )}
              </p>
            ) : null}
            {detail.event.notes ? (
              <p className="whitespace-pre-wrap leading-6 text-ulo-ink/75">{detail.event.notes}</p>
            ) : null}
            <p className="flex items-center gap-1.5 text-xs text-ulo-ink/50">
              <UserIcon size={13} />
              Created by {detailCreator?.name ?? "a team member"}
            </p>
            {canManage ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-ulo-line pt-3">
                <Button
                  type="button"
                  variant="secondary"
                  className="px-3 py-2 text-xs"
                  onClick={() => {
                    setFormTarget({ mode: "edit", event: detail.event });
                    setDetail(null);
                  }}
                >
                  <Pencil size={14} />
                  Edit{detail.event.recurrence === "weekly" ? " series" : ""}
                </Button>
                {confirmingDelete ? (
                  <>
                    <Button
                      type="button"
                      className="bg-red-600 px-3 py-2 text-xs hover:bg-red-700"
                      disabled={deleting}
                      onClick={() => void removeEvent(detail.event)}
                    >
                      <Trash2 size={14} />
                      {deleting
                        ? "Deleting…"
                        : detail.event.recurrence === "weekly"
                          ? "Confirm delete series"
                          : "Confirm delete"}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-2 text-xs"
                      onClick={() => setConfirmingDelete(false)}
                    >
                      Keep it
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-3 py-2 text-xs text-red-700"
                    onClick={() => setConfirmingDelete(true)}
                  >
                    <Trash2 size={14} />
                    Delete{detail.event.recurrence === "weekly" ? " series" : ""}
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Create / edit form */}
      {formTarget ? (
        <EventFormModal
          open
          editing={formTarget.mode === "edit" ? formTarget.event : null}
          initial={
            formTarget.mode === "edit" ? formFromEvent(formTarget.event) : blankForm(formTarget.date)
          }
          onClose={() => setFormTarget(null)}
        />
      ) : null}
    </div>
  );
}
