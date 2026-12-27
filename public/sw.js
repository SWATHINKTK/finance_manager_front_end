/*
 * Shows a friendly page when the app cannot be reached, and shows reminders sent by the server.
 * Pages and money records are never stored: several people may use the same phone.
 */
const CACHE = "offline-v2";
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // The header stops a tunnel's warning page from being saved in place of the real one.
      const page = await fetch(OFFLINE, { cache: "reload", headers: { "ngrok-skip-browser-warning": "1" } });
      if (!page.ok) throw new Error("The offline page is missing");
      await (await caches.open(CACHE)).put(OFFLINE, page);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      try {
        const response = await fetch(event.request);
        // The tunnel answers by itself when the computer behind it is off.
        const down = response.status >= 502 || (response.status >= 400 && response.headers.has("ngrok-error-code"));
        if (!down) return response;
      } catch { /* No connection. */ }
      return (await caches.match(OFFLINE)) ?? Response.error();
    })(),
  );
});

// Firebase wraps what our server sent in "data".
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data.json().data ?? {}; } catch { /* Phones require something to be shown for every message. */ }
  event.waitUntil(
    self.registration.showNotification(data.title || "My Finances", {
      body: data.body || "Open the app to see your reminders.",
      icon: "/app-192.png",
      tag: data.tag || "reminders",
      data: { link: data.link },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.link || "/dashboard", self.location.origin);
  const url = target.origin === self.location.origin ? target.href : self.location.origin;
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: "window" });
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      return open.navigate(url);
    })(),
  );
});
