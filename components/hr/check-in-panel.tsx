"use client";

import { useState } from "react";
import { Building2, House, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkInAction, checkOutAction } from "@/lib/actions/hr";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/dictionaries";
import { intlDate } from "@/lib/i18n/format";
import type { CheckInRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CheckInPanel({ myCheckIn }: { myCheckIn: CheckInRecord | null }) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    setPending(true);
    try {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? t.hr.checkIn.somethingWentWrong);
        return;
      }
      toast.success(result.message);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  const timeOptions: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold">{t.hr.checkIn.title}</h2>
          <p className="mt-0.5 text-sm text-ulo-ink/60">
            {myCheckIn
              ? myCheckIn.checkOutAt
                ? fill(t.hr.checkIn.checkedOutAt, {
                    time: intlDate(myCheckIn.checkOutAt, locale, timeOptions),
                  })
                : fill(
                    myCheckIn.mode === "home"
                      ? t.hr.checkIn.checkedInSinceHome
                      : t.hr.checkIn.checkedInSinceOffice,
                    { time: intlDate(myCheckIn.checkInAt, locale, timeOptions) },
                  )
              : t.hr.checkIn.prompt}
          </p>
        </div>
        {myCheckIn && !myCheckIn.checkOutAt ? (
          <Button type="button" variant="secondary" className="min-h-11" disabled={pending} onClick={() => void run(checkOutAction)}>
            <LogOut size={16} />
            {t.hr.checkIn.checkOut}
          </Button>
        ) : !myCheckIn ? (
          <div className="flex gap-2">
            <Button type="button" className="min-h-11" disabled={pending} onClick={() => void run(() => checkInAction("office"))}>
              <Building2 size={16} />
              {t.hr.checkIn.checkInOffice}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className={cn("min-h-11 border-ulo-gold text-ulo-navy-deep")}
              disabled={pending}
              onClick={() => void run(() => checkInAction("home"))}
            >
              <House size={16} />
              {t.hr.checkIn.checkInHome}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
