"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useEffectEvent,
} from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/client";
import type { AnnouncementRecord, ChatChannelRecord, ChatMessageRecord, SessionUser } from "@/lib/types";

export type AnnouncementRealtimeEvent =
  | { type: "announcement.created"; announcement: AnnouncementRecord }
  | { type: "announcement.updated"; announcement: AnnouncementRecord }
  | { type: "announcement.deleted"; id: string };

export type ChatRealtimeEvent =
  | { type: "message"; message: ChatMessageRecord }
  | { type: "channel.upserted"; channel: ChatChannelRecord }
  | { type: "channel.removed"; channelId: string };

type RealtimeListener = {
  onAnnouncement?: (event: AnnouncementRealtimeEvent) => void;
  onChat?: (event: ChatRealtimeEvent) => void;
};

type RealtimeContextValue = {
  announcementUnread: number;
  chatUnreadTotal: number;
  chatUnreadByChannel: Record<string, number>;
  markAnnouncementsSeen: () => void;
  markChannelRead: (channelId: string) => void;
  setActiveChatChannel: (channelId: string | null) => void;
  subscribe: (listener: RealtimeListener) => () => void;
};

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

const STORAGE_PREFIX = "ulo:realtime:";

type StoredUnread = {
  announcements: number;
  chat: Record<string, number>;
};

function storageKey(userId: string) {
  return `${STORAGE_PREFIX}${userId}`;
}

function readStoredUnread(userId: string): StoredUnread {
  if (typeof window === "undefined") return { announcements: 0, chat: {} };
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return { announcements: 0, chat: {} };
    const parsed = JSON.parse(raw) as StoredUnread;
    return {
      announcements: typeof parsed.announcements === "number" ? parsed.announcements : 0,
      chat: parsed.chat && typeof parsed.chat === "object" ? parsed.chat : {},
    };
  } catch {
    return { announcements: 0, chat: {} };
  }
}

function writeStoredUnread(userId: string, value: StoredUnread) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(value));
  } catch {
    // ignore quota / private mode
  }
}

function previewMessage(body: string) {
  const trimmed = body.trim().replace(/\s+/g, " ");
  return trimmed.length > 72 ? `${trimmed.slice(0, 69)}…` : trimmed;
}

