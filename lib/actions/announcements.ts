"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { publishAnnouncementEvent } from "@/lib/announcement-events";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementById,
  updateAnnouncement,
} from "@/lib/announcement-store";
import { canManageAnnouncements } from "@/lib/authz";
import { notifyAnnouncementPush } from "@/lib/push-notify";
import { requireSessionUser } from "@/lib/session";
import type { AnnouncementRecord } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export type AnnouncementActionResult =
  | { ok: true; announcement: AnnouncementRecord }
  | { ok: false; error: string };

export type AnnouncementDeleteResult = { ok: true } | { ok: false; error: string };

const createSchema = z.object({
  title: z.string().trim().min(1, "Give the announcement a title.").max(120, "Keep titles under 120 characters."),
  body: z
    .string()
    .trim()
    .min(1, "Write the announcement body.")
    .max(8000, "Keep announcements under 8000 characters."),
  pinned: z.boolean().optional(),
});

const updateSchema = z.object({
  id: z.string().min(1),
  title: z
    .string()
    .trim()
    .min(1, "Give the announcement a title.")
    .max(120, "Keep titles under 120 characters.")
    .optional(),
  body: z
    .string()
    .trim()
    .min(1, "Write the announcement body.")
    .max(8000, "Keep announcements under 8000 characters.")
    .optional(),
  pinned: z.boolean().optional(),
});

function revalidateAnnouncements() {
  revalidatePath("/announcements");
  revalidatePath("/dashboard");
}

export async function createAnnouncementAction(input: {
  title: string;
  body: string;
  pinned?: boolean;
}): Promise<AnnouncementActionResult> {
  const session = await requireSessionUser();
  if (!canManageAnnouncements(session)) {
    return { ok: false, error: await loc("You do not have permission to post announcements.") };
  }

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the announcement.") };
  }

  const announcement = await createAnnouncement({
    title: parsed.data.title,
    body: parsed.data.body,
    pinned: parsed.data.pinned,
    authorId: session.id,
    companyId: session.companyId,
  });
  publishAnnouncementEvent({ type: "announcement.created", announcement });
  void notifyAnnouncementPush(announcement, session.id).catch(() => undefined);
  revalidateAnnouncements();
  return { ok: true, announcement };
}

export async function updateAnnouncementAction(input: {
  id: string;
  title?: string;
  body?: string;
  pinned?: boolean;
}): Promise<AnnouncementActionResult> {
  const session = await requireSessionUser();
  if (!canManageAnnouncements(session)) {
    return { ok: false, error: await loc("You do not have permission to edit announcements.") };
  }

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the announcement.") };
  }

  const { id, ...patch } = parsed.data;
  const announcement = await updateAnnouncement(id, patch);
  if (!announcement) return { ok: false, error: await loc("Announcement not found.") };
  publishAnnouncementEvent({ type: "announcement.updated", announcement });
  revalidateAnnouncements();
  return { ok: true, announcement };
}

export async function deleteAnnouncementAction(input: {
  id: string;
}): Promise<AnnouncementDeleteResult> {
  const session = await requireSessionUser();
  if (!canManageAnnouncements(session)) {
    return { ok: false, error: await loc("You do not have permission to delete announcements.") };
  }

  const id = input.id?.trim() ?? "";
  if (!id) return { ok: false, error: await loc("Announcement not found.") };

  const removed = await deleteAnnouncement(id);
  if (!removed) return { ok: false, error: await loc("Announcement not found.") };
  publishAnnouncementEvent({ type: "announcement.deleted", id });
  revalidateAnnouncements();
  return { ok: true };
}

export async function togglePinAnnouncementAction(input: {
  id: string;
}): Promise<AnnouncementActionResult> {
  const session = await requireSessionUser();
  if (!canManageAnnouncements(session)) {
    return { ok: false, error: await loc("You do not have permission to pin announcements.") };
  }

  const id = input.id?.trim() ?? "";
  if (!id) return { ok: false, error: await loc("Announcement not found.") };

  const existing = await getAnnouncementById(id);
  if (!existing) return { ok: false, error: await loc("Announcement not found.") };

  const announcement = await updateAnnouncement(id, { pinned: !existing.pinned });
  if (!announcement) return { ok: false, error: await loc("Announcement not found.") };
  publishAnnouncementEvent({ type: "announcement.updated", announcement });
  revalidateAnnouncements();
  return { ok: true, announcement };
}
