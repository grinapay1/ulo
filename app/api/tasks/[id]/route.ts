import { canAssignTasks, canEditTask, canManageAllTasks } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { TaskPriority, TaskStatus } from "@/lib/types";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const db = await readDatabase();
  const task = db.tasks.find((item) => item.id === id);
  if (!task) return Response.json({ error: "Task not found." }, { status: 404 });
  return Response.json({
    task,
    comments: db.comments.filter((comment) => comment.taskId === id),
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const db = await readDatabase();
  const existing = db.tasks.find((item) => item.id === id);
  if (!existing) return Response.json({ error: "Task not found." }, { status: 404 });
  if (!canEditTask(user, existing)) {
    return Response.json({ error: "You cannot edit this task." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as
    | Partial<{
        title: string;
        description: string;
        status: TaskStatus;
        priority: TaskPriority;
        assigneeId: string | null;
        dueDate: string | null;
        tags: string[];
        order: number;
      }>
    | null;

  if (
    body &&
    "assigneeId" in body &&
    body.assigneeId &&
    body.assigneeId !== user.id &&
    body.assigneeId !== existing.assigneeId &&
    !canAssignTasks(user)
  ) {
    return Response.json({ error: "You can assign tasks to yourself." }, { status: 403 });
  }

  const updated = await updateDatabase((store) => {
    const target = store.tasks.find((item) => item.id === id);
    if (!target) return null;
    if (body?.title) target.title = body.title.trim();
    if (typeof body?.description === "string") target.description = body.description;
    if (body?.status) target.status = body.status;
    if (body?.priority) target.priority = body.priority;
    if (body && "assigneeId" in body) target.assigneeId = body.assigneeId ?? null;
    if (body && "dueDate" in body) target.dueDate = body.dueDate ?? null;
    if (body?.tags) target.tags = body.tags;
    if (typeof body?.order === "number") target.order = body.order;
    target.updatedAt = timestamp();
    return target;
  });

  return Response.json({ task: updated });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const db = await readDatabase();
  const existing = db.tasks.find((item) => item.id === id);
  if (!existing) return Response.json({ error: "Task not found." }, { status: 404 });
  if (!canManageAllTasks(user) && existing.creatorId !== user.id) {
    return Response.json({ error: "You cannot delete this task." }, { status: 403 });
  }

  await updateDatabase((store) => {
    store.tasks = store.tasks.filter((item) => item.id !== id);
    store.comments = store.comments.filter((comment) => comment.taskId !== id);
  });

  return Response.json({ ok: true });
}
