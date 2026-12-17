import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { listAnnouncements } from "@/lib/announcement-store";
import { listChatChannelsForUser, listChatMessages } from "@/lib/chat-store";
import { getSessionUser } from "@/lib/session";
import { listComments, listPublicUsers, listTasks } from "@/lib/store";
import type {
  AnnouncementRecord,
  ChatChannelRecord,
  ChatMessageRecord,
  PublicUser,
  SessionUser,
  TaskComment,
  TaskRecord,
} from "@/lib/types";

export async function requirePageUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export const getDirectory = cache(async (): Promise<PublicUser[]> => {
  return listPublicUsers();
});

export const getTasksBundle = cache(async (): Promise<{
  tasks: TaskRecord[];
  comments: TaskComment[];
  people: PublicUser[];
}> => {
  const [tasks, comments, people] = await Promise.all([listTasks(), listComments(), listPublicUsers()]);
  return { tasks, comments, people };
});

export const getChatBundle = cache(async (userId: string): Promise<{
  channels: ChatChannelRecord[];
  people: PublicUser[];
  initialChannelId: string | null;
  initialMessages: ChatMessageRecord[];
}> => {
  const [channels, people] = await Promise.all([listChatChannelsForUser(userId), listPublicUsers()]);
  const initialChannelId =
    channels.find((channel) => channel.slug === "general")?.id ?? channels[0]?.id ?? null;
  const initialMessages = initialChannelId ? await listChatMessages(initialChannelId) : [];
  return { channels, people, initialChannelId, initialMessages };
});

export const getAnnouncementsBundle = cache(async (): Promise<{
  announcements: AnnouncementRecord[];
  people: PublicUser[];
}> => {
  const [announcements, people] = await Promise.all([listAnnouncements(), listPublicUsers()]);
  return { announcements, people };
});
