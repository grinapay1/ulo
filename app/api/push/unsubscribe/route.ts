import { isApiUser, requireApiUser } from "@/lib/api";
import { removePushSubscription } from "@/lib/push";
import { loc } from "@/lib/i18n/server";

/** Remove this browser's push subscription for the signed-in user. */
export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  const endpoint = body?.endpoint?.trim() ?? "";
  if (!endpoint) {
    return Response.json({ error: await loc("Missing the subscription endpoint.") }, { status: 400 });
  }

  await removePushSubscription(user.id, endpoint);
  return Response.json({ ok: true });
}
