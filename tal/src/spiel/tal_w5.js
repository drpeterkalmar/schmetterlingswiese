// W5 – Tempo und Start (Schalter ?welt=tal; ?w5=0 = Stand W4). Nur mit ?welt=tal geladen (über tal_kern.js).
//  (1) Startzeit: Zwischenspeicher (IndexedDB) für die teuren, immer gleichen Daten des Tals – Boden (Höhen + Wuchs-Karte),
//      Ebene, ferne Ebene (Horizont) –, Boden auf mehrere Arbeits-Threads verteilt, Horizont im Arbeits-Thread,
//      ehrlicher Fortschritt (Zeiten je Abschnitt vom letzten Bau auf diesem Gerät), Menüs schon während des Baus.
//  (2) Dreiecke: Bäume und Büsche des Tals außerhalb des Bildes werden nicht gezeichnet (Instanzliste je Bild).
//  (3) Automatik der Pixeldichte: Logik in tal_w5_auto.js, angeschlossen in renderer_tal.js.
//  (4) Umschalter „🖼️ Bild“ in den Einstellungen, eigener Speicher-Schlüssel wiese_tal_bild.
// Schalter: w5=0 (alles aus), w5cache=0, w5teile=N, w5horizont=0, w5sicht=0, w5menue=0, w5schatten=0, auto=0.
import * as THREE from 'three';
import { horizontDaten } from '../pv/horizont_daten.js';

const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const AN = Q.get('w5') !== '0';
export const W5 = {
  an: AN,
  cache: AN && Q.get('w5cache') !== '0',
  teile: AN ? (Q.has('w5teile') ? Math.max(1, Math.min(8, Math.round(Number(Q.get('w5teile'))) || 1)) : 0) : 1, // 0 = nach Kernen
  horizont: AN && Q.get('w5horizont') !== '0',
  sicht: AN && Q.get('w5sicht') !== '0',
  menue: AN && Q.get('w5menue') !== '0',
  schatten: AN && Q.get('w5schatten') !== '0',
  auto: AN && Q.get('auto') !== '0' && !Q.has('dpr'),
  autoGrund: !AN ? 'w5=0' : Q.get('auto') === '0' ? 'auto=0' : Q.has('dpr') ? 'dpr in der Adresse' : '',
};
export const SPEICHER = { bild: 'wiese_tal_bild', autoDpr: 'wiese_tal_auto_dpr', zeiten: 'wiese_tal_zeiten', zurueck: 'wiese_tal_zurueck' };
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* voll oder gesperrt */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } },
};
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* */ } },
};
export { ls as w5ls };

// ---- (4) Stufe: Adresse schlägt gemerkte Wahl des Spiels schlägt Standard -----------------------------------------
/** W5: eigener Schlüssel wiese_tal_bild (die Flug-Probe tal/ behält tal_stufe) */
export function stufeW5(STUFEN, finger) {
  const q = Q.get('q');
  if (STUFEN[q]) return { stufe: q, woher: 'adresse' };
  const g = ls.get(SPEICHER.bild);
  if (STUFEN[g]) return { stufe: g, woher: 'gemerkt' };
  return { stufe: finger ? 'handy' : 'mittel', woher: 'standard' };
}

