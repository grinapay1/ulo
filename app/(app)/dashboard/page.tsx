import { Suspense } from "react";
import { DashboardOverview } from "@/components/dashboard/overview";
import { PageSkeleton } from "@/components/page-skeleton";
import { getDirectory, getTasksBundle, requirePageUser } from "@/lib/queries";

async function DashboardContent() {
  const user = await requirePageUser();
  const [{ tasks }, people] = await Promise.all([getTasksBundle(), getDirectory()]);
  return <DashboardOverview user={user} tasks={tasks} people={people} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
