import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { TaskBoard } from "@/components/tasks/task-board";
import { getTasksBundle, requirePageUser } from "@/lib/queries";

async function TasksContent() {
  const user = await requirePageUser();
  const { tasks, comments, people, attachments } = await getTasksBundle();
  return <TaskBoard user={user} initialTasks={tasks} people={people} comments={comments} attachments={attachments} />;
}

export default function TasksPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TasksContent />
    </Suspense>
  );
}
