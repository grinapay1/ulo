import { isApiUser, requireApiUser } from "@/lib/api";
import { countPushSubscriptions, sendPushToUsers } from "@/lib/push";

/**
 * Send a test notification to the signed-in user's own devices, so they
 * can prove push works on this phone/computer. The summary is honest:
 * if delivery failed or the subscription turned out to be dead, the
 * counts say so.
 */
export async function POST() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const summary = await sendPushToUsers([user.id], {
    title: "Ulo notifications are on",
    body: "This is your test notification. If you can read this, background notifications work on this device.",
    url: "/profile",
    tag: "ulo-test",
  });

  return Response.json({
    configured: summary.configured,
    devices: await countPushSubscriptions(user.id),
    sent: summary.sent,
    pruned: summary.pruned,
    failed: summary.failed,
  });
}
