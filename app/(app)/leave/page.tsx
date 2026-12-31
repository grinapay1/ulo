import { Suspense } from "react";
import { LeaveBoard } from "@/components/leave/leave-board";
import { PageSkeleton } from "@/components/page-skeleton";
import { getLeaveBundle, requirePageUser } from "@/lib/queries";

async function LeaveContent() {
  const user = await requirePageUser();
  const { myRequests, approvals, people } = await getLeaveBundle();
  return (
    <LeaveBoard user={user} myRequests={myRequests} approvals={approvals} people={people} />
  );
}

export default function LeavePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LeaveContent />
    </Suspense>
  );
}
