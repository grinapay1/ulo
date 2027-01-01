import { canManageUsers } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { hashPassword } from "@/lib/password";
import { defaultPermissions, normalizePermissions } from "@/lib/permissions";
import { createUserRecord, getUserByEmail, listPublicUsers } from "@/lib/store";
import { USER_ROLES, type Permission, type Role } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  return Response.json({ users: await listPublicUsers(user.companyId) });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: await loc("Only staff with permission can add people.") }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as
    | {
        name?: string;
        email?: string;
        role?: Role;
        title?: string;
        department?: string;
        phone?: string;
        password?: string;
        permissions?: Permission[];
      }
    | null;

  if (!body?.name || !body.email || !body.password || body.password.length < 8) {
    return Response.json({ error: await loc("Name, email, and a password of at least 8 characters are required.") }, { status: 400 });
  }

  const role = body.role ?? "staff";
  if (!USER_ROLES.includes(role)) {
    return Response.json({ error: await loc("Choose a valid role.") }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  if (await getUserByEmail(email)) {
    return Response.json({ error: await loc("A staff account already uses that email.") }, { status: 409 });
  }

  const passwordHash = await hashPassword(body.password);
  const created = await createUserRecord({
    name: body.name.trim(),
    email,
    passwordHash,
    role,
    title: body.title?.trim() || "Staff",
    department: body.department?.trim() || "Operations",
    phone: body.phone?.trim() || "",
    status: "invited",
    permissions: body.permissions ? normalizePermissions(body.permissions) : defaultPermissions(role),
    companyId: user.companyId,
  });

  const { passwordHash: _passwordHash, ...safe } = created;
  void _passwordHash;
  return Response.json({ user: safe }, { status: 201 });
}
