/* Music ConnectZ service worker: push, and one page for when there is no internet.
 *
 * Deliberately no cache. Every route is a lazily loaded, content-hashed chunk, and a service worker that cached them would hand an
 * open tab the previous deploy's files forever — the stale-chunk failure src/chunkError.js exists to recover from, made permanent.
 * The fetch handler below only ever answers a PAGE load that the network could not, with words written in this file.
 */
const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>No internet</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#07060d;color:#fff;font:16px/1.5 system-ui,sans-serif;text-align:center}main{padding:24px;max-width:22rem}button{margin-top:16px;padding:12px 28px;border-radius:999px;border:2px solid #22e6ff;background:none;color:#fff;font:inherit;font-weight:700}</style>
<main><h1 style="font-size:1.4rem">You're offline</h1><p>Music ConnectZ needs the internet to open. Songs you have in Arsenal are still on this phone.</p><button onclick="location.reload()">Try again</button></main></html>`;
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(OFFLINE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(d.title || "Music ConnectZ", {
    body: d.body || "",
    icon: "/icons/app/icon-192.png",
    badge: "/icons/app/icon-192.png",
    tag: d.tag || undefined,
    data: { url: d.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const tab of tabs) {
      if (new URL(tab.url).origin === self.location.origin) {
        await tab.focus();
        return tab.navigate(url);
      }
    }
    return self.clients.openWindow(url);
  })());
});
