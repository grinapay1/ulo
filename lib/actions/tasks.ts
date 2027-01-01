"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canAssignTasks, canEditTask, canManageAllTasks } from "@/lib/authz";
import { notifyTaskAssignedPush } from "@/lib/push-notify";
import { requireSessionUser } from "@/lib/session";
import {
  createCommentRecord,
  createTaskRecord,
  deleteTaskRecord,
  getTaskById,
  getUserById,
  listCommentsForTask,
  moveTaskInColumn,
  updateTaskRecord,
} from "@/lib/store";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
} from "@/lib/types";

import { loc } from "@/lib/i18n/server";

export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

async function assertAssignableUser(assigneeId: string | null | undefined, companyId?: string | null): Promise<ActionResult | null> {
  if (!assigneeId) return null;
  const assignee = await getUserById(assigneeId);
  if (!assignee || assignee.status === "disabled") {
    return { ok: false, error: await loc("That person cannot take new work right now.") };
  }
  if (companyId && assignee.companyId && assignee.companyId !== companyId) {
    return { ok: false, error: await loc("That person is not in your company.") };
  }
  return null;
}

async function assertSameCompanyTask(sessionCompanyId: string | null, taskId: string) {
  const task = await getTaskById(taskId);
  if (!task) return null;
  if (sessionCompanyId && task.companyId && task.companyId !== sessionCompanyId) return null;
  return task;
}

const taskSchema = z.object({
  title: z.string().trim().min(2, "Enter a task title."),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

function revalidateTasks() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createTaskAction(input: {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
  dueDate?: string | null;
  tags?: string[];
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  const parsed = taskSchema.safeParse({
    title: input.title,
    description: input.description ?? "",
    status: input.status ?? "todo",
    priority: input.priority ?? "medium",
    assigneeId: input.assigneeId ?? session.id,
    dueDate: input.dueDate ?? null,
    tags: input.tags ?? [],
  });
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the task details.") };
  }

  if (!canAssignTasks(session) && parsed.data.assigneeId && parsed.data.assigneeId !== session.id) {
    return { ok: false, error: await loc("You can assign tasks to yourself.") };
  }
  const assigneeError = await assertAssignableUser(parsed.data.assigneeId, session.companyId);
  if (assigneeError) return assigneeError;

  const created = await createTaskRecord({
    title: parsed.data.title,
    description: parsed.data.description ?? "",
    status: parsed.data.status,
    priority: parsed.data.priority,
    assigneeId: parsed.data.assigneeId ?? null,
    creatorId: session.id,
    companyId: session.companyId,
    dueDate: parsed.data.dueDate || null,
    tags: parsed.data.tags ?? [],
  });

  notifyTaskAssignedPush(created, session.id);
  revalidateTasks();
  return { ok: true, message: await loc("Task created."), id: created.id };
}

export async function updateTaskAction(input: {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string | null;
  dueDate?: string | null;
  tags?: string[];
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the task details.") };
  }

  const existing = await assertSameCompanyTask(session.companyId, input.id);
  if (!existing) return { ok: false, error: await loc("That task was not found.") };
  if (!canEditTask(session, existing)) {
    return { ok: false, error: await loc("You can edit tasks you own or that are assigned to you.") };
  }
  if (
    !canAssignTasks(session) &&
    parsed.data.assigneeId &&
    parsed.data.assigneeId !== session.id &&
    parsed.data.assigneeId !== existing.assigneeId
  ) {
    return { ok: false, error: await loc("You can assign tasks to yourself.") };
  }
  if (parsed.data.assigneeId !== existing.assigneeId) {
    const assigneeError = await assertAssignableUser(parsed.data.assigneeId, session.companyId);
    if (assigneeError) return assigneeError;
  }

  const updated = await updateTaskRecord(input.id, {
    title: parsed.data.title,
    description: parsed.data.description ?? "",
    status: parsed.data.status,
    priority: parsed.data.priority,
    assigneeId: parsed.data.assigneeId ?? null,
    dueDate: parsed.data.dueDate || null,
    tags: parsed.data.tags ?? existing.tags,
  });

  // Only a genuine (re)assignment notifies — edits by the assignee or to
  // their own tasks stay quiet (the helper also skips self-assignment).
  if (updated && parsed.data.assigneeId !== existing.assigneeId) {
    notifyTaskAssignedPush(updated, session.id);
  }

  revalidateTasks();
  return { ok: true, message: await loc("Task updated.") };
}

export async function moveTaskAction(
  id: string,
  status: TaskStatus,
  orderedIds: string[],
): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!TASK_STATUSES.includes(status)) {
    return { ok: false, error: await loc("Choose a valid status.") };
  }

  const existing = await assertSameCompanyTask(session.companyId, id);
  if (!existing) return { ok: false, error: await loc("That task was not found.") };
  if (!canEditTask(session, existing)) {
    return { ok: false, error: await loc("You can move tasks you own or that are assigned to you.") };
  }

  const uniqueIds = [...new Set(orderedIds.filter(Boolean))];
  const related = await Promise.all(uniqueIds.map((taskId) => getTaskById(taskId)));
  const editableIds = new Set(
    related
      .filter((task): task is TaskRecord => task !== null && canEditTask(session, task))
      .map((task) => task.id),
  );
  editableIds.add(id);

  const moved = await moveTaskInColumn(
    id,
    status,
    orderedIds.filter((taskId) => editableIds.has(taskId)),
  );
  if (!moved) return { ok: false, error: await loc("That task was not found.") };

  revalidateTasks();
  return { ok: true };
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  const existing = await assertSameCompanyTask(session.companyId, id);
  if (!existing) return { ok: false, error: await loc("That task was not found.") };
  if (!canManageAllTasks(session) && existing.creatorId !== session.id) {
    return { ok: false, error: await loc("Only the creator or someone who manages tasks can delete this task.") };
  }

  await deleteTaskRecord(id);
  revalidateTasks();
  return { ok: true, message: await loc("Task deleted.") };
}

export async function addTaskCommentAction(taskId: string, body: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  const text = body.trim();
  if (text.length < 1) return { ok: false, error: await loc("Write a comment first.") };

  const task = await assertSameCompanyTask(session.companyId, taskId);
  if (!task) return { ok: false, error: await loc("That task was not found.") };

  await createCommentRecord({
    taskId,
    authorId: session.id,
    body: text,
  });

  revalidateTasks();
  return { ok: true, message: await loc("Comment added.") };
}

export async function getTaskCommentsAction(taskId: string) {
  return listCommentsForTask(taskId);
}
