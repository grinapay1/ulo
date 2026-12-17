import "server-only";

import type { ChatChannelRecord, ChatMessageRecord } from "@/lib/types";

export type ChatSseEvent =
  | { type: "message"; message: ChatMessageRecord }
  | { type: "channel.upserted"; channel: ChatChannelRecord }
  | { type: "channel.removed"; channelId: string }
  | { type: "ping" };

type Listener = (event: ChatSseEvent) => void;

const globalForChat = globalThis as typeof globalThis & {
  __uloChatListeners?: Map<string, Set<Listener>>;
  __uloChatInboxListeners?: Map<string, Set<Listener>>;
};

const channelListeners =
  globalForChat.__uloChatListeners ??
  (globalForChat.__uloChatListeners = new Map<string, Set<Listener>>());

const inboxListeners =
  globalForChat.__uloChatInboxListeners ??
  (globalForChat.__uloChatInboxListeners = new Map<string, Set<Listener>>());

function addListener(map: Map<string, Set<Listener>>, key: string, listener: Listener) {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) map.delete(key);
  };
}

function emit(map: Map<string, Set<Listener>>, key: string, event: ChatSseEvent) {
  const set = map.get(key);
  if (!set) return;
  for (const listener of set) {
    try {
      listener(event);
    } catch {
      // Drop broken listeners; unsubscribe handles cleanup on disconnect.
    }
  }
}

export function subscribeChatChannel(channelId: string, listener: Listener) {
  return addListener(channelListeners, channelId, listener);
}

export function subscribeChatInbox(userId: string, listener: Listener) {
  return addListener(inboxListeners, userId, listener);
}

export function publishChatMessage(
  channelId: string,
  message: ChatMessageRecord,
  options?: { recipientIds?: string[]; broadcast?: boolean },
) {
  const event: ChatSseEvent = { type: "message", message };
  emit(channelListeners, channelId, event);

  if (options?.broadcast) {
    for (const userId of inboxListeners.keys()) {
      emit(inboxListeners, userId, event);
    }
    return;
  }

  for (const userId of options?.recipientIds ?? []) {
    emit(inboxListeners, userId, event);
  }
}

export function publishChatChannelUpsert(userId: string, channel: ChatChannelRecord) {
  emit(inboxListeners, userId, { type: "channel.upserted", channel });
}

export function publishChatChannelRemoved(userId: string, channelId: string) {
  emit(inboxListeners, userId, { type: "channel.removed", channelId });
}
