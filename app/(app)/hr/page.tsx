import { Suspense } from "react";
import { format, parseISO } from "date-fns";
import { PageSkeleton } from "@/components/page-skeleton";
import { WhosInList } from "@/components/hr/whos-in";
import { LeaveBoard } from "@/components/leave/leave-board";
import { canViewHr } from "@/lib/authz";
import { daysPresentSince, getWhosIn, listCheckInsForDate, listRecentLoginEvents, todayKey } from "@/lib/hr-store";
import {
  listApprovedLeaveCovering,
  listUpcomingApprovedLeave,
} from "@/lib/leave-store";
import { getDirectory, getLeaveBundle, requirePageUser } from "@/lib/queries";

function startOfWeekKey() {
  const date = new Date();
  const day = (date.getDay() + 6) % 7; // Monday = 0
  date.setDate(date.getDate() - day);
  return date.toISOString().slice(0, 10);
}

function LeaveSection({
  user,
  bundle,
  onLeaveToday,
  upcomingLeave,
}: {
  user: Awaited<ReturnType<typeof requirePageUser>>;
  bundle: Awaited<ReturnType<typeof getLeaveBundle>>;
  onLeaveToday: Awaited<ReturnType<typeof listApprovedLeaveCovering>> | null;
  upcomingLeave: Awaited<ReturnType<typeof listUpcomingApprovedLeave>> | null;
}) {
  return (
    <section id="leave" className="scroll-mt-4">
      <div className="mb-3 sm:mb-4">
        <h2 className="font-heading text-xl font-semibold sm:text-2xl">Leave</h2>
        <p className="mt-1 text-sm text-ulo-ink/65">
          Ask for time off with clear dates. HR and management approve requests here.
        </p>
      </div>
      <LeaveBoard
        user={user}
        myRequests={bundle.myRequests}
        approvals={bundle.approvals}
        people={bundle.people}
        onLeaveToday={onLeaveToday}
        upcomingLeave={upcomingLeave}
        embedded
      />
    </section>
  );
}

async function HrContent() {
  const user = await requirePageUser();
  const leader = canViewHr(user);
  const bundle = await getLeaveBundle();

  // Staff see ONLY the Leave section inside HR. No HR data (attendance,
  // presence, login history, other people's leave) is even loaded for them —
  // the split is enforced here on the server, not by hiding panels.
  if (!leader) {
    return (
      <div className="space-y-4 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:p-6 lg:p-8">
        <div>
          <p className="text-sm text-ulo-ink/60">HR</p>
          <h1 className="mt-1 font-heading text-2xl font-semibold sm:text-3xl">Leave</h1>
        </div>
        <LeaveSection user={user} bundle={bundle} onLeaveToday={null} upcomingLeave={null} />
      </div>
    );
  }

  const people = await getDirectory();
  const [whosIn, todayCheckIns, loginEvents, daysPresent, onLeaveToday, upcomingLeave] =
    await Promise.all([
      getWhosIn(user.companyId, people),
      listCheckInsForDate(user.companyId),
      listRecentLoginEvents(user.companyId, 50),
      daysPresentSince(user.companyId, startOfWeekKey()),
      listApprovedLeaveCovering(user.companyId, todayKey()),
      listUpcomingApprovedLeave(user.companyId, todayKey()),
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

      <LeaveSection
        user={user}
        bundle={bundle}
        onLeaveToday={onLeaveToday}
        upcomingLeave={upcomingLeave}
      />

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
