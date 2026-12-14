import "server-only";

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { hashPassword } from "@/lib/password";
import { defaultPermissions, resolvePermissions } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";
import type {
  Database,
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
import type { Prisma } from "@/generated/prisma/client";

const DATA_FILE = path.join(process.cwd(), "data", "ulo.json");
const LOCK_KEY = 872314;

function now() {
  return new Date().toISOString();
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function toDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

async function seedDatabase(): Promise<Database> {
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

async function initialDatabase(): Promise<Database> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Database;
    if (Array.isArray(parsed.users) && parsed.users.length > 0) {
      return {
        users: parsed.users.map((user) => ({
          ...user,
          permissions: resolvePermissions(user.role, user.permissions),
        })),
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      };
    }
  } catch {
    // Seed demo staff when no previous file store is available.
  }
  return seedDatabase();
}

function mapUsers(
  users: {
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
    createdAt: Date;
    updatedAt: Date;
  }[],
): UserRecord[] {
  return users.map((user) => ({
    ...user,
    permissions: resolvePermissions(user.role, user.permissions),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }));
}

function mapTasks(
  tasks: {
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
  }[],
): TaskRecord[] {
  return tasks.map((task) => ({
    ...task,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  }));
}

function mapComments(
  comments: {
    id: string;
    taskId: string;
    authorId: string;
    body: string;
    createdAt: Date;
  }[],
): TaskComment[] {
  return comments.map((comment) => ({
    ...comment,
    createdAt: comment.createdAt.toISOString(),
  }));
}

async function loadDatabase(tx: Prisma.TransactionClient): Promise<Database> {
  const [users, tasks, comments] = await Promise.all([
    tx.user.findMany(),
    tx.task.findMany(),
    tx.taskComment.findMany(),
  ]);
  return {
    users: mapUsers(users),
    tasks: mapTasks(tasks),
    comments: mapComments(comments),
  };
}

async function persistDatabase(tx: Prisma.TransactionClient, db: Database) {
  await tx.taskComment.deleteMany();
  await tx.task.deleteMany();
  await tx.user.deleteMany();

  if (db.users.length > 0) {
    await tx.user.createMany({
      data: db.users.map((user) => ({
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
        createdAt: toDate(user.createdAt),
        updatedAt: toDate(user.updatedAt),
      })),
    });
  }

  if (db.tasks.length > 0) {
    await tx.task.createMany({
      data: db.tasks.map((task) => ({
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

  if (db.comments.length > 0) {
    await tx.taskComment.createMany({
      data: db.comments.map((comment) => ({
        id: comment.id,
        taskId: comment.taskId,
        authorId: comment.authorId,
        body: comment.body,
        createdAt: toDate(comment.createdAt),
      })),
    });
  }
}

async function withDatabase<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return getPrisma().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_KEY})`;
      return work(tx);
    },
    { timeout: 20_000, maxWait: 10_000 },
  );
}

async function ensureSeeded(tx: Prisma.TransactionClient) {
  const count = await tx.user.count();
  if (count > 0) return;
  const seeded = await initialDatabase();
  await persistDatabase(tx, seeded);
}

export async function readDatabase(): Promise<Database> {
  return withDatabase(async (tx) => {
    await ensureSeeded(tx);
    return loadDatabase(tx);
  });
}

export async function updateDatabase<T>(
  mutator: (db: Database) => T | Promise<T>,
): Promise<T> {
  return withDatabase(async (tx) => {
    await ensureSeeded(tx);
    const db = await loadDatabase(tx);
    const result = await mutator(db);
    await persistDatabase(tx, db);
    return result;
  });
}

export function publicUsers(users: UserRecord[]): PublicUser[] {
  return users.map((user) => toPublicUser(user) as PublicUser);
}

export function createId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}

export function timestamp() {
  return now();
}
