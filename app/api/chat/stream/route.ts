import { isApiUser, requireApiUser } from "@/lib/api";
import { subscribeChatChannel, type ChatSseEvent } from "@/lib/chat-events";
import { canAccessChatChannel } from "@/lib/chat-store";
import { loc } from "@/lib/i18n/server";

function encodeSse(event: ChatSseEvent) {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const channelId = new URL(request.url).searchParams.get("channelId")?.trim() ?? "";
  if (!channelId) {
    return Response.json({ error: await loc("channelId is required.") }, { status: 400 });
  }

  const allowed = await canAccessChatChannel(channelId, user.id);
  if (!allowed) return Response.json({ error: await loc("Channel not found.") }, { status: 404 });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      let closed = false;

      const send = (event: ChatSseEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeSse(event)));
        } catch {
          cleanup();
        }
      };

      const unsubscribe = subscribeChatChannel(channelId, send);
      send({ type: "ping" });

      const heartbeat = setInterval(() => {
        send({ type: "ping" });
      }, 25_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      request.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      // abort handler runs cleanup
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
