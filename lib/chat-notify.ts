import "server-only";

import {
  publishChatChannelRemoved,
  publishChatChannelUpsert,
  publishChatMessage,
} from "@/lib/chat-events";
import { getChatChannelById } from "@/lib/chat-store";
import type { ChatChannelRecord, ChatMessageRecord } from "@/lib/types";

export async function notifyChatMessage(channelId: string, message: ChatMessageRecord) {
  const channel = await getChatChannelById(channelId);
  if (!channel) {
    publishChatMessage(channelId, message);
    return;
  }

  publishChatMessage(channelId, message, {
    broadcast: channel.kind === "public",
    recipientIds: channel.kind === "public" ? undefined : channel.memberIds,
  });
}

export async function notifyChatChannelUpsert(channelId: string, memberIds: string[]) {
  const unique = [...new Set(memberIds)];
  await Promise.all(
    unique.map(async (userId) => {
      const channel = await getChatChannelById(channelId, userId);
      if (channel) publishChatChannelUpsert(userId, channel);
    }),
  );
}

export async function notifyChatChannelRemoved(channelId: string, memberIds: string[]) {
  for (const userId of [...new Set(memberIds)]) {
    publishChatChannelRemoved(userId, channelId);
  }
}

export async function notifyChatChannelRecord(channel: ChatChannelRecord) {
  await notifyChatChannelUpsert(channel.id, channel.memberIds);
}
