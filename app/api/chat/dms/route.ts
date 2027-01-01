import { isApiUser, requireApiUser } from "@/lib/api";
import { notifyChatChannelRecord } from "@/lib/chat-notify";
import { getOrCreateDm } from "@/lib/chat-store";
import { loc } from "@/lib/i18n/server";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const body = (await request.json().catch(() => null)) as { userId?: string } | null;
  const otherUserId = body?.userId?.trim() ?? "";
  if (!otherUserId) {
    return Response.json({ error: await loc("Pick someone to message.") }, { status: 400 });
  }

  try {
    const channel = await getOrCreateDm({
      viewerId: user.id,
      otherUserId,
    });
    await notifyChatChannelRecord(channel);
    return Response.json({ channel }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: await loc(error instanceof Error ? error.message : "Could not open that DM.") },
      { status: 400 },
    );
  }
}
