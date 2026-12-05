// Service-Worker: offline spielbar, sauberes Cache-Busting über Inhalts-Hash (tools/update_sw.py)
const VERSION = '3bc605a8bb';
const CACHE = 'schmetterlingswiese-' + VERSION;
const ASSETS = [
  './',
  'css/style.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/actors/characters.js',
  'js/actors/npcs.js',
  'js/actors/player.js',
  'js/audio/audio.js',
  'js/audio/music.js',
  'js/audio/synth.js',
  'js/build.js',
  'js/engine/deko.js',
  'js/engine/geo.js',
  'js/engine/gfx.js',
  'js/engine/himmelslicht.js',
  'js/engine/huelle.js',
  'js/engine/kern/autopilot.js',
  'js/engine/kern/hochskalieren.js',
  'js/engine/kern/startprobe.js',
  'js/engine/qualitaet.js',
  'js/engine/renderer.js',
  'js/engine/schatten.js',
  'js/engine/takt.js',
  'js/engine/textures.js',
  'js/game/fancam.js',
  'js/game/flugschule.js',
  'js/game/game.js',
  'js/game/kunstflug.js',
  'js/game/levels.js',
  'js/game/objectives.js',
  'js/game/progress.js',
  'js/game/seat.js',
  'js/game/stunts.js',
  'js/game/worlds.js',
  'js/input.js',
  'js/main.js',
  'js/ui/ui.js',
  'js/world/aufwind.js',
  'js/world/deko.js',
  'js/world/grasringe.js',
  'js/world/life.js',
  'js/world/nature.js',
  'js/world/particles.js',
  'js/world/terrain.js',
  'js/world/trails.js',
  'js/world/world.js',
  'lib/three.core.min.js',
  'lib/three.module.min.js',
  'manifest.webmanifest',
  'tal/assets/textures/Ground048_Color.jpg',
  'tal/assets/textures/Ground048_NormalGL.jpg',
  'tal/assets/textures/Ground103_Color.jpg',
  'tal/assets/textures/Ground103_NormalGL.jpg',
  'tal/ref/painted-valley/src/lib/bake.js',
  'tal/ref/painted-valley/src/lib/blades.js',
  'tal/ref/painted-valley/src/lib/clippings.js',
  'tal/ref/painted-valley/src/lib/flowers.js',
  'tal/ref/painted-valley/src/lib/glsl.js',
  'tal/ref/painted-valley/src/lib/ground.js',
  'tal/ref/painted-valley/src/lib/index.js',
  'tal/ref/painted-valley/src/lib/noise.js',
  'tal/ref/painted-valley/src/lib/state.js',
  'tal/ref/painted-valley/src/valley/backdrop.js',
  'tal/ref/painted-valley/src/valley/clouds.js',
  'tal/ref/painted-valley/src/valley/dressing.js',
  'tal/ref/painted-valley/src/valley/farwoods.js',
  'tal/ref/painted-valley/src/valley/floor.js',
  'tal/ref/painted-valley/src/valley/horizon.js',
  'tal/ref/painted-valley/src/valley/sky.js',
  'tal/ref/painted-valley/src/valley/strokes.js',
  'tal/ref/painted-valley/src/valley/trees.js',
  'tal/ref/painted-valley/src/valley/village.js',
  'tal/ref/painted-valley/src/valley/water.js',
  'tal/ref/painted-valley/src/valley/world.js',
  'tal/src/pv/bake.worker.js',
  'tal/src/pv/floor_worker.js',
  'tal/src/pv/frame.js',
  'tal/src/pv/horizon_w5.js',
  'tal/src/pv/horizont_daten.js',
  'tal/src/spiel/renderer_tal.js',
  'tal/src/spiel/tal_kern.js',
  'tal/src/spiel/tal_w3.js',
  'tal/src/spiel/tal_w4.js',
  'tal/src/spiel/tal_w5.js',
  'tal/src/spiel/tal_w5_auto.js',
  'tal/src/spiel/tal_w6.js',
  'tal/src/spiel/terrain_tal.js',
  'tal/src/spiel/world_tal.js',
  'tal/src/spiel/zielanzeige_tal.css'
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
