// Lets Steady open without internet after the first visit. It only caches the app's own files;
// your data lives in the browser's local storage and never passes through here.
const CACHE = "steady-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(["./", "./index.html", "./icon.svg", "./manifest.webmanifest"])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

// Network first, so updates show up right away; the saved copy is the fallback when offline.
// Opening Steady always asks GitHub whether the page changed ("no-cache"); otherwise the browser may reuse its own
// copy for up to 10 minutes after a deploy (Daniel saw the old Focus tab on 2026-12-01). The other files don't need
// this: their names change with every update, so a new page always asks for new ones.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const fresh = request.mode === "navigate" ? new Request(request, { cache: "no-cache" }) : request;
  event.respondWith(
    fetch(fresh)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached ?? caches.match("./index.html"))),
  );
});
