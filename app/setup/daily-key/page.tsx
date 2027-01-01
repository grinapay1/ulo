import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DailyKeyForm } from "@/components/setup/daily-key-form";
import { dailySetupStillValid } from "@/lib/calls";

/**
 * One-time Daily key setup page.
 *
 * The link carries a one-time token generated on the server at deploy time
 * (only its SHA-256 hash is stored, 24h expiry, single use). A missing,
 * wrong, expired or used token — or a key that is already saved — makes
 * this page a plain 404, exactly like it was never here.
 */
async function DailyKeyGate({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  if (!token || !(await dailySetupStillValid(token))) {
    notFound();
  }
  return <DailyKeyForm token={token} />;
}

export default function DailyKeySetupPage({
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
      <DailyKeyGate searchParams={searchParams} />
    </Suspense>
  );
}
