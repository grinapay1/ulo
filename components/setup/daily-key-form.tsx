"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveDailyKeyAction } from "@/lib/actions/setup";
import type { AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";

export function DailyKeyForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    saveDailyKeyAction,
    undefined,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">Connect Daily calls</h1>
        {state?.success ? (
          <>
            <p className="mt-2 text-sm text-ulo-gold">{state.success}</p>
            <Link
              href="/login"
              className="mt-5 inline-block cursor-pointer rounded-lg bg-ulo-gold px-4 py-2.5 text-sm font-medium text-white hover:bg-ulo-navy-deep"
            >
              Go to Ulo
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-ulo-ink/65">
              One-time setup. Paste the Daily.co API key for the Grina account
              (Daily dashboard → Developers → API keys). The key is stored on
              Ulo&rsquo;s server only — it is never shown again after you save.
              This link works once and then closes.
            </p>
            <form action={action} className="mt-6 space-y-4">
              <input type="hidden" name="token" value={token} />
              <div>
                <Label htmlFor="apiKey">Daily API key</Label>
                <Input
                  id="apiKey"
                  name="apiKey"
                  type="password"
                  autoComplete="off"
                  placeholder="Paste the Daily API key"
                  required
                />
              </div>
              {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Save key & turn on calls"}
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
