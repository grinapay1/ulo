"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

type PushState =
  | "checking"
  | "unsupported"
  | "ios-install"
  | "not-configured"
  | "blocked"
  | "off"
  | "on";

function isIosDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
  );
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushSettings() {
  const [state, setState] = useState<PushState>("checking");
  const [busy, setBusy] = useState(false);
  const [testNote, setTestNote] = useState<string | null>(null);

  const computeState = useCallback(async (): Promise<PushState> => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      // iPhones/iPads only allow push inside the installed app (iOS 16.4+).
      return isIosDevice() && !isStandalone() ? "ios-install" : "unsupported";
    }
    try {
      const configResponse = await fetch("/api/push/config");
      if (configResponse.ok) {
        const config = (await configResponse.json()) as { configured?: boolean };
        if (!config.configured) return "not-configured";
      }
      if (Notification.permission === "denied") return "blocked";
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;
      if (subscription) {
        // Refresh the server's copy so a re-issued endpoint self-heals.
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        }).catch(() => undefined);
        return "on";
      }
      return "off";
    } catch {
      return "off";
    }
  }, []);

  const refresh = useCallback(() => {
    void computeState().then(setState);
  }, [computeState]);

  useEffect(() => {
    let cancelled = false;
    void computeState().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [computeState]);

  async function enable() {
    setBusy(true);
    try {
      const configResponse = await fetch("/api/push/config");
      const config = (await configResponse.json().catch(() => null)) as {
        configured?: boolean;
        publicKey?: string | null;
      } | null;
      if (!config?.configured || !config.publicKey) {
        setState("not-configured");
        toast.error("Notifications are not switched on for this workspace yet.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setState("blocked");
        return;
      }
      if (permission !== "granted") {
        toast.error("Notification permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.publicKey) as BufferSource,
      });

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) {
        toast.error("Ulo could not save this device. Please try again.");
        return;
      }
      setState("on");
      toast.success("Notifications are on for this device.");
    } catch {
      toast.error("This browser could not turn notifications on.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;
      if (subscription) {
        const endpoint = subscription.endpoint;
        await subscription.unsubscribe().catch(() => undefined);
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        }).catch(() => undefined);
      }
      setState("off");
      toast.success("Notifications are off for this device.");
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    setTestNote(null);
    try {
      const response = await fetch("/api/push/test", { method: "POST" });
      const result = (await response.json().catch(() => null)) as {
        devices?: number;
        sent?: number;
        pruned?: number;
        failed?: number;
      } | null;
      if (!result) {
        setTestNote("The test could not be sent. Please try again.");
        return;
      }
      if ((result.sent ?? 0) > 0) {
        setTestNote(
          `Test sent to ${result.sent} device${result.sent === 1 ? "" : "s"}. Check this device — it should arrive even with Ulo closed.`,
        );
        if ((result.pruned ?? 0) > 0) void refresh();
      } else if ((result.devices ?? 0) === 0) {
        setTestNote("No device is subscribed yet. Turn notifications on first.");
      } else if ((result.pruned ?? 0) > 0) {
        setTestNote(
          "This device's subscription had expired, so it was removed. Turn notifications off and on again, then re-test.",
        );
        void refresh();
      } else {
        setTestNote("The test could not be delivered. Please try again in a moment.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-ulo-line bg-ulo-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Bell size={18} className="text-ulo-gold" />
        <h2 className="font-heading text-lg font-semibold">Notifications on this device</h2>
      </div>
      <p className="mt-2 text-sm text-ulo-ink/65">
        Get a notification on this phone or computer when someone messages you, assigns you a
        task, or posts an announcement — even when Ulo is closed. It is free and runs through
        your browser; there is no extra app or account.
      </p>

      <div className="mt-4">
        {state === "checking" ? (
          <p className="text-sm text-ulo-ink/60">Checking this device…</p>
        ) : state === "unsupported" ? (
          <p className="text-sm text-ulo-ink/70">
            This browser does not support background notifications. Try Chrome, Edge, Firefox or
            Safari on a recent device.
          </p>
        ) : state === "ios-install" ? (
          <p className="text-sm text-ulo-ink/70">
            On iPhone and iPad, notifications only work inside the installed app. Install Ulo to
            your home screen first (Share → Add to Home Screen), open Ulo from that icon, then
            come back here and turn this on.
          </p>
        ) : state === "not-configured" ? (
          <p className="text-sm text-ulo-ink/70">
            Notifications are not switched on for this workspace yet. Your workspace owner needs
            to finish the one-time server setup first.
          </p>
        ) : state === "blocked" ? (
          <div className="space-y-2">
            <p className="text-sm text-ulo-ink/70">
              Notifications are blocked for Ulo in this browser. Allow notifications for this
              site in your browser settings, then come back here.
            </p>
            <Button type="button" variant="secondary" onClick={() => void refresh()} disabled={busy}>
              Check again
            </Button>
          </div>
        ) : state === "on" ? (
          <div className="space-y-3">
            <p className="text-sm font-medium text-ulo-ink">
              On — this device will get Ulo notifications.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void sendTest()} disabled={busy}>
                {busy ? "Sending…" : "Send test notification"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => void disable()} disabled={busy}>
                Turn off on this device
              </Button>
            </div>
            {testNote ? <p className="text-sm text-ulo-ink/70">{testNote}</p> : null}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-ulo-ink/70">Off on this device.</p>
            <Button type="button" onClick={() => void enable()} disabled={busy}>
              {busy ? "Turning on…" : "Turn on notifications"}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
