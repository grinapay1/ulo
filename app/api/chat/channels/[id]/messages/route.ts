import { isApiUser, requireApiUser } from "@/lib/api";
import {
  canAccessChatChannel,
  createChatMessage,
  listChatMessages,
} from "@/lib/chat-store";
import { notifyChatMessage } from "@/lib/chat-notify";
import { loc } from "@/lib/i18n/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const allowed = await canAccessChatChannel(id, user.id);
  if (!allowed) return Response.json({ error: await loc("Channel not found.") }, { status: 404 });
  const messages = await listChatMessages(id, { viewerId: user.id });
  return Response.json({ messages });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const { id } = await context.params;
  const allowed = await canAccessChatChannel(id, user.id);
  if (!allowed) return Response.json({ error: await loc("Channel not found.") }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { body?: string } | null;
  const text = body?.body?.trim() ?? "";
  if (!text) return Response.json({ error: await loc("Write a message first.") }, { status: 400 });
  if (text.length > 4000) {
    return Response.json({ error: await loc("Keep messages under 4000 characters.") }, { status: 400 });
  }

  const message = await createChatMessage({
    channelId: id,
    authorId: user.id,
    body: text,
  });
  await notifyChatMessage(id, message);
  return Response.json({ message }, { status: 201 });
}
