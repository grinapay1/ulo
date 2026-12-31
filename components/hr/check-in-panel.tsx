"use client";

import { useState } from "react";
import { Building2, House, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkInAction, checkOutAction } from "@/lib/actions/hr";
import type { CheckInRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CheckInPanel({ myCheckIn }: { myCheckIn: CheckInRecord | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    setPending(true);
    try {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? "Something went wrong.");
        return;
      }
      toast.success(result.message);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">Today at work</h2>
          <p className="mt-0.5 text-sm text-ulo-ink/60">
            {myCheckIn
              ? myCheckIn.checkOutAt
                ? `You checked out at ${new Date(myCheckIn.checkOutAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`
                : `You're in — ${myCheckIn.mode === "home" ? "working from home" : "in the office"} since ${new Date(myCheckIn.checkInAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`
              : "Check in so your team knows you're at work today."}
          </p>
        </div>
        {myCheckIn && !myCheckIn.checkOutAt ? (
          <Button type="button" variant="secondary" className="min-h-11" disabled={pending} onClick={() => void run(checkOutAction)}>
            <LogOut size={16} />
            Check out
          </Button>
        ) : !myCheckIn ? (
          <div className="flex gap-2">
            <Button type="button" className="min-h-11" disabled={pending} onClick={() => void run(() => checkInAction("office"))}>
              <Building2 size={16} />
              Check in — Office
            </Button>
            <Button
              type="button"
              variant="secondary"
              className={cn("min-h-11 border-ulo-gold text-ulo-navy-deep")}
              disabled={pending}
              onClick={() => void run(() => checkInAction("home"))}
            >
              <House size={16} />
              Check in — Home
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
