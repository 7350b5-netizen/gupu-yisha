/* coi-sw.js — retired in V5.9.1. The engine no longer needs cross-origin isolation, so this worker only removes itself
 * from browsers that installed it under V5.9.0 (no fetch handling: every request goes straight to the network). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.registration.unregister()));