// ---- (1a) Zwischenspeicher ------------------------------------------------------------------------------------
/** FNV-1a über 32-Bit-Wörter (Rest bytweise): erkennt kaputte Einträge */
export function pruefsumme(u8) {
  let h = (0x811c9dc5 ^ u8.length) >>> 0;
  const n4 = u8.byteOffset % 4 === 0 ? u8.length >>> 2 : 0;
  if (n4) { const u = new Uint32Array(u8.buffer, u8.byteOffset, n4); for (let i = 0; i < n4; i++) h = Math.imul(h ^ u[i], 16777619); }
  for (let i = n4 * 4; i < u8.length; i++) h = Math.imul(h ^ u8[i], 16777619);
  return h >>> 0;
}
/** Bytes nach Ebenen sortieren (w Bytes je Wert): Höhen packen dann auf 61 % statt 89 % */
export function mische(u8, w) {
  const n = u8.length / w, out = new Uint8Array(u8.length);
  for (let k = 0; k < w; k++) { const o = k * n; for (let i = 0; i < n; i++) out[o + i] = u8[i * w + k]; }
  return out;
}
export function entmische(u8, w) {
  const n = u8.length / w, out = new Uint8Array(u8.length);
  for (let k = 0; k < w; k++) { const o = k * n; for (let i = 0; i < n; i++) out[i * w + k] = u8[o + i]; }
  return out;
}
async function strom(bytes, Art) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Art('gzip'))).arrayBuffer());
}
/** TypedArray → { art, w, typ, roh, pruef, buf } (gzip, Gleitkommazahlen nach Ebenen sortiert) */
export async function packe(arr) {
  const f32 = arr instanceof Float32Array, w = f32 ? 4 : 1;
  const u8 = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  const pruef = pruefsumme(u8);
  const quelle = w > 1 ? mische(u8, w) : u8;
  if (typeof CompressionStream === 'function') return { art: 'gz', w, typ: f32 ? 'f32' : 'u8', roh: u8.length, pruef, buf: (await strom(quelle, CompressionStream)).buffer };
  return { art: 'roh', w, typ: f32 ? 'f32' : 'u8', roh: u8.length, pruef, buf: quelle.slice().buffer };
}
export async function entpacke(t) {
  if (!t || !t.buf) throw new Error('leer');
  let u8 = t.art === 'gz' ? await strom(new Uint8Array(t.buf), DecompressionStream) : new Uint8Array(t.buf.slice(0));
  if (t.w > 1) u8 = entmische(u8, t.w);
  if (u8.length !== t.roh || pruefsumme(u8) !== t.pruef) throw new Error('Prüfsumme falsch');
  return t.typ === 'f32' ? new Float32Array(u8.buffer, 0, u8.length >>> 2) : u8;
}

