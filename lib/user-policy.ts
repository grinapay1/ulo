import "server-only";

import { resolvePermissions, type Permission } from "@/lib/permissions";
import type { Role, UserRecord, UserStatus } from "@/lib/types";

export function holdsStaffAccess(user: Pick<UserRecord, "status" | "role" | "permissions">) {
  return user.status !== "disabled" && resolvePermissions(user.role, user.permissions).includes("manage_users");
}

export function remainingStaffManagers(
  users: Array<Pick<UserRecord, "id" | "status" | "role" | "permissions">>,
  exceptId?: string,
) {
  return users.filter((user) => user.id !== exceptId && holdsStaffAccess(user));
}

export function remainingActiveAdmins(
  users: Array<Pick<UserRecord, "id" | "status" | "role">>,
  exceptId?: string,
) {
  return users.filter((user) => user.id !== exceptId && user.role === "admin" && user.status !== "disabled");
}

export function validateUserMutation(input: {
  actorId: string;
  target: Pick<UserRecord, "id" | "role" | "status" | "permissions">;
  users: Array<Pick<UserRecord, "id" | "role" | "status" | "permissions">>;
  nextRole: Role;
  nextStatus: UserStatus;
  nextPermissions: Permission[];
}): { ok: true } | { ok: false; error: string } {
  const { actorId, target, users, nextRole, nextStatus, nextPermissions } = input;

  if (target.id === actorId && nextStatus === "disabled") {
    return { ok: false, error: "You cannot disable your own account." };
  }

  if (target.role === "admin" && nextRole !== "admin") {
    if (remainingActiveAdmins(users, target.id).length === 0) {
      return { ok: false, error: "Keep at least one active admin." };
    }
  }

  if (target.role === "admin" && nextStatus === "disabled" && nextRole === "admin") {
    if (remainingActiveAdmins(users, target.id).length === 0) {
      return { ok: false, error: "Keep at least one active admin." };
    }
  }

  const keepsStaffAccess = nextStatus !== "disabled" && nextPermissions.includes("manage_users");
  if (holdsStaffAccess(target) && !keepsStaffAccess && remainingStaffManagers(users, target.id).length === 0) {
    return { ok: false, error: "Keep at least one active person who can manage staff." };
  }

  return { ok: true };
}
