/* coi-sw.js — gives this page cross-origin isolation (COOP/COEP) on hosts that cannot set headers (GitHub Pages),
 * so the in-browser xiangqi engine (WebAssembly threads) can run. Scope: /gupu-yisha/ only.
 * Opt out / remove: open the page once with ?coi=0 (unregisters it). Every failure path just passes the request through. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.cache === "only-if-cached" && request.mode !== "same-origin") return;
  // Only this site's own files get the headers; cross-origin calls (the leaderboard API) go straight to the network untouched.
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (!response || response.status === 0 || response.type === "opaque" || response.type === "opaqueredirect") return response;
        const headers = new Headers(response.headers);
        headers.set("Cross-Origin-Embedder-Policy", "require-corp");
        headers.set("Cross-Origin-Opener-Policy", "same-origin");
        headers.set("Cross-Origin-Resource-Policy", "cross-origin");
        return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
      })
      .catch(() => fetch(request))
  );
});
