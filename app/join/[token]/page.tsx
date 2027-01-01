import { Suspense } from "react";
import { GuestJoin } from "@/components/calls/guest-join";
import { Logo } from "@/components/brand/logo";
import { getGuestCallLookup } from "@/lib/calls";
import { getI18n } from "@/lib/i18n/server";

/**
 * Public guest meeting-link page: /join/<token>.
 *
 * The token is the capability: while the team's call is live, anyone
 * holding the link can join it as a guest (name only — no Ulo account,
 * no Ulo session). When the call has ended or expired, the link shows
 * an honest "no longer active" message instead of a join form.
 */
async function JoinGate({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { t } = await getI18n();
  const lookup = await getGuestCallLookup(token);

  if (lookup.status !== "active") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
        <div className="w-full max-w-md rounded-3xl bg-ulo-card p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
          <Logo variant="horizontal" height={32} />
          <h1 className="mt-6 font-heading text-2xl font-semibold">
            {lookup.status === "unconfigured"
              ? t.chat.guest.pageUnconfiguredHeading
              : t.chat.guest.pageInactiveHeading}
          </h1>
          <p className="mt-2 text-sm leading-6 text-ulo-ink/65">
            {lookup.status === "unconfigured"
              ? t.chat.guest.pageUnconfiguredBody
              : t.chat.guest.pageInactiveBody}
          </p>
        </div>
      </main>
    );
  }

  return <GuestJoin token={token} startedByName={lookup.startedByName} />;
}

export default function JoinMeetingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
          <div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-ulo-card/80" />
        </main>
      }
    >
      <JoinGate params={params} />
    </Suspense>
  );
}
