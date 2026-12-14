import { canManageUsers } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { normalizePermissions, resolvePermissions } from "@/lib/permissions";
import { publicUsers, readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { Permission, Role, UserStatus } from "@/lib/types";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const db = await readDatabase();
  const found = publicUsers(db.users).find((item) => item.id === id);
  if (!found) return Response.json({ error: "User not found." }, { status: 404 });
  return Response.json({ user: found });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: "Only staff with permission can edit accounts." }, { status: 403 });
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

  const updated = await updateDatabase((store) => {
    const target = store.users.find((item) => item.id === id);
    if (!target) return null;
    if (body?.name) target.name = body.name.trim();
    if (body?.email) target.email = body.email.trim().toLowerCase();
    if (body?.role) target.role = body.role;
    if (body?.title) target.title = body.title.trim();
    if (body?.department) target.department = body.department.trim();
    if (typeof body?.phone === "string") target.phone = body.phone.trim();
    if (body?.status) target.status = body.status;
    if (body?.permissions) target.permissions = normalizePermissions(body.permissions);
    else target.permissions = resolvePermissions(target.role, target.permissions);
    target.updatedAt = timestamp();
    const { passwordHash: _passwordHash, ...safe } = target;
    void _passwordHash;
    return safe;
  });

  if (!updated) return Response.json({ error: "User not found." }, { status: 404 });
  return Response.json({ user: updated });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: "Only staff with permission can disable accounts." }, { status: 403 });
  }
  const { id } = await context.params;
  if (id === user.id) {
    return Response.json({ error: "You cannot disable your own account." }, { status: 400 });
  }

  const found = await updateDatabase((store) => {
    const target = store.users.find((item) => item.id === id);
    if (!target) return false;
    target.status = "disabled";
    target.updatedAt = timestamp();
    return true;
  });

  if (!found) return Response.json({ error: "User not found." }, { status: 404 });
  return Response.json({ ok: true });
}
