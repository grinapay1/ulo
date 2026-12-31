import { isApiUser, requireApiUser } from "@/lib/api";
import { canAccessChatChannel } from "@/lib/chat-store";
import { callsConfigured } from "@/lib/calls";

/**
 * Team calls via Cloudflare RealtimeKit (see docs/plans/chat-and-voice.md).
 *
 * This route is intentionally honest: without the free RealtimeKit keys in
 * the server environment it does NOT pretend a call can start. When the
 * keys are present it creates a meeting through the RealtimeKit REST API
 * and returns its id; the client then joins with the provider's SDK.
 *
 * To enable (one step, by the workspace owner — never paste keys in chat):
 *   1. Create a free Cloudflare account, enable RealtimeKit, create an app.
 *   2. Set these server env vars (VPS / hosting env, not the repo):
 *        REALTIMEKIT_APP_ID=<the RealtimeKit app / organisation id>
 *        REALTIMEKIT_API_KEY=<the RealtimeKit API key>
 *   3. Restart Ulo. The "Start call" button turns on automatically.
 */
export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  return Response.json({ configured: callsConfigured() });
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  if (!callsConfigured()) {
    return Response.json(
      {
        error:
          "Team calls are not connected yet. The workspace owner needs to connect the free Cloudflare RealtimeKit account first (see the Ulo README — Calls). No key, no call: nothing is faked here.",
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

  const response = await fetch("https://api.realtime.cloudflare.com/v2/meetings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(
        `${process.env.REALTIMEKIT_APP_ID}:${process.env.REALTIMEKIT_API_KEY}`,
      ).toString("base64")}`,
    },
    body: JSON.stringify({ title: `Ulo call — ${body.channelId}`, preferred_region: "auto" }),
  }).catch(() => null);

  if (!response || !response.ok) {
    return Response.json(
      { error: "The call provider could not start a meeting. Check the RealtimeKit keys and try again.", configured: true },
      { status: 502 },
    );
  }
  const data = (await response.json().catch(() => null)) as { data?: { id?: string } } | null;
  return Response.json({ configured: true, meetingId: data?.data?.id ?? null });
}
