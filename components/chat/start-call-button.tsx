"use client";

import { useEffect, useRef, useState } from "react";
import { Link2, Maximize2, Minimize2, Minus, Phone, PhoneOff, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

type ActiveCall = {
  startedByName: string;
  createdAt: string;
  mine: boolean;
  sharePath?: string | null;
};
type PanelMode = "docked" | "expanded" | "minimized";

/**
 * Team calls for a chat conversation, provided by Daily.co.
 *
 * A channel has ONE shared call: the first person to start creates the
 * Daily room, everyone else joins the same room with their own token.
 * The chat header polls the call state (~15s) so the button becomes
 * "Join call" while a call is live. The call itself sits in a docked
 * panel — chat stays visible and usable during the call; Daily Prebuilt
 * inside the panel provides screen sharing and in-call chat.
 *
 * Leaving only closes your own panel. Ending the call (starter, admin
 * or manager) deletes the room for everyone.
 *
 * When the provider is not connected (no Daily key on the server) the
 * button says so plainly instead of pretending a call will start.
 */
export function StartCallButton({
  channelId,
  callsEnabled,
  currentUserId: _currentUserId,
  canEndCall = false,
}: {
  channelId: string | null;
  callsEnabled: boolean;
  currentUserId?: string;
  canEndCall?: boolean;
}) {
  const { t } = useI18n();
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [configured, setConfigured] = useState(callsEnabled);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [joinUrl, setJoinUrl] = useState<string | null>(null);
  const [panelMode, setPanelMode] = useState<PanelMode>("docked");
  const inCallRef = useRef(false);
  const sawActiveRef = useRef(false);

  useEffect(() => {
    setConfigured(callsEnabled);
  }, [callsEnabled]);

  useEffect(() => {
    inCallRef.current = Boolean(joinUrl);
  }, [joinUrl]);

  // Switching conversations closes my panel (the call itself continues
  // for everyone else) and forgets the previous channel's call state.
  useEffect(() => {
    setJoinUrl(null);
    setPanelMode("docked");
    setActiveCall(null);
    sawActiveRef.current = false;
  }, [channelId]);

  // Poll the channel's live-call state so the button can offer "Join
  // call" while a call is running, and so my panel closes if the call
  // is ended for everyone while I am in it.
  useEffect(() => {
    if (!channelId) return;
    let cancelled = false;

    async function poll() {
      try {
        const response = await fetch(
          `/api/chat/calls?channelId=${encodeURIComponent(channelId!)}`,
          { credentials: "same-origin" },
        );
        if (!response.ok || cancelled) return;
        const data = (await response.json().catch(() => null)) as
          | { configured?: boolean; activeCall?: ActiveCall | null }
          | null;
        if (!data || cancelled) return;
        setConfigured(Boolean(data.configured));
        const next = data.activeCall ?? null;
        setActiveCall(next);
        if (next) {
          sawActiveRef.current = true;
        } else if (inCallRef.current && sawActiveRef.current) {
          sawActiveRef.current = false;
          setJoinUrl(null);
          toast.info(t.chat.calls.callHasEnded);
        }
      } catch {
        // Keep the last known state; the next poll retries.
      }
    }

    void poll();
    const timer = setInterval(poll, 15_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [channelId, t]);

  async function startOrJoinCall() {
    if (!channelId) return;
    if (joinUrl) {
      // Already in the call — bring the panel back if it was minimised.
      if (panelMode === "minimized") setPanelMode("docked");
      return;
    }
    setStarting(true);
    try {
      const wasActive = activeCall;
      const response = await fetch("/api/chat/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ channelId }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            error?: string;
            joinUrl?: string;
            sharePath?: string;
            startedByName?: string;
            createdAt?: string;
          }
        | null;
      if (!response.ok || !data?.joinUrl) {
        toast.error(data?.error ?? t.chat.calls.notConnectedYet);
        if (!configured) setNoticeOpen(true);
        return;
      }
      if (data.startedByName && data.createdAt) {
        setActiveCall({
          startedByName: data.startedByName,
          createdAt: data.createdAt,
          mine: wasActive ? wasActive.mine : true,
          sharePath: data.sharePath ?? wasActive?.sharePath ?? null,
        });
        sawActiveRef.current = true;
      }
      setPanelMode("docked");
      setJoinUrl(data.joinUrl);
    } finally {
      setStarting(false);
    }
  }

  async function endCallForEveryone() {
    if (!channelId || ending) return;
    setEnding(true);
    try {
      const response = await fetch("/api/chat/calls", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ channelId }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        toast.error(data?.error ?? t.chat.calls.couldNotEnd);
        if (response.status === 404) {
          setActiveCall(null);
          setJoinUrl(null);
        }
        return;
      }
      toast.success(t.chat.calls.endedForEveryone);
      setActiveCall(null);
      sawActiveRef.current = false;
      setJoinUrl(null);
    } finally {
      setEnding(false);
    }
  }

  async function copyMeetingLink() {
    const sharePath = activeCall?.sharePath;
    if (!sharePath) return;
    try {
      await navigator.clipboard.writeText(new URL(sharePath, window.location.origin).toString());
      toast.success(t.chat.calls.linkCopied);
    } catch {
      toast.error(t.chat.calls.copyFailed);
    }
  }

  const inCall = Boolean(joinUrl);
  const showEndCall = Boolean(activeCall && (activeCall.mine || canEndCall));
  const buttonLabel = !configured
    ? t.chat.calls.startCallNotConnected
    : starting
      ? t.chat.calls.starting
      : inCall
        ? t.chat.calls.inCall
        : activeCall
          ? t.chat.calls.joinCall
          : t.chat.calls.startCall;

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="shrink-0 px-3 py-2 text-xs"
        disabled={!channelId || starting}
        title={
          activeCall && !inCall
            ? fill(t.chat.calls.startedByTitle, { name: activeCall.startedByName })
            : undefined
        }
        onClick={() => (configured ? void startOrJoinCall() : setNoticeOpen(true))}
      >
        {activeCall || inCall ? (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        ) : (
          <Phone size={14} />
        )}
        {buttonLabel}
      </Button>

      {activeCall?.sharePath ? (
        <Button
          type="button"
          variant="secondary"
          className="shrink-0 px-3 py-2 text-xs"
          title={t.chat.calls.copyMeetingLinkTitle}
          onClick={() => void copyMeetingLink()}
        >
          <Link2 size={14} />
          {t.chat.calls.copyMeetingLink}
        </Button>
      ) : null}

      <Modal open={noticeOpen} title={t.chat.calls.noticeTitle} onClose={() => setNoticeOpen(false)}>
        <div className="space-y-3 text-sm leading-6 text-ulo-ink/75">
          <p>
            {t.chat.calls.noticeIntroBefore} <strong>Daily.co</strong>{" "}
            {t.chat.calls.noticeIntroAfter}
          </p>
          <p>
            <strong>{t.chat.calls.noticeStepLead}</strong> {t.chat.calls.noticeStepBody}
          </p>
        </div>
      </Modal>

      {joinUrl ? (
        <div
          className={cn(
            "fixed z-50",
            panelMode === "expanded"
              ? "inset-0 flex items-center justify-center bg-ulo-navy-deep/60 p-3 sm:p-6"
              : panelMode === "minimized"
                ? "inset-x-2 bottom-2 top-auto sm:inset-x-auto sm:bottom-4 sm:right-4"
                : "inset-x-2 bottom-2 top-14 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto",
          )}
        >
          <div
            className={cn(
              "flex flex-col overflow-hidden bg-ulo-card shadow-xl",
              panelMode === "expanded"
                ? "h-[88dvh] w-full max-w-4xl rounded-2xl"
                : "h-full w-full rounded-2xl border border-ulo-line sm:h-[360px] sm:w-[520px] sm:max-w-[calc(100vw-2rem)]",
              panelMode === "minimized" && "h-auto sm:h-auto",
            )}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-ulo-line px-3 py-2">
              <p className="flex min-w-0 items-center gap-2 font-heading text-sm font-semibold text-ulo-ink">
                <Phone size={15} />
                <span className="truncate">
                  {t.chat.calls.teamCall}
                  {activeCall ? (
                    <span className="font-normal text-ulo-ink/55">
                      {" "}
                      · {fill(t.chat.calls.startedBy, { name: activeCall.startedByName })}
                    </span>
                  ) : null}
                </span>
              </p>
              <div className="flex shrink-0 items-center gap-1">
                {activeCall?.sharePath ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-2 py-1 text-xs"
                    title={t.chat.calls.copyGuestLinkTitle}
                    onClick={() => void copyMeetingLink()}
                  >
                    <Link2 size={14} />
                    <span className="hidden sm:inline">{t.chat.calls.copyMeetingLink}</span>
                  </Button>
                ) : null}
                {showEndCall ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-2 py-1 text-[11px] text-red-700"
                    disabled={ending}
                    onClick={() => void endCallForEveryone()}
                  >
                    <PhoneOff size={13} />
                    {ending ? t.chat.calls.ending : t.chat.calls.endCallForEveryone}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  className="px-2 py-1 text-xs"
                  title={panelMode === "minimized" ? t.chat.calls.showCall : t.chat.calls.minimise}
                  onClick={() => setPanelMode(panelMode === "minimized" ? "docked" : "minimized")}
                >
                  <Minus size={14} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="px-2 py-1 text-xs"
                  title={panelMode === "expanded" ? t.chat.calls.backToDocked : t.chat.calls.expandFullScreen}
                  onClick={() => setPanelMode(panelMode === "expanded" ? "docked" : "expanded")}
                >
                  {panelMode === "expanded" ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="px-2 py-1 text-xs"
                  title={t.chat.calls.leaveCallTitle}
                  onClick={() => setJoinUrl(null)}
                >
                  <X size={14} />
                  {t.chat.calls.leave}
                </Button>
              </div>
            </div>
            {/* The iframe stays mounted while minimised so the call keeps running. */}
            <div className={cn("min-h-0 w-full flex-1", panelMode === "minimized" && "hidden")}>
              <iframe
                title={t.chat.calls.teamCall}
                src={joinUrl}
                allow="camera; microphone; fullscreen; display-capture; autoplay; encrypted-media; picture-in-picture"
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
