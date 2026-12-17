import type { Role } from "@/lib/types";

export const PERMISSION_IDS = [
  "manage_users",
  "manage_tasks",
  "assign_tasks",
  "manage_announcements",
] as const;

export type Permission = (typeof PERMISSION_IDS)[number];

export const PERMISSIONS: { id: Permission; label: string; description: string }[] = [
  {
    id: "manage_users",
    label: "Manage staff",
    description: "Add people, set roles, and assign permissions.",
  },
  {
    id: "manage_tasks",
    label: "Manage all tasks",
    description: "Edit, move, and delete any task.",
  },
  {
    id: "assign_tasks",
    label: "Assign tasks",
    description: "Assign work to other staff.",
  },
  {
    id: "manage_announcements",
    label: "Manage announcements",
    description: "Post, edit, pin, and remove company announcements.",
  },
];

export function defaultPermissions(role: Role): Permission[] {
  if (role === "admin") {
    return ["manage_users", "manage_tasks", "assign_tasks", "manage_announcements"];
  }
  if (role === "manager") return ["manage_tasks", "assign_tasks"];
  return [];
}

export function normalizePermissions(values: unknown): Permission[] {
  if (!Array.isArray(values)) return [];
  return PERMISSION_IDS.filter((id) => values.includes(id));
}

export function resolvePermissions(role: Role, values?: unknown): Permission[] {
  if (Array.isArray(values)) return normalizePermissions(values);
  return defaultPermissions(role);
}

export function permissionLabel(id: Permission) {
  return PERMISSIONS.find((item) => item.id === id)?.label ?? id;
}

export function hasPermission(
  user: { permissions?: Permission[] | string[] },
  permission: Permission,
) {
  return Boolean(user.permissions?.includes(permission));
}
