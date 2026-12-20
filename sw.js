// Service worker: offline app shell, songs network-first.
// VERSION and ASSETS are stamped by scripts/build-site.mjs at deploy time. Unstamped
// ('dev'), the worker caches nothing so local development is never stale.

const VERSION = 'dev';
const ASSETS = [];

const DEV = VERSION === 'dev';
const PREFIX = 'mon-choeur-';
const CACHE = `${PREFIX}${VERSION}`;

self.addEventListener('install', (event) => {
  if (DEV) {
    self.skipWaiting();
    return;
  }
  // The new version waits until every window of the app is closed: it is used at the
  // next launch, never in the middle of an exercise.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  if (DEV) return;
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const shell = new URL('./index.html', self.registration.scope);
    event.respondWith(caches.match(shell).then((r) => r ?? fetch(request)));
    return;
  }
  if (url.pathname.includes('/songs/')) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
