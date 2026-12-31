import "server-only";

import {
  publishChatChannelRemoved,
  publishChatChannelUpsert,
  publishChatMessage,
} from "@/lib/chat-events";
import { getChatChannelById } from "@/lib/chat-store";
import { notifyChatMessagePush } from "@/lib/push-notify";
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

  // Background push for people who don't have Ulo open right now.
  // Fire-and-forget: it never blocks or fails the message send.
  void notifyChatMessagePush(channel, message).catch(() => undefined);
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
