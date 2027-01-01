/* Keeps the journal opening without a connection. Network first, so updates always win. */
const CACHE = 'fieldjournal-5';
const FILES = ['./', 'css/journal.css', 'js/util.js', 'js/store.js', 'js/model.js', 'js/pixel.js', 'js/scenes.js', 'js/views.js', 'js/morph.js', 'js/app.js', 'js/library.js', 'js/money.js', 'js/start.js', 'icon.svg', 'manifest.webmanifest', 'fonts/jersey-15-latin-400-normal.woff2', 'fonts/hanken-grotesk-latin-wght-normal.woff2', 'fonts/kalam-latin-400-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fieldjournal-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
