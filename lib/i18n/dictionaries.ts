import { commonEn, commonFr } from "./strings/common";
import { authEn, authFr } from "./strings/auth";
import { dashboardEn, dashboardFr } from "./strings/dashboard";
import { tasksEn, tasksFr } from "./strings/tasks";
import { chatEn, chatFr } from "./strings/chat";
import { announcementsEn, announcementsFr } from "./strings/announcements";
import { peopleEn, peopleFr } from "./strings/people";
import { hrEn, hrFr } from "./strings/hr";
import { leaveEn, leaveFr } from "./strings/leave";
import { calendarEn, calendarFr } from "./strings/calendar";
import { learningEn, learningFr } from "./strings/learning";
import { profileEn, profileFr } from "./strings/profile";
import { miscEn, miscFr } from "./strings/misc";

export type Locale = "en" | "fr";

export const en = {
  common: commonEn,
  auth: authEn,
  dashboard: dashboardEn,
  tasks: tasksEn,
  chat: chatEn,
  announcements: announcementsEn,
  people: peopleEn,
  hr: hrEn,
  leave: leaveEn,
  calendar: calendarEn,
  learning: learningEn,
  profile: profileEn,
  misc: miscEn,
};

export type Dict = typeof en;

export const fr: Dict = {
  common: commonFr,
  auth: authFr,
  dashboard: dashboardFr,
  tasks: tasksFr,
  chat: chatFr,
  announcements: announcementsFr,
  people: peopleFr,
  hr: hrFr,
  leave: leaveFr,
  calendar: calendarFr,
  learning: learningFr,
  profile: profileFr,
  misc: miscFr,
};

export const dictionaries: Record<Locale, Dict> = { en, fr };

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "fr";
}

/** Replace {name}-style placeholders in a dictionary string. */
export function fill(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}
