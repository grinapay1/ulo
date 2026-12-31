"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { canManageUsers } from "@/lib/authz";
import { hashPassword } from "@/lib/password";
import {
  defaultPermissions,
  normalizePermissions,
  PERMISSION_IDS,
  type Permission,
} from "@/lib/permissions";
import { requireSessionUser } from "@/lib/session";
import {
  createUserRecord,
  getUserByEmail,
  getUserById,
  listUsers,
  updateUserRecord,
} from "@/lib/store";
import { USER_ROLES, USER_STATUSES, type Role, type UserStatus } from "@/lib/types";
import { validateUserMutation } from "@/lib/user-policy";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const userSchema = z.object({
  name: z.string().trim().min(2, "Enter a full name."),
  email: z.string().trim().email("Enter a valid work email."),
  role: z.enum(USER_ROLES),
  title: z.string().trim().min(2, "Enter a job title."),
  department: z.string().trim().min(2, "Choose a department."),
  phone: z.string().trim().optional(),
  status: z.enum(USER_STATUSES),
  password: z.string().optional(),
  permissions: z.array(z.enum(PERMISSION_IDS)).optional(),
});

function revalidatePeople() {
  revalidatePath("/people");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  revalidatePath("/tasks");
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
  if (await getUserByEmail(email)) {
    return { ok: false, error: "A staff account already uses that email." };
  }

  const passwordHash = await hashPassword(input.password);
  const permissions = parsed.data.permissions
    ? normalizePermissions(parsed.data.permissions)
    : defaultPermissions(parsed.data.role);

  await createUserRecord({
    name: parsed.data.name,
    email,
    passwordHash,
    role: parsed.data.role,
    title: parsed.data.title,
    department: parsed.data.department,
    phone: parsed.data.phone ?? "",
    status: "invited",
    permissions,
    companyId: session.companyId,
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
  const [target, users, emailOwner] = await Promise.all([
    getUserById(input.id),
    listUsers(session.companyId),
    getUserByEmail(email),
  ]);
  // Company isolation: admins only manage accounts in their own company.
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: "That staff account was not found." };
  }
  if (emailOwner && emailOwner.id !== input.id) {
    return { ok: false, error: "A staff account already uses that email." };
  }

  const permissions = parsed.data.permissions
    ? normalizePermissions(parsed.data.permissions)
    : target.permissions;
  const policy = validateUserMutation({
    actorId: session.id,
    target,
    users,
    nextRole: parsed.data.role,
    nextStatus: parsed.data.status,
    nextPermissions: permissions,
  });
  if (!policy.ok) return policy;

  await updateUserRecord(input.id, {
    name: parsed.data.name,
    email,
    role: parsed.data.role,
    title: parsed.data.title,
    department: parsed.data.department,
    phone: parsed.data.phone ?? "",
    status: parsed.data.status,
    permissions,
  });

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

  const target = await getUserById(id);
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: "That staff account was not found." };
  }

  const passwordHash = await hashPassword(password);
  await updateUserRecord(id, {
    passwordHash,
    passwordChangedAt: new Date(),
    ...(target.status === "invited" ? { status: "active" as const } : {}),
  });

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

  const target = await getUserById(session.id);
  if (!target) return { ok: false, error: "Your account was not found." };

  await updateUserRecord(session.id, {
    name,
    phone: input.phone.trim(),
    title,
    ...(target.status === "invited" ? { status: "active" as const } : {}),
  });

  revalidatePeople();
  return { ok: true, message: "Profile updated." };
}

export async function setUserStatusAction(id: string, status: UserStatus): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: "Only staff with permission can change account status." };
  }
  if (!USER_STATUSES.includes(status)) {
    return { ok: false, error: "Choose a valid status." };
  }

  const [target, users] = await Promise.all([getUserById(id), listUsers(session.companyId)]);
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: "That staff account was not found." };
  }

  const policy = validateUserMutation({
    actorId: session.id,
    target,
    users,
    nextRole: target.role,
    nextStatus: status,
    nextPermissions: target.permissions,
  });
  if (!policy.ok) return policy;

  await updateUserRecord(id, { status });
  revalidatePeople();
  return { ok: true, message: status === "disabled" ? "Account disabled." : "Account updated." };
}
