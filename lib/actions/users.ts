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
import { sendInviteEmail } from "@/lib/email";
import { createInviteToken, inviteExpiry, setPasswordLink } from "@/lib/invite";
import { requireSessionUser } from "@/lib/session";
import {
  createUserRecord,
  getCompanyName,
  getUserByEmail,
  getUserById,
  listUsers,
  updateUserRecord,
} from "@/lib/store";
import { USER_ROLES, USER_STATUSES, type Role, type UserStatus } from "@/lib/types";
import { validateUserMutation } from "@/lib/user-policy";
import { loc } from "@/lib/i18n/server";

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
    return { ok: false, error: await loc("Only staff with permission can add people.") };
  }

  const parsed = userSchema.safeParse({
    ...input,
    status: "invited",
    password: input.password,
  });
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the form.") };
  }
  if (input.password && input.password.length < 8) {
    return { ok: false, error: await loc("A temporary password needs at least 8 characters.") };
  }

  const email = parsed.data.email.toLowerCase();
  if (await getUserByEmail(email)) {
    return { ok: false, error: await loc("A staff account already uses that email.") };
  }

  // The invite email is the primary path in: the new person sets their own
  // password from the link. An admin-set temporary password still works as a
  // fallback; with neither, the account starts with a random password that
  // nobody knows, so the invite link is the only way in.
  const fallbackPassword =
    input.password ||
    `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}Aa1!`;
  const passwordHash = await hashPassword(fallbackPassword);
  const permissions = parsed.data.permissions
    ? normalizePermissions(parsed.data.permissions)
    : defaultPermissions(parsed.data.role);

  const invite = createInviteToken();
  const created = await createUserRecord({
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
    inviteTokenHash: invite.hash,
    inviteTokenExpiresAt: inviteExpiry(),
  });

  const companyName = await getCompanyName(session.companyId);
  const send = await sendInviteEmail({
    to: created.email,
    name: created.name,
    companyName,
    setPasswordUrl: setPasswordLink(invite.token),
  });

  revalidatePeople();
  if (send.sent) {
    return {
      ok: true,
      message: `Staff account created — invite email sent to ${created.email}.`,
    };
  }
  return {
    ok: true,
    message: input.password
      ? `Staff account created, but the invite email was NOT sent (${send.error}). The temporary password you set still works.`
      : `Staff account created, but the invite email was NOT sent (${send.error}). Use "Resend invite" once email is working — there is no other way in yet.`,
  };
}

export async function resendInviteAction(id: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: await loc("Only staff with permission can send invites.") };
  }

  const target = await getUserById(id);
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: await loc("That staff account was not found.") };
  }
  if (target.status === "disabled") {
    return { ok: false, error: await loc("That account is disabled. Enable it before sending an invite.") };
  }

  const invite = createInviteToken();
  await updateUserRecord(id, {
    inviteTokenHash: invite.hash,
    inviteTokenExpiresAt: inviteExpiry(),
    inviteTokenUsedAt: null,
    status: "invited",
  });

  const companyName = await getCompanyName(session.companyId);
  const send = await sendInviteEmail({
    to: target.email,
    name: target.name,
    companyName,
    setPasswordUrl: setPasswordLink(invite.token),
  });

  revalidatePeople();
  if (!send.sent) {
    return { ok: false, error: `Invite email was NOT sent: ${send.error}` };
  }
  return { ok: true, message: `Invite email sent to ${target.email}.` };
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
    return { ok: false, error: await loc("Only staff with permission can edit accounts.") };
  }

  const parsed = userSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the form.") };
  }

  const email = parsed.data.email.toLowerCase();
  const [target, users, emailOwner] = await Promise.all([
    getUserById(input.id),
    listUsers(session.companyId),
    getUserByEmail(email),
  ]);
  // Company isolation: admins only manage accounts in their own company.
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: await loc("That staff account was not found.") };
  }
  if (emailOwner && emailOwner.id !== input.id) {
    return { ok: false, error: await loc("A staff account already uses that email.") };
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
  return { ok: true, message: await loc("Staff account updated.") };
}

export async function resetUserPasswordAction(id: string, password: string): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: await loc("Only staff with permission can reset passwords.") };
  }
  if (password.length < 8) {
    return { ok: false, error: await loc("Use at least 8 characters.") };
  }

  const target = await getUserById(id);
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: await loc("That staff account was not found.") };
  }

  const passwordHash = await hashPassword(password);
  await updateUserRecord(id, {
    passwordHash,
    passwordChangedAt: new Date(),
    ...(target.status === "invited" ? { status: "active" as const } : {}),
  });

  revalidatePeople();
  return { ok: true, message: await loc("Password reset.") };
}

export async function updateProfileAction(input: {
  name: string;
  phone: string;
  title: string;
}): Promise<ActionResult> {
  const session = await requireSessionUser();
  const name = input.name.trim();
  const title = input.title.trim();
  if (name.length < 2) return { ok: false, error: await loc("Enter your full name.") };
  if (title.length < 2) return { ok: false, error: await loc("Enter your job title.") };

  const target = await getUserById(session.id);
  if (!target) return { ok: false, error: await loc("Your account was not found.") };

  await updateUserRecord(session.id, {
    name,
    phone: input.phone.trim(),
    title,
    ...(target.status === "invited" ? { status: "active" as const } : {}),
  });

  revalidatePeople();
  return { ok: true, message: await loc("Profile updated.") };
}

export async function setUserStatusAction(id: string, status: UserStatus): Promise<ActionResult> {
  const session = await requireSessionUser();
  if (!canManageUsers(session)) {
    return { ok: false, error: await loc("Only staff with permission can change account status.") };
  }
  if (!USER_STATUSES.includes(status)) {
    return { ok: false, error: await loc("Choose a valid status.") };
  }

  const [target, users] = await Promise.all([getUserById(id), listUsers(session.companyId)]);
  if (!target || target.companyId !== session.companyId) {
    return { ok: false, error: await loc("That staff account was not found.") };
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
