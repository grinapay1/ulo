import { Suspense } from "react";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { hashInviteToken, inviteStillValid } from "@/lib/invite";
import { getUserByInviteTokenHash } from "@/lib/store";

async function SetPasswordGate({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  let valid = false;
  if (token) {
    const user = await getUserByInviteTokenHash(hashInviteToken(token));
    valid = Boolean(user && inviteStillValid(user));
  }
  return <SetPasswordForm token={token} valid={valid} />;
}

export default function SetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
          <div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-ulo-card/80" />
        </main>
      }
    >
      <SetPasswordGate searchParams={searchParams} />
    </Suspense>
  );
}
