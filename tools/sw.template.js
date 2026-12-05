// Service-Worker: offline spielbar, sauberes Cache-Busting über Inhalts-Hash (tools/update_sw.py)
const VERSION = '__VERSION__';
const CACHE = 'schmetterlingswiese-' + VERSION;
const ASSETS = [
  './',
  __ASSETS__
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('schmetterlingswiese-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 4.0.0: Das Spiel läuft im gemalten Tal; seine Dateien unter tal/ stehen in ASSETS und kommen aus dem Cache. Die
  // Nur-Fliegen-Seite tal/index.html (v3.3) bleibt eine eigene Seite: Navigationen unter /tal/ gehen ins Netz und
  // bekommen nie die gecachte Spielseite; ihre eigenen Dateien (nicht in ASSETS) kommen aus dem Netz und werden nicht in
  // den Versions-Cache gelegt (sonst bliebe nach einem Neubau dort die alte Fassung liegen).
  const tal = url.pathname.indexOf('/tal/') >= 0;
  if (req.mode === 'navigate') {
    if (tal) return;
    e.respondWith(caches.match('index.html', { cacheName: CACHE }).then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((r) => r || fetch(req).then((res) => {
    if (res.ok && !tal) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
    return res;
  })));
});
