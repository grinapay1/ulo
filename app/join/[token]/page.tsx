import { Suspense } from "react";
import { GuestJoin } from "@/components/calls/guest-join";
import { Logo } from "@/components/brand/logo";
import { getGuestCallLookup } from "@/lib/calls";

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
  const lookup = await getGuestCallLookup(token);

  if (lookup.status !== "active") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
          <Logo variant="horizontal" height={32} />
          <h1 className="mt-6 font-heading text-2xl font-semibold">
            {lookup.status === "unconfigured"
              ? "Calls are not connected yet"
              : "This meeting link is no longer active"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-ulo-ink/65">
            {lookup.status === "unconfigured"
              ? "The team has not connected team calls yet, so this meeting cannot start. Please contact the person who invited you."
              : "The meeting has ended, or the link has expired. Please ask the person who invited you for a fresh link."}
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
          <div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-white/80" />
        </main>
      }
    >
      <JoinGate params={params} />
    </Suspense>
  );
}
