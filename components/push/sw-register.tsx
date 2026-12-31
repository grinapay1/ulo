"use client";

import { useEffect } from "react";

/**
 * Registers the Ulo service worker (public/sw.js) so background Web Push
 * can reach this device. Registration alone never prompts for permission
 * and never subscribes — that only happens when the user turns
 * notifications on in Profile.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Older browsers / non-secure contexts: Ulo still works, just
      // without background notifications.
    });
  }, []);

  return null;
}
