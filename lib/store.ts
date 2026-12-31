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
export const DEFAULT_COMPANY_ID = "company-grina";
export const DEFAULT_COMPANY = { id: DEFAULT_COMPANY_ID, name: "Grina", slug: "grina" } as const;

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
  companyId: string | null;
  lastSeenAt: Date | null;
  lastLoginAt: Date | null;
  inviteTokenHash: string | null;
  inviteTokenExpiresAt: Date | null;
  inviteTokenUsedAt: Date | null;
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
  companyId: string | null;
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
    companyId: user.companyId ?? null,
    lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    inviteTokenHash: user.inviteTokenHash ?? null,
    inviteTokenExpiresAt: user.inviteTokenExpiresAt?.toISOString() ?? null,
    inviteTokenUsedAt: user.inviteTokenUsedAt?.toISOString() ?? null,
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
    companyId: task.companyId ?? null,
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
      companyId: DEFAULT_COMPANY_ID,
      lastSeenAt: null,
      lastLoginAt: null,
      inviteTokenHash: null,
      inviteTokenExpiresAt: null,
      inviteTokenUsedAt: null,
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
      companyId: DEFAULT_COMPANY_ID,
      lastSeenAt: null,
      lastLoginAt: null,
      inviteTokenHash: null,
      inviteTokenExpiresAt: null,
      inviteTokenUsedAt: null,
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
      companyId: DEFAULT_COMPANY_ID,
      lastSeenAt: null,
      lastLoginAt: null,
      inviteTokenHash: null,
      inviteTokenExpiresAt: null,
      inviteTokenUsedAt: null,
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
      companyId: DEFAULT_COMPANY_ID,
      lastSeenAt: null,
      lastLoginAt: null,
      inviteTokenHash: null,
      inviteTokenExpiresAt: null,
      inviteTokenUsedAt: null,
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
      companyId: DEFAULT_COMPANY_ID,
      lastSeenAt: null,
      lastLoginAt: null,
      inviteTokenHash: null,
      inviteTokenExpiresAt: null,
      inviteTokenUsedAt: null,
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
      companyId: DEFAULT_COMPANY_ID,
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
      companyId: DEFAULT_COMPANY_ID,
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
      companyId: DEFAULT_COMPANY_ID,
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
      companyId: DEFAULT_COMPANY_ID,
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
      companyId: DEFAULT_COMPANY_ID,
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
      companyId: DEFAULT_COMPANY_ID,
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
          companyId: user.companyId ?? DEFAULT_COMPANY_ID,
          lastSeenAt: user.lastSeenAt ?? null,
          lastLoginAt: user.lastLoginAt ?? null,
          inviteTokenHash: user.inviteTokenHash ?? null,
          inviteTokenExpiresAt: user.inviteTokenExpiresAt ?? null,
          inviteTokenUsedAt: user.inviteTokenUsedAt ?? null,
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
    await ensureDefaultCompany(prisma);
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
              companyId: user.companyId ?? DEFAULT_COMPANY_ID,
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
              companyId: (task as TaskRecord).companyId ?? DEFAULT_COMPANY_ID,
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

export async function getCompanyName(companyId: string | null): Promise<string> {
  if (!companyId) return DEFAULT_COMPANY.name;
  const company = await getPrisma().company.findUnique({ where: { id: companyId } });
  return company?.name ?? DEFAULT_COMPANY.name;
}

export async function getUserByInviteTokenHash(hash: string): Promise<UserRecord | null> {
  await ensureSeeded();
  const user = await getPrisma().user.findFirst({ where: { inviteTokenHash: hash } });
  return user ? mapUser(user) : null;
}

export async function listUsers(companyId?: string | null): Promise<UserRecord[]> {
  await ensureSeeded();
  const users = await getPrisma().user.findMany({
    ...(companyId ? { where: { companyId } } : {}),
    orderBy: { name: "asc" },
  });
  return users.map(mapUser);
}

