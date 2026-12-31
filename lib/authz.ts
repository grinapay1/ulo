import { hasPermission } from "@/lib/permissions";
import type { Role, SessionUser, TaskRecord } from "@/lib/types";

export function canManageUsers(user: SessionUser) {
  return hasPermission(user, "manage_users");
}

export function canManageAllTasks(user: SessionUser) {
  return hasPermission(user, "manage_tasks");
}

export function canAssignTasks(user: SessionUser) {
  return hasPermission(user, "assign_tasks") || canManageAllTasks(user);
}

export function isLeader(user: SessionUser) {
  return user.role === "admin" || user.role === "manager";
}

/** HR history (login events, days present) is leaders-only, enforced on the server. */
export function canViewHr(user: SessionUser) {
  return isLeader(user);
}

export function canManageAnnouncements(user: SessionUser) {
  return hasPermission(user, "manage_announcements");
}

export function canEditTask(user: SessionUser, task: TaskRecord) {
  if (canManageAllTasks(user)) return true;
  return task.assigneeId === user.id || task.creatorId === user.id;
}

export function roleLabel(role: Role) {
  if (role === "admin") return "Admin";
  if (role === "manager") return "Manager";
  return "Staff";
}
