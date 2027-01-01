"use server";

import { revalidatePath } from "next/cache";
import { isValid, parseISO } from "date-fns";
import { z } from "zod";
import { isLeader } from "@/lib/authz";
import {
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEventById,
  updateCalendarEvent,
  type CalendarEventInput,
} from "@/lib/calendar-store";
import { weekdayOfDateKey } from "@/lib/calendar-utils";
import { notifyCalendarEventPush } from "@/lib/push-notify";
import { requireSessionUser } from "@/lib/session";
import { CALENDAR_RECURRENCES, type CalendarEventRecord } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export type CalendarActionResult =
  | { ok: true; event: CalendarEventRecord }
  | { ok: false; error: string };

const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
  .refine((value) => isValid(parseISO(value)), "Pick a real date.");

const timeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Pick a time.")
  .refine((value) => {
    const [hours, minutes] = value.split(":").map(Number);
    return (hours ?? 99) <= 23 && (minutes ?? 99) <= 59;
  }, "Pick a real time.");

const eventSchema = z.object({
  title: z.string().trim().min(1, "Give the event a title.").max(200, "Keep the title under 200 characters."),
  notes: z.string().trim().max(2000, "Keep the notes under 2000 characters.").optional(),
  location: z.string().trim().max(300, "Keep the location under 300 characters.").optional(),
  date: dateKeySchema,
  startTime: timeSchema,
  endTime: timeSchema,
  allDay: z.boolean(),
  recurrence: z.enum(CALENDAR_RECURRENCES),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  repeatUntil: dateKeySchema.optional().nullable(),
});

export type CalendarEventFormInput = z.input<typeof eventSchema>;

function buildEventInput(parsed: z.output<typeof eventSchema>): { event: CalendarEventInput } | { error: string } {
  const { date, startTime, endTime, allDay, recurrence } = parsed;
  if (!allDay && endTime <= startTime) {
    return { error: "The end time must be after the start time." };
  }
  let weekdays = [...new Set(parsed.weekdays)];
  if (recurrence === "weekly") {
    if (weekdays.length === 0) weekdays = [weekdayOfDateKey(date)];
    if (parsed.repeatUntil && parsed.repeatUntil < date) {
      return { error: "The “repeat until” date must be on or after the event date." };
    }
  }
  return {
    event: {
      title: parsed.title,
      notes: parsed.notes,
      location: parsed.location,
      // Wall-clock storage: the picked date + time are stored verbatim (as
      // UTC parts) so the event reads the same for every viewer.
      startsAt: `${date}T${allDay ? "00:00" : startTime}:00.000Z`,
      endsAt: `${date}T${allDay ? "23:59" : endTime}:00.000Z`,
      allDay,
      recurrence,
      weekdays,
      repeatUntil: recurrence === "weekly" ? (parsed.repeatUntil ?? null) : null,
    },
  };
}

function revalidateCalendar() {
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
}

const LEADERS_ONLY = "Only HR and management can create or change calendar events.";

export async function createCalendarEventAction(
  input: CalendarEventFormInput,
): Promise<CalendarActionResult> {
  const session = await requireSessionUser();
  // HR and management only — enforced here on the server for every call,
  // not just by hiding the New event button from staff.
  if (!isLeader(session)) return { ok: false, error: await loc(LEADERS_ONLY) };

  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the event details.") };
  }
  const built = buildEventInput(parsed.data);
  if ("error" in built) return { ok: false, error: await loc(built.error) };

  const event = await createCalendarEvent({
    createdById: session.id,
    companyId: session.companyId,
    event: built.event,
  });
  void notifyCalendarEventPush(event).catch(() => undefined);
  revalidateCalendar();
  return { ok: true, event };
}

export async function updateCalendarEventAction(input: {
  id: string;
  event: CalendarEventFormInput;
}): Promise<CalendarActionResult> {
  const session = await requireSessionUser();
  if (!isLeader(session)) return { ok: false, error: await loc(LEADERS_ONLY) };

  const existing = await getCalendarEventById(input.id?.trim() ?? "");
  if (!existing || (existing.companyId ?? null) !== (session.companyId ?? null)) {
    return { ok: false, error: await loc("Event not found.") };
  }
  const parsed = eventSchema.safeParse(input.event);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the event details.") };
  }
  const built = buildEventInput(parsed.data);
  if ("error" in built) return { ok: false, error: await loc(built.error) };

  const event = await updateCalendarEvent(existing.id, built.event);
  revalidateCalendar();
  return { ok: true, event };
}

export async function deleteCalendarEventAction(input: {
  id: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireSessionUser();
  if (!isLeader(session)) return { ok: false, error: await loc(LEADERS_ONLY) };

  const existing = await getCalendarEventById(input.id?.trim() ?? "");
  if (!existing || (existing.companyId ?? null) !== (session.companyId ?? null)) {
    return { ok: false, error: await loc("Event not found.") };
  }
  await deleteCalendarEvent(existing.id);
  revalidateCalendar();
  return { ok: true };
}
