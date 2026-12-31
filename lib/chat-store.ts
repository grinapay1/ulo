import "server-only";

import { createId, DEFAULT_COMPANY_ID, ensureSeeded, timestamp } from "@/lib/store";
import { getPrisma } from "@/lib/prisma";
import type { ChatChannelKind, ChatChannelRecord, ChatMessageRecord } from "@/lib/types";

const DEFAULT_CHANNELS = [
  {
    id: "channel-general",
    name: "general",
    slug: "general",
    description: "House-wide updates and everyday talk.",
  },
  {
    id: "channel-operations",
    name: "operations",
    slug: "operations",
    description: "Ops coordination across teams.",
  },
  {
    id: "channel-people",
    name: "people",
    slug: "people",
    description: "People team notes and staff support.",
  },
] as const;

type ChannelRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  kind: ChatChannelKind;
  dmKey: string | null;
  companyId: string | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
  members: { userId: string; user: { id: string; name: string } }[];
};

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "room"
  );
}

function dmKeyFor(userIdA: string, userIdB: string) {
  return [userIdA, userIdB].sort().join(":");
}

function mapChannel(channel: ChannelRow, viewerId: string): ChatChannelRecord {
  const memberIds = channel.members.map((member) => member.userId);
  let displayName = channel.name;
  if (channel.kind === "dm") {
    const other = channel.members.find((member) => member.userId !== viewerId);
    displayName = other?.user.name ?? "Direct message";
  }

  return {
    id: channel.id,
    name: channel.name,
    slug: channel.slug,
    description: channel.description,
    kind: channel.kind,
    displayName,
    memberIds,
    companyId: channel.companyId ?? null,
    createdById: channel.createdById,
    createdAt: channel.createdAt.toISOString(),
    updatedAt: channel.updatedAt.toISOString(),
  };
}

function mapMessage(message: {
  id: string;
  channelId: string;
  authorId: string;
  body: string;
  createdAt: Date;
}): ChatMessageRecord {
  return {
    id: message.id,
    channelId: message.channelId,
    authorId: message.authorId,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
  };
}

async function companyOfUser(userId: string): Promise<string> {
  const user = await getPrisma().user.findUnique({ where: { id: userId }, select: { companyId: true } });
  return user?.companyId ?? DEFAULT_COMPANY_ID;
}

const channelInclude = {
  members: {
    include: { user: { select: { id: true, name: true } } },
  },
} as const;

const CHAT_SEED_LOCK_KEY = 872315;
let chatSeeding: Promise<void> | null = null;