export function RealtimeProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { t } = useI18n();
  const tRef = useRef(t.common.realtime);
  tRef.current = t.common.realtime;
  const pathnameRef = useRef(pathname);
  const activeChatChannelRef = useRef<string | null>(null);
  const listenersRef = useRef(new Set<RealtimeListener>());

  const [announcementUnread, setAnnouncementUnread] = useState(0);
  const [chatUnreadByChannel, setChatUnreadByChannel] = useState<Record<string, number>>({});

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const stored = readStoredUnread(user.id);
    setAnnouncementUnread(stored.announcements);
    setChatUnreadByChannel(stored.chat);
  }, [user.id]);

  useEffect(() => {
    writeStoredUnread(user.id, { announcements: announcementUnread, chat: chatUnreadByChannel });
  }, [user.id, announcementUnread, chatUnreadByChannel]);

  const subscribe = useCallback((listener: RealtimeListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const markAnnouncementsSeen = useCallback(() => {
    setAnnouncementUnread(0);
  }, []);

  const markChannelRead = useCallback((channelId: string) => {
    setChatUnreadByChannel((current) => {
      if (!current[channelId]) return current;
      const next = { ...current };
      delete next[channelId];
      return next;
    });
  }, []);

  const setActiveChatChannel = useCallback(
    (channelId: string | null) => {
      activeChatChannelRef.current = channelId;
      if (channelId) markChannelRead(channelId);
    },
    [markChannelRead],
  );

  const onAnnouncementEvent = useEffectEvent((event: AnnouncementRealtimeEvent) => {
    for (const listener of listenersRef.current) {
      listener.onAnnouncement?.(event);
    }

    if (event.type !== "announcement.created") return;
    if (event.announcement.authorId === user.id) return;

    const onAnnouncements = pathnameRef.current.startsWith("/announcements");
    if (onAnnouncements) {
      markAnnouncementsSeen();
      return;
    }

    setAnnouncementUnread((count) => count + 1);
    toast.message(event.announcement.title, {
      description: tRef.current.newAnnouncement,
      action: {
        label: tRef.current.open,
        onClick: () => {
          window.location.assign("/announcements");
        },
      },
      id: `announcement-${event.announcement.id}`,
    });
  });

  const onChatEvent = useEffectEvent((event: ChatRealtimeEvent) => {
    for (const listener of listenersRef.current) {
      listener.onChat?.(event);
    }

    if (event.type === "channel.removed") {
      markChannelRead(event.channelId);
      return;
    }

    if (event.type !== "message") return;
    const message = event.message;
    if (message.authorId === user.id) return;

    const onChatPage = pathnameRef.current.startsWith("/chat");
    const viewingChannel = activeChatChannelRef.current === message.channelId;

    if (onChatPage && viewingChannel) {
      markChannelRead(message.channelId);
      return;
    }

    setChatUnreadByChannel((current) => ({
      ...current,
      [message.channelId]: (current[message.channelId] ?? 0) + 1,
    }));

    if (!onChatPage || !viewingChannel) {
      toast.message(tRef.current.newMessage, {
        description: previewMessage(message.body),
        action: {
          label: tRef.current.openChat,
          onClick: () => {
            window.location.assign(`/chat?channel=${encodeURIComponent(message.channelId)}`);
          },
        },
        id: `chat-${message.id}`,
      });
    }
  });

  useEffect(() => {
    if (pathname.startsWith("/announcements")) {
      markAnnouncementsSeen();
    }
  }, [pathname, markAnnouncementsSeen]);

  useEffect(() => {
    const flags = window as Window & {
      __uloRealtime?: { announcements: boolean; inbox: boolean };
    };
    flags.__uloRealtime = { announcements: false, inbox: false };

    const announcementSource = new EventSource("/api/announcements/stream");
    announcementSource.onopen = () => {
      flags.__uloRealtime = { ...(flags.__uloRealtime ?? { announcements: false, inbox: false }), announcements: true };
    };
    announcementSource.onmessage = (messageEvent) => {
      try {
        const payload = JSON.parse(messageEvent.data) as AnnouncementRealtimeEvent | { type: string };
        if (
          payload.type === "announcement.created" ||
          payload.type === "announcement.updated" ||
          payload.type === "announcement.deleted"
        ) {
          onAnnouncementEvent(payload as AnnouncementRealtimeEvent);
        }
      } catch {
        // ignore malformed events
      }
    };

    const inboxSource = new EventSource("/api/chat/inbox/stream");
    inboxSource.onopen = () => {
      flags.__uloRealtime = { ...(flags.__uloRealtime ?? { announcements: false, inbox: false }), inbox: true };
    };
    inboxSource.onmessage = (messageEvent) => {
      try {
        const payload = JSON.parse(messageEvent.data) as ChatRealtimeEvent | { type: string };
        if (
          payload.type === "message" ||
          payload.type === "channel.upserted" ||
          payload.type === "channel.removed"
        ) {
          onChatEvent(payload as ChatRealtimeEvent);
        }
      } catch {
        // ignore malformed events
      }
    };

    return () => {
      flags.__uloRealtime = { announcements: false, inbox: false };
      announcementSource.close();
      inboxSource.close();
    };
  }, [user.id]);

  const chatUnreadTotal = useMemo(
    () => Object.values(chatUnreadByChannel).reduce((sum, count) => sum + count, 0),
    [chatUnreadByChannel],
  );

  const value = useMemo<RealtimeContextValue>(
    () => ({
      announcementUnread,
      chatUnreadTotal,
      chatUnreadByChannel,
      markAnnouncementsSeen,
      markChannelRead,
      setActiveChatChannel,
      subscribe,
    }),
    [
      announcementUnread,
      chatUnreadTotal,
      chatUnreadByChannel,
      markAnnouncementsSeen,
      markChannelRead,
      setActiveChatChannel,
      subscribe,
    ],
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const value = useContext(RealtimeContext);
  if (!value) {
    throw new Error("useRealtime must be used within RealtimeProvider");
  }
  return value;
}

export function useOptionalRealtime() {
  return useContext(RealtimeContext);
}
