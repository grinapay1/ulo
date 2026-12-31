import { Suspense } from "react";
import { redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import { PageSkeleton } from "@/components/page-skeleton";
import { WhosInList } from "@/components/hr/whos-in";
import { canViewHr } from "@/lib/authz";
import { daysPresentSince, getWhosIn, listCheckInsForDate, listRecentLoginEvents, todayKey } from "@/lib/hr-store";
import { getDirectory, requirePageUser } from "@/lib/queries";

function startOfWeekKey() {
  const date = new Date();
  const day = (date.getDay() + 6) % 7; // Monday = 0
  date.setDate(date.getDate() - day);
  return date.toISOString().slice(0, 10);
}

async function HrContent() {
  const user = await requirePageUser();
  // Leaders only — enforced here on the server, not just by hiding the nav link.
  if (!canViewHr(user)) redirect("/dashboard");

  const people = await getDirectory();
  const [whosIn, todayCheckIns, loginEvents, daysPresent] = await Promise.all([
    getWhosIn(user.companyId, people),
    listCheckInsForDate(user.companyId),
    listRecentLoginEvents(user.companyId, 50),
    daysPresentSince(user.companyId, startOfWeekKey()),
  ]);
  const byId = new Map(people.map((person) => [person.id, person]));
  const onlineCount = whosIn.filter((entry) => entry.online).length;

  return (
    <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm text-ulo-ink/60">Leaders only</p>
        <h1 className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">HR — who is in, online &amp; logged in</h1>
        <p className="mt-1 text-sm text-ulo-ink/65">
          Today: {todayCheckIns.length} checked in · {onlineCount} online now · Week starts {startOfWeekKey()}
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <WhosInList entries={whosIn} showLastSeen />
        <section className="rounded-2xl border border-ulo-line bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-heading text-lg font-semibold">Days present this week</h2>
          <div className="mt-3 space-y-2">
            {people.filter((person) => person.status !== "disabled").map((person) => (
              <div key={person.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{person.name}</span>
                <span className="shrink-0 text-ulo-ink/60">
                  {daysPresent.get(person.id) ?? 0} day{(daysPresent.get(person.id) ?? 0) === 1 ? "" : "s"}
                  {person.lastLoginAt ? ` · last login ${format(parseISO(person.lastLoginAt), "d MMM h:mm a")}` : " · no login yet"}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-ulo-ink/50">
            Days present counts days with a check-in since Monday ({todayKey()} is today).
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-ulo-line bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-heading text-lg font-semibold">Recent logins</h2>
        {loginEvents.length === 0 ? (
          <p className="mt-3 text-sm text-ulo-ink/60">No logins recorded yet. New sign-ins will appear here.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {loginEvents.map((event) => (
              <div key={event.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{byId.get(event.userId)?.name ?? "Former staff"}</span>
                <span className="shrink-0 text-ulo-ink/60">{format(parseISO(event.createdAt), "EEE d MMM, h:mm a")}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function HrPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HrContent />
    </Suspense>
  );
}
