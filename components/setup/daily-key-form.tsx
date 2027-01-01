"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveDailyKeyAction } from "@/lib/actions/setup";
import type { AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n/client";

export function DailyKeyForm({ token }: { token: string }) {
  const { t } = useI18n();
  const s = t.auth.dailyKey;
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    saveDailyKeyAction,
    undefined,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="w-full max-w-md rounded-3xl bg-ulo-card p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">{s.title}</h1>
        {state?.success ? (
          <>
            <p className="mt-2 text-sm text-ulo-gold">{state.success}</p>
            <Link
              href="/login"
              className="mt-5 inline-block cursor-pointer rounded-lg bg-ulo-gold px-4 py-2.5 text-sm font-medium text-white hover:bg-ulo-navy-deep"
            >
              {s.goToUlo}
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-ulo-ink/65">{s.intro}</p>
            <form action={action} className="mt-6 space-y-4">
              <input type="hidden" name="token" value={token} />
              <div>
                <Label htmlFor="apiKey">{s.apiKeyLabel}</Label>
                <Input
                  id="apiKey"
                  name="apiKey"
                  type="password"
                  autoComplete="off"
                  placeholder={s.apiKeyPlaceholder}
                  required
                />
              </div>
              {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? s.saving : s.submit}
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
