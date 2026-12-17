import { isApiUser, requireApiUser } from "@/lib/api";
import {
  subscribeAnnouncements,
  type AnnouncementSseEvent,
} from "@/lib/announcement-events";

function encodeSse(event: AnnouncementSseEvent) {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!isApiUser(user)) return user;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      let closed = false;

      const send = (event: AnnouncementSseEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeSse(event)));
        } catch {
          cleanup();
        }
      };

      const unsubscribe = subscribeAnnouncements(send);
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
