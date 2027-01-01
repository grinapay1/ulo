"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Hash, Lock, MessageSquare, Plus, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { StartCallButton } from "@/components/chat/start-call-button";
import { useRealtime } from "@/components/realtime/provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import {
  addRoomMembersAction,
  createRoomAction,
  openDmAction,
  removeRoomMemberAction,
  sendChatMessageAction,
} from "@/lib/actions/chat";
import type { ChatChannelRecord, ChatMessageRecord, PublicUser, SessionUser } from "@/lib/types";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/dictionaries";
import { fmtDate } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

function sortChannels(list: ChatChannelRecord[]) {
  return [...list].sort((a, b) => {
    const rank = (kind: ChatChannelRecord["kind"]) =>
      kind === "public" ? 0 : kind === "room" ? 1 : 2;
    const byKind = rank(a.kind) - rank(b.kind);
    if (byKind !== 0) return byKind;
    if (a.kind === "public") return a.name.localeCompare(b.name);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function ChatRoom({
  user,
  channels: initialChannels,
  people,
  initialChannelId,
  initialMessages,
  callsEnabled = false,
}: {
  user: SessionUser;
  channels: ChatChannelRecord[];
  people: PublicUser[];
  initialChannelId: string | null;
  initialMessages: ChatMessageRecord[];
  callsEnabled?: boolean;
}) {
  const { t, locale } = useI18n();
  const { subscribe, setActiveChatChannel, chatUnreadByChannel, markChannelRead } = useRealtime();
  const [channels, setChannels] = useState(() => sortChannels(initialChannels));
  const [activeChannelId, setActiveChannelId] = useState(initialChannelId);
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingChannel, setLoadingChannel] = useState(false);
  const [dmOpen, setDmOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activeChannelIdRef = useRef(activeChannelId);
  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const activePeople = useMemo(
    () => people.filter((person) => person.status !== "disabled" && person.id !== user.id),
    [people, user.id],
  );
  const activeChannel = channels.find((channel) => channel.id === activeChannelId) ?? null;
  const publicChannels = channels.filter((channel) => channel.kind === "public");
  const rooms = channels.filter((channel) => channel.kind === "room");
  const dms = channels.filter((channel) => channel.kind === "dm");

  useEffect(() => {
    activeChannelIdRef.current = activeChannelId;
    setActiveChatChannel(activeChannelId);
    if (activeChannelId) markChannelRead(activeChannelId);
    return () => setActiveChatChannel(null);
  }, [activeChannelId, setActiveChatChannel, markChannelRead]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("channel");
    if (requested) setActiveChannelId(requested);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeChannelId]);

  useEffect(() => {
    if (!activeChannelId) return;

    let cancelled = false;
    const channelId = activeChannelId;
    const canUseBootstrap = channelId === initialChannelId;

    setLoadingChannel(true);
    if (canUseBootstrap) {
      setMessages(initialMessages);
    } else {
      setMessages([]);
    }

    async function loadChannel() {
      if (canUseBootstrap) {
        if (!cancelled) setLoadingChannel(false);
        return;
      }

      try {
        const response = await fetch(`/api/chat/channels/${channelId}/messages`, {
          credentials: "same-origin",
        });
        if (!response.ok) throw new Error("Could not load messages.");
        const data = (await response.json()) as { messages: ChatMessageRecord[] };
        if (!cancelled) setMessages(data.messages);
      } catch {
        if (!cancelled) {
          setMessages([]);
          toast.error(t.chat.loadConversationError);
        }
      } finally {
        if (!cancelled) setLoadingChannel(false);
      }
    }

    void loadChannel();
    return () => {
      cancelled = true;
    };
  }, [activeChannelId, initialChannelId, initialMessages, t]);

  useEffect(() => {
    return subscribe({
      onChat: (event) => {
        if (event.type === "channel.upserted") {
          setChannels((current) => sortChannels([...current.filter((item) => item.id !== event.channel.id), event.channel]));
          return;
        }
        if (event.type === "channel.removed") {
          setChannels((current) => current.filter((item) => item.id !== event.channelId));
          if (activeChannelIdRef.current === event.channelId) {
            setActiveChannelId((current) => (current === event.channelId ? initialChannelId : current));
          }
          return;
        }
        if (event.type !== "message") return;
        const message = event.message;
        setChannels((current) =>
          sortChannels(
            current.map((channel) =>
              channel.id === message.channelId
                ? { ...channel, updatedAt: message.createdAt }
                : channel,
            ),
          ),
        );
        if (activeChannelIdRef.current !== message.channelId) return;
        setMessages((current) => {
          if (current.some((item) => item.id === message.id)) return current;
          return [...current, message];
        });
      },
    });
  }, [subscribe, initialChannelId]);

  function upsertChannel(channel: ChatChannelRecord) {
    setChannels((current) => sortChannels([...current.filter((item) => item.id !== channel.id), channel]));
    setActiveChannelId(channel.id);
  }

  async function sendMessage() {
    if (!activeChannelId) return;
    const body = draft.trim();
    if (!body) return;

    setSending(true);
    setDraft("");
    try {
      const result = await sendChatMessageAction({ channelId: activeChannelId, body });
      if (!result.ok) {
        setDraft(body);
        toast.error(result.error);
        return;
      }
      setMessages((current) => {
        if (current.some((item) => item.id === result.message.id)) return current;
        return [...current, result.message];
      });
    } finally {
      setSending(false);
    }
  }

  const placeholder = activeChannel
    ? activeChannel.kind === "dm"
      ? fill(t.chat.placeholder.person, { name: activeChannel.displayName })
      : activeChannel.kind === "room"
        ? fill(t.chat.placeholder.person, { name: activeChannel.displayName })
        : fill(t.chat.placeholder.channel, { name: activeChannel.name })
    : t.chat.placeholder.generic;

  if (channels.length === 0) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <h1 className="font-heading text-2xl font-semibold sm:text-3xl">{t.chat.title}</h1>
        <p className="mt-2 text-sm text-ulo-ink/65">{t.chat.noConversations}</p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-ulo-line bg-ulo-card md:flex md:flex-col">
          <div className="border-b border-ulo-line px-4 py-4">
            <h1 className="font-heading text-xl font-semibold">{t.chat.title}</h1>
            <p className="mt-1 text-xs text-ulo-ink/55">{t.chat.subtitle}</p>
            <div className="mt-3 flex gap-2">
              <Button type="button" variant="secondary" className="flex-1 px-2 py-2 text-xs" onClick={() => setRoomOpen(true)}>
                <Plus size={14} />
                {t.chat.newRoomShort}
              </Button>
              <Button type="button" variant="secondary" className="flex-1 px-2 py-2 text-xs" onClick={() => setDmOpen(true)}>
                <MessageSquare size={14} />
                {t.chat.newDmShort}
              </Button>
            </div>
          </div>
          <nav className="flex-1 space-y-4 overflow-y-auto p-2" aria-label={t.chat.conversationsLabel}>
            <ChannelGroup title={t.chat.groups.channels}>
              {publicChannels.map((channel) => (
                <ChannelButton
                  key={channel.id}
                  channel={channel}
                  active={channel.id === activeChannelId}
                  unread={chatUnreadByChannel[channel.id] ?? 0}
                  onClick={() => setActiveChannelId(channel.id)}
                />
              ))}
            </ChannelGroup>
            <ChannelGroup title={t.chat.groups.rooms}>
              {rooms.length === 0 ? (
                <p className="px-3 py-1 text-xs text-ulo-ink/45">{t.chat.noRoomsYet}</p>
              ) : (
                rooms.map((channel) => (
                  <ChannelButton
                    key={channel.id}
                    channel={channel}
                    active={channel.id === activeChannelId}
                    unread={chatUnreadByChannel[channel.id] ?? 0}
                    onClick={() => setActiveChannelId(channel.id)}
                  />
                ))
              )}
            </ChannelGroup>
            <ChannelGroup title={t.chat.groups.directMessages}>
              {dms.length === 0 ? (
                <p className="px-3 py-1 text-xs text-ulo-ink/45">{t.chat.noDmsYet}</p>
              ) : (
                dms.map((channel) => (
                  <ChannelButton
                    key={channel.id}
                    channel={channel}
                    active={channel.id === activeChannelId}
                    unread={chatUnreadByChannel[channel.id] ?? 0}
                    onClick={() => setActiveChannelId(channel.id)}
                  />
                ))
              )}
            </ChannelGroup>
          </nav>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-ulo-mist/40">
          <header className="border-b border-ulo-line bg-ulo-card px-3 py-2.5 sm:px-5 sm:py-3">
            <div className="flex items-center gap-2 md:hidden">
              <div className="min-w-0 flex-1">
                <LabelSelect
                  channels={channels}
                  value={activeChannelId ?? ""}
                  onChange={setActiveChannelId}
                  onNewRoom={() => setRoomOpen(true)}
                  onNewDm={() => setDmOpen(true)}
                  onMembers={
                    activeChannel?.kind === "room" ? () => setMembersOpen(true) : undefined
                  }
                />
              </div>
              <StartCallButton
                channelId={activeChannelId}
                callsEnabled={callsEnabled}
                currentUserId={user.id}
                canEndCall={user.role === "admin" || user.role === "manager"}
              />
            </div>
            <div className="hidden items-start justify-between gap-3 md:flex">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <ChannelIcon kind={activeChannel?.kind ?? "public"} />
                  <h2 className="font-heading text-lg font-semibold">
                    {activeChannel?.displayName ?? t.chat.conversationFallback}
                  </h2>
                </div>
                {activeChannel?.description ? (
                  <p className="mt-1 text-xs text-ulo-ink/55">{activeChannel.description}</p>
                ) : activeChannel?.kind === "dm" ? (
                  <p className="mt-1 text-xs text-ulo-ink/55">{t.chat.privateMessage}</p>
                ) : activeChannel?.kind === "room" ? (
                  <p className="mt-1 text-xs text-ulo-ink/55">
                    {fill(
                      activeChannel.memberIds.length === 1
                        ? t.chat.memberCountOne
                        : t.chat.memberCountOther,
                      { count: activeChannel.memberIds.length },
                    )}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 gap-2">
                <StartCallButton
                  channelId={activeChannelId}
                  callsEnabled={callsEnabled}
                  currentUserId={user.id}
                  canEndCall={user.role === "admin" || user.role === "manager"}
                />
                {activeChannel?.kind === "room" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="shrink-0 px-3 py-2 text-xs"
                    onClick={() => setMembersOpen(true)}
                  >
                    <Users size={14} />
                    {t.chat.members}
                  </Button>
                ) : null}
              </div>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5">
            {loadingChannel ? (
              <p className="text-sm text-ulo-ink/55">{t.chat.loadingMessages}</p>
            ) : messages.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ulo-line bg-ulo-card px-4 py-8 text-center text-sm text-ulo-ink/55">
                {t.chat.noMessages}
              </p>
            ) : (
              <ul className="space-y-3">
                {messages.map((message) => {
                  const author = peopleById.get(message.authorId);
                  const mine = message.authorId === user.id;
                  return (
                    <motion.li
                      key={message.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn("flex gap-3", mine && "flex-row-reverse")}
                    >
                      <Avatar name={author?.name ?? t.chat.unknownAuthor} size="sm" />
                      <div
                        className={cn(
                          "max-w-[min(100%,28rem)] rounded-2xl px-3.5 py-2.5 shadow-sm",
                          mine ? "bg-ulo-gold text-white" : "border border-ulo-line bg-ulo-card",
                        )}
                      >
                        <div
                          className={cn(
                            "mb-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px]",
                            mine ? "text-white/80" : "text-ulo-ink/50",
                          )}
                        >
                          <span className="font-medium">{author?.name ?? t.chat.unknownAuthor}</span>
                          <time dateTime={message.createdAt} suppressHydrationWarning>
                            {fmtDate(message.createdAt, "d MMM · HH:mm", locale)}
                          </time>
                        </div>
                        <p className={cn("whitespace-pre-wrap text-sm leading-relaxed", mine ? "text-white" : "text-ulo-ink")}>
                          {message.body}
                        </p>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            className="border-t border-ulo-line bg-ulo-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <div className="flex gap-2">
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={placeholder}
                aria-label={t.chat.messageInputLabel}
                disabled={!activeChannelId || sending}
                className="min-h-11"
              />
              <Button
                type="submit"
                className="min-h-11 shrink-0 px-3 sm:px-4"
                disabled={!activeChannelId || sending || !draft.trim()}
              >
                <Send size={16} />
                <span className="hidden sm:inline">{t.chat.send}</span>
              </Button>
            </div>
          </form>
        </section>
      </div>

      <DmModal
        open={dmOpen}
        people={activePeople}
        onClose={() => setDmOpen(false)}
        onOpened={(channel) => {
          upsertChannel(channel);
          setDmOpen(false);
          toast.success(fill(t.chat.openedChatWith, { name: channel.displayName }));
        }}
      />
      <RoomModal
        open={roomOpen}
        people={activePeople}
        onClose={() => setRoomOpen(false)}
        onCreated={(channel) => {
          upsertChannel(channel);
          setRoomOpen(false);
          toast.success(fill(t.chat.createdRoomToast, { name: channel.displayName }));
        }}
      />
      {activeChannel?.kind === "room" ? (
        <MembersModal
          open={membersOpen}
          channel={activeChannel}
          user={user}
          people={people}
          activePeople={activePeople}
          onClose={() => setMembersOpen(false)}
          onUpdated={(channel) => {
            if (!channel) {
              const leftId = activeChannel.id;
              setChannels((current) => {
                const next = current.filter((item) => item.id !== leftId);
                setActiveChannelId(
                  next.find((item) => item.slug === "general")?.id ?? next[0]?.id ?? null,
                );
                return next;
              });
              setMembersOpen(false);
              toast.success(t.chat.leftRoom);
              return;
            }
            upsertChannel(channel);
          }}
        />
      ) : null}
    </div>
  );
}

function ChannelGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-ulo-ink/45">{title}</p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function ChannelIcon({ kind }: { kind: ChatChannelRecord["kind"] }) {
  if (kind === "dm") return <MessageSquare size={15} className="shrink-0 opacity-70" />;
  if (kind === "room") return <Lock size={15} className="shrink-0 opacity-70" />;
  return <Hash size={15} className="shrink-0 opacity-70" />;
}

function ChannelButton({
  channel,
  active,
  unread = 0,
  onClick,
}: {
  channel: ChatChannelRecord;
  active: boolean;
  unread?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition",
        active ? "bg-ulo-mist font-medium text-ulo-navy-deep" : "text-ulo-ink/75 hover:bg-ulo-mist/70",
      )}
    >
      <ChannelIcon kind={channel.kind} />
      <span className="min-w-0 flex-1 truncate">{channel.displayName}</span>
      {unread > 0 ? (
        <span className="rounded-full bg-ulo-gold px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </button>
  );
}

function LabelSelect({
  channels,
  value,
  onChange,
  onNewRoom,
  onNewDm,
  onMembers,
}: {
  channels: ChatChannelRecord[];
  value: string;
  onChange: (id: string) => void;
  onNewRoom: () => void;
  onNewDm: () => void;
  onMembers?: () => void;
}) {
  const { t } = useI18n();
  const publics = channels.filter((channel) => channel.kind === "public");
  const rooms = channels.filter((channel) => channel.kind === "room");
  const dms = channels.filter((channel) => channel.kind === "dm");

  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label={t.chat.conversationLabel}
        className="min-h-11 min-w-0 flex-1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <optgroup label={t.chat.groups.channels}>
          {publics.map((channel) => (
            <option key={channel.id} value={channel.id}>
              #{channel.displayName}
            </option>
          ))}
        </optgroup>
        {rooms.length > 0 ? (
          <optgroup label={t.chat.groups.rooms}>
            {rooms.map((channel) => (
              <option key={channel.id} value={channel.id}>
                {channel.displayName}
              </option>
            ))}
          </optgroup>
        ) : null}
        {dms.length > 0 ? (
          <optgroup label={t.chat.groups.directMessages}>
            {dms.map((channel) => (
              <option key={channel.id} value={channel.id}>
                {channel.displayName}
              </option>
            ))}
          </optgroup>
        ) : null}
      </Select>
      {onMembers ? (
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 min-w-11 shrink-0 px-0"
          aria-label={t.chat.manageMembers}
          onClick={onMembers}
        >
          <Users size={18} />
        </Button>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        className="min-h-11 min-w-11 shrink-0 px-0"
        aria-label={t.chat.newRoom}
        onClick={onNewRoom}
      >
        <Plus size={18} />
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="min-h-11 min-w-11 shrink-0 px-0"
        aria-label={t.chat.newDm}
        onClick={onNewDm}
      >
        <MessageSquare size={18} />
      </Button>
    </div>
  );
}

function PersonPicker({
  people,
  selected,
  onToggle,
}: {
  people: PublicUser[];
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  const { t } = useI18n();
  if (people.length === 0) {
    return <p className="text-sm text-ulo-ink/55">{t.chat.picker.noStaff}</p>;
  }

  return (
    <ul className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-ulo-line p-1">
      {people.map((person) => {
        const checked = selected.has(person.id);
        return (
          <li key={person.id}>
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                checked ? "bg-ulo-mist" : "hover:bg-ulo-mist/60",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(person.id)}
                className="cursor-pointer accent-ulo-gold"
                aria-label={person.name}
              />
              <Avatar name={person.name} size="sm" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{person.name}</span>
                <span className="block truncate text-xs text-ulo-ink/50">{person.title}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function DmModal({
  open,
  people,
  onClose,
  onOpened,
}: {
  open: boolean;
  people: PublicUser[];
  onClose: () => void;
  onOpened: (channel: ChatChannelRecord) => void;
}) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelectedId("");
      setBusy(false);
    }
  }, [open]);

  async function submit() {
    if (!selectedId) {
      toast.error(t.chat.dm.pickSomeone);
      return;
    }
    setBusy(true);
    try {
      const result = await openDmAction({ userId: selectedId });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onOpened(result.channel);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title={t.chat.dm.title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {t.common.cancel}
          </Button>
          <Button type="button" onClick={() => void submit()} disabled={busy || !selectedId}>
            {t.chat.dm.openChat}
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-sm text-ulo-ink/65">{t.chat.dm.intro}</p>
      <ul className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-ulo-line p-1">
        {people.map((person) => {
          const selected = selectedId === person.id;
          return (
            <li key={person.id}>
              <button
                type="button"
                onClick={() => setSelectedId(person.id)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition",
                  selected ? "bg-ulo-mist font-medium" : "hover:bg-ulo-mist/60",
                )}
              >
                <Avatar name={person.name} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate">{person.name}</span>
                  <span className="block truncate text-xs text-ulo-ink/50">{person.title}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

function RoomModal({
  open,
  people,
  onClose,
  onCreated,
}: {
  open: boolean;
  people: PublicUser[];
  onClose: () => void;
  onCreated: (channel: ChatChannelRecord) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
      setSelected(new Set());
      setBusy(false);
    }
  }, [open]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submit() {
    setBusy(true);
    try {
      const result = await createRoomAction({
        name,
        description: description || undefined,
        memberIds: [...selected],
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onCreated(result.channel);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title={t.chat.room.title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {t.common.cancel}
          </Button>
          <Button type="button" onClick={() => void submit()} disabled={busy || !name.trim()}>
            {t.chat.room.create}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="room-name">{t.chat.room.nameLabel}</Label>
          <Input
            id="room-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.chat.room.namePlaceholder}
            maxLength={80}
          />
        </div>
        <div>
          <Label htmlFor="room-description">{t.chat.room.descriptionLabel}</Label>
          <Textarea
            id="room-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            maxLength={240}
          />
        </div>
        <div>
          <Label>{t.chat.room.addPeople}</Label>
          <PersonPicker people={people} selected={selected} onToggle={toggle} />
        </div>
      </div>
    </Modal>
  );
}

function MembersModal({
  open,
  channel,
  user,
  people,
  activePeople,
  onClose,
  onUpdated,
}: {
  open: boolean;
  channel: ChatChannelRecord;
  user: SessionUser;
  people: PublicUser[];
  activePeople: PublicUser[];
  onClose: () => void;
  onUpdated: (channel: ChatChannelRecord | null) => void;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const memberSet = useMemo(() => new Set(channel.memberIds), [channel.memberIds]);
  const members = channel.memberIds
    .map((id) => people.find((person) => person.id === id))
    .filter((person): person is PublicUser => Boolean(person));
  const candidates = activePeople.filter((person) => !memberSet.has(person.id));
  const isCreator = channel.createdById === user.id;

  useEffect(() => {
    if (!open) {
      setSelected(new Set());
      setBusy(false);
    }
  }, [open]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function addMembers() {
    if (selected.size === 0) {
      toast.error(t.chat.membersModal.pickOne);
      return;
    }
    setBusy(true);
    try {
      const result = await addRoomMembersAction({
        channelId: channel.id,
        memberIds: [...selected],
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSelected(new Set());
      onUpdated(result.channel);
      toast.success(t.chat.membersModal.peopleAdded);
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string) {
    setBusy(true);
    try {
      const result = await removeRoomMemberAction({ channelId: channel.id, userId });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onUpdated(result.channel);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title={fill(t.chat.membersModal.title, { name: channel.displayName })}
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {t.chat.membersModal.done}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <ul className="space-y-2">
          {members.map((person) => {
            const canRemove =
              person.id === user.id || (isCreator && person.id !== channel.createdById);
            return (
              <li
                key={person.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-ulo-line px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={person.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {person.name}
                      {person.id === channel.createdById ? (
                        <span className="ml-2 text-xs font-normal text-ulo-ink/45">{t.chat.membersModal.creator}</span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-ulo-ink/50">{person.title}</p>
                  </div>
                </div>
                {canRemove ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="shrink-0 px-2 py-1.5 text-xs text-red-700"
                    disabled={busy}
                    onClick={() => void removeMember(person.id)}
                  >
                    {person.id === user.id ? t.chat.membersModal.leave : t.chat.membersModal.remove}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>

        {candidates.length > 0 ? (
          <div>
            <Label>{t.chat.room.addPeople}</Label>
            <PersonPicker people={candidates} selected={selected} onToggle={toggle} />
            <Button
              type="button"
              className="mt-3"
              disabled={busy || selected.size === 0}
              onClick={() => void addMembers()}
            >
              {t.chat.membersModal.addToRoom}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-ulo-ink/55">{t.chat.membersModal.everyoneIn}</p>
        )}
      </div>
    </Modal>
  );
}
