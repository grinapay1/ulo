import { isApiUser, requireApiUser } from "@/lib/api";
import {
  callsConfigured,
  endChannelCall,
  getChannelCallState,
  joinOrStartChannelCall,
} from "@/lib/calls";
import { canAccessChatChannel } from "@/lib/chat-store";
import { getPrisma } from "@/lib/prisma";
import { loc } from "@/lib/i18n/server";

/**
 * Team calls via Daily.co (see the README — Calls).
 *
 * One shared call per channel: the first POST creates the channel's Daily
 * room and a CallSession row; later POSTs from other people return a token
 * for the SAME room, so the team actually meets. GET reports whether a
 * call is live in a channel (the chat polls it for the Join label), and
 * DELETE ends the call for everyone (starter, admin or manager only).
 *
 * This route is intentionally honest: until the Daily API key is set on
 * the server (one-time setup page, or the DAILY_API_KEY env var) it does
 * NOT pretend a call can start. The API key itself never leaves the server.
 */
export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const channelId = new URL(request.url).searchParams.get("channelId");
  if (!channelId) {
    return Response.json({ configured: await callsConfigured() });
  }
  if (!(await canAccessChatChannel(channelId, user.id))) {
    return Response.json({ error: await loc("You are not in that conversation.") }, { status: 403 });
  }
  const state = await getChannelCallState({ channelId, userId: user.id });
  return Response.json(state);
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
    return Response.json({ error: await loc("Choose a conversation first.") }, { status: 400 });
  }
  if (!(await canAccessChatChannel(body.channelId, user.id))) {
    return Response.json({ error: await loc("You are not in that conversation.") }, { status: 403 });
  }

  const channel = await getPrisma().chatChannel.findUnique({
    where: { id: body.channelId },
    select: { companyId: true },
  });

  const result = await joinOrStartChannelCall({
    channelId: body.channelId,
    companyId: user.companyId ?? channel?.companyId ?? null,
    userId: user.id,
    userName: user.name,
  });
  if (result.status === "unconfigured") {
    return Response.json(
      { error: await loc("Team calls are not connected yet."), configured: false },
      { status: 503 },
    );
  }
  if (result.status !== "ok") {
    return Response.json(
      { error: await loc("The call provider could not start a meeting. Check the Daily key and try again."), configured: true },
      { status: 502 },
    );
  }
  return Response.json({
    configured: true,
    active: true,
    roomName: result.call.roomName,
    roomUrl: result.call.roomUrl,
    token: result.call.token,
    joinUrl: result.call.joinUrl,
    sharePath: result.call.sharePath,
    startedByName: result.call.startedByName,
    createdAt: result.call.createdAt,
  });
}

export async function DELETE(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as { channelId?: string } | null;
  if (!body?.channelId) {
    return Response.json({ error: await loc("Choose a conversation first.") }, { status: 400 });
  }
  if (!(await canAccessChatChannel(body.channelId, user.id))) {
    return Response.json({ error: await loc("You are not in that conversation.") }, { status: 403 });
  }

  const result = await endChannelCall({
    channelId: body.channelId,
    userId: user.id,
    userRole: user.role,
  });
  if (result.status === "forbidden") {
    return Response.json(
      { error: await loc("Only the person who started the call, or an admin or manager, can end it for everyone.") },
      { status: 403 },
    );
  }
  if (result.status === "none") {
    return Response.json({ error: await loc("There is no live call in this conversation.") }, { status: 404 });
  }
  return Response.json({ ended: true });
}
