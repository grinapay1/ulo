import type { Permission } from "@/lib/permissions";

export type Role = "admin" | "manager" | "staff";
export type { Permission };
export type UserStatus = "active" | "invited" | "disabled";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  title: string;
  department: string;
  phone: string;
  status: UserStatus;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
};

export type PublicUser = Omit<UserRecord, "passwordHash">;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  department: string;
  status: UserStatus;
  permissions: Permission[];
};

export type TaskRecord = {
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
  createdAt: string;
  updatedAt: string;
};

export type TaskComment = {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type Database = {
  users: UserRecord[];
  tasks: TaskRecord[];
  comments: TaskComment[];
};

export const TASK_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "review", label: "In review" },
  { id: "done", label: "Done" },
];

export const DEPARTMENTS = [
  "Leadership",
  "Operations",
  "People",
  "Finance",
  "Product",
  "Field",
] as const;
