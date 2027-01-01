import { canManageUsers } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { normalizePermissions } from "@/lib/permissions";
import {
  getUserByEmail,
  getUserById,
  listUsers,
  publicUsers,
  updateUserRecord,
} from "@/lib/store";
import { USER_ROLES, USER_STATUSES, type Permission, type Role, type UserStatus } from "@/lib/types";
import { validateUserMutation } from "@/lib/user-policy";
import { loc } from "@/lib/i18n/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const found = await getUserById(id);
  // Company isolation: an account from another company is "not found" here.
  if (!found || found.companyId !== user.companyId) {
    return Response.json({ error: await loc("User not found.") }, { status: 404 });
  }
  return Response.json({ user: publicUsers([found])[0] });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: await loc("Only staff with permission can edit accounts.") }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | Partial<{
        name: string;
        email: string;
        role: Role;
        title: string;
        department: string;
        phone: string;
        status: UserStatus;
        permissions: Permission[];
      }>
    | null;

  if (body?.role && !USER_ROLES.includes(body.role)) {
    return Response.json({ error: await loc("Choose a valid role.") }, { status: 400 });
  }
  if (body?.status && !USER_STATUSES.includes(body.status)) {
    return Response.json({ error: await loc("Choose a valid status.") }, { status: 400 });
  }

  const [target, users] = await Promise.all([getUserById(id), listUsers(user.companyId)]);
  if (!target || target.companyId !== user.companyId) {
    return Response.json({ error: await loc("User not found.") }, { status: 404 });
  }

  const nextEmail = body?.email?.trim().toLowerCase() ?? target.email;
  if (nextEmail !== target.email) {
    const emailOwner = await getUserByEmail(nextEmail);
    if (emailOwner && emailOwner.id !== id) {
      return Response.json({ error: await loc("A staff account already uses that email.") }, { status: 409 });
    }
  }

  const nextRole = body?.role ?? target.role;
  const nextStatus = body?.status ?? target.status;
  const nextPermissions = body?.permissions
    ? normalizePermissions(body.permissions)
    : target.permissions;

  const policy = validateUserMutation({
    actorId: user.id,
    target,
    users,
    nextRole,
    nextStatus,
    nextPermissions,
  });
  if (!policy.ok) {
    return Response.json({ error: policy.error }, { status: 400 });
  }

  const updated = await updateUserRecord(id, {
    ...(body?.name ? { name: body.name.trim() } : {}),
    ...(body?.email ? { email: nextEmail } : {}),
    ...(body?.role ? { role: body.role } : {}),
    ...(body?.title ? { title: body.title.trim() } : {}),
    ...(body?.department ? { department: body.department.trim() } : {}),
    ...(typeof body?.phone === "string" ? { phone: body.phone.trim() } : {}),
    ...(body?.status ? { status: body.status } : {}),
    ...(body?.permissions ? { permissions: nextPermissions } : {}),
  });

  if (!updated) return Response.json({ error: await loc("User not found.") }, { status: 404 });
  const { passwordHash: _passwordHash, ...safe } = updated;
  void _passwordHash;
  return Response.json({ user: safe });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: await loc("Only staff with permission can disable accounts.") }, { status: 403 });
  }
  const { id } = await context.params;

  const [target, users] = await Promise.all([getUserById(id), listUsers(user.companyId)]);
  if (!target || target.companyId !== user.companyId) {
    return Response.json({ error: await loc("User not found.") }, { status: 404 });
  }

  const policy = validateUserMutation({
    actorId: user.id,
    target,
    users,
    nextRole: target.role,
    nextStatus: "disabled",
    nextPermissions: target.permissions,
  });
  if (!policy.ok) {
    return Response.json({ error: policy.error }, { status: 400 });
  }

  await updateUserRecord(id, { status: "disabled" });
  return Response.json({ ok: true });
}
