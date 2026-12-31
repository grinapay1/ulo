import "server-only";

import { getPrisma } from "@/lib/prisma";
import { createId, DEFAULT_COMPANY_ID, ensureSeeded } from "@/lib/store";
import type { CalendarEventRecord, CalendarRecurrence } from "@/lib/types";

type DbCalendarEvent = {
  id: string;
  companyId: string | null;
  createdById: string;
  title: string;
  notes: string;
  location: string;
  startsAt: Date;
  endsAt: Date;
  allDay: boolean;
  recurrence: CalendarRecurrence;
  weekdays: number[];
  repeatUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export function mapCalendarEvent(row: DbCalendarEvent): CalendarEventRecord {
  return {
    id: row.id,
    companyId: row.companyId ?? null,
    createdById: row.createdById,
    title: row.title,
    notes: row.notes,
    location: row.location,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    allDay: row.allDay,
    recurrence: row.recurrence,
    weekdays: [...row.weekdays].sort((a, b) => a - b),
    repeatUntil: row.repeatUntil ? row.repeatUntil.toISOString().slice(0, 10) : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export type CalendarEventInput = {
  title: string;
  notes?: string;
  location?: string;
  /** Full ISO wall-clock strings built by the action from the form's date + time. */
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  recurrence: CalendarRecurrence;
  weekdays: number[];
  /** YYYY-MM-DD or null. */
  repeatUntil: string | null;
};

function toStore(input: CalendarEventInput) {
  return {
    title: input.title,
    notes: input.notes?.trim() ?? "",
    location: input.location?.trim() ?? "",
    startsAt: new Date(input.startsAt),
    endsAt: new Date(input.endsAt),
    allDay: input.allDay,
    recurrence: input.recurrence,
    weekdays: input.recurrence === "weekly" ? [...new Set(input.weekdays)].sort((a, b) => a - b) : [],
    repeatUntil: input.repeatUntil ? new Date(`${input.repeatUntil}T00:00:00.000Z`) : null,
  };
}

export async function createCalendarEvent(input: {
  createdById: string;
  companyId: string | null;
  event: CalendarEventInput;
}): Promise<CalendarEventRecord> {
  await ensureSeeded();
  const stamp = new Date();
  const row = await getPrisma().calendarEvent.create({
    data: {
      id: createId("event"),
      createdById: input.createdById,
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
      ...toStore(input.event),
      createdAt: stamp,
      updatedAt: stamp,
    },
  });
  return mapCalendarEvent(row);
}

export async function getCalendarEventById(id: string): Promise<CalendarEventRecord | null> {
  await ensureSeeded();
  const row = await getPrisma().calendarEvent.findUnique({ where: { id } });
  return row ? mapCalendarEvent(row) : null;
}

export async function listCalendarEvents(companyId: string | null): Promise<CalendarEventRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().calendarEvent.findMany({
    where: { ...(companyId ? { companyId } : {}) },
    orderBy: [{ startsAt: "asc" }, { title: "asc" }],
  });
  return rows.map(mapCalendarEvent);
}

/** Update a whole event (for a weekly series this edits the whole series). */
export async function updateCalendarEvent(
  id: string,
  input: CalendarEventInput,
): Promise<CalendarEventRecord> {
  await ensureSeeded();
  const row = await getPrisma().calendarEvent.update({
    where: { id },
    data: { ...toStore(input), updatedAt: new Date() },
  });
  return mapCalendarEvent(row);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await ensureSeeded();
  await getPrisma().calendarEvent.delete({ where: { id } });
}
