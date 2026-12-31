import "server-only";

import { createId, DEFAULT_COMPANY_ID, ensureSeeded, timestamp } from "@/lib/store";
import { getPrisma } from "@/lib/prisma";
import type { AnnouncementRecord } from "@/lib/types";

function mapAnnouncement(row: {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  authorId: string;
  companyId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): AnnouncementRecord {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    pinned: row.pinned,
    authorId: row.authorId,
    companyId: row.companyId ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function sortAnnouncements(items: AnnouncementRecord[]) {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function listAnnouncements(companyId?: string | null): Promise<AnnouncementRecord[]> {
  await ensureSeeded();
  const prisma = getPrisma();
  const rows = await prisma.announcement.findMany({
    ...(companyId ? { where: { companyId } } : {}),
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
  });
  return sortAnnouncements(rows.map(mapAnnouncement));
}

export async function getAnnouncementById(id: string): Promise<AnnouncementRecord | null> {
  await ensureSeeded();
  const prisma = getPrisma();
  const row = await prisma.announcement.findUnique({ where: { id } });
  return row ? mapAnnouncement(row) : null;
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  pinned?: boolean;
  authorId: string;
  companyId?: string | null;
}): Promise<AnnouncementRecord> {
  await ensureSeeded();
  const prisma = getPrisma();
  const now = new Date(timestamp());
  const row = await prisma.announcement.create({
    data: {
      id: createId("announcement"),
      title: input.title,
      body: input.body,
      pinned: Boolean(input.pinned),
      authorId: input.authorId,
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
      createdAt: now,
      updatedAt: now,
    },
  });
  return mapAnnouncement(row);
}

export async function updateAnnouncement(
  id: string,
  input: { title?: string; body?: string; pinned?: boolean },
): Promise<AnnouncementRecord | null> {
  await ensureSeeded();
  const prisma = getPrisma();
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return null;

  const row = await prisma.announcement.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
      updatedAt: new Date(timestamp()),
    },
  });
  return mapAnnouncement(row);
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
  await ensureSeeded();
  const prisma = getPrisma();
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) return false;
  await prisma.announcement.delete({ where: { id } });
  return true;
}
