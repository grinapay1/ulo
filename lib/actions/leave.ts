"use server";

import { revalidatePath } from "next/cache";
import { isValid, parseISO } from "date-fns";
import { z } from "zod";
import { isLeader } from "@/lib/authz";
import {
  cancelLeaveRequest,
  createLeaveRequest,
  decideLeaveRequest,
  getLeaveRequestById,
} from "@/lib/leave-store";
import { notifyLeaveDecisionPush, notifyLeaveRequestPush } from "@/lib/push-notify";
import { requireSessionUser } from "@/lib/session";
import { LEAVE_TYPES, type LeaveRequestRecord } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export type LeaveActionResult =
  | { ok: true; request: LeaveRequestRecord }
  | { ok: false; error: string };

const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.")
  .refine((value) => isValid(parseISO(value)), "Pick a real date.");

const createSchema = z.object({
  type: z.enum(LEAVE_TYPES),
  startDate: dateKeySchema,
  endDate: dateKeySchema,
  reason: z.string().trim().max(2000, "Keep the reason under 2000 characters.").optional(),
});

const decideSchema = z.object({
  id: z.string().min(1),
  decision: z.enum(["approved", "declined"]),
  note: z.string().trim().max(1000, "Keep the note under 1000 characters.").optional(),
});

function revalidateLeave() {
  revalidatePath("/hr");
  revalidatePath("/hr");
  revalidatePath("/dashboard");
}

export async function createLeaveRequestAction(input: {
  type: string;
  startDate: string;
  endDate: string;
  reason?: string;
}): Promise<LeaveActionResult> {
  const session = await requireSessionUser();

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the leave request.") };
  }
  if (parsed.data.endDate < parsed.data.startDate) {
    return { ok: false, error: await loc("Your To date must be the same day as your From date, or after it.") };
  }

  const request = await createLeaveRequest({
    userId: session.id,
    companyId: session.companyId,
    type: parsed.data.type,
    startDate: parsed.data.startDate,
    endDate: parsed.data.endDate,
    reason: parsed.data.reason,
  });
  void notifyLeaveRequestPush(request).catch(() => undefined);
  revalidateLeave();
  return { ok: true, request };
}

export async function decideLeaveRequestAction(input: {
  id: string;
  decision: "approved" | "declined";
  note?: string;
}): Promise<LeaveActionResult> {
  const session = await requireSessionUser();
  // HR and management only — enforced here on the server for every call,
  // not just by hiding the Approvals section in the UI.
  if (!isLeader(session)) {
    return { ok: false, error: await loc("Only HR and management can approve or decline leave requests.") };
  }

  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: await loc(parsed.error.issues[0]?.message ?? "Check the decision.") };
  }

  const existing = await getLeaveRequestById(parsed.data.id);
  if (!existing || (existing.companyId ?? null) !== (session.companyId ?? null)) {
    return { ok: false, error: await loc("Leave request not found.") };
  }
  if (existing.userId === session.id) {
    return {
      ok: false,
      error: await loc("You cannot decide your own leave request — another manager or HR needs to do that."),
    };
  }
  if (existing.status !== "pending") {
    return { ok: false, error: await loc("This request has already been decided.") };
  }

  const request = await decideLeaveRequest(existing.id, {
    status: parsed.data.decision,
    decidedById: session.id,
    decisionNote: parsed.data.note,
  });
  if (!request) return { ok: false, error: await loc("This request has already been decided.") };
  try {
    notifyLeaveDecisionPush(request);
  } catch {
    // Push is best effort only — never fail a decision because of it.
  }
  revalidateLeave();
  return { ok: true, request };
}

export async function cancelLeaveRequestAction(input: {
  id: string;
}): Promise<LeaveActionResult> {
  const session = await requireSessionUser();

  const id = input.id?.trim() ?? "";
  if (!id) return { ok: false, error: await loc("Leave request not found.") };

  const existing = await getLeaveRequestById(id);
  if (!existing || (existing.companyId ?? null) !== (session.companyId ?? null)) {
    return { ok: false, error: await loc("Leave request not found.") };
  }
  if (existing.userId !== session.id) {
    return { ok: false, error: await loc("You can only cancel your own leave requests.") };
  }
  if (existing.status !== "pending") {
    return { ok: false, error: await loc("Only a pending request can be cancelled.") };
  }

  const request = await cancelLeaveRequest(existing.id, session.id);
  if (!request) return { ok: false, error: await loc("Only a pending request can be cancelled.") };
  revalidateLeave();
  return { ok: true, request };
}