const DB_NAME = 'schmetterlingswiese_tal', DB_STORE = 'w5';
let _db = null;
function db() {
  if (_db) return _db;
  _db = new Promise((ok, nein) => {
    if (typeof indexedDB === 'undefined') return nein(new Error('kein IndexedDB'));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(DB_STORE)) r.result.createObjectStore(DB_STORE); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => nein(r.error || new Error('IndexedDB'));
    r.onblocked = () => nein(new Error('IndexedDB blockiert'));
  });
  _db.catch(() => { _db = null; });
  return _db;
}
const anfrage = (r) => new Promise((ok, nein) => { r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const fertigTx = (t) => new Promise((ok, nein) => { t.oncomplete = () => ok(); t.onerror = () => nein(t.error); t.onabort = () => nein(t.error || new Error('abgebrochen')); });

// Fassung des Codes: Inhalt der Dateien, aus denen die Daten entstehen (+ three-Version, Format). Ändert sich eine,
// passt kein alter Eintrag mehr (wird beim nächsten Schreiben gelöscht).
const FASSUNG_DATEIEN = ['../../ref/painted-valley/src/valley/world.js', '../../ref/painted-valley/src/lib/bake.js', '../pv/floor_worker.js', '../pv/horizont_daten.js', '../pv/bake.worker.js'];
let _fassung = null;
export function fassung() {
  if (_fassung) return _fassung;
  _fassung = (async () => {
    const texte = await Promise.all(FASSUNG_DATEIEN.map((p) => fetch(new URL(p, import.meta.url)).then((r) => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.text(); })));
    const roh = new TextEncoder().encode('w5c1|' + THREE.REVISION + '|' + texte.join('\u0000'));
    if (globalThis.crypto && crypto.subtle) {
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', roh));
      return Array.from(h.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    return pruefsumme(roh).toString(16);
  })();
  return _fassung;
}

// Arbeits-Thread (eigene Kopie von tal_kern offThread, aber mit Fehler statt Rückfall: der Aufrufer entscheidet)
export function imThread(nachricht) {
  return new Promise((ok, nein) => {
    let w = null;
    try { w = new Worker(new URL('../pv/bake.worker.js', import.meta.url), { type: 'module' }); } catch (e) { return nein(e); }
    w.onmessage = (e) => { w.terminate(); ok(e.data); };
    w.onerror = (e) => { w.terminate(); nein(new Error(e && e.message || 'Worker-Fehler')); };
    w.postMessage(nachricht);
  });
}
/** Boden in Bändern auf mehrere Arbeits-Threads; Ergebnis bitgleich mit dem einen Job 'ground' (Node-Test) */
export async function bodenParallel(G, teile) {
  const R = G.extentRes, band = Math.ceil(R / teile), jobs = [];
  for (let from = 0; from < R; from += band) jobs.push(imThread({ job: 'groundRows', ...G, from, to: Math.min(R, from + band) }));
  const erg = await Promise.all(jobs);
  const heights = new Float32Array(R * R), map = new Uint8Array(R * R * 4);
  let ms = 0;
  for (const t of erg) { heights.set(t.heights, t.from * R); map.set(t.map, t.from * R * 4); ms = Math.max(ms, t.ms); }
  return { heights, map, ms, teile: erg.length };
}
export function teileZahl() {
  if (W5.teile > 0) return W5.teile;
  const hc = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4;
  return Math.max(1, Math.min(4, hc - 2));
}

const frisch = {}; // neu gerechnete Teile, nach dem Fertigwerden in den Zwischenspeicher
/**
 * Daten des Tals: je Teil aus dem Zwischenspeicher (Treffer) oder neu gerechnet. Liefert sofort Versprechen je Teil und
 * `profil` ('cache', wenn der Boden aus dem Zwischenspeicher kommt, sonst 'neu'). Kein Fehler hier verhindert den Start:
 * kaputter oder fehlender Eintrag → neu rechnen, Grund ins Protokoll (K.timings.w5.fehler).
 * @param o.ersatz { boden(), ebene(), horizont() } Rechnung auf dem Haupt-Thread, falls Arbeits-Threads fehlen
 */
export function talDaten(K, o) {
  const T = (K.timings.w5 = { cache: {}, ladeMs: {}, rechneMs: {}, fehler: [], teile: 0 });
  const t0 = performance.now();
  const teilDef = {
    boden: { param: o.GROUND.extentRes + 'x' + o.GROUND.extent, rechne: () => bodenParallel(o.GROUND, (T.teile = teileZahl())).catch((e) => { T.fehler.push('Boden-Threads: ' + e.message); T.teile = 0; return o.ersatz.boden(); }) },
    ebene: { param: String(o.boden), rechne: () => imThread({ job: 'floor', size: o.boden }).catch((e) => { T.fehler.push('Ebene-Thread: ' + e.message); return o.ersatz.ebene(); }) },
    horizont: { param: String(o.inner), rechne: () => (W5.horizont ? imThread({ job: 'horizont', inner: o.inner }) : Promise.reject(new Error('aus'))).catch((e) => { if (W5.horizont) T.fehler.push('Horizont-Thread: ' + e.message); return o.ersatz.horizont(); }) },
  };
  const schluessel = (f, teil) => teil + '|' + f + '|' + teilDef[teil].param;
  const vorab = (async () => {
    if (!W5.cache) return { f: null, keys: new Set() };
    try {
      const f = await fassung();
      T.fassung = f;
      const d = await db();
      const keys = new Set(await anfrage(d.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).getAllKeys()));
      return { f, keys };
    } catch (e) { T.fehler.push('Zwischenspeicher: ' + (e && e.message || e)); return { f: null, keys: new Set() }; }
  })();
  vorab.then(() => { T.vorabMs = Math.round(performance.now() - t0); });
  const teil = (name) => vorab.then(async ({ f, keys }) => {
    const k = f && schluessel(f, name);
    if (k && keys.has(k)) {
      const tl = performance.now();
      try {
        const d = await db();
        const e = await anfrage(d.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(k));
        const arr = {};
        for (const [n, t] of Object.entries(e.arrays)) arr[n] = await entpacke(t);
        T.cache[name] = 'treffer'; T.ladeMs[name] = Math.round(performance.now() - tl);
        return { ...e.meta, ...arr, ms: 0, ausCache: true };
      } catch (err) { T.fehler.push(name + ': ' + (err && err.message || err) + ' → neu gerechnet'); T.cache[name] = 'kaputt'; }
    } else T.cache[name] = W5.cache ? (f ? 'neu' : 'fehler') : 'aus';
    const tr = performance.now();
    const erg = await teilDef[name].rechne();
    T.rechneMs[name] = Math.round(performance.now() - tr);
    if (f) frisch[name] = { k, erg };
    return erg;
  });
  const out = { boden: teil('boden'), ebene: teil('ebene'), horizont: teil('horizont') };
  out.profil = vorab.then(({ f, keys }) => (f && keys.has(schluessel(f, 'boden')) ? 'cache' : 'neu'));
  out.merken = () => merken(K, (f, k) => k.split('|')[1] === f);
  return out;
}
const OBERGRENZE = 32 * 1024 * 1024; // gepackt; Stufe handy braucht ≈ 9 MB (Messung in der Notiz)
const ARRAYS = { boden: ['heights', 'map'], ebene: ['pixels'], horizont: ['positions', 'normals', 'far'] };
async function merken(K, behalte) {
  const T = K.timings.w5;
  const namen = Object.keys(frisch);
  if (!namen.length || !W5.cache) return;
  const t0 = performance.now();
  try {
    const f = await fassung();
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      T.platz = { frei: Math.round(((est.quota || 0) - (est.usage || 0)) / 1048576), belegt: Math.round((est.usage || 0) / 1048576) };
      if ((est.quota || 0) - (est.usage || 0) < 64 * 1048576) { T.fehler.push('zu wenig Platz frei, nicht gemerkt'); return; }
    }
    const eintraege = [];
    let bytes = 0;
    for (const n of namen) {
      const { k, erg } = frisch[n];
      const arrays = {};
      for (const a of ARRAYS[n]) { arrays[a] = await packe(erg[a]); bytes += arrays[a].buf.byteLength; }
      const meta = n === 'horizont' ? { around: erg.around, rings: erg.rings } : {};
      eintraege.push([k, { meta, arrays, zeit: Date.now() }]);
    }
    if (bytes > OBERGRENZE) { T.fehler.push('zu groß (' + bytes + ' B), nicht gemerkt'); return; }
    const d = await db();
    const t = d.transaction(DB_STORE, 'readwrite'), s = t.objectStore(DB_STORE);
    const alle = await anfrage(s.getAllKeys());
    for (const k of alle) if (!behalte(f, String(k))) s.delete(k); // alte Fassung weg
    for (const [k, v] of eintraege) s.put(v, k);
    await fertigTx(t);
    T.gemerkt = { teile: namen, bytes, ms: Math.round(performance.now() - t0) };
    for (const n of namen) delete frisch[n];
  } catch (e) { T.fehler.push('Merken: ' + (e && e.message || e)); }
}
/** Größe aller Einträge (gepackt) – Diagnose __talKern.w5groesse() */
export async function cacheGroesse() {
  const d = await db();
  const s = d.transaction(DB_STORE, 'readonly').objectStore(DB_STORE);
  const keys = await anfrage(s.getAllKeys()), out = {};
  let summe = 0;
  for (const k of keys) {
    const e = await anfrage(s.get(k));
    let b = 0, roh = 0;
    for (const t of Object.values(e.arrays || {})) { b += t.buf.byteLength; roh += t.roh; }
    out[k] = { bytes: b, roh }; summe += b;
  }
  return { eintraege: out, bytes: summe };
}
export async function cacheLeeren() {
  const d = await db();
  const t = d.transaction(DB_STORE, 'readwrite');
  t.objectStore(DB_STORE).clear();
  await fertigTx(t);
  return true;
}
/** Ersatz für den Horizont ohne Arbeits-Thread (gleiche Rechnung) */
export const horizontHier = (inner) => horizontDaten(inner);

// ---- (1c) ehrlicher Fortschritt: Zeiten je Abschnitt vom letzten Bau auf diesem Gerät -------------------------------
const PHASEN = ['boden', 'bau', 'himmel', 'spiel', 'shader', 'vorwaermen'];
// Mac M1 (Stufe handy): erster Start Boden 9,1 s, Bau 5,7 s, Shader 4,8 s, Vorwärmen 2,3 s (W2-Notiz); zweiter Start geschätzt
const STANDARD_ZEITEN = { neu: { boden: 9000, bau: 5700, himmel: 600, spiel: 100, shader: 4800, vorwaermen: 2300 }, cache: { boden: 800, bau: 3500, himmel: 1500, spiel: 100, shader: 2500, vorwaermen: 1500 } };
export function neuerFortschritt(K) {
  let profil = 'neu', erwartet = { ...STANDARD_ZEITEN.neu }, phase = null, t0 = 0, hoch = 0, uhr = null;
  const gemessen = {};
  const F = {
    erwartet: () => ({ ...erwartet }), gemessen,
    profil(p) {
      profil = STANDARD_ZEITEN[p] ? p : 'neu';
      let alt = null; try { alt = JSON.parse(ls.get(SPEICHER.zeiten) || 'null'); } catch (e) { alt = null; }
      erwartet = { ...STANDARD_ZEITEN[profil], ...((alt && alt[profil]) || {}) };
      K.timings.w5fortschritt = { profil, erwartet: { ...erwartet } };
    },
    phase(name) {
      if (name && name === phase) return; // derselbe Abschnitt läuft weiter
      const t = performance.now();
      if (phase) gemessen[phase] = Math.round((gemessen[phase] || 0) + t - t0);
      phase = name; t0 = t;
      if (!uhr && typeof setInterval === 'function') uhr = setInterval(F.tick, 250);
      F.tick();
    },
    tick() {
      if (!phase) return;
      const i = PHASEN.indexOf(phase);
      let fertig = 0, summe = 0;
      PHASEN.forEach((p, j) => { summe += erwartet[p]; if (j < i) fertig += erwartet[p]; });
      const e = erwartet[phase] || 1, el = performance.now() - t0;
      // innerhalb des Abschnitts nach der erwarteten Zeit, nie bis zu seinem Ende (das meldet erst der nächste Abschnitt)
      const teil = el <= e * 0.9 ? el : e * 0.9 + e * 0.09 * (1 - Math.exp(-(el - e * 0.9) / e));
      hoch = Math.max(hoch, Math.min(0.99, (fertig + teil) / summe));
      K.fortschritt = hoch;
      K.beiFortschritt && K.beiFortschritt();
    },
    fertig() {
      F.phase(null); phase = null;
      if (uhr) clearInterval(uhr);
      uhr = null;
      let alt = null; try { alt = JSON.parse(ls.get(SPEICHER.zeiten) || 'null') || {}; } catch (e) { alt = {}; }
      alt[profil] = {};
      for (const p of PHASEN) alt[profil][p] = Math.max(50, Math.round(gemessen[p] || 50));
      ls.set(SPEICHER.zeiten, JSON.stringify(alt));
      K.timings.w5abschnitte = { profil, ...alt[profil] };
    },
  };
  return F;
}

// ---- (2) Bäume außerhalb des Bildes nicht zeichnen -------------------------------------------------------------
// Je InstancedMesh (27: Holz, Kern, Laub je Baumart) eine Kopie aller Matrizen und je Instanz eine Hüllkugel aus der
// Hüllkugel der Geometrie (+ RAND für Wind und Zittern: höchstens ≈ 0,4 m laut Laub-Shader). Je Bild werden die
// sichtbaren Instanzen in ihrer ursprünglichen Reihenfolge nach vorn kopiert, count gesetzt, nur dieser Bereich
// hochgeladen; ändert sich die Menge nicht, wird nichts kopiert. Schatten der Kronen sind eine CPU-Karte (trees.cast) und
// hängen nicht daran; die Spieldaten (trees.trees, talBaeume) bleiben unberührt.
const RAND = 1.5;
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
let baumListe = null;
export const baumStat = { an: false, gezeichnet: 0, alle: 0, kopiert: 0 };
export function baumSichtEinrichten(trees) {
  baumListe = [];
  trees.group.updateMatrixWorld(true);
  trees.group.traverse((o) => {
    if (!o.isInstancedMesh) return;
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const n = o.count, voll = o.instanceMatrix.array.slice(0, n * 16), kugeln = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      _m.fromArray(voll, i * 16).premultiply(o.matrixWorld);
      _s.copy(g.boundingSphere).applyMatrix4(_m);
      kugeln[i * 4] = _s.center.x; kugeln[i * 4 + 1] = _s.center.y; kugeln[i * 4 + 2] = _s.center.z; kugeln[i * 4 + 3] = _s.radius + RAND;
    }
    baumListe.push({ mesh: o, voll, kugeln, n, sicht: new Uint8Array(n), zuletzt: -1, sig: -1 });
  });
  baumStat.alle = baumListe.reduce((s, b) => s + b.n, 0);
  return baumListe.length;
}
function alleZeigen(b) {
  b.mesh.instanceMatrix.array.set(b.voll);
  b.mesh.count = b.n; b.mesh.visible = true;
  b.mesh.instanceMatrix.clearUpdateRanges(); b.mesh.instanceMatrix.needsUpdate = true;
  b.zuletzt = b.n; b.sig = -1;
}
export function baumSicht(camera, an) {
  if (!baumListe) return;
  baumStat.an = !!an;
  if (!an) { for (const b of baumListe) if (b.zuletzt !== b.n || b.sig !== -1 || b.mesh.count !== b.n) alleZeigen(b); baumStat.gezeichnet = baumStat.alle; return; }
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_pm);
  let gez = 0, kop = 0;
  for (const b of baumListe) {
    const kg = b.kugeln;
    let k = 0, sig = 0;
    for (let i = 0; i < b.n; i++) {
      _s.center.set(kg[i * 4], kg[i * 4 + 1], kg[i * 4 + 2]); _s.radius = kg[i * 4 + 3];
      const s = _fr.intersectsSphere(_s) ? 1 : 0;
      b.sicht[i] = s;
      if (s) { k++; sig = (Math.imul(sig, 31) + i + 1) | 0; }
    }
    gez += k;
    if (k === b.zuletzt && sig === b.sig) continue; // gleiche Menge wie im letzten Bild
    const arr = b.mesh.instanceMatrix.array;
    let j = 0;
    for (let i = 0; i < b.n; i++) if (b.sicht[i]) { for (let c = 0; c < 16; c++) arr[j * 16 + c] = b.voll[i * 16 + c]; j++; }
    b.mesh.count = k; b.mesh.visible = k > 0;
    const im = b.mesh.instanceMatrix;
    im.clearUpdateRanges(); if (k > 0) im.addUpdateRange(0, k * 16);
    im.needsUpdate = true;
    b.zuletzt = k; b.sig = sig; kop++;
  }
  baumStat.gezeichnet = gez; baumStat.kopiert = kop;
}

