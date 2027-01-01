"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { useI18n } from "@/lib/i18n/client";

export function LoginForm() {
  const { t } = useI18n();
  const s = t.auth.login;
  const [state, action, pending] = useActionState<AuthFormState, FormData>(loginAction, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="email">{s.email}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder={s.emailPlaceholder}
          required
        />
      </div>
      <div>
        <Label htmlFor="password">{s.password}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={s.passwordPlaceholder}
          required
        />
      </div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-ulo-ink/70">
          <input
            type="checkbox"
            name="remember"
            className="h-4 w-4 cursor-pointer rounded border-ulo-line accent-ulo-gold"
          />
          {s.remember}
        </label>
        <Link href="/forgot-password" className="cursor-pointer font-medium text-ulo-gold hover:text-ulo-navy-deep">
          {s.forgot}
        </Link>
      </div>
      {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" className="w-full py-3" disabled={pending}>
        {pending ? s.signingIn : s.signIn}
      </Button>
    </form>
  );
}
