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
  inviteTokenHash: string | null;
  inviteTokenExpiresAt: string | null;
  inviteTokenUsedAt: string | null;
  companyId: string | null;
  lastSeenAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CompanyRecord = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
};

export type CheckInMode = "office" | "home";

export type CheckInRecord = {
  id: string;
  userId: string;
  companyId: string | null;
  date: string;
  checkInAt: string;
  checkOutAt: string | null;
  mode: CheckInMode;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type LoginEventRecord = {
  id: string;
  userId: string;
  companyId: string | null;
  createdAt: string;
};

export type TaskAttachmentRecord = {
  id: string;
  taskId: string;
  uploadedById: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
};

export type PublicUser = Omit<UserRecord, "passwordHash" | "inviteTokenHash">;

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
  companyId: string | null;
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
  companyId: string | null;
  attachmentCount?: number;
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
  companyId: string | null;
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
  companyId: string | null;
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

export type LeaveType = "annual" | "sick" | "personal" | "unpaid" | "other";
export type LeaveStatus = "pending" | "approved" | "declined" | "cancelled";

export const LEAVE_TYPES = ["annual", "sick", "personal", "unpaid", "other"] as const;
export const LEAVE_STATUSES = ["pending", "approved", "declined", "cancelled"] as const;

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: "Annual leave",
  sick: "Sick leave",
  personal: "Personal leave",
  unpaid: "Unpaid leave",
  other: "Other",
};

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
};

/** Dates are YYYY-MM-DD calendar keys (no time), exactly as picked. */
export type LeaveRequestRecord = {
  id: string;
  companyId: string | null;
  userId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  decidedById: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WhosInEntry = {
  person: PublicUser;
  checkIn: CheckInRecord | null;
  online: boolean;
  /** True when an approved leave request covers today. */
  onLeave: boolean;
};
