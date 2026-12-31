import { WEEKDAY_LONG, WEEKDAY_SHORT, type CalendarEventRecord, type CalendarOccurrence } from "@/lib/types";

/**
 * Calendar occurrence maths — pure helpers shared by the server (queries,
 * push copy) and the client (month grid, upcoming list).
 *
 * Time model (deliberately simple, mirroring how tasks store due dates as
 * plain strings): an event's startsAt/endsAt ISO strings carry the exact
 * wall-clock the creator picked — date part = the day, time part = the
 * time. Nothing here converts through a viewer's timezone, so an event
 * created for "Mon 09:00" shows as Mon 09:00 for everyone and never shifts
 * by a day. Weekdays use the JS convention: 0 = Sunday … 6 = Saturday.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
/** Safety cap so a runaway weekly series can never flood a query. */
export const MAX_OCCURRENCES_PER_EVENT = 200;

export function dateKeyOf(iso: string): string {
  return iso.slice(0, 10);
}

/** "HH:mm" from an ISO wall-clock string; null when the time is midnight (all-day rows). */
export function timeKeyOf(iso: string): string {
  return iso.slice(11, 16);
}

export function weekdayOfDateKey(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00.000Z`).getUTCDay();
}

export function addDaysToKey(dateKey: string, days: number): string {
  const base = new Date(`${dateKey}T00:00:00.000Z`).getTime();
  return new Date(base + days * DAY_MS).toISOString().slice(0, 10);
}

export function todayKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** "Mon, Fri" style label for a weekly series' weekday list, Monday first. */
export function weekdayListLabel(weekdays: number[]): string {
  const ordered = [...new Set(weekdays)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return ordered.map((day) => WEEKDAY_SHORT[day]).join(", ");
}

export function recurrenceLabel(event: CalendarEventRecord): string | null {
  if (event.recurrence !== "weekly") return null;
  return `Weekly · ${weekdayListLabel(event.weekdays)}`;
}

function makeOccurrence(event: CalendarEventRecord, date: string): CalendarOccurrence {
  return {
    key: `${event.id}@${date}`,
    eventId: event.id,
    date,
    startTime: event.allDay ? null : timeKeyOf(event.startsAt),
    endTime: event.allDay ? null : timeKeyOf(event.endsAt),
    event,
  };
}

function compareOccurrences(a: CalendarOccurrence, b: CalendarOccurrence): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const aTime = a.startTime ?? "00:00";
  const bTime = b.startTime ?? "00:00";
  if (aTime !== bTime) return aTime < bTime ? -1 : 1;
  return a.event.title.localeCompare(b.event.title);
}

/**
 * Expand events into concrete occurrences inside [rangeStartKey, rangeEndKey]
 * (inclusive YYYY-MM-DD keys), sorted by date then time. Weekly series start
 * on their startsAt date, repeat on their weekdays, and stop at repeatUntil
 * (inclusive) or the range end — whichever comes first.
 */
export function expandOccurrences(
  events: CalendarEventRecord[],
  rangeStartKey: string,
  rangeEndKey: string,
): CalendarOccurrence[] {
  const occurrences: CalendarOccurrence[] = [];
  for (const event of events) {
    const startDate = dateKeyOf(event.startsAt);
    if (event.recurrence !== "weekly") {
      if (startDate >= rangeStartKey && startDate <= rangeEndKey) {
        occurrences.push(makeOccurrence(event, startDate));
      }
      continue;
    }
    const weekdays = new Set(event.weekdays);
    if (weekdays.size === 0) continue;
    let cursor = startDate > rangeStartKey ? startDate : rangeStartKey;
    // A weekly series never occurs before its own start date.
    if (cursor < startDate) cursor = startDate;
    const last = event.repeatUntil && event.repeatUntil < rangeEndKey ? event.repeatUntil : rangeEndKey;
    let made = 0;
    while (cursor <= last && made < MAX_OCCURRENCES_PER_EVENT) {
      if (cursor >= startDate && weekdays.has(weekdayOfDateKey(cursor))) {
        occurrences.push(makeOccurrence(event, cursor));
        made += 1;
      }
      cursor = addDaysToKey(cursor, 1);
    }
  }
  return occurrences.sort(compareOccurrences);
}

/** The first occurrence on or after the given day, or null when the series has ended. */
export function firstOccurrenceOnOrAfter(
  event: CalendarEventRecord,
  fromKey: string,
): CalendarOccurrence | null {
  const horizon = event.repeatUntil ?? addDaysToKey(fromKey, 370);
  const list = expandOccurrences([event], fromKey, horizon);
  return list[0] ?? null;
}

/** "Mon 5 Jan 2027" for an occurrence date key. */
export function formatOccurrenceDate(dateKey: string): string {
  const weekday = WEEKDAY_SHORT[weekdayOfDateKey(dateKey)];
  const [, month, day] = dateKey.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${weekday} ${day} ${months[(month ?? 1) - 1]} ${dateKey.slice(0, 4)}`;
}

export function formatOccurrenceDateLong(dateKey: string): string {
  const weekday = WEEKDAY_LONG[weekdayOfDateKey(dateKey)];
  return `${weekday} ${formatOccurrenceDate(dateKey).split(" ").slice(1).join(" ")}`;
}

/** "09:00–10:00" or "All day". */
export function formatOccurrenceTime(occurrence: CalendarOccurrence): string {
  if (!occurrence.startTime || !occurrence.endTime) return "All day";
  return `${occurrence.startTime}–${occurrence.endTime}`;
}

/** "Mon 5 Jan 2027 · 09:00–10:00" — the one-line when used in lists and pushes. */
export function formatOccurrenceWhen(occurrence: CalendarOccurrence): string {
  return `${formatOccurrenceDate(occurrence.date)} · ${formatOccurrenceTime(occurrence)}`;
}
