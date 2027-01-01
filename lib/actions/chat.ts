"use server";

import { z } from "zod";
import {
  addChatRoomMembers,
  canAccessChatChannel,
  createChatMessage,
  createChatRoom,
  getOrCreateDm,
  removeChatRoomMember,
} from "@/lib/chat-store";
import { notifyChatChannelRecord, notifyChatChannelRemoved, notifyChatMessage } from "@/lib/chat-notify";
import { requireSessionUser } from "@/lib/session";
import type { ChatChannelRecord, ChatMessageRecord } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export type ChatActionResult =
  | { ok: true; message: ChatMessageRecord }
  | { ok: false; error: string };

export type ChatChannelActionResult =
  | { ok: true; channel: ChatChannelRecord }
  | { ok: false; error: string };

export type ChatChannelMaybeResult =
  | { ok: true; channel: ChatChannelRecord | null }
  | { ok: false; error: string };

const messageSchema = z.object({
  channelId: z.string().min(1),
  body: z.string().trim().min(1, "Write a message first.").max(4000, "Keep messages under 4000 characters."),
});

const dmSchema = z.object({
  userId: z.string().min(1),
});

const roomSchema = z.object({
  name: z.string().trim().min(1, "Give the room a name.").max(80, "Keep room names under 80 characters."),
  description: z.string().trim().max(240, "Keep descriptions under 240 characters.").optional(),
  memberIds: z.array(z.string().min(1)).max(50).default([]),
});

const membersSchema = z.object({
  channelId: z.string().min(1),
  memberIds: z.array(z.string().min(1)).min(1, "Pick at least one person.").max(50),
});

const removeMemberSchema = z.object({
  channelId: z.string().min(1),
  userId: z.string().min(1),
});

export async function sendChatMessageAction(input: {
  channelId: string;
  body: string;
}): Promise<ChatActionResult> {
  const session = await requireSessionUser();
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check your message.") };
  }

  const allowed = await canAccessChatChannel(parsed.data.channelId, session.id);
  if (!allowed) return { ok: false, error: await loc("You do not have access to that conversation.") };

  const message = await createChatMessage({
    channelId: parsed.data.channelId,
    authorId: session.id,
    body: parsed.data.body,
  });
  await notifyChatMessage(parsed.data.channelId, message);
  return { ok: true, message };
}

export async function openDmAction(input: { userId: string }): Promise<ChatChannelActionResult> {
  const session = await requireSessionUser();
  const parsed = dmSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Pick someone to message.") };
  }

  try {
    const channel = await getOrCreateDm({
      viewerId: session.id,
      otherUserId: parsed.data.userId,
    });
    await notifyChatChannelRecord(channel);
    return { ok: true, channel };
  } catch (error) {
    return { ok: false, error: await loc(error instanceof Error ? error.message : "Could not open that DM.") };
  }
}

export async function createRoomAction(input: {
  name: string;
  description?: string;
  memberIds: string[];
}): Promise<ChatChannelActionResult> {
  const session = await requireSessionUser();
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the room details.") };
  }

  try {
    const channel = await createChatRoom({
      name: parsed.data.name,
      description: parsed.data.description,
      createdById: session.id,
      memberIds: parsed.data.memberIds,
    });
    await notifyChatChannelRecord(channel);
    return { ok: true, channel };
  } catch (error) {
    return { ok: false, error: await loc(error instanceof Error ? error.message : "Could not create that room.") };
  }
}

export async function addRoomMembersAction(input: {
  channelId: string;
  memberIds: string[];
}): Promise<ChatChannelActionResult> {
  const session = await requireSessionUser();
  const parsed = membersSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Pick people to add.") };
  }

  try {
    const channel = await addChatRoomMembers({
      channelId: parsed.data.channelId,
      actorId: session.id,
      memberIds: parsed.data.memberIds,
    });
    await notifyChatChannelRecord(channel);
    return { ok: true, channel };
  } catch (error) {
    return { ok: false, error: await loc(error instanceof Error ? error.message : "Could not add people.") };
  }
}

export async function removeRoomMemberAction(input: {
  channelId: string;
  userId: string;
}): Promise<ChatChannelMaybeResult> {
  const session = await requireSessionUser();
  const parsed = removeMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Could not update members.") };
  }

  try {
    const channel = await removeChatRoomMember({
      channelId: parsed.data.channelId,
      actorId: session.id,
      userId: parsed.data.userId,
    });
    await notifyChatChannelRemoved(parsed.data.channelId, [parsed.data.userId]);
    if (channel) await notifyChatChannelRecord(channel);
    return { ok: true, channel };
  } catch (error) {
    return { ok: false, error: await loc(error instanceof Error ? error.message : "Could not update members.") };
  }
}
