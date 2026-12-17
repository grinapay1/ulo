import { isApiUser, requireApiUser } from "@/lib/api";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  return Response.json({ user });
}
