"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, type AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/lib/i18n/client";

export function ForgotForm() {
  const { t } = useI18n();
  const s = t.auth.forgot;
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    requestPasswordResetAction,
    undefined,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="w-full max-w-md rounded-3xl bg-ulo-card p-8 shadow-[0_24px_80px_rgba(10,74,38,0.12)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">{s.title}</h1>
        <p className="mt-2 text-sm text-ulo-ink/65">{s.instructions}</p>
        <form action={action} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">{s.email}</Label>
            <Input id="email" name="email" type="email" placeholder={s.emailPlaceholder} required />
          </div>
          {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
          {state?.success ? <p className="text-sm text-ulo-gold">{state.success}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? s.sending : s.submit}
          </Button>
        </form>
        <Link href="/login" className="mt-5 inline-block cursor-pointer text-sm font-medium text-ulo-gold">
          {s.backToSignIn}
        </Link>
      </div>
    </main>
  );
}
