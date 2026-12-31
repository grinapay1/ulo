import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { listAnnouncements } from "@/lib/announcement-store";
import { listAttachmentsForTasks } from "@/lib/attachments";
import { listChatChannelsForUser, listChatMessages } from "@/lib/chat-store";
import { getWhosIn, getMyCheckIn } from "@/lib/hr-store";
import { getSessionUser } from "@/lib/session";
import { listComments, listPublicUsers, listTasks } from "@/lib/store";
import type {
  AnnouncementRecord,
  ChatChannelRecord,
  ChatMessageRecord,
  CheckInRecord,
  PublicUser,
  SessionUser,
  TaskAttachmentRecord,
  TaskComment,
  TaskRecord,
  WhosInEntry,
} from "@/lib/types";

export async function requirePageUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Directory, tasks, announcements and chat are all scoped to the signed-in
 * user's company on the server — a user can never list another company's
 * people or work through these queries.
 */
export const getDirectory = cache(async (): Promise<PublicUser[]> => {
  const user = await getSessionUser();
  return listPublicUsers(user?.companyId);
});

export const getTasksBundle = cache(async (): Promise<{
  tasks: TaskRecord[];
  comments: TaskComment[];
  people: PublicUser[];
  attachments: TaskAttachmentRecord[];
}> => {
  const user = await getSessionUser();
  const companyId = user?.companyId;
  const [tasks, comments, people] = await Promise.all([
    listTasks(companyId),
    listComments(companyId),
    listPublicUsers(companyId),
  ]);
  const attachments = await listAttachmentsForTasks(tasks.map((task) => task.id));
  const counts = new Map<string, number>();
  for (const item of attachments) counts.set(item.taskId, (counts.get(item.taskId) ?? 0) + 1);
  return {
    tasks: tasks.map((task) => ({ ...task, attachmentCount: counts.get(task.id) ?? 0 })),
    comments,
    people,
    attachments,
  };
});

export const getChatBundle = cache(async (userId: string): Promise<{
  channels: ChatChannelRecord[];
  people: PublicUser[];
  initialChannelId: string | null;
  initialMessages: ChatMessageRecord[];
}> => {
  const user = await getSessionUser();
  const companyId = user?.companyId;
  const [channels, people] = await Promise.all([
    listChatChannelsForUser(userId, companyId),
    listPublicUsers(companyId),
  ]);
  const initialChannelId =
    channels.find((channel) => channel.slug === "general")?.id ?? channels[0]?.id ?? null;
  const initialMessages = initialChannelId
    ? await listChatMessages(initialChannelId, { viewerId: userId })
    : [];
  return { channels, people, initialChannelId, initialMessages };
});

export const getAnnouncementsBundle = cache(async (): Promise<{
  announcements: AnnouncementRecord[];
  people: PublicUser[];
}> => {
  const user = await getSessionUser();
  const companyId = user?.companyId;
  const [announcements, people] = await Promise.all([
    listAnnouncements(companyId),
    listPublicUsers(companyId),
  ]);
  return { announcements, people };
});

export const getHrBundle = cache(async (): Promise<{
  whosIn: WhosInEntry[];
  myCheckIn: CheckInRecord | null;
}> => {
  const user = await getSessionUser();
  if (!user) return { whosIn: [], myCheckIn: null };
  const people = await listPublicUsers(user.companyId);
  const [whosIn, myCheckIn] = await Promise.all([
    getWhosIn(user.companyId, people),
    getMyCheckIn(user.id),
  ]);
  return { whosIn, myCheckIn };
});
