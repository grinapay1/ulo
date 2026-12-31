"use client";

import Link from "next/link";
import { useActionState } from "react";
import { setPasswordAction, type AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";

export function SetPasswordForm({ token, valid }: { token: string; valid: boolean }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    setPasswordAction,
    undefined,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">Set your password</h1>
        {!valid ? (
          <>
            <p className="mt-2 text-sm text-ulo-ink/65">
              This invite link has expired or was already used. Ask your admin to send you a
              new invite from People in Ulo.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block cursor-pointer text-sm font-medium text-ulo-gold"
            >
              Back to sign in
            </Link>
          </>
        ) : state?.success ? (
          <>
            <p className="mt-2 text-sm text-ulo-gold">{state.success}</p>
            <Link
              href="/login"
              className="mt-5 inline-block cursor-pointer rounded-lg bg-ulo-gold px-4 py-2.5 text-sm font-medium text-white hover:bg-ulo-navy-deep"
            >
              Sign in to Ulo
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-ulo-ink/65">
              Welcome home. Choose a password for your Ulo account — at least 8 characters.
            </p>
            <form action={action} className="mt-6 space-y-4">
              <input type="hidden" name="token" value={token} />
              <div>
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                />
              </div>
              {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Saving…" : "Set password"}
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
