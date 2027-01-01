import { isApiUser, requireApiUser } from "@/lib/api";
import { notifyChatChannelRecord, notifyChatChannelRemoved } from "@/lib/chat-notify";
import { addChatRoomMembers, removeChatRoomMember } from "@/lib/chat-store";
import { loc } from "@/lib/i18n/server";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;

  const body = (await request.json().catch(() => null)) as { memberIds?: string[] } | null;
  const memberIds = Array.isArray(body?.memberIds)
    ? body.memberIds.filter((value): value is string => typeof value === "string" && value.length > 0)
    : [];
  if (memberIds.length === 0) {
    return Response.json({ error: await loc("Pick at least one person.") }, { status: 400 });
  }

  try {
    const channel = await addChatRoomMembers({
      channelId: id,
      actorId: user.id,
      memberIds,
    });
    await notifyChatChannelRecord(channel);
    return Response.json({ channel });
  } catch (error) {
    return Response.json(
      { error: await loc(error instanceof Error ? error.message : "Could not add people.") },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;

  const targetUserId = new URL(request.url).searchParams.get("userId")?.trim() ?? "";
  if (!targetUserId) {
    return Response.json({ error: await loc("userId is required.") }, { status: 400 });
  }

  try {
    const channel = await removeChatRoomMember({
      channelId: id,
      actorId: user.id,
      userId: targetUserId,
    });
    await notifyChatChannelRemoved(id, [targetUserId]);
    if (channel) await notifyChatChannelRecord(channel);
    return Response.json({ channel });
  } catch (error) {
    return Response.json(
      { error: await loc(error instanceof Error ? error.message : "Could not update members.") },
      { status: 400 },
    );
  }
}
