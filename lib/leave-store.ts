import "server-only";

import { getPrisma } from "@/lib/prisma";
import { createId, DEFAULT_COMPANY_ID, ensureSeeded } from "@/lib/store";
import type { LeaveRequestRecord, LeaveStatus, LeaveType } from "@/lib/types";

type DbLeaveRequest = {
  id: string;
  companyId: string | null;
  userId: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  reason: string;
  status: LeaveStatus;
  decidedById: string | null;
  decidedAt: Date | null;
  decisionNote: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toDateValue(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function mapLeaveRequest(row: DbLeaveRequest): LeaveRequestRecord {
  return {
    id: row.id,
    companyId: row.companyId ?? null,
    userId: row.userId,
    type: row.type,
    startDate: dateKey(row.startDate),
    endDate: dateKey(row.endDate),
    reason: row.reason,
    status: row.status,
    decidedById: row.decidedById ?? null,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    decisionNote: row.decisionNote ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createLeaveRequest(input: {
  userId: string;
  companyId: string | null;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason?: string;
}): Promise<LeaveRequestRecord> {
  await ensureSeeded();
  const stamp = new Date();
  const row = await getPrisma().leaveRequest.create({
    data: {
      id: createId("leave"),
      userId: input.userId,
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
      type: input.type,
      startDate: toDateValue(input.startDate),
      endDate: toDateValue(input.endDate),
      reason: input.reason?.trim() ?? "",
      status: "pending",
      createdAt: stamp,
      updatedAt: stamp,
    },
  });
  return mapLeaveRequest(row);
}

export async function getLeaveRequestById(id: string): Promise<LeaveRequestRecord | null> {
  await ensureSeeded();
  const row = await getPrisma().leaveRequest.findUnique({ where: { id } });
  return row ? mapLeaveRequest(row) : null;
}

export async function listLeaveRequestsForUser(userId: string): Promise<LeaveRequestRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().leaveRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapLeaveRequest);
}

/** Pending requests for a whole company, soonest start first — the HR/management approvals queue. */
export async function listPendingLeaveRequests(
  companyId: string | null,
): Promise<LeaveRequestRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().leaveRequest.findMany({
    where: { ...(companyId ? { companyId } : {}), status: "pending" },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(mapLeaveRequest);
}

/**
 * Record a decision. The update is guarded on the request still being
 * pending, so two managers deciding at once cannot both win. Returns null
 * when the request was no longer pending.
 */
export async function decideLeaveRequest(
  id: string,
  input: { status: "approved" | "declined"; decidedById: string; decisionNote?: string | null },
): Promise<LeaveRequestRecord | null> {
  await ensureSeeded();
  const result = await getPrisma().leaveRequest.updateMany({
    where: { id, status: "pending" },
    data: {
      status: input.status,
      decidedById: input.decidedById,
      decidedAt: new Date(),
      decisionNote: input.decisionNote?.trim() ? input.decisionNote.trim() : null,
      updatedAt: new Date(),
    },
  });
  if (result.count === 0) return null;
  return getLeaveRequestById(id);
}

/** Cancel is only possible while the request is still pending. */
export async function cancelLeaveRequest(
  id: string,
  userId: string,
): Promise<LeaveRequestRecord | null> {
  await ensureSeeded();
  const result = await getPrisma().leaveRequest.updateMany({
    where: { id, userId, status: "pending" },
    data: { status: "cancelled", updatedAt: new Date() },
  });
  if (result.count === 0) return null;
  return getLeaveRequestById(id);
}

/** Approved leave covering one calendar day (YYYY-MM-DD), soonest start first. */
export async function listApprovedLeaveCovering(
  companyId: string | null,
  date: string,
): Promise<LeaveRequestRecord[]> {
  await ensureSeeded();
  const day = toDateValue(date);
  const rows = await getPrisma().leaveRequest.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      status: "approved",
      startDate: { lte: day },
      endDate: { gte: day },
    },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(mapLeaveRequest);
}

/** Approved leave starting after the given day — the "coming up" list. */
export async function listUpcomingApprovedLeave(
  companyId: string | null,
  afterDate: string,
  limit = 10,
): Promise<LeaveRequestRecord[]> {
  await ensureSeeded();
  const rows = await getPrisma().leaveRequest.findMany({
    where: {
      ...(companyId ? { companyId } : {}),
      status: "approved",
      startDate: { gt: toDateValue(afterDate) },
    },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    take: Math.min(Math.max(limit, 1), 50),
  });
  return rows.map(mapLeaveRequest);
}

/** User ids with approved leave covering the given day — used by "Who's in". */
export async function getOnLeaveUserIds(
  companyId: string | null,
  date: string,
): Promise<Set<string>> {
  const covering = await listApprovedLeaveCovering(companyId, date);
  return new Set(covering.map((request) => request.userId));
}
