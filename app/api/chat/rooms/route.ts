import { isApiUser, requireApiUser } from "@/lib/api";
import { notifyChatChannelRecord } from "@/lib/chat-notify";
import { createChatRoom } from "@/lib/chat-store";
import { loc } from "@/lib/i18n/server";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    description?: string;
    memberIds?: string[];
  } | null;

  const name = body?.name?.trim() ?? "";
  if (!name) return Response.json({ error: await loc("Give the room a name.") }, { status: 400 });
  if (name.length > 80) {
    return Response.json({ error: await loc("Keep room names under 80 characters.") }, { status: 400 });
  }

  const description = body?.description?.trim() ?? "";
  if (description.length > 240) {
    return Response.json({ error: await loc("Keep descriptions under 240 characters.") }, { status: 400 });
  }

  const memberIds = Array.isArray(body?.memberIds)
    ? body.memberIds.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];

  try {
    const channel = await createChatRoom({
      name,
      description: description || undefined,
      createdById: user.id,
      memberIds,
    });
    await notifyChatChannelRecord(channel);
    return Response.json({ channel }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: await loc(error instanceof Error ? error.message : "Could not create that room.") },
      { status: 400 },
    );
  }
}
