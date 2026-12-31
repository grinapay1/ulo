import { Suspense } from "react";
import { DashboardOverview } from "@/components/dashboard/overview";
import { PageSkeleton } from "@/components/page-skeleton";
import { getDirectory, getHrBundle, getTasksBundle, requirePageUser } from "@/lib/queries";

async function DashboardContent() {
  const user = await requirePageUser();
  const [{ tasks }, people, hr] = await Promise.all([getTasksBundle(), getDirectory(), getHrBundle()]);
  return <DashboardOverview user={user} tasks={tasks} people={people} whosIn={hr.whosIn} myCheckIn={hr.myCheckIn} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
