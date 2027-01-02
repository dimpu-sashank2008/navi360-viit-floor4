/* Offline / Low-Signal Service Worker for VIIT Floor-4 360° Navigator */
const CACHE_NAME = "viit-4f-nav-v24";
const APP_SHELL = [
  "/",
  "/map",
  "/tour",
  "/qr",
  "/manifest.webmanifest",
  "/static/icon-192.png",
  "/static/icon-512.png",
  "/static/apple-touch-icon.png",
  "/static/campusnavi-mark.png",
  "/static/akcnb_banner.png",
  "/static/akcnb_banner.png?v=akcnb-1",
  "/static/floor4_plan.jpg",
  "/static/vendor/pannellum.js",
  "/static/vendor/pannellum.css",
  "/static/vendor/three/three.module.js",
  "/static/vendor/three/addons/controls/OrbitControls.js",
  "/static/tour.css",
  "/static/tour.css?v=pwa-1",
  "/static/tour.js",
  "/static/tour.js?v=pwa-1",
  "/static/map.css",
  "/static/map.css?v=pwa-1",
  "/static/map.js",
  "/static/map.js?v=pwa-1",
  "/static/voice_guide.js",
  "/static/voice_guide.js?v=cn-light-1",
  "/static/styles.css",
  "/static/styles.css?v=cn-style-2",
  "/static/app.js",
  "/static/app.js?v=bim-1",
  "/static/textures.js",
  "/static/textures.js?v=bim-1",
  "/static/env_polish.js",
  "/static/env_polish.js?v=bim-1",
  "/api/floor4",
  "/api/tour",
];

function isCacheableResponse(res) {
  return Boolean(res && res.status === 200 && res.type === "basic" && !res.redirected);
}

function isNonCacheablePath(pathname) {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/align") ||
    pathname.startsWith("/loc/")
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          APP_SHELL.map((url) =>
            fetch(new Request(url, { cache: "reload" }))
              .then((res) => (isCacheableResponse(res) ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // Never cache non-GET requests (admin mutations, alignment writes, etc.)
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isNonCacheablePath(url.pathname)) return;

  // Network-first for JSON APIs & HTML pages so closures/edits apply immediately when online
  if (
    url.pathname.startsWith("/api/") ||
    req.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname === "/map" ||
    url.pathname === "/tour"
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (isCacheableResponse(res)) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => {
            if (hit) return hit;
            if (req.mode === "navigate") return caches.match("/").then((root) => root || caches.match("/map"));
            return Response.error();
          })
        )
    );
    return;
  }

  // Cache-first for static images, panoramas, vendor JS/CSS (strictly HTTP 200 only)
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (isCacheableResponse(res)) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
    )
  );
});
