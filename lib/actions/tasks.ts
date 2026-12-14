"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canAssignTasks, canEditTask, canManageAllTasks } from "@/lib/authz";
import { requireSessionUser } from "@/lib/session";
import { createId, readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { TaskPriority, TaskStatus } from "@/lib/types";

export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

const taskSchema = z.object({
  title: z.string().trim().min(2, "Enter a task title."),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(["todo", "in_progress", "review", "done"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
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
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the task details." };
  }

  if (!canAssignTasks(session) && parsed.data.assigneeId && parsed.data.assigneeId !== session.id) {
    return { ok: false, error: "You can assign tasks to yourself." };
  }

  const stamp = timestamp();
  const id = createId("task");

  await updateDatabase((store) => {
    const column = store.tasks.filter((task) => task.status === parsed.data.status);
    store.tasks.push({
      id,
      title: parsed.data.title,
      description: parsed.data.description ?? "",
      status: parsed.data.status,
      priority: parsed.data.priority,
      assigneeId: parsed.data.assigneeId ?? null,
      creatorId: session.id,
      dueDate: parsed.data.dueDate || null,
      tags: parsed.data.tags ?? [],
      order: column.length,
      createdAt: stamp,
      updatedAt: stamp,
    });
  });

  revalidateTasks();
  return { ok: true, message: "Task created.", id };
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
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the task details." };
  }

  const db = await readDatabase();
  const existing = db.tasks.find((task) => task.id === input.id);
  if (!existing) return { ok: false, error: "That task was not found." };
  if (!canEditTask(session, existing)) {
    return { ok: false, error: "You can edit tasks you own or that are assigned to you." };
  }
  if (
    !canAssignTasks(session) &&
    parsed.data.assigneeId &&
    parsed.data.assigneeId !== session.id &&
    parsed.data.assigneeId !== existing.assigneeId
  ) {
    return { ok: false, error: "You can assign tasks to yourself." };
  }

  await updateDatabase((store) => {
    const target = store.tasks.find((task) => task.id === input.id);
    if (!target) return;
    target.title = parsed.data.title;
    target.description = parsed.data.description ?? "";
    target.status = parsed.data.status;
    target.priority = parsed.data.priority;
    target.assigneeId = parsed.data.assigneeId ?? null;
    target.dueDate = parsed.data.dueDate || null;
    target.tags = parsed.data.tags ?? target.tags;
    target.updatedAt = timestamp();
  });

  revalidateTasks();
  return { ok: true, message: "Task updated." };
}

export async function moveTaskAction(
  id: string,
  status: TaskStatus,
  orderedIds: string[],
): Promise<ActionResult> {
  const session = await requireSessionUser();
  const db = await readDatabase();
  const existing = db.tasks.find((task) => task.id === id);
  if (!existing) return { ok: false, error: "That task was not found." };
  if (!canEditTask(session, existing)) {
    return { ok: false, error: "You can move tasks you own or that are assigned to you." };
  }

  await updateDatabase((store) => {
    const target = store.tasks.find((task) => task.id === id);
    if (!target) return;
    target.status = status;
    target.updatedAt = timestamp();
    orderedIds.forEach((taskId, index) => {
      const task = store.tasks.find((item) => item.id === taskId);
      if (task) {
        task.status = status;
        task.order = index;
        task.updatedAt = timestamp();
      }
    });
  });

  revalidateTasks();
  return { ok: true };
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  const db = await readDatabase();
  const existing = db.tasks.find((task) => task.id === id);
  if (!existing) return { ok: false, error: "That task was not found." };
  if (!canManageAllTasks(session) && existing.creatorId !== session.id) {
    return { ok: false, error: "Only the creator or someone who manages tasks can delete this task." };
  }

  await updateDatabase((store) => {
    store.tasks = store.tasks.filter((task) => task.id !== id);
    store.comments = store.comments.filter((comment) => comment.taskId !== id);
  });

  revalidateTasks();
  return { ok: true, message: "Task deleted." };
}

export async function addTaskCommentAction(taskId: string, body: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  const text = body.trim();
  if (text.length < 1) return { ok: false, error: "Write a comment first." };

  const db = await readDatabase();
  const task = db.tasks.find((item) => item.id === taskId);
  if (!task) return { ok: false, error: "That task was not found." };

  await updateDatabase((store) => {
    store.comments.push({
      id: createId("comment"),
      taskId,
      authorId: session.id,
      body: text,
      createdAt: timestamp(),
    });
  });

  revalidateTasks();
  return { ok: true, message: "Comment added." };
}
