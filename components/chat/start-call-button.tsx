"use client";

import { useState } from "react";
import { Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

/**
 * "Start call" for a chat conversation, provided by Cloudflare RealtimeKit.
 * When the provider is not connected (no keys on the server) the button
 * says so plainly instead of pretending a call will start.
 */
export function StartCallButton({
  channelId,
  callsEnabled,
}: {
  channelId: string | null;
  callsEnabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [starting, setStarting] = useState(false);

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
        | { error?: string; meetingId?: string | null }
        | null;
      if (!response.ok) {
        toast.error(data?.error ?? "Calls are not connected yet.");
        if (!callsEnabled) setOpen(true);
        return;
      }
      toast.success(
        data?.meetingId
          ? "Call started with Cloudflare RealtimeKit."
          : "Call request sent to the provider.",
      );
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
        onClick={() => (callsEnabled ? void startCall() : setOpen(true))}
      >
        <Phone size={14} />
        {callsEnabled ? (starting ? "Starting…" : "Start call") : "Start call (not connected)"}
      </Button>
      <Modal open={open} title="Team calls are not connected yet" onClose={() => setOpen(false)}>
        <div className="space-y-3 text-sm leading-6 text-ulo-ink/75">
          <p>
            Ulo team calls run on <strong>Cloudflare RealtimeKit</strong>, which is free for our size of
            team (10,000 participant-minutes a month). No account is connected yet, so a call cannot
            start — and Ulo will not fake one.
          </p>
          <p>
            <strong>The one step for the workspace owner:</strong> create a free Cloudflare account,
            enable RealtimeKit and create an app, then add its two keys to Ulo&rsquo;s server
            environment (<code>REALTIMEKIT_APP_ID</code> and <code>REALTIMEKIT_API_KEY</code>) and
            restart Ulo. Never paste the keys into chat. The button then turns on by itself.
          </p>
        </div>
      </Modal>
    </>
  );
}