export async function ensureChatChannels(companyId: string | null = DEFAULT_COMPANY_ID) {
  await ensureSeeded();
  if (chatSeeding) return chatSeeding;

  chatSeeding = (async () => {
    const prisma = getPrisma();
    const existing = await prisma.chatChannel.findFirst({
      where: { companyId: companyId ?? DEFAULT_COMPANY_ID, slug: "general" },
    });
    if (existing) return;

    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${CHAT_SEED_LOCK_KEY})`;
        const locked = await tx.chatChannel.findFirst({
          where: { companyId: companyId ?? DEFAULT_COMPANY_ID, slug: "general" },
        });
        if (locked) return;

        const stamp = new Date();
        const isDefault = (companyId ?? DEFAULT_COMPANY_ID) === DEFAULT_COMPANY_ID;
        await tx.chatChannel.createMany({
          data: DEFAULT_CHANNELS.map((channel) => ({
            id: isDefault ? channel.id : createId("channel"),
            name: channel.name,
            slug: channel.slug,
            description: channel.description,
            kind: "public",
            companyId: companyId ?? DEFAULT_COMPANY_ID,
            createdAt: stamp,
            updatedAt: stamp,
          })),
        });

        const admin = await tx.user.findFirst({
          where: { role: "admin", status: { not: "disabled" }, companyId: companyId ?? DEFAULT_COMPANY_ID },
          orderBy: { createdAt: "asc" },
        });
        if (admin) {
          const general = await tx.chatChannel.findFirst({
            where: { companyId: companyId ?? DEFAULT_COMPANY_ID, slug: "general" },
          });
          if (general) await tx.chatMessage.create({
            data: {
              id: createId("msg"),
              channelId: general.id,
              authorId: admin.id,
              body: "Welcome to Ulo chat. This room is for the whole house.",
              createdAt: stamp,
            },
          });
        }
      },
      { timeout: 15_000, maxWait: 10_000 },
    );
  })().finally(() => {
    chatSeeding = null;
  });

  return chatSeeding;
}

export async function canAccessChatChannel(channelId: string, userId: string): Promise<boolean> {
  await ensureChatChannels();
  const channel = await getPrisma().chatChannel.findUnique({
    where: { id: channelId },
    select: {
      kind: true,
      companyId: true,
      members: { where: { userId }, select: { id: true } },
    },
  });
  if (!channel) return false;
  // Company isolation: a channel from another company is never accessible.
  const viewerCompanyId = await companyOfUser(userId);
  if ((channel.companyId ?? DEFAULT_COMPANY_ID) !== viewerCompanyId) return false;
  if (channel.kind === "public") return true;
  return channel.members.length > 0;
}

export async function listChatChannelsForUser(
  userId: string,
  companyId?: string | null,
): Promise<ChatChannelRecord[]> {
  await ensureChatChannels(companyId);
  const channels = await getPrisma().chatChannel.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      OR: [{ kind: "public" }, { members: { some: { userId } } }],
    },
    include: channelInclude,
    orderBy: [{ kind: "asc" }, { updatedAt: "desc" }, { name: "asc" }],
  });

  const mapped = channels.map((channel) => mapChannel(channel, userId));
  mapped.sort((a, b) => {
    const rank = (kind: ChatChannelKind) => (kind === "public" ? 0 : kind === "room" ? 1 : 2);
    const byKind = rank(a.kind) - rank(b.kind);
    if (byKind !== 0) return byKind;
    if (a.kind === "public") return a.name.localeCompare(b.name);
    return b.updatedAt.localeCompare(a.updatedAt);
  });
  return mapped;
}

/** @deprecated Prefer listChatChannelsForUser — kept for scripts that list everything. */
export async function listChatChannels(): Promise<ChatChannelRecord[]> {
  await ensureChatChannels();
  const channels = await getPrisma().chatChannel.findMany({
    where: { kind: "public" },
    include: channelInclude,
    orderBy: { name: "asc" },
  });
  return channels.map((channel) => mapChannel(channel, ""));
}

export async function getChatChannelById(
  id: string,
  viewerId?: string,
): Promise<ChatChannelRecord | null> {
  await ensureChatChannels();
  const channel = await getPrisma().chatChannel.findUnique({
    where: { id },
    include: channelInclude,
  });
  if (!channel) return null;
  return mapChannel(channel, viewerId ?? channel.createdById ?? "");
}

export async function listChatMessages(
  channelId: string,
  {
    limit = 100,
    viewerId,
  }: { limit?: number; viewerId?: string } = {},
): Promise<ChatMessageRecord[]> {
  await ensureChatChannels();
  // Company safety lives here, not only in callers: when a viewer is given,
  // messages are only returned if that viewer may access the channel —
  // canAccessChatChannel rejects channels from another company outright.
  // Callers that list messages for a signed-in user must pass viewerId.
  if (viewerId && !(await canAccessChatChannel(channelId, viewerId))) return [];
  const messages = await getPrisma().chatMessage.findMany({
    where: { channelId },
    orderBy: { createdAt: "asc" },
    take: Math.min(Math.max(limit, 1), 200),
  });
  return messages.map(mapMessage);
}

export async function createChatMessage(input: {
  channelId: string;
  authorId: string;
  body: string;
}): Promise<ChatMessageRecord> {
  await ensureChatChannels();
  const created = await getPrisma().chatMessage.create({
    data: {
      id: createId("msg"),
      channelId: input.channelId,
      authorId: input.authorId,
      body: input.body,
      createdAt: new Date(timestamp()),
    },
  });
  await getPrisma().chatChannel.update({
    where: { id: input.channelId },
    data: { updatedAt: new Date() },
  });
  return mapMessage(created);
}

export async function getOrCreateDm(input: {
  viewerId: string;
  otherUserId: string;
}): Promise<ChatChannelRecord> {
  await ensureChatChannels();
  if (input.viewerId === input.otherUserId) {
    throw new Error("You cannot start a DM with yourself.");
  }

  const prisma = getPrisma();
  const viewerCompanyId = await companyOfUser(input.viewerId);
  const other = await prisma.user.findFirst({
    where: { id: input.otherUserId, status: { not: "disabled" }, companyId: viewerCompanyId },
    select: { id: true, name: true },
  });
  if (!other) throw new Error("That person was not found.");

  const dmKey = dmKeyFor(input.viewerId, input.otherUserId);
  const existing = await prisma.chatChannel.findUnique({
    where: { dmKey },
    include: channelInclude,
  });
  if (existing) return mapChannel(existing, input.viewerId);

  const stamp = new Date();
  const channelId = createId("dm");
  const created = await prisma.$transaction(async (tx) => {
    const channel = await tx.chatChannel.create({
      data: {
        id: channelId,
        name: "direct",
        slug: `dm-${dmKey.replace(/:/g, "-")}`,
        description: "",
        kind: "dm",
        companyId: await companyOfUser(input.viewerId),
        dmKey,
        createdById: input.viewerId,
        createdAt: stamp,
        updatedAt: stamp,
        members: {
          create: [
            { id: createId("cm"), userId: input.viewerId, joinedAt: stamp },
            { id: createId("cm"), userId: input.otherUserId, joinedAt: stamp },
          ],
        },
      },
      include: channelInclude,
    });
    return channel;
  });

  return mapChannel(created, input.viewerId);
}

export async function createChatRoom(input: {
  name: string;
  description?: string;
  createdById: string;
  memberIds: string[];
}): Promise<ChatChannelRecord> {
  await ensureChatChannels();
  const name = input.name.trim();
  if (!name) throw new Error("Give the room a name.");

  const prisma = getPrisma();
  const uniqueMemberIds = [...new Set([input.createdById, ...(input.memberIds ?? [])])];
  const creatorCompanyId = await companyOfUser(input.createdById);
  const people = await prisma.user.findMany({
    where: { id: { in: uniqueMemberIds }, status: { not: "disabled" }, companyId: creatorCompanyId },
    select: { id: true },
  });
  if (people.length !== uniqueMemberIds.length) {
    throw new Error("One or more people could not be added.");
  }

  const stamp = new Date();
  const channelId = createId("room");
  const baseSlug = slugify(name);
  let slug = baseSlug;
  let attempt = 0;
  while (
    await prisma.chatChannel.findFirst({
      where: { slug, companyId: creatorCompanyId },
      select: { id: true },
    })
  ) {
    attempt += 1;
    slug = `${baseSlug}-${attempt}`;
  }

  const created = await prisma.chatChannel.create({
    data: {
      id: channelId,
      name,
      slug,
      description: input.description?.trim() ?? "",
      kind: "room",
      companyId: creatorCompanyId,
      createdById: input.createdById,
      createdAt: stamp,
      updatedAt: stamp,
      members: {
        create: uniqueMemberIds.map((userId) => ({
          id: createId("cm"),
          userId,
          joinedAt: stamp,
        })),
      },
    },
    include: channelInclude,
  });

  return mapChannel(created, input.createdById);
}

export async function addChatRoomMembers(input: {
  channelId: string;
  actorId: string;
  memberIds: string[];
}): Promise<ChatChannelRecord> {
  await ensureChatChannels();
  const prisma = getPrisma();
  const channel = await prisma.chatChannel.findUnique({
    where: { id: input.channelId },
    include: channelInclude,
  });
  if (!channel || channel.kind !== "room") throw new Error("That room was not found.");
  if (!channel.members.some((member) => member.userId === input.actorId)) {
    throw new Error("You are not in this room.");
  }

  const existing = new Set(channel.members.map((member) => member.userId));
  const toAdd = [...new Set(input.memberIds)].filter((id) => !existing.has(id));
  if (toAdd.length === 0) return mapChannel(channel, input.actorId);

  const actorCompanyId = await companyOfUser(input.actorId);
  const people = await prisma.user.findMany({
    where: { id: { in: toAdd }, status: { not: "disabled" }, companyId: actorCompanyId },
    select: { id: true },
  });
  if (people.length !== toAdd.length) {
    throw new Error("One or more people could not be added.");
  }

  const stamp = new Date();
  await prisma.$transaction([
    prisma.chatChannelMember.createMany({
      data: toAdd.map((userId) => ({
        id: createId("cm"),
        channelId: input.channelId,
        userId,
        joinedAt: stamp,
      })),
    }),
    prisma.chatChannel.update({
      where: { id: input.channelId },
      data: { updatedAt: stamp },
    }),
  ]);

  const refreshed = await prisma.chatChannel.findUniqueOrThrow({
    where: { id: input.channelId },
    include: channelInclude,
  });
  return mapChannel(refreshed, input.actorId);
}

export async function removeChatRoomMember(input: {
  channelId: string;
  actorId: string;
  userId: string;
}): Promise<ChatChannelRecord | null> {
  await ensureChatChannels();
  const prisma = getPrisma();
  const channel = await prisma.chatChannel.findUnique({
    where: { id: input.channelId },
    include: channelInclude,
  });
  if (!channel || channel.kind !== "room") throw new Error("That room was not found.");

  const isMember = channel.members.some((member) => member.userId === input.actorId);
  if (!isMember) throw new Error("You are not in this room.");

  const removingSelf = input.actorId === input.userId;
  const isCreator = channel.createdById === input.actorId;
  if (!removingSelf && !isCreator) {
    throw new Error("Only the room creator can remove other people.");
  }

  await prisma.chatChannelMember.deleteMany({
    where: { channelId: input.channelId, userId: input.userId },
  });

  const remaining = await prisma.chatChannelMember.count({ where: { channelId: input.channelId } });
  if (remaining === 0) {
    await prisma.chatChannel.delete({ where: { id: input.channelId } });
    return null;
  }

  const refreshed = await prisma.chatChannel.findUniqueOrThrow({
    where: { id: input.channelId },
    include: channelInclude,
  });
  return mapChannel(refreshed, input.actorId);
}
