"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  addMonths,
  endOfMonth,
  format,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, List } from "lucide-react";
import { DayPicker, type DayButtonProps } from "react-day-picker";
import { motion } from "framer-motion";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PublicUser, SessionUser, TaskPriority, TaskRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

type MobilePane = "month" | "agenda";

const PRIORITY_RANK: Record<TaskPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

const priorityTone: Record<TaskPriority, "slate" | "green" | "amber" | "red"> = {
  low: "slate",
  medium: "green",
  high: "amber",
  urgent: "red",
};

function priorityDotClass(priority: TaskPriority) {
  if (priority === "urgent") return "bg-red-600";
  if (priority === "high") return "bg-amber-500";
  if (priority === "medium") return "bg-ulo-green";
  return "bg-slate-400";
}

function dayAccentClass(priority: TaskPriority | null) {
  if (priority === "urgent") return "bg-red-50 ring-red-200/70";
  if (priority === "high") return "bg-amber-50 ring-amber-200/70";
  if (priority === "medium") return "bg-[#f7fbf8] ring-ulo-green/25";
  if (priority === "low") return "bg-slate-50 ring-slate-200/80";
  return "bg-white ring-ulo-line/70";
}

function dayKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

function highestPriority(tasks: TaskRecord[]): TaskPriority | null {
  if (tasks.length === 0) return null;
  return tasks.reduce<TaskPriority>((best, task) => {
    return PRIORITY_RANK[task.priority] > PRIORITY_RANK[best] ? task.priority : best;
  }, tasks[0]!.priority);
}

function TaskRow({
  task,
  assignee,
}: {
  task: TaskRecord;
  assignee: PublicUser | null | undefined;
}) {
  return (
    <Link
      href="/tasks"
      className="flex cursor-pointer items-start gap-3 rounded-xl border border-ulo-line bg-white px-3 py-3 shadow-sm transition active:scale-[0.99] hover:border-ulo-green/40"
    >
      <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", priorityDotClass(task.priority))} />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="text-sm font-medium leading-snug text-ulo-ink">{task.title}</span>
          <Badge tone={priorityTone[task.priority]}>{task.priority}</Badge>
        </span>
        <span className="mt-1.5 flex min-w-0 items-center gap-2 text-xs text-ulo-ink/55">
          {assignee ? (
            <>
              <Avatar name={assignee.name} size="sm" />
              <span className="truncate">{assignee.name}</span>
            </>
          ) : (
            <span>Unassigned</span>
          )}
          <span aria-hidden>·</span>
          <span className="capitalize">{task.status.replaceAll("_", " ")}</span>
        </span>
      </span>
    </Link>
  );
}

