import { format as dateFnsFormat, parseISO } from "date-fns";
import { fr as frDateLocale } from "date-fns/locale";
import type { Locale } from "./dictionaries";

export function intlTag(locale: Locale): string {
  return locale === "fr" ? "fr-FR" : "en-GB";
}

function toDate(value: Date | string): Date {
  return typeof value === "string" ? parseISO(value) : value;
}

/**
 * date-fns format with the active locale applied, so weekday/month names
 * render in French ("lun. 5 janv. 2027") or English ("Mon 5 Jan 2027")
 * from the same pattern string the app already used.
 */
export function fmtDate(
  value: Date | string,
  pattern: string,
  locale: Locale,
): string {
  return dateFnsFormat(toDate(value), pattern, {
    locale: locale === "fr" ? frDateLocale : undefined,
  });
}

/** Intl.DateTimeFormat with the active locale (en-GB / fr-FR). */
export function intlDate(
  value: Date | string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(intlTag(locale), options).format(
    toDate(value),
  );
}
