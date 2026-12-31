import { isApiUser, requireApiUser } from "@/lib/api";
import { canAccessChatChannel } from "@/lib/chat-store";
import { callsConfigured, createDailyCall } from "@/lib/calls";

/**
 * Team calls via Daily.co (see the README — Calls).
 *
 * This route is intentionally honest: until the Daily API key is set on the
 * server (one-time setup page, or the DAILY_API_KEY env var) it does NOT
 * pretend a call can start. When configured it creates a private Daily room
 * plus a meeting token for the signed-in user and returns the Prebuilt join
 * URL. The API key itself never leaves the server.
 */
export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  return Response.json({ configured: await callsConfigured() });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  if (!(await callsConfigured())) {
    return Response.json(
      {
        error:
          "Team calls are not connected yet. The workspace owner needs to connect the Daily.co account first (see the Ulo README — Calls). No key, no call: nothing is faked here.",
        configured: false,
      },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as { channelId?: string } | null;
  if (!body?.channelId) {
    return Response.json({ error: "Choose a conversation first." }, { status: 400 });
  }
  if (!(await canAccessChatChannel(body.channelId, user.id))) {
    return Response.json({ error: "You are not in that conversation." }, { status: 403 });
  }

  const call = await createDailyCall({
    channelId: body.channelId,
    userId: user.id,
    userName: user.name,
  });
  if (!call) {
    return Response.json(
      { error: "The call provider could not start a meeting. Check the Daily key and try again.", configured: true },
      { status: 502 },
    );
  }
  return Response.json({
    configured: true,
    roomUrl: call.roomUrl,
    token: call.token,
    joinUrl: call.joinUrl,
  });
}
