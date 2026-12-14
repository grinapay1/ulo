import { getSessionUser } from "@/lib/session";
import type { SessionUser } from "@/lib/types";

export async function requireApiUser(): Promise<SessionUser | Response> {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  return user;
}

export function isApiUser(value: SessionUser | Response): value is SessionUser {
  return !(value instanceof Response);
}
