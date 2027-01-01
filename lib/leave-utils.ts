import { differenceInCalendarDays, parseISO } from "date-fns";
import { fill, type Locale } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";

/**
 * Display helpers for leave date ranges. Dates are YYYY-MM-DD calendar
 * keys, so the day count is inclusive: Mon → Fri is 5 days off.
 * Safe to import from client components (no server-only code).
 *
 * Locale-aware: pass the active locale (and, from UI components, the
 * `leave.range` dictionary labels) so dates and day counts render in
 * French. Defaults keep the original English output, so existing
 * server-side callers (e.g. push notifications) are unchanged.
 */

export interface LeaveRangeLabels {
  /** "{from} → {to}" / "Du {from} au {to}" */
  range: string;
  /** "{range} · {daysText}" */
  rangeWithDays: string;
  /** "{days} day" */
  day: string;
  /** "{days} days" */
  days: string;
}

export const defaultLeaveRangeLabels: LeaveRangeLabels = {
  range: "{from} → {to}",
  rangeWithDays: "{range} · {daysText}",
  day: "{days} day",
  days: "{days} days",
};

export function leaveDayCount(startDate: string, endDate: string): number {
  const days = differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
  return Number.isFinite(days) && days > 0 ? days : 0;
}

/** "Mon 4 Jan 2027" */
export function formatLeaveDate(dateKey: string, locale: Locale = "en"): string {
  return fmtDate(dateKey, "EEE d MMM yyyy", locale);
}

/** "Mon 4 Jan 2027 → Fri 8 Jan 2027" (fr: "Du … au …" via labels) */
export function formatLeaveRange(
  startDate: string,
  endDate: string,
  locale: Locale = "en",
  labels: LeaveRangeLabels = defaultLeaveRangeLabels,
): string {
  return fill(labels.range, {
    from: formatLeaveDate(startDate, locale),
    to: formatLeaveDate(endDate, locale),
  });
}

/** "Mon 4 Jan 2027 → Fri 8 Jan 2027 · 5 days" */
export function formatLeaveRangeWithDays(
  startDate: string,
  endDate: string,
  locale: Locale = "en",
  labels: LeaveRangeLabels = defaultLeaveRangeLabels,
): string {
  const days = leaveDayCount(startDate, endDate);
  const daysText = fill(days === 1 ? labels.day : labels.days, { days });
  return fill(labels.rangeWithDays, {
    range: formatLeaveRange(startDate, endDate, locale, labels),
    daysText,
  });
}
