import "server-only";

import { firePush } from "@/lib/push";
import { getUserById, listUsers } from "@/lib/store";
import type {
  AnnouncementRecord,
  ChatChannelRecord,
  ChatMessageRecord,
  TaskRecord,
} from "@/lib/types";

/**
 * Who gets a background push for each kind of event, and what it says.
 * Kept in one place so chat, tasks and announcements stay consistent.
 * Bodies are short and only carry names/titles the recipient can already
 * see inside Ulo. Every helper is fire-and-forget and never throws.
 */

function preview(text: string, max = 110): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

async function activeCompanyUserIds(companyId: string | null): Promise<string[]> {
  const users = await listUsers(companyId);
  return users.filter((user) => user.status === "active").map((user) => user.id);
}

export async function notifyChatMessagePush(
  channel: ChatChannelRecord,
  message: ChatMessageRecord,
): Promise<void> {
  try {
    const author = await getUserById(message.authorId);
    const authorName = author?.name ?? "Someone";
    const text = preview(message.body);

    let recipients: string[];
    let title: string;
    let body: string;
    if (channel.kind === "public") {
      recipients = await activeCompanyUserIds(channel.companyId);
      title = `#${channel.name}`;
      body = `${authorName}: ${text}`;
    } else if (channel.kind === "dm") {
      recipients = channel.memberIds;
      title = authorName;
      body = text;
    } else {
      recipients = channel.memberIds;
      title = channel.name;
      body = `${authorName}: ${text}`;
    }

    firePush(
      recipients.filter((userId) => userId !== message.authorId),
      { title, body, url: "/chat", tag: `chat-${channel.id}` },
    );
  } catch {
    // Best effort only — the SSE live update already happened.
  }
}

export function notifyTaskAssignedPush(task: TaskRecord, actorId: string): void {
  if (!task.assigneeId || task.assigneeId === actorId) return;
  firePush([task.assigneeId], {
    title: "New task for you",
    body: preview(task.title, 120),
    url: "/tasks",
    tag: `task-${task.id}`,
  });
}

export async function notifyAnnouncementPush(
  announcement: AnnouncementRecord,
  authorId: string,
): Promise<void> {
  try {
    const recipients = await activeCompanyUserIds(announcement.companyId);
    firePush(
      recipients.filter((userId) => userId !== authorId),
      {
        title: "New announcement",
        body: preview(announcement.title, 120),
        url: "/announcements",
        tag: `announcement-${announcement.id}`,
      },
    );
  } catch {
    // Best effort only.
  }
}
