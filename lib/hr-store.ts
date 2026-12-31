import "server-only";

import { getOnLeaveUserIds } from "@/lib/leave-store";
import { getPrisma } from "@/lib/prisma";
import { createId, ensureSeeded, isOnline } from "@/lib/store";
import type { CheckInMode, CheckInRecord, LoginEventRecord, PublicUser, WhosInEntry } from "@/lib/types";

export function todayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function mapCheckIn(row: {
  id: string;
  userId: string;
  companyId: string | null;
  date: string;
  checkInAt: Date;
  checkOutAt: Date | null;
  mode: CheckInMode;
  note: string;
  createdAt: Date;
  updatedAt: Date;
}): CheckInRecord {
  return {
    id: row.id,
    userId: row.userId,
    companyId: row.companyId,
    date: row.date,
    checkInAt: row.checkInAt.toISOString(),
    checkOutAt: row.checkOutAt?.toISOString() ?? null,
    mode: row.mode,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getMyCheckIn(userId: string, date = todayKey()): Promise<CheckInRecord | null> {
  await ensureSeeded();
  const row = await getPrisma().checkIn.findUnique({ where: { userId_date: { userId, date } } });
  return row ? mapCheckIn(row) : null;
}

export async function checkIn(input: {
  userId: string;
  companyId: string | null;
  mode: CheckInMode;
  note?: string;
}): Promise<CheckInRecord> {
  await ensureSeeded();
  const date = todayKey();
  const existing = await getMyCheckIn(input.userId, date);
  if (existing) return existing;
  const stamp = new Date();
  const row = await getPrisma().checkIn.create({
    data: {
      id: createId("checkin"),
      userId: input.userId,
      companyId: input.companyId,
      date,
      checkInAt: stamp,
      checkOutAt: null,
      mode: input.mode,
      note: input.note?.trim() ?? "",
      createdAt: stamp,
      updatedAt: stamp,
    },
  });
  return mapCheckIn(row);
}

export async function checkOut(userId: string): Promise<CheckInRecord | null> {
  await ensureSeeded();
  const existing = await getMyCheckIn(userId);
  if (!existing || existing.checkOutAt) return existing;
  const row = await getPrisma().checkIn.update({
    where: { id: existing.id },
    data: { checkOutAt: new Date(), updatedAt: new Date() },
  });
  return mapCheckIn(row);
}

export async function listCheckInsForDate(
  companyId: string | null,
  date = todayKey(),
): Promise<CheckInRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().checkIn.findMany({
    where: { ...(companyId ? { companyId } : {}), date },
    orderBy: { checkInAt: "asc" },
  });
  return rows.map(mapCheckIn);
}

/** Distinct check-in days per user since `sinceDate` (YYYY-MM-DD, inclusive). */
export async function daysPresentSince(
  companyId: string | null,
  sinceDate: string,
): Promise<Map<string, number>> {
  await ensureSeeded();
  const rows = await getPrisma().checkIn.findMany({
    where: { ...(companyId ? { companyId } : {}), date: { gte: sinceDate } },
    select: { userId: true, date: true },
  });
  const counts = new Map<string, Set<string>>();
  for ( const row of rows) {
    const set = counts.get(row.userId) ?? new Set<string>();
    set.add(row.date);
    counts.set(row.userId, set);
  }
  return new Map([...counts.entries()].map(([userId, dates]) => [userId, dates.size]));
}

export async function listRecentLoginEvents(
  companyId: string | null,
  limit = 50,
): Promise<LoginEventRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().loginEvent.findMany({
    where: { ...(companyId ? { companyId } : {}) },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 200),
  });
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    companyId: row.companyId,
    createdAt: row.createdAt.toISOString(),
  }));
}

/** "Who's in" — every active person in the company, with today's check-in, presence and approved leave. */
export async function getWhosIn(
  companyId: string | null,
  people: PublicUser[],
): Promise<WhosInEntry[]> {
  const [checkIns, onLeaveIds] = await Promise.all([
    listCheckInsForDate(companyId),
    getOnLeaveUserIds(companyId, todayKey()),
  ]);
  const byUser = new Map(checkIns.map((item) => [item.userId, item]));
  return people
    .filter((person) => person.status !== "disabled")
    .map((person) => ({
      person,
      checkIn: byUser.get(person.id) ?? null,
      online: isOnline(person.lastSeenAt),
      onLeave: onLeaveIds.has(person.id),
    }))
    .sort((a, b) => {
      if (Boolean(a.checkIn) !== Boolean(b.checkIn)) return a.checkIn ? -1 : 1;
      if (a.onLeave !== b.onLeave) return a.onLeave ? -1 : 1;
      return a.person.name.localeCompare(b.person.name);
    });
}

export type { WhosInEntry };
