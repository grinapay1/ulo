import { Suspense } from "react";
import { ChatRoom } from "@/components/chat/chat-room";
import { PageSkeleton } from "@/components/page-skeleton";
import { callsConfigured } from "@/lib/calls";
import { getChatBundle, requirePageUser } from "@/lib/queries";

async function ChatContent() {
  const user = await requirePageUser();
  const { channels, people, initialChannelId, initialMessages } = await getChatBundle(user.id);
  return (
    <ChatRoom
      user={user}
      channels={channels}
      people={people}
      initialChannelId={initialChannelId}
      initialMessages={initialMessages}
      callsEnabled={await callsConfigured()}
    />
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ChatContent />
    </Suspense>
  );
}
