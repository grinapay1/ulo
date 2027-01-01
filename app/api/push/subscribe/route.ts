import { z } from "zod";
import { isApiUser, requireApiUser } from "@/lib/api";
import { pushConfigured, upsertPushSubscription } from "@/lib/push";
import { loc } from "@/lib/i18n/server";

const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .trim()
    .url("That subscription endpoint is not a valid URL.")
    .refine((value) => value.startsWith("https://"), "That subscription endpoint must use https."),
  keys: z.object({
    p256dh: z.string().trim().min(16, "That subscription is missing its p256dh key.").max(300),
    auth: z.string().trim().min(8, "That subscription is missing its auth secret.").max(200),
  }),
});

/**
 * Save (or refresh) this browser's push subscription for the signed-in
 * user. Upserted by endpoint, so re-subscribing the same device is a
 * no-op refresh rather than a duplicate.
 */
export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  if (!(await pushConfigured())) {
    return Response.json(
      { error: await loc("Notifications are not switched on for this workspace yet."), configured: false },
      { status: 503 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: await loc(parsed.error.issues[0]?.message ?? "That subscription looks wrong.") },
      { status: 400 },
    );
  }

  await upsertPushSubscription({
    userId: user.id,
    companyId: user.companyId,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    userAgent: request.headers.get("user-agent") ?? "",
  });
  return Response.json({ ok: true });
}
