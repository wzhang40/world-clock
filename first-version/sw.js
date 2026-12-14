/* World Clock service worker.
   Keeps a copy of the app's own files so it opens without a connection.
   It only handles requests for those files; everything else goes to the network untouched.
   Strategy: answer from the saved copy at once, then refresh the copy in the background,
   so a new version you publish shows up on the next launch. */
'use strict';

const VERSION = '1';
const SCOPE = self.registration.scope;
// GitHub Pages sites under one account share an origin, so the cache name includes the scope.
const PREFIX = 'worldclock@' + SCOPE + '#';
const CACHE = PREFIX + VERSION;
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const URLS = new Set(FILES.map((f) => new URL(f, SCOPE).href));
const INDEX = new URL('index.html', SCOPE).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(new URL(f, SCOPE).href, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheable(res) {
  return res && res.ok && res.type === 'basic' && !res.redirected;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.origin + url.pathname;
  const isAppPage = req.mode === 'navigate' && (path === SCOPE || path === INDEX);
  if (!isAppPage && !URLS.has(path)) return;

  const key = isAppPage ? INDEX : path;
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(key).then((saved) => {
        const refresh = fetch(key, { cache: 'no-cache', credentials: 'same-origin' })
          .then((res) => {
            if (cacheable(res)) return cache.put(key, res.clone()).then(() => res);
            return res;
          })
          .catch(() => null);
        if (saved) {
          event.waitUntil(refresh);
          return saved;
        }
        return refresh.then((res) => res || new Response('World Clock is offline and has no saved copy yet. Connect once and reload.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        }));
      })
    )
  );
});
