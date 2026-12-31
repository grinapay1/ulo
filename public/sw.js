/* Ulo service worker — background Web Push notifications.
 *
 * Deliberately minimal: no offline cache (Ulo's pages are live data and
 * the SSE stream already handles updates while the app is open). This
 * worker exists so the browser can wake Ulo up with a notification when
 * the app is closed.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Ulo", body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "Ulo";
  const options = {
    body: payload.body || "",
    icon: "/brand/ulo-app-icon-192.png",
    badge: "/brand/ulo-app-icon-192.png",
    tag: payload.tag || "ulo",
    data: { url: payload.url || "/dashboard" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/dashboard";

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        // Reuse an already-open Ulo window when there is one.
        if ("focus" in client) {
          try {
            await client.focus();
            if ("navigate" in client && !client.url.endsWith(targetUrl)) {
              await client.navigate(targetUrl);
            }
            return;
          } catch {
            // Fall through and open a fresh window.
          }
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })(),
  );
});
