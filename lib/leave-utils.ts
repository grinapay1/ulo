import { differenceInCalendarDays, format, parseISO } from "date-fns";

/**
 * Display helpers for leave date ranges. Dates are YYYY-MM-DD calendar
 * keys, so the day count is inclusive: Mon → Fri is 5 days off.
 * Safe to import from client components (no server-only code).
 */

export function leaveDayCount(startDate: string, endDate: string): number {
  const days = differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
  return Number.isFinite(days) && days > 0 ? days : 0;
}

/** "Mon 4 Jan 2027" */
export function formatLeaveDate(dateKey: string): string {
  return format(parseISO(dateKey), "EEE d MMM yyyy");
}

/** "Mon 4 Jan 2027 → Fri 8 Jan 2027" */
export function formatLeaveRange(startDate: string, endDate: string): string {
  return `${formatLeaveDate(startDate)} → ${formatLeaveDate(endDate)}`;
}

/** "Mon 4 Jan 2027 → Fri 8 Jan 2027 · 5 days" */
export function formatLeaveRangeWithDays(startDate: string, endDate: string): string {
  const days = leaveDayCount(startDate, endDate);
  return `${formatLeaveRange(startDate, endDate)} · ${days} day${days === 1 ? "" : "s"}`;
}
