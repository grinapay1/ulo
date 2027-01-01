import { canAssignTasks, canEditTask, canManageAllTasks } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { notifyTaskAssignedPush } from "@/lib/push-notify";
import { deleteTaskRecord, getTaskById, getUserById, listCommentsForTask, updateTaskRecord } from "@/lib/store";
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const task = await getTaskById(id);
  if (!task || (user.companyId && task.companyId && task.companyId !== user.companyId)) return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  return Response.json({
    task,
    comments: await listCommentsForTask(id),
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const existing = await getTaskById(id);
  if (!existing || (user.companyId && existing.companyId && existing.companyId !== user.companyId)) return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  if (!canEditTask(user, existing)) {
    return Response.json({ error: await loc("You cannot edit this task.") }, { status: 403 });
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

  if (body?.status && !TASK_STATUSES.includes(body.status)) {
    return Response.json({ error: await loc("Choose a valid status.") }, { status: 400 });
  }
  if (body?.priority && !TASK_PRIORITIES.includes(body.priority)) {
    return Response.json({ error: await loc("Choose a valid priority.") }, { status: 400 });
  }

  if (
    body &&
    "assigneeId" in body &&
    body.assigneeId &&
    body.assigneeId !== user.id &&
    body.assigneeId !== existing.assigneeId &&
    !canAssignTasks(user)
  ) {
    return Response.json({ error: await loc("You can assign tasks to yourself.") }, { status: 403 });
  }
  if (body && "assigneeId" in body && body.assigneeId && body.assigneeId !== existing.assigneeId) {
    const assignee = await getUserById(body.assigneeId);
    if (!assignee || assignee.status === "disabled") {
      return Response.json({ error: await loc("That person cannot take new work right now.") }, { status: 400 });
    }
  }

  const updated = await updateTaskRecord(id, {
    ...(body?.title ? { title: body.title.trim() } : {}),
    ...(typeof body?.description === "string" ? { description: body.description } : {}),
    ...(body?.status ? { status: body.status } : {}),
    ...(body?.priority ? { priority: body.priority } : {}),
    ...(body && "assigneeId" in body ? { assigneeId: body.assigneeId ?? null } : {}),
    ...(body && "dueDate" in body ? { dueDate: body.dueDate ?? null } : {}),
    ...(body?.tags ? { tags: body.tags } : {}),
    ...(typeof body?.order === "number" ? { order: body.order } : {}),
  });

  if (updated && body && "assigneeId" in body && updated.assigneeId !== existing.assigneeId) {
    notifyTaskAssignedPush(updated, user.id);
  }

  return Response.json({ task: updated });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const existing = await getTaskById(id);
  if (!existing || (user.companyId && existing.companyId && existing.companyId !== user.companyId)) return Response.json({ error: await loc("Task not found.") }, { status: 404 });
  if (!canManageAllTasks(user) && existing.creatorId !== user.id) {
    return Response.json({ error: await loc("You cannot delete this task.") }, { status: 403 });
  }

  await deleteTaskRecord(id);
  return Response.json({ ok: true });
}