export function CalendarBoard({
  user,
  tasks,
  people,
}: {
  user: SessionUser;
  tasks: TaskRecord[];
  people: PublicUser[];
}) {
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()));
  const [month, setMonth] = useState(() => startOfDay(new Date()));
  const [mobilePane, setMobilePane] = useState<MobilePane>("month");
  const dayDetailRef = useRef<HTMLElement | null>(null);

  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);

  const datedTasks = useMemo(
    () =>
      tasks
        .filter((task) => Boolean(task.dueDate))
        .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? "")),
    [tasks],
  );

  const tasksByDay = useMemo(() => {
    const map = new Map<string, TaskRecord[]>();
    for (const task of datedTasks) {
      const key = format(parseISO(task.dueDate!), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    return map;
  }, [datedTasks]);

  const selectedKey = dayKey(selectedDay);
  const selectedTasks = tasksByDay.get(selectedKey) ?? [];
  const selectedTop = highestPriority(selectedTasks);
  const mineDue = datedTasks.filter((task) => task.assigneeId === user.id && task.status !== "done");

  const agendaGroups = useMemo(() => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    const inMonth = datedTasks.filter((task) => {
      const due = parseISO(task.dueDate!);
      return due >= start && due <= end;
    });
    const groups = new Map<string, TaskRecord[]>();
    for (const task of inMonth) {
      const key = format(parseISO(task.dueDate!), "yyyy-MM-dd");
      const list = groups.get(key) ?? [];
      list.push(task);
      groups.set(key, list);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [datedTasks, month]);

  useEffect(() => {
    if (mobilePane !== "month") return;
    // Keep the selected-day panel in view after tapping a date on small screens.
    const frame = window.requestAnimationFrame(() => {
      if (window.matchMedia("(max-width: 767px)").matches) {
        dayDetailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedDay, mobilePane]);

  function selectDay(day: Date) {
    const next = startOfDay(day);
    setSelectedDay(next);
    if (!isSameMonth(next, month)) setMonth(startOfMonth(next));
  }

  function UloDayButton(props: DayButtonProps) {
    const { day, modifiers, ...buttonProps } = props;
    const key = dayKey(day.date);
    const dayTasks = tasksByDay.get(key) ?? [];
    const top = highestPriority(dayTasks);

    return (
      <button
        {...buttonProps}
        type="button"
        className={cn(
          "flex h-11 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg transition sm:h-14 sm:rounded-xl",
          "ring-1 ring-inset",
          modifiers.outside ? "bg-transparent opacity-30 ring-transparent" : dayAccentClass(top),
          modifiers.selected && "ring-2 ring-ulo-green ring-offset-1 ring-offset-white",
          !modifiers.outside && "active:scale-[0.97]",
        )}
      >
        <span
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium text-ulo-ink sm:h-7 sm:w-7 sm:text-sm",
            modifiers.today && "bg-ulo-green font-semibold text-white",
          )}
        >
          {format(day.date, "d")}
        </span>
        {top ? <span className={cn("h-1.5 w-1.5 rounded-full", priorityDotClass(top))} /> : <span className="h-1.5 w-1.5" />}
      </button>
    );
  }

  const monthCard = (
    <section className="rounded-2xl border border-ulo-line bg-white p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Previous month"
            onClick={() => setMonth((current) => addMonths(startOfMonth(current), -1))}
          >
            <ChevronLeft size={18} />
          </Button>
          <h2 className="truncate px-1 font-heading text-base font-semibold text-ulo-ink sm:text-lg">
            {format(month, "MMMM yyyy")}
          </h2>
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Next month"
            onClick={() => setMonth((current) => addMonths(startOfMonth(current), 1))}
          >
            <ChevronRight size={18} />
          </Button>
        </div>
        <Button
          type="button"
          variant="secondary"
          className="min-h-10 shrink-0 px-3 text-xs"
          onClick={() => {
            const today = startOfDay(new Date());
            selectDay(today);
            setMonth(startOfMonth(today));
          }}
        >
          Today
        </Button>
      </div>

      <DayPicker
        mode="single"
        weekStartsOn={1}
        showOutsideDays
        fixedWeeks
        hideNavigation
        month={month}
        onMonthChange={(next) => setMonth(startOfDay(next))}
        selected={selectedDay}
        onSelect={(day) => {
          if (day) selectDay(day);
        }}
        classNames={{
          root: "ulo-daypicker w-full",
          months: "w-full",
          month: "w-full",
          month_caption: "hidden",
          month_grid: "w-full border-collapse",
          weekdays: "ulo-cal-weekdays",
          weekday: "ulo-cal-weekday",
          weeks: "ulo-cal-weeks",
          week: "ulo-cal-week",
          day: "ulo-cal-day",
          selected: "",
          today: "",
          outside: "",
        }}
        components={{
          DayButton: UloDayButton,
        }}
      />

    </section>
  );

  const dayDetail = (
    <section
      ref={dayDetailRef}
      className={cn(
        "rounded-2xl border border-ulo-line bg-white p-4 shadow-sm",
        selectedTop === "urgent" && "border-red-200/80 bg-red-50/35",
        selectedTop === "high" && "border-amber-200/80 bg-amber-50/35",
        selectedTop === "medium" && "border-ulo-green/30 bg-[#f7fbf8]",
        selectedTop === "low" && "border-slate-200 bg-slate-50/45",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-ulo-ink">
            {format(selectedDay, "EEE d MMM")}
          </h2>
          <p className="mt-0.5 text-xs text-ulo-ink/55">
            {selectedTasks.length === 0
              ? "Nothing due this day."
              : `${selectedTasks.length} due`}
          </p>
        </div>
        <div className="flex gap-1 md:hidden">
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Previous day"
            onClick={() => selectDay(new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate() - 1))}
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Next day"
            onClick={() => selectDay(new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate() + 1))}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {selectedTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ulo-line bg-white/70 px-3 py-6 text-center text-sm text-ulo-ink/55">
            Pick another day, or check your upcoming list.
          </p>
        ) : (
          selectedTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              assignee={task.assigneeId ? peopleById.get(task.assigneeId) : null}
            />
          ))
        )}
      </div>
    </section>
  );

  const upcomingCard = (
    <section className="rounded-2xl border border-ulo-line bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-ulo-ink">Your upcoming</h2>
        <Link href="/tasks" className="cursor-pointer text-sm font-medium text-ulo-green">
          Tasks
        </Link>
      </div>
      {mineDue.length === 0 ? (
        <p className="text-sm text-ulo-ink/60">Nothing with a due date is assigned to you.</p>
      ) : (
        <ul className="space-y-2">
          {mineDue.slice(0, 8).map((task) => (
            <li key={task.id}>
              <Link
                href="/tasks"
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-ulo-line/80 px-3 py-2.5 text-sm transition active:bg-ulo-mist hover:bg-ulo-mist"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", priorityDotClass(task.priority))} />
                  <span className="truncate font-medium text-ulo-ink">{task.title}</span>
                </span>
                <span className="shrink-0 text-xs text-ulo-ink/50">
                  {format(parseISO(task.dueDate!), "d MMM")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const agendaCard = (
    <section className="rounded-2xl border border-ulo-line bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold text-ulo-ink">Agenda</h2>
          <p className="text-xs text-ulo-ink/55">{format(month, "MMMM yyyy")}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Previous month"
            onClick={() => setMonth((current) => addMonths(startOfMonth(current), -1))}
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 min-w-10 px-0"
            aria-label="Next month"
            onClick={() => setMonth((current) => addMonths(startOfMonth(current), 1))}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {agendaGroups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ulo-line px-3 py-8 text-center text-sm text-ulo-ink/55">
          No dated tasks in this month.
        </p>
      ) : (
        <div className="space-y-4">
          {agendaGroups.map(([key, dayTasks]) => {
            const date = parseISO(key);
            return (
              <div key={key}>
                <button
                  type="button"
                  className="mb-2 flex w-full cursor-pointer items-center justify-between text-left"
                  onClick={() => {
                    selectDay(date);
                    setMobilePane("month");
                  }}
                >
                  <span className="font-heading text-sm font-semibold text-ulo-ink">
                    {format(date, "EEE d MMM")}
                  </span>
                  <span className="text-xs text-ulo-ink/45">{dayTasks.length}</span>
                </button>
                <div className="space-y-2">
                  {dayTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      assignee={task.assigneeId ? peopleById.get(task.assigneeId) : null}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ulo-ink/45">Schedule</p>
          <h1 className="mt-1 font-heading text-2xl font-semibold text-ulo-ink sm:text-3xl">Calendar</h1>
          <p className="mt-1 hidden text-sm text-ulo-ink/65 sm:block">
            Task due dates for the house. Select a day to review what’s due.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-3 gap-y-1.5 sm:gap-2">
          {(
            [
              ["urgent", "Urgent"],
              ["high", "High"],
              ["medium", "Medium"],
              ["low", "Low"],
            ] as const
          ).map(([priority, label]) => (
            <span
              key={priority}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ulo-ink/65 sm:rounded-full sm:border sm:border-ulo-line sm:bg-white sm:px-2.5 sm:py-1 sm:text-xs sm:text-ulo-ink/70"
            >
              <span className={cn("h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2", priorityDotClass(priority))} />
              {label}
            </span>
          ))}
        </div>

        <div
          className="grid grid-cols-2 gap-1 rounded-xl border border-ulo-line bg-white p-1 md:hidden"
          role="tablist"
          aria-label="Calendar view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === "month"}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition",
              mobilePane === "month" ? "bg-ulo-green text-white" : "text-ulo-ink/70",
            )}
            onClick={() => setMobilePane("month")}
          >
            <CalendarDays size={16} />
            Month
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobilePane === "agenda"}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition",
              mobilePane === "agenda" ? "bg-ulo-green text-white" : "text-ulo-ink/70",
            )}
            onClick={() => setMobilePane("agenda")}
          >
            <List size={16} />
            Agenda
          </button>
        </div>
      </motion.div>

      <div
        className={cn(
          "space-y-3 md:space-y-4",
          mobilePane === "month" ? "block" : "hidden md:block",
        )}
      >
        {monthCard}
        <div className="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-2">
          {dayDetail}
          {upcomingCard}
        </div>
      </div>

      <div className={cn(mobilePane === "agenda" ? "block md:hidden" : "hidden")}>
        {agendaCard}
      </div>
    </div>
  );
}
