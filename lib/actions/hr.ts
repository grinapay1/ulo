"use server";

import { revalidatePath } from "next/cache";
import { checkIn, checkOut } from "@/lib/hr-store";
import { requireSessionUser } from "@/lib/session";
import type { CheckInMode } from "@/lib/types";
import { loc } from "@/lib/i18n/server";

export type HrActionResult = { ok: true; message: string } | { ok: false; error: string };

export async function checkInAction(mode: CheckInMode, note?: string): Promise<HrActionResult> {
  const session = await requireSessionUser();
  if (mode !== "office" && mode !== "home") {
    return { ok: false, error: await loc("Choose Home or Office.") };
  }
  await checkIn({ userId: session.id, companyId: session.companyId, mode, note });
  revalidatePath("/dashboard");
  revalidatePath("/hr");
  return { ok: true, message: await loc(mode === "home" ? "Checked in — working from home." : "Checked in — in the office.") };
}

export async function checkOutAction(): Promise<HrActionResult> {
  const session = await requireSessionUser();
  await checkOut(session.id);
  revalidatePath("/dashboard");
  revalidatePath("/hr");
  return { ok: true, message: await loc("Checked out. See you next time.") };
}
