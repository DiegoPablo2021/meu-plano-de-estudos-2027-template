const CACHE = "meu-plano-2027-v3";
const FILES = [
  "./",
  "./index.html",
  "./styles.css?v=3",
  "./app.js?v=3",
  "./src/model.js",
  "./src/i18n.js",
  "./src/auth-ui.js",
  "./src/profile.js",
  "./src/profile-ui.js",
  "./src/xlsx.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./avatar-placeholder.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./firebase-config.js",
  "./firebase-sync.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== self.location.origin
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
