"use client";

import { useState } from "react";
import { Phone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

/**
 * "Start call" for a chat conversation, provided by Daily.co.
 * Starting a call asks the server to create a private Daily room plus a
 * meeting token for this user, then embeds Daily Prebuilt in a call panel.
 * When the provider is not connected (no Daily key on the server) the
 * button says so plainly instead of pretending a call will start.
 */
export function StartCallButton({
  channelId,
  callsEnabled,
}: {
  channelId: string | null;
  callsEnabled: boolean;
}) {
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);

  async function startCall() {
    if (!channelId) return;
    setStarting(true);
    try {
      const response = await fetch("/api/chat/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ channelId }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string; joinUrl?: string }
        | null;
      if (!response.ok || !data?.joinUrl) {
        toast.error(data?.error ?? "Calls are not connected yet.");
        if (!callsEnabled) setNoticeOpen(true);
        return;
      }
      setJoinUrl(data.joinUrl);
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="shrink-0 px-3 py-2 text-xs"
        disabled={!channelId || starting}
        onClick={() => (callsEnabled ? void startCall() : setNoticeOpen(true))}
      >
        <Phone size={14} />
        {callsEnabled ? (starting ? "Starting…" : "Start call") : "Start call (not connected)"}
      </Button>

      <Modal open={noticeOpen} title="Team calls are not connected yet" onClose={() => setNoticeOpen(false)}>
        <div className="space-y-3 text-sm leading-6 text-ulo-ink/75">
          <p>
            Ulo team calls run on <strong>Daily.co</strong> (managed WebRTC), which includes
            10,000 free participant-minutes a month, so calls are effectively free at our team
            size. No Daily account is connected yet, so a call cannot start — and Ulo will not
            fake one.
          </p>
          <p>
            <strong>The one step for the workspace owner:</strong> the Daily API key is added
            once, on the server, through Ulo&rsquo;s one-time setup link — never pasted into
            chat. The button then turns on by itself.
          </p>
        </div>
      </Modal>

      {joinUrl ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ulo-navy-deep/60 p-3 sm:p-6">
          <div className="flex h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ulo-line px-4 py-3">
              <p className="flex items-center gap-2 font-heading text-base font-semibold text-ulo-ink">
                <Phone size={16} />
                Team call · Daily
              </p>
              <Button type="button" variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setJoinUrl(null)}>
                <X size={14} />
                Leave call
              </Button>
            </div>
            <iframe
              title="Team call"
              src={joinUrl}
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              className="min-h-0 w-full flex-1 border-0"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
