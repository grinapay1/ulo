"use client";

import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/lib/i18n/client";
import { fill, type Dict, type Locale } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";
import type { WhosInEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

function timeLabel(iso: string, locale: Locale) {
  return fmtDate(iso, "h:mm a", locale);
}

function lastSeenLabel(lastSeenAt: string | null, locale: Locale, t: Dict) {
  if (!lastSeenAt) return t.hr.whosIn.notSeenYet;
  const minutes = Math.max(0, Math.round((Date.now() - new Date(lastSeenAt).getTime()) / 60_000));
  if (minutes < 1) return t.hr.whosIn.onlineNow;
  if (minutes < 60) return fill(t.hr.whosIn.seenMinutesAgo, { minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return fill(t.hr.whosIn.seenHoursAgo, { hours });
  return fill(t.hr.whosIn.seenOn, { date: fmtDate(lastSeenAt, "d MMM", locale) });
}

/** Presentational — used on the dashboard (all staff) and the leaders' HR page. */
export function WhosInList({ entries, showLastSeen = false }: { entries: WhosInEntry[]; showLastSeen?: boolean }) {
  const { t, locale } = useI18n();
  const inCount = entries.filter((entry) => entry.checkIn && !entry.checkIn.checkOutAt).length;
  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <h2 className="font-heading text-lg font-semibold">{t.hr.whosIn.title}</h2>
        <span className="rounded-full bg-ulo-gold-soft px-2.5 py-0.5 text-xs font-medium text-ulo-navy-deep">
          {fill(t.hr.whosIn.inToday, { count: inCount })}
        </span>
      </div>
      <div className="space-y-3">
        {entries.length === 0 ? (
          <p className="text-sm text-ulo-ink/60">{t.hr.whosIn.noStaff}</p>
        ) : (
          entries.map(({ person, checkIn, online, onLeave }) => (
            <div key={person.id} className="flex items-center gap-3 rounded-xl px-1 py-1">
              <span className="relative shrink-0">
                <Avatar name={person.name} size="sm" />
                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white",
                    online ? "bg-emerald-500" : "bg-slate-300",
                  )}
                  aria-label={online ? t.hr.whosIn.onlineNow : t.hr.whosIn.offline}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  <span className="truncate">{person.name}</span>
                  {onLeave ? (
                    <span className="shrink-0 rounded-full bg-ulo-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ulo-navy-deep">
                      {t.hr.whosIn.onLeave}
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-ulo-ink/55">
                  {checkIn
                    ? checkIn.checkOutAt
                      ? fill(t.hr.whosIn.outAt, {
                          time: timeLabel(checkIn.checkOutAt, locale),
                          mode: checkIn.mode === "home" ? t.hr.whosIn.modeHome : t.hr.whosIn.modeOffice,
                        })
                      : fill(t.hr.whosIn.inAt, {
                          time: timeLabel(checkIn.checkInAt, locale),
                          mode: checkIn.mode === "home" ? t.hr.whosIn.modeHome : t.hr.whosIn.modeOffice,
                        })
                    : onLeave
                      ? t.hr.whosIn.onLeaveToday
                      : t.hr.whosIn.notCheckedIn}
                  {showLastSeen ? ` · ${lastSeenLabel(person.lastSeenAt, locale, t)}` : online ? ` · ${t.hr.whosIn.online}` : ""}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
