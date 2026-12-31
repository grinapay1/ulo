import "server-only";

import { randomUUID } from "crypto";
import webpush from "web-push";
import { getPrisma } from "@/lib/prisma";
import { getSetting } from "@/lib/settings";

/**
 * Background notifications via the Web Push protocol.
 *
 * This is free: there is no push provider account and nothing to subscribe
 * to. The server holds a VAPID keypair (generated once at deploy time);
 * browsers subscribe through their own built-in push service, and this
 * module delivers with the `web-push` package.
 *
 * Key handling:
 * - The PRIVATE key lives server-side only — in the WEB_PUSH_VAPID_* env
 *   vars, or as a fallback in the server-side settings store. It is never
 *   in git, never sent to a client and never returned by an API.
 * - Only the PUBLIC key leaves the server, through the authenticated
 *   GET /api/push/config route, so browsers can subscribe.
 *
 * Sending never throws into the caller: every entry point here is safe to
 * fire-and-forget from a chat/task/announcement action.
 */

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type PushSendSummary = {
  configured: boolean;
  subscriptions: number;
  sent: number;
  pruned: number;
  failed: number;
};

const PUBLIC_KEY_SETTING = "push.vapidPublicKey";
const PRIVATE_KEY_SETTING = "push.vapidPrivateKey";
const SUBJECT_SETTING = "push.vapidSubject";
const DEFAULT_SUBJECT = "https://ulo.grinapay.eu";

type VapidConfig = { publicKey: string; privateKey: string; subject: string };

async function getVapidConfig(): Promise<VapidConfig | null> {
  const publicKey = process.env.WEB_PUSH_VAPID_PUBLIC_KEY || (await getSetting(PUBLIC_KEY_SETTING));
  const privateKey =
    process.env.WEB_PUSH_VAPID_PRIVATE_KEY || (await getSetting(PRIVATE_KEY_SETTING));
  if (!publicKey || !privateKey) return null;
  const subject =
    process.env.WEB_PUSH_VAPID_SUBJECT || (await getSetting(SUBJECT_SETTING)) || DEFAULT_SUBJECT;
  return { publicKey, privateKey, subject };
}

export async function pushConfigured(): Promise<boolean> {
  return (await getVapidConfig()) !== null;
}

/** The VAPID public key is the only push secret-adjacent value a client may see. */
export async function getVapidPublicKey(): Promise<string | null> {
  const config = await getVapidConfig();
  return config?.publicKey ?? null;
}

export async function upsertPushSubscription(input: {
  userId: string;
  companyId: string | null;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
}): Promise<void> {
  const prisma = getPrisma();
  const now = new Date();
  await prisma.pushSubscription.upsert({
    where: { endpoint: input.endpoint },
    create: {
      id: randomUUID(),
      userId: input.userId,
      companyId: input.companyId,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: input.userAgent.slice(0, 300),
      createdAt: now,
      lastSeenAt: now,
    },
    update: {
      // An endpoint belongs to one browser profile; if it re-subscribes
      // under a different signed-in user, the newest user owns it.
      userId: input.userId,
      companyId: input.companyId,
      p256dh: input.p256dh,
      auth: input.auth,
      userAgent: input.userAgent.slice(0, 300),
      lastSeenAt: now,
    },
  });
}

export async function removePushSubscription(userId: string, endpoint: string): Promise<void> {
  await getPrisma().pushSubscription.deleteMany({ where: { endpoint, userId } });
}

export async function countPushSubscriptions(userId: string): Promise<number> {
  return getPrisma().pushSubscription.count({ where: { userId } });
}

/**
 * Deliver one notification to every device the given users have
 * subscribed. Dead subscriptions (push service answers 404/410) are
 * deleted. Never throws.
 */
export async function sendPushToUsers(
  userIds: string[],
  payload: PushPayload,
): Promise<PushSendSummary> {
  const summary: PushSendSummary = {
    configured: false,
    subscriptions: 0,
    sent: 0,
    pruned: 0,
    failed: 0,
  };
  try {
    const config = await getVapidConfig();
    if (!config) return summary;
    summary.configured = true;

    const uniqueUserIds = [...new Set(userIds.filter(Boolean))];
    if (uniqueUserIds.length === 0) return summary;

    const subscriptions = await getPrisma().pushSubscription.findMany({
      where: { userId: { in: uniqueUserIds } },
    });
    summary.subscriptions = subscriptions.length;
    if (subscriptions.length === 0) return summary;

    webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
    const body = JSON.stringify(payload);

    await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: { p256dh: subscription.p256dh, auth: subscription.auth },
            },
            body,
            { TTL: 12 * 60 * 60 },
          );
          summary.sent += 1;
        } catch (error) {
          const statusCode =
            typeof error === "object" && error !== null && "statusCode" in error
              ? Number((error as { statusCode?: unknown }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await getPrisma()
              .pushSubscription.deleteMany({ where: { id: subscription.id } })
              .catch(() => undefined);
            summary.pruned += 1;
          } else {
            summary.failed += 1;
          }
        }
      }),
    );
    return summary;
  } catch {
    // Push is best-effort background delivery; a failure here must never
    // break the chat message / task / announcement that triggered it.
    return summary;
  }
}

/** Fire-and-forget wrapper for use inside actions and API routes. */
export function firePush(userIds: string[], payload: PushPayload): void {
  void sendPushToUsers(userIds, payload).catch(() => undefined);
}
