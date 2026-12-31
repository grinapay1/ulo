"use client";

import { useState } from "react";
import { Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";

/**
 * Guest side of a Ulo meeting link. The guest types their name, the
 * server mints a Daily token for the team's live room, and the call
 * opens in a full-screen panel (Daily Prebuilt: video, screen share,
 * in-call chat). Guests never get an Ulo account or session — leaving
 * simply drops the Daily token.
 */
export function GuestJoin({ token, startedByName }: { token: string; startedByName: string }) {
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inactive, setInactive] = useState(false);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);

  async function join(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || joining) return;
    setJoining(true);
    setError(null);
    try {
      const response = await fetch("/api/public/call-join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: trimmed }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string; joinUrl?: string; inactive?: boolean }
        | null;
      if (!response.ok || !data?.joinUrl) {
        if (data?.inactive || response.status === 410) {
          setInactive(true);
          return;
        }
        setError(data?.error ?? "Could not join the meeting. Please try again.");
        return;
      }
      setJoinUrl(data.joinUrl);
    } catch {
      setError("Could not reach Ulo. Check your connection and try again.");
    } finally {
      setJoining(false);
    }
  }

  if (inactive) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
          <Logo variant="horizontal" height={32} />
          <h1 className="mt-6 font-heading text-2xl font-semibold">Meeting link no longer active</h1>
          <p className="mt-2 text-sm leading-6 text-ulo-ink/65">
            This meeting has ended, or the link has expired. Please ask the person who invited
            you for a fresh link.
          </p>
        </div>
      </main>
    );
  }

  if (joinUrl) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ulo-navy-deep/60 p-3 sm:p-6">
        <div className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ulo-line px-4 py-3">
            <p className="flex min-w-0 items-center gap-2 font-heading text-base font-semibold text-ulo-ink">
              <Phone size={16} />
              <span className="truncate">
                Ulo meeting
                <span className="font-normal text-ulo-ink/55">
                  {" "}
                  · joined as {name.trim()} (guest)
                </span>
              </span>
            </p>
            <Button
              type="button"
              variant="secondary"
              className="shrink-0 px-3 py-1.5 text-xs"
              onClick={() => setJoinUrl(null)}
            >
              <X size={14} />
              Leave meeting
            </Button>
          </div>
          <iframe
            title="Ulo meeting"
            src={joinUrl}
            allow="camera; microphone; fullscreen; display-capture; autoplay; encrypted-media; picture-in-picture"
            className="min-h-0 w-full flex-1 border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ulo-mist p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-[0_24px_80px_rgba(10,31,68,0.14)]">
        <Logo variant="horizontal" height={32} />
        <h1 className="mt-6 font-heading text-2xl font-semibold">
          You&rsquo;ve been invited to a Ulo meeting
        </h1>
        <p className="mt-2 text-sm leading-6 text-ulo-ink/65">
          {startedByName} started this meeting on Ulo. Enter your name to join the call — no
          Ulo account needed. You will join as a guest and will only see the call.
        </p>
        <form onSubmit={join} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="guestName">Your name</Label>
            <Input
              id="guestName"
              name="guestName"
              type="text"
              autoComplete="name"
              required
              minLength={1}
              maxLength={60}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Adaeze Okafor"
            />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" className="w-full px-4 py-2.5 text-sm" disabled={joining || !name.trim()}>
            <Phone size={15} />
            {joining ? "Joining…" : "Join meeting"}
          </Button>
        </form>
      </div>
    </main>
  );
}
