"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseISO } from "date-fns";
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
  weekdayOfDateKey,
} from "@/lib/calendar-utils";
import { useI18n } from "@/lib/i18n/client";
import { fill, type Locale } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";
import {
  type CalendarEventRecord,
  type CalendarOccurrence,
  type PublicUser,
  type SessionUser,
  type TaskRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** Monday-first chip order for the weekday picker. */
const WEEKDAY_CHIP_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** 7 Jan 2024 was a Sunday, so this maps a JS weekday (0 = Sun … 6 = Sat) to a real date. */
function weekdayDate(day: number) {
  return new Date(2024, 0, 7 + day);
}

/** Locale-rendered weekday name ("Mon" / "lun.") for a JS weekday index. */
function weekdayName(day: number, locale: Locale) {
  return fmtDate(weekdayDate(day), "EEE", locale);
}

/** "Mon, Fri" style label for a weekly series' weekday list, Monday first, in the active locale. */
function weekdayListText(weekdays: number[], locale: Locale) {
  const ordered = [...new Set(weekdays)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return ordered.map((day) => weekdayName(day, locale)).join(", ");
}

/** "Mon 5 Jan 2027" for an occurrence date key, in the active locale. */
function occurrenceDateLabel(dateKey: string, locale: Locale) {
  return fmtDate(parseISO(dateKey), "EEE d MMM yyyy", locale);
}

/** "Monday 5 Jan 2027" for an occurrence date key, in the active locale. */
function occurrenceDateLongLabel(dateKey: string, locale: Locale) {
  return fmtDate(parseISO(dateKey), "EEEE d MMM yyyy", locale);
}

/** "09:00–10:00", or the localised all-day label. */
function occurrenceTimeLabel(occurrence: CalendarOccurrence, allDayLabel: string) {
  if (!occurrence.startTime || !occurrence.endTime) return allDayLabel;
  return `${occurrence.startTime}–${occurrence.endTime}`;
}

function localTodayKey(locale: Locale) {
  return fmtDate(new Date(), "yyyy-MM-dd", locale);
}

function monthKeyOf(dateKey: string) {
  return dateKey.slice(0, 7);
}

function monthLabel(monthKey: string, locale: Locale) {
  return fmtDate(parseISO(`${monthKey}-01`), "MMMM yyyy", locale);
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
  const { t, locale } = useI18n();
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
      toast.error(t.calendar.toast.titleRequired);
      return;
    }
    if (!form.date) {
      toast.error(t.calendar.toast.dateRequired);
      return;
    }
    if (!form.allDay && form.endTime <= form.startTime) {
      toast.error(t.calendar.toast.endAfterStart);
      return;
    }
    if (form.recurrence === "weekly" && form.weekdays.length === 0) {
      toast.error(t.calendar.toast.weekdayRequired);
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
      toast.success(editing ? t.calendar.toast.eventUpdated : t.calendar.toast.eventCreated);
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={editing ? t.calendar.form.editEvent : t.calendar.newEvent} onClose={onClose}>
      <div className="space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        <div>
          <Label htmlFor="event-title">{t.calendar.form.title}</Label>
          <Input
            id="event-title"
            value={form.title}
            onChange={(event) => patch({ title: event.target.value })}
            placeholder={t.calendar.form.titlePlaceholder}
            maxLength={200}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="event-date">{t.calendar.form.date}</Label>
            <Input
              id="event-date"
              type="date"
              value={form.date}
              onChange={(event) => changeDate(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="event-start">{t.calendar.form.start}</Label>
            <Input
              id="event-start"
              type="time"
              value={form.startTime}
              disabled={form.allDay}
              onChange={(event) => patch({ startTime: event.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="event-end">{t.calendar.form.end}</Label>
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
          {t.calendar.allDay}
        </label>
        <div>
          <Label htmlFor="event-repeat">{t.calendar.form.repeat}</Label>
          <Select
            id="event-repeat"
            value={form.recurrence}
            onChange={(event) => patch({ recurrence: event.target.value as FormState["recurrence"] })}
          >
            <option value="none">{t.calendar.form.repeatNone}</option>
            <option value="weekly">{t.calendar.form.repeatWeekly}</option>
          </Select>
        </div>
        {form.recurrence === "weekly" ? (
          <div className="space-y-3 rounded-xl border border-ulo-line bg-ulo-mist/50 p-3">
            <div>
              <p className="mb-1.5 text-sm font-medium text-ulo-ink">{t.calendar.form.onTheseDays}</p>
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
                      {weekdayName(day, locale)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Label htmlFor="event-until">{t.calendar.form.repeatUntil}</Label>
              <Input
                id="event-until"
                type="date"
                value={form.repeatUntil}
                min={form.date || undefined}
                onChange={(event) => patch({ repeatUntil: event.target.value })}
              />
              <p className="mt-1 text-xs text-ulo-ink/50">{t.calendar.form.repeatUntilHint}</p>
            </div>
            {editing ? (
              <p className="text-xs font-medium text-amber-700">
                {t.calendar.form.seriesEditNote}
              </p>
            ) : null}
          </div>
        ) : null}
        <div>
          <Label htmlFor="event-location">{t.calendar.form.location}</Label>
          <Input
            id="event-location"
            value={form.location}
            onChange={(event) => patch({ location: event.target.value })}
            placeholder={t.calendar.form.locationPlaceholder}
            maxLength={300}
          />
        </div>
        <div>
          <Label htmlFor="event-notes">{t.calendar.form.notes}</Label>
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
          {t.common.cancel}
        </Button>
        <Button type="button" onClick={() => void submit()} disabled={saving}>
          {saving ? t.calendar.form.saving : editing ? t.calendar.form.saveChanges : t.calendar.form.createEvent}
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
  const { t, locale } = useI18n();
  const canManage = user.role === "admin" || user.role === "manager";
  const today = localTodayKey(locale);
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
    setMonth(fmtDate(next, "yyyy-MM", locale));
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
      toast.success(event.recurrence === "weekly" ? t.calendar.toast.seriesDeleted : t.calendar.toast.eventDeleted);
      setDetail(null);
      setConfirmingDelete(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const detailCreator = detail ? peopleById.get(detail.event.createdById) : null;
  const detailSeries =
    detail && detail.event.recurrence === "weekly"
      ? fill(t.calendar.seriesLabel, { days: weekdayListText(detail.event.weekdays, locale) })
      : null;

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ulo-ink/45">{t.calendar.schedule}</p>
            <h1 className="mt-1 font-heading text-2xl font-semibold text-ulo-ink sm:text-3xl">{t.calendar.title}</h1>
            <p className="mt-1 hidden text-sm text-ulo-ink/65 sm:block">
              {t.calendar.subtitle}{" "}
              {canManage ? t.calendar.subtitleManage : t.calendar.subtitleView}
            </p>
          </div>
          {canManage ? (
            <Button
              type="button"
              className="min-h-11 px-4"
              onClick={() => setFormTarget({ mode: "create", date: selectedDay })}
            >
              <Plus size={16} />
              {t.calendar.newEvent}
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
              aria-label={t.calendar.prevMonth}
              onClick={() => shiftMonth(-1)}
            >
              <ChevronLeft size={18} />
            </Button>
            <h2 className="truncate px-1 font-heading text-base font-semibold text-ulo-ink sm:text-lg">
              {monthLabel(month, locale)}
            </h2>
            <Button
              type="button"
              variant="secondary"
              className="min-h-10 min-w-10 px-0"
              aria-label={t.calendar.nextMonth}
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
            {t.calendar.today}
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {WEEKDAY_CHIP_ORDER.map((day) => (
            <div key={day} className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-ulo-ink/45">
              {weekdayName(day, locale)}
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
                      {fill(t.calendar.moreCount, { count: dayOccurrences.length - 2 })}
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
            {occurrenceDateLabel(selectedDay, locale)}
          </h2>
          <p className="mt-0.5 text-xs text-ulo-ink/55">
            {selectedOccurrences.length === 0 && selectedTasks.length === 0
              ? t.calendar.day.nothingScheduled
              : `${fill(
                  selectedOccurrences.length === 1
                    ? t.calendar.day.eventCount.one
                    : t.calendar.day.eventCount.other,
                  { count: selectedOccurrences.length },
                )}${
                  selectedTasks.length
                    ? ` · ${fill(
                        selectedTasks.length === 1
                          ? t.calendar.day.taskCountDue.one
                          : t.calendar.day.taskCountDue.other,
                        { count: selectedTasks.length },
                      )}`
                    : ""
                }`}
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
                      {occurrenceTimeLabel(occurrence, t.calendar.allDay)}
                    </span>
                    {occurrence.event.recurrence === "weekly" ? (
                      <span className="inline-flex items-center gap-1">
                        <Repeat size={12} />
                        {weekdayListText(occurrence.event.weekdays, locale)}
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
                  <span className="mt-0.5 block text-xs text-ulo-ink/55">{t.calendar.day.taskDueThisDay}</span>
                </span>
                <Badge tone="slate">{task.priority}</Badge>
              </Link>
            ))}
            {selectedOccurrences.length === 0 && selectedTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ulo-line bg-ulo-card/70 px-3 py-6 text-center text-sm text-ulo-ink/55">
                {t.calendar.day.emptyHint}
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-ulo-ink">
              <CalendarDays size={18} />
              {t.calendar.upcoming.title}
            </h2>
            <span className="text-xs text-ulo-ink/50">{t.calendar.upcoming.next60Days}</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-ulo-ink/60">{t.calendar.upcoming.empty}</p>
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
                            {fill(t.calendar.seriesLabel, {
                              days: weekdayListText(occurrence.event.weekdays, locale),
                            })}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-ulo-ink/55">
                      {occurrenceDateLabel(occurrence.date, locale)}
                      <span className="block">{occurrenceTimeLabel(occurrence, t.calendar.allDay)}</span>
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
        title={detail?.event.title ?? t.calendar.detail.event}
        onClose={() => setDetail(null)}
      >
        {detail ? (
          <div className="space-y-3 overflow-y-auto px-4 py-4 text-sm sm:px-5">
            <p className="font-medium text-ulo-ink">
              {occurrenceDateLongLabel(detail.date, locale)} · {occurrenceTimeLabel(detail, t.calendar.allDay)}
            </p>
            {detailSeries ? (
              <p className="flex items-center gap-1.5 text-ulo-ink/65">
                <Repeat size={14} />
                {detailSeries}
                {detail.event.repeatUntil
                  ? ` · ${fill(t.calendar.detail.until, {
                      date: occurrenceDateLabel(detail.event.repeatUntil, locale),
                    })}`
                  : ` · ${t.calendar.detail.noEndDate}`}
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
              {fill(t.calendar.detail.createdBy, {
                name: detailCreator?.name ?? t.calendar.detail.createdByUnknown,
              })}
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
                  {detail.event.recurrence === "weekly" ? t.calendar.detail.editSeries : t.calendar.detail.edit}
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
                        ? t.calendar.detail.deleting
                        : detail.event.recurrence === "weekly"
                          ? t.calendar.detail.confirmDeleteSeries
                          : t.calendar.detail.confirmDelete}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="px-3 py-2 text-xs"
                      onClick={() => setConfirmingDelete(false)}
                    >
                      {t.calendar.detail.keepIt}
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
                    {detail.event.recurrence === "weekly" ? t.calendar.detail.deleteSeries : t.calendar.detail.delete}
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