export async function listPublicUsers(companyId?: string | null): Promise<PublicUser[]> {
  return publicUsers(await listUsers(companyId));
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
  companyId?: string | null;
  inviteTokenHash?: string | null;
  inviteTokenExpiresAt?: Date | null;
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
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
      permissions: input.permissions,
      inviteTokenHash: input.inviteTokenHash ?? null,
      inviteTokenExpiresAt: input.inviteTokenExpiresAt ?? null,
      inviteTokenUsedAt: null,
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
    companyId: string | null;
    lastSeenAt: Date | null;
    lastLoginAt: Date | null;
    inviteTokenHash: string | null;
    inviteTokenExpiresAt: Date | null;
    inviteTokenUsedAt: Date | null;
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

export async function listTasks(companyId?: string | null): Promise<TaskRecord[]> {
  await ensureSeeded();
  const tasks = await getPrisma().task.findMany({
    ...(companyId ? { where: { companyId } } : {}),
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
  companyId?: string | null;
  dueDate: string | null;
  tags: string[];
}): Promise<TaskRecord> {
  await ensureSeeded();
  const prisma = getPrisma();
  const stamp = new Date();
  const columnCount = await prisma.task.count({ where: { status: input.status, companyId: input.companyId ?? DEFAULT_COMPANY_ID } });
  const created = await prisma.task.create({
    data: {
      id: createId("task"),
      title: input.title,
      description: input.description,
      status: input.status,
      priority: input.priority,
      assigneeId: input.assigneeId,
      creatorId: input.creatorId,
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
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

export async function listComments(companyId?: string | null): Promise<TaskComment[]> {
  await ensureSeeded();
  const comments = await getPrisma().taskComment.findMany({
    ...(companyId ? { where: { task: { companyId } } } : {}),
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

// --- Company / presence / login history helpers ---

type PrismaLike = ReturnType<typeof getPrisma>;

export async function ensureDefaultCompany(prisma: PrismaLike) {
  const stamp = new Date();
  await prisma.company.upsert({
    where: { id: DEFAULT_COMPANY_ID },
    create: { id: DEFAULT_COMPANY.id, name: DEFAULT_COMPANY.name, slug: DEFAULT_COMPANY.slug, createdAt: stamp, updatedAt: stamp },
    update: {},
  });
  // Backfill rows created before company scoping existed.
  await prisma.user.updateMany({ where: { companyId: null }, data: { companyId: DEFAULT_COMPANY_ID } });
  await prisma.task.updateMany({ where: { companyId: null }, data: { companyId: DEFAULT_COMPANY_ID } });
  await prisma.announcement.updateMany({ where: { companyId: null }, data: { companyId: DEFAULT_COMPANY_ID } });
  await prisma.chatChannel.updateMany({ where: { companyId: null }, data: { companyId: DEFAULT_COMPANY_ID } });
}

export async function recordLogin(userId: string, companyId: string | null) {
  await ensureSeeded();
  const stamp = new Date();
  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.loginEvent.create({ data: { id: createId("login"), userId, companyId: companyId ?? DEFAULT_COMPANY_ID, createdAt: stamp } }),
    prisma.user.update({ where: { id: userId }, data: { lastLoginAt: stamp, lastSeenAt: stamp } }),
  ]);
}

/** Update lastSeenAt at most once a minute; called on authenticated activity. */
export async function touchPresence(userId: string, lastSeenAt: string | null) {
  const stale = !lastSeenAt || Date.now() - new Date(lastSeenAt).getTime() > 60_000;
  if (!stale) return;
  try {
    await getPrisma().user.update({ where: { id: userId }, data: { lastSeenAt: new Date() } });
  } catch {
    // Presence is best-effort; never break a page for it.
  }
}

export function isOnline(lastSeenAt: string | null | undefined): boolean {
  if (!lastSeenAt) return false;
  return Date.now() - new Date(lastSeenAt).getTime() < 5 * 60_000;
}