// ---- GPU-Zeit je Bild (EXT_disjoint_timer_query_webgl2, falls vorhanden; nur auf Abruf: __talKern.w5gpu(true)) ----
export function gpuUhr(renderer) {
  const gl = renderer.getContext();
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const U = { da: !!ext, an: false, werte: [], offen: [], verworfen: 0 };
  U.vor = () => {
    if (!U.an || !ext || U.offen.length > 4) return null;
    const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); return q;
  };
  U.nach = (q) => {
    if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); U.offen.push(q); }
    while (U.offen.length && gl.getQueryParameter(U.offen[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q0 = U.offen.shift();
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) U.verworfen++;
      else { U.werte.push(gl.getQueryParameter(q0, gl.QUERY_RESULT) / 1e6); if (U.werte.length > 240) U.werte.shift(); }
      gl.deleteQuery(q0);
    }
  };
  return U;
}

// ---- (1c) + (4): Menüs während des Baus, Warte-Hinweis, Umschalter „Bild“, Rückkehr nach dem Neuladen ---------------
const BILD_STUFEN = [['handy', 'Schön & flüssig'], ['mittel', 'Voll']];
export function w5Oberflaeche(app, K) {
  const ui = app && app.ui;
  if (!ui || ui.__w5) return;
  ui.__w5 = true;
  let warten = null, hinweis = null;
  const zeige = () => {
    if (typeof document === 'undefined' || !document.body) return;
    const sichtbar = !K.fertig && W5.menue && ui.current && ui.current !== 'title';
    if (!sichtbar) { if (hinweis) hinweis.style.display = 'none'; return; }
    if (!hinweis) {
      hinweis = document.createElement('div');
      hinweis.id = 'talWarte';
      hinweis.setAttribute('role', 'status');
      hinweis.style.cssText = 'position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;pointer-events:none;'
        + 'padding:6px 16px;border-radius:999px;background:rgba(255,248,236,.9);color:#5b4632;font:600 14px/1.3 system-ui,sans-serif;'
        + 'box-shadow:0 2px 10px rgba(80,60,30,.18);white-space:nowrap';
      document.body.appendChild(hinweis);
    }
    const p = Math.round(Math.min(0.99, K.fortschritt || 0) * 100);
    hinweis.textContent = warten ? `🦋 Gleich geht's los – das Tal wird gemalt … ${p} %` : `🏞️ Das Tal wird gemalt … ${p} %`;
    hinweis.style.display = '';
  };
  K.w5hinweis = zeige;
  const altF = K.beiFortschritt;
  K.beiFortschritt = () => { altF && altF(); zeige(); };
  const uhr = setInterval(() => { zeige(); if (K.fertig) clearInterval(uhr); }, 400);
  const altShow = ui.show.bind(ui);
  ui.show = (name, data) => { const r = altShow(name, data); if (warten && name !== warten.screen) warten = null; zeige(); return r; };
  ui.root.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'talbild') { e.stopImmediatePropagation(); e.preventDefault(); bildWechsel(app, K, b.dataset.v); return; }
    if (K.fertig || !W5.menue) return;
    // Mission und Werkstatt brauchen das fertige Tal: merken, Hinweis zeigen, beim Fertigwerden ausführen
    if (a === 'go' || a === 'wardrobe') {
      e.stopImmediatePropagation(); e.preventDefault();
      try { app.audio.sfx('tap'); } catch (err) { /* */ }
      warten = { a, v: b.dataset.v, screen: ui.current };
      zeige();
    }
  }, true);
  K.beiFertig.push((phase) => {
    if (phase !== 'fertig') return;
    zeige();
    const w = warten; warten = null;
    if (!w) return;
    setTimeout(() => {
      if (ui.current !== w.screen) return;
      if (w.a === 'go') app.startLevel(w.v);
      else { app.toShowcase('wardrobe'); ui.show('wardrobe'); }
    }, 0);
  });
  // (4) Eintrag „🖼️ Bild“ in den Einstellungen (nur hier, also nur mit ?welt=tal)
  const altSet = ui.s_settings.bind(ui);
  ui.s_settings = (d) => {
    const html = altSet(d);
    const anker = '<div class="set stack"><span>✨ Grafik</span>';
    if (!html.includes(anker)) return html;
    const zeile = `<div class="set stack"><span>🖼️ Bild</span><div class="opts">${BILD_STUFEN.map(([v, n]) => `<button data-a="talbild" data-v="${v}" class="${K.stufe === v ? 'sel' : ''}">${n}</button>`).join('')}</div></div>`;
    return html.replace(anker, zeile + anker);
  };
  // Rückkehr nach dem Neuladen durch den Umschalter
  const z = ss.get(SPEICHER.zurueck);
  if (z) {
    ss.del(SPEICHER.zurueck);
    K.w5zurueck = z;
    if (z === 'settings' && app.progress && app.progress.cur) { ui.prev = 'map'; ui.show('settings'); }
  }
  zeige();
}
function bildWechsel(app, K, v) {
  if (!BILD_STUFEN.some(([s]) => s === v)) return;
  try { app.audio.sfx('tap'); } catch (e) { /* */ }
  if (v === K.stufe) return;
  ls.set(SPEICHER.bild, v);
  ls.del(SPEICHER.autoDpr); // eigene Wahl: die Automatik beginnt neu
  ss.set(SPEICHER.zurueck, 'settings');
  const u = new URL(location.href);
  if (u.searchParams.has('q')) u.searchParams.set('q', v); // Adresse schlägt gemerkte Wahl: sonst bliebe die alte Stufe
  K.w5wechsel = v;
  setTimeout(() => { if (u.href === location.href) location.reload(); else location.replace(u.href); }, 120);
}
