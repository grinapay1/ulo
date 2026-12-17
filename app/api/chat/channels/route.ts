import { isApiUser, requireApiUser } from "@/lib/api";
import { listChatChannelsForUser } from "@/lib/chat-store";

export async function GET() {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;
  const channels = await listChatChannelsForUser(user.id);
  return Response.json({ channels });
}
