import "server-only";

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { hashPassword } from "@/lib/password";
import { defaultPermissions, resolvePermissions, type Permission } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import type {
  PublicUser,
  Role,
  TaskComment,
  TaskPriority,
  TaskRecord,
  TaskStatus,
  UserRecord,
  UserStatus,
} from "@/lib/types";
import { toPublicUser } from "@/lib/utils";

const DATA_FILE = path.join(process.cwd(), "data", "ulo.json");
const SEED_LOCK_KEY = 872314;

type DbUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  title: string;
  department: string;
  phone: string;
  status: UserStatus;
  permissions: string[];
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type DbTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  creatorId: string;
  dueDate: string | null;
  tags: string[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
};

type DbComment = {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: Date;
};

function now() {
  return new Date().toISOString();
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function toDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function createId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}

export function timestamp() {
  return now();
}

export function mapUser(user: DbUser): UserRecord {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role,
    title: user.title,
    department: user.department,
    phone: user.phone,
    status: user.status,
    permissions: resolvePermissions(user.role, user.permissions),
    passwordChangedAt: user.passwordChangedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function mapTask(task: DbTask): TaskRecord {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId,
    creatorId: task.creatorId,
    dueDate: task.dueDate,
    tags: task.tags,
    order: task.order,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function mapComment(comment: DbComment): TaskComment {
  return {
    id: comment.id,
    taskId: comment.taskId,
    authorId: comment.authorId,
    body: comment.body,
    createdAt: comment.createdAt.toISOString(),
  };
}

export function publicUsers(users: UserRecord[]): PublicUser[] {
  return users.map((user) => toPublicUser(user) as PublicUser);
}

async function seedPayload() {
  const createdAt = now();
  const adminHash = await hashPassword("HomeAdmin123!");
  const managerHash = await hashPassword("HomeManager123!");
  const staffHash = await hashPassword("HomeStaff123!");

  const users: UserRecord[] = [
    {
      id: "user-admin",
      name: "Adaeze Okonkwo",
      email: "admin@grina.org",
      passwordHash: adminHash,
      role: "admin",
      title: "Head of Operations",
      department: "Leadership",
      phone: "+234 800 000 1001",
      status: "active",
      permissions: defaultPermissions("admin"),
      passwordChangedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "user-manager",
      name: "Ifeanyi Nwosu",
      email: "manager@grina.org",
      passwordHash: managerHash,
      role: "manager",
      title: "People Manager",
      department: "People",
      phone: "+234 800 000 1002",
      status: "active",
      permissions: defaultPermissions("manager"),
      passwordChangedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "user-amaka",
      name: "Amaka Eze",
      email: "amaka@grina.org",
      passwordHash: staffHash,
      role: "staff",
      title: "Operations Associate",
      department: "Operations",
      phone: "+234 800 000 1003",
      status: "active",
      permissions: defaultPermissions("staff"),
      passwordChangedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "user-chidi",
      name: "Chidi Balogun",
      email: "chidi@grina.org",
      passwordHash: staffHash,
      role: "staff",
      title: "Field Coordinator",
      department: "Field",
      phone: "+234 800 000 1004",
      status: "active",
      permissions: defaultPermissions("staff"),
      passwordChangedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "user-nneka",
      name: "Nneka Adeyemi",
      email: "nneka@grina.org",
      passwordHash: staffHash,
      role: "staff",
      title: "Finance Analyst",
      department: "Finance",
      phone: "+234 800 000 1005",
      status: "invited",
      permissions: defaultPermissions("staff"),
      passwordChangedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
  ];

  const tasks: TaskRecord[] = [
    {
      id: "task-1",
      title: "Prepare weekly staff briefing",
      description: "Collect updates from each team and draft the Monday briefing.",
      status: "todo",
      priority: "high",
      assigneeId: "user-amaka",
      creatorId: "user-manager",
      dueDate: daysFromNow(2),
      tags: ["operations", "weekly"],
      order: 0,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "task-2",
      title: "Onboard invited finance analyst",
      description: "Share access, workspace notes, and the first-week checklist.",
      status: "todo",
      priority: "medium",
      assigneeId: "user-manager",
      creatorId: "user-admin",
      dueDate: daysFromNow(5),
      tags: ["people"],
      order: 1,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "task-3",
      title: "Reconcile field expense claims",
      description: "Match receipts to claims submitted last week and flag gaps.",
      status: "in_progress",
      priority: "urgent",
      assigneeId: "user-chidi",
      creatorId: "user-admin",
      dueDate: daysFromNow(1),
      tags: ["finance", "field"],
      order: 0,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "task-4",
      title: "Refresh staff directory contacts",
      description: "Confirm phone numbers and titles before the quarter review.",
      status: "in_progress",
      priority: "low",
      assigneeId: "user-amaka",
      creatorId: "user-manager",
      dueDate: daysFromNow(7),
      tags: ["people"],
      order: 1,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "task-5",
      title: "Review Q4 operations plan",
      description: "Check milestones, owners, and risks before leadership sign-off.",
      status: "review",
      priority: "high",
      assigneeId: "user-admin",
      creatorId: "user-manager",
      dueDate: daysFromNow(3),
      tags: ["operations"],
      order: 0,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: "task-6",
      title: "Publish office holiday calendar",
      description: "Share the approved holiday dates with every department.",
      status: "done",
      priority: "medium",
      assigneeId: "user-manager",
      creatorId: "user-admin",
      dueDate: daysFromNow(-2),
      tags: ["people"],
      order: 0,
      createdAt,
      updatedAt: createdAt,
    },
  ];

  const comments: TaskComment[] = [
    {
      id: "comment-1",
      taskId: "task-3",
      authorId: "user-admin",
      body: "Please include the Lagos field receipts in this pass.",
      createdAt,
    },
  ];

  return { users, tasks, comments };
}

async function initialSeed() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as {
      users?: UserRecord[];
      tasks?: TaskRecord[];
      comments?: TaskComment[];
    };
    if (Array.isArray(parsed.users) && parsed.users.length > 0) {
      return {
        users: parsed.users.map((user) => ({
          ...user,
          permissions: resolvePermissions(user.role, user.permissions),
          passwordChangedAt: user.passwordChangedAt ?? null,
        })),
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      };
    }
  } catch {
    // Fall through to the built-in demo seed.
  }
  return seedPayload();
}

let seeding: Promise<void> | null = null;

export async function ensureSeeded() {
  if (seeding) return seeding;

  seeding = (async () => {
    const prisma = getPrisma();
    const count = await prisma.user.count();
    if (count > 0) return;

    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SEED_LOCK_KEY})`;
        const lockedCount = await tx.user.count();
        if (lockedCount > 0) return;

        const seed = await initialSeed();
        if (seed.users.length > 0) {
          await tx.user.createMany({
            data: seed.users.map((user) => ({
              id: user.id,
              name: user.name,
              email: user.email.toLowerCase(),
              passwordHash: user.passwordHash,
              role: user.role,
              title: user.title,
              department: user.department,
              phone: user.phone ?? "",
              status: user.status,
              permissions: resolvePermissions(user.role, user.permissions),
              passwordChangedAt: user.passwordChangedAt ? toDate(user.passwordChangedAt) : null,
              createdAt: toDate(user.createdAt),
              updatedAt: toDate(user.updatedAt),
            })),
          });
        }
        if (seed.tasks.length > 0) {
          await tx.task.createMany({
            data: seed.tasks.map((task) => ({
              id: task.id,
              title: task.title,
              description: task.description,
              status: task.status,
              priority: task.priority,
              assigneeId: task.assigneeId,
              creatorId: task.creatorId,
              dueDate: task.dueDate,
              tags: task.tags ?? [],
              order: task.order,
              createdAt: toDate(task.createdAt),
              updatedAt: toDate(task.updatedAt),
            })),
          });
        }
        if (seed.comments.length > 0) {
          await tx.taskComment.createMany({
            data: seed.comments.map((comment) => ({
              id: comment.id,
              taskId: comment.taskId,
              authorId: comment.authorId,
              body: comment.body,
              createdAt: toDate(comment.createdAt),
            })),
          });
        }
      },
      { timeout: 20_000, maxWait: 10_000 },
    );
  })().finally(() => {
    seeding = null;
  });

  return seeding;
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  await ensureSeeded();
  const user = await getPrisma().user.findUnique({ where: { id } });
  return user ? mapUser(user) : null;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  await ensureSeeded();
  const user = await getPrisma().user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });
  return user ? mapUser(user) : null;
}

export async function listUsers(): Promise<UserRecord[]> {
  await ensureSeeded();
  const users = await getPrisma().user.findMany({
    orderBy: { name: "asc" },
  });
  return users.map(mapUser);
}

export async function listPublicUsers(): Promise<PublicUser[]> {
  return publicUsers(await listUsers());
}

export async function createUserRecord(input: {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  title: string;
  department: string;
  phone?: string;
  status?: UserStatus;
  permissions: Permission[];
}): Promise<UserRecord> {
  await ensureSeeded();
  const stamp = new Date();
  const created = await getPrisma().user.create({
    data: {
      id: createId("user"),
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      title: input.title,
      department: input.department,
      phone: input.phone ?? "",
      status: input.status ?? "invited",
      permissions: input.permissions,
      passwordChangedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    },
  });
  return mapUser(created);
}

export async function updateUserRecord(
  id: string,
  data: Partial<{
    name: string;
    email: string;
    passwordHash: string;
    role: Role;
    title: string;
    department: string;
    phone: string;
    status: UserStatus;
    permissions: Permission[];
    passwordChangedAt: Date | null;
  }>,
): Promise<UserRecord | null> {
  await ensureSeeded();
  try {
    const updated = await getPrisma().user.update({
      where: { id },
      data: {
        ...data,
        ...(data.email ? { email: data.email.toLowerCase() } : {}),
        updatedAt: new Date(),
      },
    });
    return mapUser(updated);
  } catch {
    return null;
  }
}

export async function getTaskById(id: string): Promise<TaskRecord | null> {
  await ensureSeeded();
  const task = await getPrisma().task.findUnique({ where: { id } });
  return task ? mapTask(task) : null;
}

export async function listTasks(): Promise<TaskRecord[]> {
  await ensureSeeded();
  const tasks = await getPrisma().task.findMany({
    orderBy: [{ status: "asc" }, { order: "asc" }, { createdAt: "asc" }],
  });
  return tasks.map(mapTask);
}

export async function createTaskRecord(input: {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  creatorId: string;
  dueDate: string | null;
  tags: string[];
}): Promise<TaskRecord> {
  await ensureSeeded();
  const prisma = getPrisma();
  const stamp = new Date();
  const columnCount = await prisma.task.count({ where: { status: input.status } });
  const created = await prisma.task.create({
    data: {
      id: createId("task"),
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      assigneeId: input.assigneeId,
      creatorId: input.creatorId,
      dueDate: input.dueDate,
      tags: input.tags,
      order: columnCount,
      createdAt: stamp,
      updatedAt: stamp,
    },
  });
  return mapTask(created);
}

export async function updateTaskRecord(
  id: string,
  data: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string | null;
    dueDate: string | null;
    tags: string[];
    order: number;
  }>,
): Promise<TaskRecord | null> {
  await ensureSeeded();
  try {
    const updated = await getPrisma().task.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });
    return mapTask(updated);
  } catch {
    return null;
  }
}

export async function deleteTaskRecord(id: string): Promise<boolean> {
  await ensureSeeded();
  try {
    await getPrisma().task.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function moveTaskInColumn(
  movedId: string,
  status: TaskStatus,
  orderedIds: string[],
): Promise<TaskRecord | null> {
  await ensureSeeded();
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const moved = await tx.task.findUnique({ where: { id: movedId } });
    if (!moved) return null;

    const stamp = new Date();
    const destination = await tx.task.findMany({
      where: { status },
      select: { id: true },
    });
    const allowed = new Set(destination.map((task) => task.id));
    allowed.add(movedId);

    const movedIndex = orderedIds.indexOf(movedId);
    await tx.task.update({
      where: { id: movedId },
      data: {
        status,
        order: movedIndex >= 0 ? movedIndex : destination.length,
        updatedAt: stamp,
      },
    });

    for (let index = 0; index < orderedIds.length; index += 1) {
      const taskId = orderedIds[index];
      if (!taskId || taskId === movedId || !allowed.has(taskId)) continue;
      await tx.task.update({
        where: { id: taskId },
        data: { order: index, updatedAt: stamp },
      });
    }

    const updated = await tx.task.findUnique({ where: { id: movedId } });
    return updated ? mapTask(updated) : null;
  });
}

export async function listComments(): Promise<TaskComment[]> {
  await ensureSeeded();
  const comments = await getPrisma().taskComment.findMany({
    orderBy: { createdAt: "asc" },
  });
  return comments.map(mapComment);
}

export async function listCommentsForTask(taskId: string): Promise<TaskComment[]> {
  await ensureSeeded();
  const comments = await getPrisma().taskComment.findMany({
    where: { taskId },
    orderBy: { createdAt: "asc" },
  });
  return comments.map(mapComment);
}

export async function createCommentRecord(input: {
  taskId: string;
  authorId: string;
  body: string;
}): Promise<TaskComment> {
  await ensureSeeded();
  const created = await getPrisma().taskComment.create({
    data: {
      id: createId("comment"),
      taskId: input.taskId,
      authorId: input.authorId,
      body: input.body,
      createdAt: new Date(),
    },
  });
  return mapComment(created);
}
