import { canManageUsers } from "@/lib/authz";
import { isApiUser, requireApiUser } from "@/lib/api";
import { hashPassword } from "@/lib/password";
import { defaultPermissions, normalizePermissions } from "@/lib/permissions";
import { createId, publicUsers, readDatabase, timestamp, updateDatabase } from "@/lib/store";
import type { Permission, Role } from "@/lib/types";

const roles: Role[] = ["admin", "manager", "staff"];

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const db = await readDatabase();
  return Response.json({ users: publicUsers(db.users) });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  if (!canManageUsers(user)) {
    return Response.json({ error: "Only staff with permission can add people." }, { status: 403 });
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
    return Response.json({ error: "Name, email, and a password of at least 8 characters are required." }, { status: 400 });
  }

  const role = body.role ?? "staff";
  if (!roles.includes(role)) {
    return Response.json({ error: "Choose a valid role." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const db = await readDatabase();
  if (db.users.some((item) => item.email.toLowerCase() === email)) {
    return Response.json({ error: "A staff account already uses that email." }, { status: 409 });
  }

  const stamp = timestamp();
  const passwordHash = await hashPassword(body.password);
  const created = {
    id: createId("user"),
    name: body.name.trim(),
    email,
    passwordHash,
    role,
    title: body.title?.trim() || "Staff",
    department: body.department?.trim() || "Operations",
    phone: body.phone?.trim() || "",
    status: "invited" as const,
    permissions: body.permissions ? normalizePermissions(body.permissions) : defaultPermissions(role),
    createdAt: stamp,
    updatedAt: stamp,
  };

  await updateDatabase((store) => {
    store.users.push(created);
  });

  const { passwordHash: _passwordHash, ...safe } = created;
  void _passwordHash;
  return Response.json({ user: safe }, { status: 201 });
}
