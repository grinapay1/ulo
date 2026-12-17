"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, type AuthFormState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";

export function ForgotForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    requestPasswordResetAction,
    undefined,
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eef3ef] p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,74,38,0.12)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">Reset your password</h1>
        <p className="mt-2 text-sm text-ulo-ink/65">
          Enter your work email. An admin can reset the password from People.
        </p>
        <form action={action} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Work email</Label>
            <Input id="email" name="email" type="email" placeholder="Enter your work email" required />
          </div>
          {state?.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
          {state?.success ? <p className="text-sm text-ulo-green">{state.success}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Sending…" : "Request reset"}
          </Button>
        </form>
        <Link href="/login" className="mt-5 inline-block cursor-pointer text-sm font-medium text-ulo-green">
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
