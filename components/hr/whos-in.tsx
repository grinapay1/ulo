import { format, parseISO } from "date-fns";
import { Avatar } from "@/components/ui/avatar";
import type { WhosInEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

function timeLabel(iso: string) {
  return format(parseISO(iso), "h:mm a");
}

function lastSeenLabel(lastSeenAt: string | null) {
  if (!lastSeenAt) return "Not seen yet";
  const minutes = Math.max(0, Math.round((Date.now() - new Date(lastSeenAt).getTime()) / 60_000));
  if (minutes < 1) return "Online now";
  if (minutes < 60) return `Seen ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Seen ${hours}h ago`;
  return `Seen ${format(parseISO(lastSeenAt), "d MMM")}`;
}

/** Presentational — used on the dashboard (all staff) and the leaders' HR page. */
export function WhosInList({ entries, showLastSeen = false }: { entries: WhosInEntry[]; showLastSeen?: boolean }) {
  const inCount = entries.filter((entry) => entry.checkIn && !entry.checkIn.checkOutAt).length;
  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
        <h2 className="font-heading text-lg font-semibold">Who&rsquo;s in</h2>
        <span className="rounded-full bg-ulo-gold-soft px-2.5 py-0.5 text-xs font-medium text-ulo-navy-deep">
          {inCount} in today
        </span>
      </div>
      <div className="space-y-3">
        {entries.length === 0 ? (
          <p className="text-sm text-ulo-ink/60">No staff yet.</p>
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
                  aria-label={online ? "Online now" : "Offline"}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-medium">
                  <span className="truncate">{person.name}</span>
                  {onLeave ? (
                    <span className="shrink-0 rounded-full bg-ulo-gold-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ulo-navy-deep">
                      On leave
                    </span>
                  ) : null}
                </p>
                <p className="truncate text-xs text-ulo-ink/55">
                  {checkIn
                    ? checkIn.checkOutAt
                      ? `Out at ${timeLabel(checkIn.checkOutAt)} · ${checkIn.mode === "home" ? "Home" : "Office"}`
                      : `In at ${timeLabel(checkIn.checkInAt)} · ${checkIn.mode === "home" ? "Home" : "Office"}`
                    : onLeave
                      ? "On leave today"
                      : "Not checked in"}
                  {showLastSeen ? ` · ${lastSeenLabel(person.lastSeenAt)}` : online ? " · Online" : ""}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
