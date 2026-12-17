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
  passwordChangedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PublicUser = Omit<UserRecord, "passwordHash">;

export const TASK_STATUSES = ["todo", "in_progress", "review", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export const USER_ROLES = ["admin", "manager", "staff"] as const;
export const USER_STATUSES = ["active", "invited", "disabled"] as const;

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

export type ChatChannelKind = "public" | "room" | "dm";

export type ChatChannelRecord = {
  id: string;
  name: string;
  slug: string;
  description: string;
  kind: ChatChannelKind;
  displayName: string;
  memberIds: string[];
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatMessageRecord = {
  id: string;
  channelId: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type AnnouncementRecord = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  authorId: string;
  createdAt: string;
  updatedAt: string;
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
