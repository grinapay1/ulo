import { canAssignTasks } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { createId, readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { TaskPriority, TaskStatus } from "@/lib/types";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const db = await readDatabase();
  return Response.json({ tasks: db.tasks, comments: db.comments });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as
    | {
        title?: string;
        description?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        assigneeId?: string | null;
        dueDate?: string | null;
        tags?: string[];
      }
    | null;

  if (!body?.title?.trim()) {
    return Response.json({ error: "A task title is required." }, { status: 400 });
  }

  const assigneeId = body.assigneeId ?? user.id;
  if (!canAssignTasks(user) && assigneeId !== user.id) {
    return Response.json({ error: "You can assign tasks to yourself." }, { status: 403 });
  }

  const stamp = timestamp();
  const created = {
    id: createId("task"),
    title: body.title.trim(),
    description: body.description?.trim() ?? "",
    status: body.status ?? "todo",
    priority: body.priority ?? "medium",
    assigneeId,
    creatorId: user.id,
    dueDate: body.dueDate ?? null,
    tags: body.tags ?? [],
    order: 0,
    createdAt: stamp,
    updatedAt: stamp,
  };

  await updateDatabase((store) => {
    created.order = store.tasks.filter((task) => task.status === created.status).length;
    store.tasks.push(created);
  });

  return Response.json({ task: created }, { status: 201 });
}
