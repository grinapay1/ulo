import { Suspense } from "react";
import { CalendarBoard } from "@/components/calendar/calendar-board";
import { PageSkeleton } from "@/components/page-skeleton";
import { getCalendarBundle, getTasksBundle, requirePageUser } from "@/lib/queries";

async function CalendarContent() {
  const user = await requirePageUser();
  const [{ events, people }, { tasks }] = await Promise.all([getCalendarBundle(), getTasksBundle()]);
  return <CalendarBoard user={user} events={events} tasks={tasks} people={people} />;
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarContent />
    </Suspense>
  );
}
