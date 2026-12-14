"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canManageUsers } from "@/lib/authz";
import { hashPassword } from "@/lib/password";
import {
  defaultPermissions,
  normalizePermissions,
  resolvePermissions,
  type Permission,
} from "@/lib/permissions";
import { requireSessionUser } from "@/lib/session";
import { createId, readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { Role, UserRecord, UserStatus } from "@/lib/types";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a full name."),
  email: z.string().trim().email("Enter a valid work email."),
  role: z.enum(["admin", "manager", "staff"]),
  title: z.string().trim().min(2, "Enter a job title."),
  department: z.string().trim().min(2, "Choose a department."),
  phone: z.string().trim().optional(),
  status: z.enum(["active", "invited", "disabled"]),
  password: z.string().optional(),
  permissions: z.array(z.enum(["manage_users", "manage_tasks", "assign_tasks"])).optional(),
});

function revalidatePeople() {
  revalidatePath("/people");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  revalidatePath("/tasks");
}

function holdsStaffAccess(user: UserRecord) {
  return user.status !== "disabled" && resolvePermissions(user.role, user.permissions).includes("manage_users");
}

function remainingStaffManagers(users: UserRecord[], exceptId?: string) {
  return users.filter((user) => user.id !== exceptId && holdsStaffAccess(user));
}

export async function createUserAction(input: {
  name: string;
  email: string;
  role: Role;
  title: string;
  department: string;
  phone?: string;
  password: string;
  permissions?: Permission[];
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: "Only staff with permission can add people." };
  }

  const parsed = userSchema.safeParse({
    ...input,
    status: "invited",
    password: input.password,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  if (!input.password || input.password.length < 8) {
    return { ok: false, error: "Set a temporary password of at least 8 characters." };
  }

  const email = parsed.data.email.toLowerCase();
  const db = await readDatabase();
  if (db.users.some((user) => user.email.toLowerCase() === email)) {
    return { ok: false, error: "A staff account already uses that email." };
  }

  const passwordHash = await hashPassword(input.password);
  const stamp = timestamp();
  const permissions = parsed.data.permissions
    ? normalizePermissions(parsed.data.permissions)
    : defaultPermissions(parsed.data.role);

  await updateDatabase((store) => {
    store.users.push({
      id: createId("user"),
      name: parsed.data.name,
      email,
      passwordHash,
      role: parsed.data.role,
      title: parsed.data.title,
      department: parsed.data.department,
      phone: parsed.data.phone ?? "",
      status: "invited",
      permissions,
      createdAt: stamp,
      updatedAt: stamp,
    });
  });

  revalidatePeople();
  return { ok: true, message: "Staff account created." };
}

export async function updateUserAction(input: {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  department: string;
  phone?: string;
  status: UserStatus;
  permissions?: Permission[];
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: "Only staff with permission can edit accounts." };
  }

  const parsed = userSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const email = parsed.data.email.toLowerCase();
  const result = await updateDatabase((store) => {
    const target = store.users.find((user) => user.id === input.id);
    if (!target) return { ok: false as const, error: "That staff account was not found." };
    if (store.users.some((user) => user.id !== input.id && user.email.toLowerCase() === email)) {
      return { ok: false as const, error: "A staff account already uses that email." };
    }
    if (target.id === session.id && parsed.data.status === "disabled") {
      return { ok: false as const, error: "You cannot disable your own account." };
    }
    if (target.role === "admin" && parsed.data.role !== "admin") {
      const admins = store.users.filter((user) => user.role === "admin" && user.status !== "disabled");
      if (admins.length <= 1) {
        return { ok: false as const, error: "Keep at least one active admin." };
      }
    }

    const permissions = parsed.data.permissions
      ? normalizePermissions(parsed.data.permissions)
      : resolvePermissions(target.role, target.permissions);
    const keepsStaffAccess = parsed.data.status !== "disabled" && permissions.includes("manage_users");
    if (holdsStaffAccess(target) && !keepsStaffAccess && remainingStaffManagers(store.users, target.id).length === 0) {
      return { ok: false as const, error: "Keep at least one active person who can manage staff." };
    }

    target.name = parsed.data.name;
    target.email = email;
    target.role = parsed.data.role;
    target.title = parsed.data.title;
    target.department = parsed.data.department;
    target.phone = parsed.data.phone ?? "";
    target.status = parsed.data.status;
    target.permissions = permissions;
    target.updatedAt = timestamp();
    return { ok: true as const };
  });

  if (!result.ok) return result;
  revalidatePeople();
  return { ok: true, message: "Staff account updated." };
}

export async function resetUserPasswordAction(id: string, password: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: "Only staff with permission can reset passwords." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Use at least 8 characters." };
  }

  const passwordHash = await hashPassword(password);
  const found = await updateDatabase((store) => {
    const target = store.users.find((user) => user.id === id);
    if (!target) return false;
    target.passwordHash = passwordHash;
    target.updatedAt = timestamp();
    if (target.status === "invited") target.status = "active";
    return true;
  });

  if (!found) return { ok: false, error: "That staff account was not found." };
  revalidatePeople();
  return { ok: true, message: "Password reset." };
}

export async function updateProfileAction(input: {
  name: string;
  phone: string;
  title: string;
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  const name = input.name.trim();
  const title = input.title.trim();
  if (name.length < 2) return { ok: false, error: "Enter your full name." };
  if (title.length < 2) return { ok: false, error: "Enter your job title." };

  await updateDatabase((store) => {
    const target = store.users.find((user) => user.id === session.id);
    if (!target) return;
    target.name = name;
    target.phone = input.phone.trim();
    target.title = title;
    if (target.status === "invited") target.status = "active";
    target.updatedAt = timestamp();
  });

  revalidatePeople();
  return { ok: true, message: "Profile updated." };
}

export async function setUserStatusAction(id: string, status: UserStatus): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: "Only staff with permission can change account status." };
  }
  if (id === session.id && status === "disabled") {
    return { ok: false, error: "You cannot disable your own account." };
  }

  const result = await updateDatabase((store) => {
    const target = store.users.find((user) => user.id === id);
    if (!target) return { ok: false as const, error: "That staff account was not found." };
    if (
      status === "disabled" &&
      holdsStaffAccess(target) &&
      remainingStaffManagers(store.users, target.id).length === 0
    ) {
      return { ok: false as const, error: "Keep at least one active person who can manage staff." };
    }
    target.status = status;
    target.updatedAt = timestamp();
    return { ok: true as const };
  });

  if (!result.ok) return result;
  revalidatePeople();
  return { ok: true, message: status === "disabled" ? "Account disabled." : "Account updated." };
}
