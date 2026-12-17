import { Suspense } from "react";
import { CalendarBoard } from "@/components/calendar/calendar-board";
import { PageSkeleton } from "@/components/page-skeleton";
import { getTasksBundle, requirePageUser } from "@/lib/queries";

async function CalendarContent() {
  const user = await requirePageUser();
  const { tasks, people } = await getTasksBundle();
  return <CalendarBoard user={user} tasks={tasks} people={people} />;
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarContent />
    </Suspense>
  );
}
