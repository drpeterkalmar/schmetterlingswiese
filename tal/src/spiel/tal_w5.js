// W5 – Tempo und Start (Schalter ?welt=tal; ?w5=0 = Stand W4). Nur mit ?welt=tal geladen (über tal_kern.js).
//  (1) Startzeit: Zwischenspeicher (IndexedDB) für die teuren, immer gleichen Daten des Tals – Boden (Höhen + Wuchs-Karte),
//      Ebene, ferne Ebene (Horizont) –, Boden auf mehrere Arbeits-Threads verteilt, Horizont im Arbeits-Thread,
//      ehrlicher Fortschritt (Zeiten je Abschnitt vom letzten Bau auf diesem Gerät), Menüs schon während des Baus.
//  (2) Dreiecke: Bäume und Büsche des Tals außerhalb des Bildes werden nicht gezeichnet (Instanzliste je Bild).
//  (3) Automatik der Pixeldichte: Logik in tal_w5_auto.js, angeschlossen in renderer_tal.js.
//  (4) Umschalter „🖼️ Bild“ in den Einstellungen, eigener Speicher-Schlüssel wiese_tal_bild.
// Schalter: w5=0 (alles aus), w5cache=0, w5teile=N, w5horizont=0, w5sicht=0, w5menue=0, w5schatten=0, auto=0.
import * as THREE from 'three';
import { horizontDaten, horizontPunkte, farMapZeilen, horizontIndizes } from '../pv/horizont_daten.js';
export { horizontPunkte, farMapZeilen };

const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const AN = Q.get('w5') !== '0';
export const W5 = {
  an: AN,
  cache: AN && Q.get('w5cache') !== '0',
  teile: AN ? (Q.has('w5teile') ? Math.max(1, Math.min(8, Math.round(Number(Q.get('w5teile'))) || 1)) : 0) : 1, // 0 = nach Kernen
  horizont: AN && Q.get('w5horizont') !== '0',
  sicht: AN && Q.get('w5sicht') !== '0',
  horizontSicht: AN && Q.get('w5hsicht') !== '0', // ferne Ebene nur im Bild (Teil der Sichtprüfung)
  menue: AN && Q.get('w5menue') !== '0',
  schatten: AN && Q.get('w5schatten') !== '0',
  auto: AN && Q.get('auto') !== '0' && !Q.has('dpr'),
  autoGrund: !AN ? 'w5=0' : Q.get('auto') === '0' ? 'auto=0' : Q.has('dpr') ? 'dpr in der Adresse' : '',
};
// (5) Schatten der Figur: bis zur Höhe `ab` genau wie W3 (Peters gelobtes Bild beim tiefen Flug); darüber wächst der
// Radius stärker (weicher Halbschatten wie bei echtem Sonnenlicht) bis rMax × Grundradius, die Dunkelheit sinkt nicht unter
// dMin × Grundwert. Grund (Messung Testbrowser, W5): beim Missionsstart fliegt die Figur 3,8 m hoch, die Kamera 6 m dahinter
// und 5 m über dem Boden – der Punkt unter der Figur liegt am unteren Bildrand; mit dem W3-Radius (1 m) blieb vom Schatten
// kaum etwas im Bild. Regler: w5schattenAb, w5schattenWachsen, w5schattenRMax, w5schattenDMin, w5schattenDFlug, w5schattenDUeber.
const zahl = (k, d) => (Q.has(k) && Number.isFinite(Number(Q.get(k))) ? Number(Q.get(k)) : d);
// Runde 2 (Mac-Lauf 6, Bildprüfer: Schatten 1 → 3 von 10, „zu weit vor der Figur, am Bildrand angeschnitten“): Radius
// wächst stärker (0,3 → 0,4), und der Versatz von der Sonne weg (W3: bis 1,6 m, schob den Schatten bei Gegenlicht zur Kamera
// und aus dem Bild) schwindet zwischen 1,5 und 3,5 m Höhe auf 0 – der Schatten liegt dann unter der Figur.
export const SCHATTEN = { ab: zahl('w5schattenAb', 1.5), wachsen: zahl('w5schattenWachsen', 0.2), rMax: zahl('w5schattenRMax', 2.6), dMin: zahl('w5schattenDMin', 0.45), versatzBis: zahl('w5schattenVersatz', 2) };
// Runde 4 (Fable, Kontaktbogen des Endstands am Mac, 05.12.2026 20:43): In Flughöhe 3,8 m war der Schatten 1,87 m im Radius
// und so dunkel wie am Boden (0,6) – der Bildprüfer las in zwei Welten „zu groß, zu dunkel, wie ein Fleck oder ein Loch im
// Gras, dunkler als der Baumschatten“. Peter hat das Bild OHNE sichtbaren Schatten in Flughöhe gelobt; der Schatten soll
// deshalb nur ein leiser Höhenhinweis sein: Radius wächst halb so stark (0,4 → 0,2 je m, bei 3,8 m rund 1,45 m), und die
// Dunkelheit fällt über `dUeber` Meter oberhalb von `ab` weich auf `dFlug` × W3-Wert.
// Stufen im selben eingefrorenen Bild am Mac (r13, 20:52; Auftrag w5_schatten_stufen.json): dFlug 0,55 = in 3,8 m Höhe auf
// heller Wiese nicht zu sehen (Bildprüfer 2–3/10 als Höhenhinweis), 0,72 = „knapp erkennbar“, 0,85 = „klar, weich, 7/10,
// passt zum Malstil 8/10“, im Kirschhain in 2,8 m aber schon „etwas zu dunkel“. Deshalb 0,8, und der Übergang ist nach
// 1,2 m fertig (2,8 m und 3,8 m liegen dann fast gleich: Dunkelheit 0,50 bzw. 0,48 statt 0,6 in Runde 3).
SCHATTEN.dFlug = zahl('w5schattenDFlug', 0.8); SCHATTEN.dUeber = zahl('w5schattenDUeber', 1.2);
// Runde 3 (Mac-Lauf 9, Bildprüfer 2/10: „kein klar erkennbarer Schatten“): der Punkt unter der Figur liegt in Flughöhe
// am UNTEREN BILDRAND (Kamera 6 m hinter und 1,2 m über der Figur, Neigung −8,7°, halber Bildwinkel ≈ 31°). Über `ab`
// rückt der Schatten deshalb in Blickrichtung der Kamera vor (k × (hh − ab), höchstens vorneMax) – wie bei Sonne im Rücken;
// auf dem Bildschirm liegt er dann unter der Figur, und sein Abstand zu ihr zeigt die Höhe. Unter `ab` unverändert (W3).
SCHATTEN.vorne = zahl('w5schattenVorne', 1.3); SCHATTEN.vorneMax = zahl('w5schattenVorneMax', 3.5);
/** Meter, um die der Figurenschatten in Blickrichtung der Kamera vorrückt (0 bis zur Höhe `ab`) */
export function schattenVorne(hh, an) {
  if (!an || hh <= SCHATTEN.ab || !(SCHATTEN.vorne > 0)) return 0;
  return Math.min(SCHATTEN.vorneMax, SCHATTEN.vorne * (hh - SCHATTEN.ab));
}
/** Anteil des W3-Versatzes von der Sonne weg in der Höhe hh (1 bis `ab`, dann linear auf 0 über versatzBis Meter) */
export function schattenVersatz(hh, an) {
  if (!an || hh <= SCHATTEN.ab || !(SCHATTEN.versatzBis > 0)) return 1;
  return Math.max(0, 1 - (hh - SCHATTEN.ab) / SCHATTEN.versatzBis);
}
/** [Radius, Dunkelheit] des Figurenschattens in der Höhe hh; r0 = Grundradius (W3.schattenR × Figurgröße), d0 = W3.schatten */
export function schattenForm(hh, r0, d0, an) {
  const w3 = [r0 * Math.min(1.8, 1 + 0.04 * hh), d0 * Math.min(1, Math.max(0.25, 1 - hh / 22))];
  if (!an || hh <= SCHATTEN.ab) return w3;
  const t = SCHATTEN.dUeber > 0 ? Math.min(1, (hh - SCHATTEN.ab) / SCHATTEN.dUeber) : 1;
  const k = 1 - (1 - SCHATTEN.dFlug) * t * t * (3 - 2 * t); // weich von 1 (bei `ab`) auf dFlug
  return [r0 * Math.min(SCHATTEN.rMax, 1 + 0.04 * hh + SCHATTEN.wachsen * (hh - SCHATTEN.ab)), d0 * Math.min(1, Math.max(SCHATTEN.dMin, 1 - hh / 22)) * k];
}
export const SPEICHER = { cacheDa: 'wiese_tal_cache', bild: 'wiese_tal_bild', autoDpr: 'wiese_tal_auto_dpr', zeiten: 'wiese_tal_zeiten', zurueck: 'wiese_tal_zurueck' };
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
const LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
export function mische(u8, w) {
  const n = u8.length / w, out = new Uint8Array(u8.length);
  if (w === 4 && LE && u8.byteOffset % 4 === 0) { // schnell: je Wert ein 32-Bit-Lesen
    const u = new Uint32Array(u8.buffer, u8.byteOffset, n);
    for (let i = 0; i < n; i++) { const v = u[i]; out[i] = v & 255; out[n + i] = (v >>> 8) & 255; out[2 * n + i] = (v >>> 16) & 255; out[3 * n + i] = v >>> 24; }
    return out;
  }
  for (let k = 0; k < w; k++) { const o = k * n; for (let i = 0; i < n; i++) out[o + i] = u8[i * w + k]; }
  return out;
}
export function entmische(u8, w) {
  const n = u8.length / w;
  if (w === 4 && LE) { // schnell: je Wert ein 32-Bit-Schreiben
    const o = new Uint32Array(n), n2 = 2 * n, n3 = 3 * n;
    for (let i = 0; i < n; i++) o[i] = (u8[i] | (u8[n + i] << 8) | (u8[n2 + i] << 16) | (u8[n3 + i] << 24)) >>> 0;
    return new Uint8Array(o.buffer);
  }
  const out = new Uint8Array(u8.length);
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
  // höchstens 2: am Mac (8 Kerne) brauchten 4 Threads für den Boden länger als W4 mit einem (Läufe 3/4/6: 9,2–11,6 s gegen
  // 7,3 s) – zusammen mit Ebene, Horizont und Haupt-Thread (Shader, Himmel) waren das mehr Threads als schnelle Kerne
  return Math.max(1, Math.min(2, hc - 2));
}

const frisch = {}; // neu gerechnete Teile, nach dem Fertigwerden in den Zwischenspeicher

// Aufgaben-Schlange für den ersten Start: Ebene, Punkte des Horizonts, 32 Bänder Boden, 16 Bänder Landkarte. Die
// Arbeits-Threads nehmen die nächste freie Aufgabe; der Haupt-Thread hilft bei den Bändern in kleinen Stücken (≈ 8 ms,
// dann gibt er die Hand ab, damit Menüs und Eingaben flüssig bleiben). Gemessen am Mac (W5, Lauf 3): 4 Arbeits-Threads
// brauchten für ein Viertel des Bodens je 8,3 s – so lang wie früher einer für alles; Arbeits-Threads liefen dort also
// gedrosselt, der Haupt-Thread nicht. Ergebnis bitgleich (gleiche Rechnung je Zeile; Node-Test).
const pause = (() => {
  if (typeof setImmediate === 'function') return () => new Promise((r) => setImmediate(r)); // Node (Tests): hält den Prozess nicht offen
  if (typeof MessageChannel !== 'function') return () => new Promise((r) => setTimeout(r, 0));
  const mc = new MessageChannel(), warte = [];
  mc.port1.onmessage = () => { const r = warte.shift(); r && r(); };
  return () => new Promise((r) => { warte.push(r); mc.port2.postMessage(0); });
})();
function zaehler(n, fertig) {
  let rest = n, ok, nein;
  const p = new Promise((a, b) => { ok = a; nein = b; });
  return { p, eins() { if (--rest === 0) ok(fertig()); }, fehler: (e) => nein(e) };
}
export function rechnerStarten(o, welche, T, hilfen) {
  const R = o.GROUND.extentRes, FAR = 1024, t0 = performance.now(), out = {}, q = [];
  const ext = { heightAt: hilfen.heightAt, paint: hilfen.paint, extentMin: [o.GROUND.centre[0] - o.GROUND.extent / 2, o.GROUND.centre[1] - o.GROUND.extent / 2], texel: o.GROUND.extent / o.GROUND.extentRes, extentRes: R };
  let heights = null, map = null, far = null, hz = null, ebene = null;
  const st = (T.stuecke = { haupt: 0, threads: 0, hauptMs: 0 });
  if (welche.has('ebene')) { const z = zaehler(1, () => ({ ...ebene, ms: performance.now() - t0 })); out.ebene = z.p; q.push({ art: 'ebene', z }); }
  if (welche.has('horizont')) {
    far = new Uint8Array(FAR * FAR * 4);
    const z = zaehler(1 + 16, () => ({ positions: hz.positions, normals: hz.normals, around: hz.around, rings: hz.rings, far, ms: performance.now() - t0 }));
    out.horizont = z.p; q.push({ art: 'hzPunkte', z });
    for (let from = 0; from < FAR; from += 64) q.push({ art: 'far', from, to: Math.min(FAR, from + 64), z, teilbar: true });
  }
  if (welche.has('boden')) {
    heights = new Float32Array(R * R); map = new Uint8Array(R * R * 4);
    const band = 40, z = zaehler(Math.ceil(R / band), () => ({ heights, map, ms: performance.now() - t0 }));
    out.boden = z.p;
    // Boden vor die Bänder der Landkarte (er wird zuerst gebraucht)
    const at = q.findIndex((a) => a.art === 'far');
    const b = [];
    for (let from = 0; from < R; from += band) b.push({ art: 'boden', from, to: Math.min(R, from + band), z, teilbar: true });
    if (at < 0) q.push(...b); else q.splice(at, 0, ...b);
  }
  const einbauen = (a, d) => {
    if (a.art === 'ebene') ebene = d;
    else if (a.art === 'hzPunkte') hz = d;
    else if (a.art === 'far') far.set(d.far, a.from * FAR * 4);
    else if (a.art === 'boden') { heights.set(d.heights, a.from * R); map.set(d.map, a.from * R * 4); }
    a.z.eins();
  };
  const nachricht = (a) => (a.art === 'ebene' ? { job: 'floor', size: o.boden } : a.art === 'hzPunkte' ? { job: 'hzPunkte', inner: o.inner }
    : a.art === 'far' ? { job: 'farRows', size: FAR, from: a.from, to: a.to } : { job: 'groundRows', ...o.GROUND, from: a.from, to: a.to });
  const nimm = (nurTeilbar) => { const i = nurTeilbar ? q.findIndex((a) => a.teilbar) : 0; return i < 0 || !q.length ? null : q.splice(i, 1)[0]; };
  // Haupt-Thread: die Aufgaben, die nicht teilbar sind, rechnet er nur, wenn kein Arbeits-Thread mehr lebt
  let lebende = 0, hauptLaeuft = false;
  const hauptStueck = async (a) => {
    if (a.art === 'boden') {
      let j = a.from, s = 2;
      while (j < a.to) {
        const t = performance.now(), e = Math.min(a.to, j + s);
        hilfen.bakeRowsAb(ext, heights.subarray(j * R, e * R), map.subarray(j * R * 4, e * R * 4), j, e);
        j = e; const d = performance.now() - t; st.hauptMs += d;
        s = Math.max(1, Math.min(20, Math.round((s * 8) / Math.max(0.5, d))));
        await pause();
      }
    } else if (a.art === 'far') {
      let j = a.from, s = 2;
      while (j < a.to) {
        const t = performance.now(), e = Math.min(a.to, j + s);
        hilfen.farMapZeilen(FAR, far, j, e, 0);
        j = e; const d = performance.now() - t; st.hauptMs += d;
        s = Math.max(1, Math.min(32, Math.round((s * 8) / Math.max(0.5, d))));
        await pause();
      }
    } else { // ohne Arbeits-Threads: am Stück
      const t = performance.now();
      const d = a.art === 'ebene' ? hilfen.ebeneHier() : hilfen.punkteHier(o.inner);
      st.hauptMs += performance.now() - t;
      einbauen(a, d); return;
    }
    a.z.eins();
  };
  const haupt = async () => {
    if (hauptLaeuft) return;
    hauptLaeuft = true;
    try {
      for (let a = nimm(lebende > 0); a; a = nimm(lebende > 0)) { st.haupt++; await hauptStueck(a); await pause(); }
    } catch (e) { T.fehler.push('Haupt-Thread: ' + (e && e.message || e)); for (const z of new Set(q.map((a) => a.z))) z.fehler(e); }
    hauptLaeuft = false;
  };
  const n = teileZahl();
  T.teile = 0;
  for (let i = 0; i < n; i++) {
    let w;
    try { w = new Worker(new URL('../pv/bake.worker.js', import.meta.url), { type: 'module' }); } catch (e) { T.fehler.push('Worker: ' + e.message); break; }
    lebende++; T.teile++;
    let a = null;
    const weiter = () => { a = nimm(false); if (!a) { w.terminate(); lebende--; return; } w.postMessage(nachricht(a)); };
    w.onmessage = (e) => { st.threads++; einbauen(a, e.data); weiter(); };
    w.onerror = (e) => {
      if (e && e.preventDefault) e.preventDefault();
      T.fehler.push('Worker-Fehler: ' + (e && e.message || 'unbekannt'));
      w.terminate(); lebende--;
      if (a) q.unshift(a); // Aufgabe zurück in die Schlange
      if (!lebende) haupt();
    };
    weiter();
  }
  haupt();
  return out;
}

/**
 * Daten des Tals: je Teil aus dem Zwischenspeicher (Treffer) oder neu gerechnet. Liefert sofort Versprechen je Teil und
 * `profil` ('cache', wenn der Boden aus dem Zwischenspeicher kommt, sonst 'neu'). Kein Fehler hier verhindert den Start:
 * kaputter oder fehlender Eintrag → neu rechnen, Grund ins Protokoll (K.timings.w5.fehler).
 * @param o.hilfen { heightAt, paint, bakeRowsAb, farMapZeilen, ebeneHier(), punkteHier(inner) }
 */
const TEILE = ['boden', 'ebene', 'horizont'];
// Treffer nacheinander entpacken (Boden zuerst: er wird zuerst gebraucht; gleichzeitig teilten sie sich nur den Haupt-Thread)
let _kette = Promise.resolve();
const nacheinander = (f) => { const p = _kette.then(f); _kette = p.catch(() => {}); return p; };
/** Normalen des Horizonts wie createHorizon (three computeVertexNormals über dieselben Punkte und Indizes) */
export function horizontNormalen(positions, around, rings) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setIndex(new THREE.BufferAttribute(horizontIndizes(around, rings), 1));
  g.computeVertexNormals();
  return g.getAttribute('normal').array;
}
export function talDaten(K, o) {
  const T = (K.timings.w5 = { cache: {}, ladeMs: {}, rechneMs: {}, fehler: [], teile: 0 });
  const t0 = performance.now();
  const param = { boden: o.GROUND.extentRes + 'x' + o.GROUND.extent, ebene: String(o.boden), horizont: String(o.inner) };
  const schluessel = (f, teil) => teil + '|' + f + '|' + param[teil];
  // Ahnung (synchron, localStorage): liegt überhaupt etwas im Zwischenspeicher? Wenn nicht (erster Start), rechnen die
  // Threads SOFORT – sonst warteten sie auf Fassung (5 Dateien holen + SHA-256) und IndexedDB (Mac-Lauf 10: 1,9 s, und der
  // Haupt-Thread ist beim Start ohnehin voll). Falsche Ahnung kostet nur Zeit: „ja“ ohne Eintrag → wie bisher neu
  // rechnen; „nein“ mit Eintrag → neu gerechnet und frisch gemerkt.
  let ahnung = true;
  try { ahnung = !W5.cache || localStorage.getItem(SPEICHER.cacheDa) === '1'; } catch (e) { /* kein localStorage: wie bisher */ }
  T.ahnung = ahnung ? 'ja' : 'nein';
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
  const plan = !ahnung
    ? Promise.resolve({ f: null, keys: new Set(), rechner: rechnerStarten(o, new Set(TEILE), T, o.hilfen), spaet: vorab })
    : vorab.then(({ f, keys }) => {
      T.vorabMs = Math.round(performance.now() - t0);
      const fehlt = TEILE.filter((n) => !(f && keys.has(schluessel(f, n))));
      return { f, keys, rechner: fehlt.length ? rechnerStarten(o, new Set(fehlt), T, o.hilfen) : {} };
    });
  if (!ahnung) vorab.then(() => { T.vorabMs = Math.round(performance.now() - t0); });
  const teil = (name) => plan.then(async ({ f, keys, rechner, spaet }) => {
    const k = f && schluessel(f, name);
    if (k && keys.has(k)) {
      const tl = performance.now();
      try {
        const d = await db();
        const e = await anfrage(d.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(k));
        const arr = await nacheinander(async () => {
          const a = {};
          for (const [n, t] of Object.entries(e.arrays)) a[n] = await entpacke(t);
          if (name === 'horizont' && !a.normals) a.normals = horizontNormalen(a.positions, e.meta.around, e.meta.rings);
          return a;
        });
        T.cache[name] = 'treffer'; T.ladeMs[name] = Math.round(performance.now() - tl);
        return { ...e.meta, ...arr, ms: 0, ausCache: true };
      } catch (err) {
        T.fehler.push(name + ': ' + (err && err.message || err) + ' → neu gerechnet'); T.cache[name] = 'kaputt';
        rechner = rechnerStarten(o, new Set([name]), T, o.hilfen);
      }
    } else T.cache[name] = W5.cache ? (f || spaet ? 'neu' : 'fehler') : 'aus';
    const tr = performance.now();
    const erg = await rechner[name];
    T.rechneMs[name] = Math.round(performance.now() - tr);
    if (f) frisch[name] = { k, erg };
    else if (spaet) { const v = await spaet; if (v.f) frisch[name] = { k: schluessel(v.f, name), erg }; }
    return erg;
  });
  const out = { boden: teil('boden'), ebene: teil('ebene'), horizont: teil('horizont') };
  out.profil = vorab.then(({ f, keys }) => (f && keys.has(schluessel(f, 'boden')) ? 'cache' : 'neu'));
  out.merken = () => merken(K, (f, k) => k.split('|')[1] === f);
  return out;
}
const OBERGRENZE = 32 * 1024 * 1024; // gepackt; Stufe handy braucht ≈ 9 MB (Messung in der Notiz)
// Horizont ohne Normalen: die rechnet three beim Laden in ≈ 0,1 s neu (bitgleich), das spart 2 MB und das Entpacken
const ARRAYS = { boden: ['heights', 'map'], ebene: ['pixels'], horizont: ['positions', 'far'] };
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
    try { localStorage.setItem(SPEICHER.cacheDa, '1'); } catch (e) { /* egal: dann nur ohne Ahnung */ }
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
  try { localStorage.removeItem(SPEICHER.cacheDa); } catch (e) { /* egal */ }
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
  if (!an) { for (const b of baumListe) if (b.zuletzt !== b.n || b.sig !== -1 || b.mesh.count !== b.n) alleZeigen(b); baumStat.gezeichnet = baumStat.alle; horizontSicht(false); return; }
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _fr.setFromProjectionMatrix(_pm);
  if (W5.horizontSicht) horizontSicht(true);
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

// ---- (2b) ferne Ebene (Horizont, 345 600 Dreiecke, ein Mesh ohne Sichtprüfung): nur die Winkel-Abschnitte im Bild ----
// Beim Bau werden die Dreiecke nach dem Winkel um die Ringmitte in S Abschnitte sortiert (innerhalb eines Abschnitts in der
// alten Reihenfolge); je Abschnitt eine sichere Hülle aus 10 Punkten (innere Ecken, äußere Ecken, Scheitel der Tangenten am
// äußeren Bogen; je unterste und oberste Höhe). Je Bild wird der kleinste zusammenhängende Winkelbereich gezeichnet, der alle
// Abschnitte mit einem Punkt im Sichtkegel enthält (drawRange; läuft er über 0°, ein zweites Mesh mit denselben Puffern).
// Die Dreiecke überlappen sich nicht (Höhenfeld, undurchsichtig, Tiefentest) – Reihenfolge ändert das Bild nicht (Pixeltest).
let hz = null;
export function horizontSichtEinrichten(mesh, S = 48) {
  const g = mesh.geometry, pos = g.attributes.position.array, alt = g.index.array, nT = alt.length / 3;
  const TAU = Math.PI * 2, d = TAU / S, sek = new Uint16Array(nT), anz = new Uint32Array(S + 1);
  for (let t = 0; t < nT; t++) {
    const a = alt[t * 3], b = alt[t * 3 + 1], c = alt[t * 3 + 2];
    const x = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, z = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const s = Math.min(S - 1, Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * S));
    sek[t] = s; anz[s + 1]++;
  }
  for (let s = 0; s < S; s++) anz[s + 1] += anz[s];
  const neu = new Uint32Array(alt.length), fuell = anz.slice(0, S);
  const amin = new Float64Array(S).fill(Infinity), amax = new Float64Array(S).fill(-Infinity), rmin = new Float64Array(S).fill(Infinity), rmax = new Float64Array(S).fill(0), ymin = new Float64Array(S).fill(Infinity), ymax = new Float64Array(S).fill(-Infinity);
  for (let t = 0; t < nT; t++) {
    const s = sek[t], o = fuell[s]++ * 3, mitte = -Math.PI + (s + 0.5) * d;
    for (let k = 0; k < 3; k++) {
      const v = alt[t * 3 + k]; neu[o + k] = v;
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      let w = Math.atan2(z, x) - mitte; w -= TAU * Math.round(w / TAU); // Winkel relativ zur Mitte des Abschnitts
      const r = Math.hypot(x, z);
      if (w < amin[s]) amin[s] = w; if (w > amax[s]) amax[s] = w;
      if (r < rmin[s]) rmin[s] = r; if (r > rmax[s]) rmax[s] = r;
      if (y < ymin[s]) ymin[s] = y; if (y > ymax[s]) ymax[s] = y;
    }
  }
  const huelle = new Float64Array(S * 30); // 10 Punkte × xyz
  for (let s = 0; s < S; s++) {
    const mitte = -Math.PI + (s + 0.5) * d, a0 = mitte + amin[s] - 1e-3, a1 = mitte + amax[s] + 1e-3, am = (a0 + a1) / 2;
    const ri = rmin[s] * 0.999, ro = rmax[s] * 1.001, rs = ro / Math.cos(Math.min(1.2, (a1 - a0) / 2)); // Scheitel der Tangenten
    const xz = [[ri, a0], [ri, a1], [ro, a0], [ro, a1], [rs, am]].map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]);
    let k = s * 30;
    for (const y of [ymin[s] - 1, ymax[s] + 1]) for (const [x, z] of xz) { huelle[k++] = x; huelle[k++] = y; huelle[k++] = z; }
  }
  g.setIndex(new THREE.BufferAttribute(neu, 1));
  const g2 = new THREE.BufferGeometry();
  for (const [n, at] of Object.entries(g.attributes)) g2.setAttribute(n, at);
  g2.setIndex(g.index);
  g2.boundingSphere = g.boundingSphere; g2.boundingBox = g.boundingBox;
  const m2 = new THREE.Mesh(g2, mesh.material);
  m2.frustumCulled = false; m2.name = 'horizont2'; m2.visible = false; m2.renderOrder = mesh.renderOrder;
  mesh.parent && mesh.parent.add(m2);
  hz = { mesh, m2, g, g2, S, off: anz, huelle, sicht: new Uint8Array(S), stat: { abschnitte: 0, dreiecke: nT, gezeichnet: nT } };
  return hz.stat;
}
const _p = new THREE.Vector3();
function horizontSicht(an) {
  if (!hz) return;
  const { g, g2, m2, S, off, huelle, sicht, stat } = hz;
  if (!an) { g.setDrawRange(0, Infinity); m2.visible = false; hz.mesh.visible = true; stat.gezeichnet = stat.dreiecke; return; }
  let n = 0;
  for (let s = 0; s < S; s++) {
    let drin = 1;
    for (const pl of _fr.planes) { // alle 10 Punkte hinter einer Ebene → draußen
      let alle = true;
      for (let k = s * 30; k < s * 30 + 30; k += 3) { _p.set(huelle[k], huelle[k + 1], huelle[k + 2]); if (pl.distanceToPoint(_p) >= 0) { alle = false; break; } }
      if (alle) { drin = 0; break; }
    }
    sicht[s] = drin; n += drin;
  }
  stat.abschnitte = n;
  if (n === S) { g.setDrawRange(0, Infinity); m2.visible = false; hz.mesh.visible = true; stat.gezeichnet = stat.dreiecke; return; }
  if (n === 0) { hz.mesh.visible = false; m2.visible = false; stat.gezeichnet = 0; return; }
  // längste Lücke (im Kreis) finden; gezeichnet wird alles andere
  let best = 0, bestStart = 0;
  for (let s = 0; s < S; s++) {
    if (sicht[s] || sicht[(s + S - 1) % S] === 0) continue; // Lücke beginnt hier
    let l = 0; while (l < S && !sicht[(s + l) % S]) l++;
    if (l > best) { best = l; bestStart = s; }
  }
  const s0 = (bestStart + best) % S, s1 = (bestStart + S - 1) % S; // sichtbarer Bereich s0 … s1 (im Kreis)
  hz.mesh.visible = true;
  if (s0 <= s1) { g.setDrawRange(off[s0] * 3, (off[s1 + 1] - off[s0]) * 3); m2.visible = false; stat.gezeichnet = off[s1 + 1] - off[s0]; }
  else { g.setDrawRange(off[s0] * 3, (off[S] - off[s0]) * 3); g2.setDrawRange(0, off[s1 + 1] * 3); m2.visible = true; stat.gezeichnet = off[S] - off[s0] + off[s1 + 1]; }
}
export const horizontStat = () => (hz ? { ...hz.stat } : null);
/** nur Tests (Node): Sichtkegel aus der Kamera, dann wie je Bild; Rückgabe: gezeichnete Bereiche [Anfang, Ende) in Dreiecken */
export function horizontSichtTest(camera) {
  camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  horizontSicht(true);
  const r = [], { g, g2, m2, mesh } = hz;
  if (!mesh.visible) return r;
  const a = g.drawRange.start / 3, n = Math.min(g.drawRange.count, g.index.count) / 3;
  r.push([a, a + n]);
  if (m2.visible) r.push([g2.drawRange.start / 3, g2.drawRange.start / 3 + g2.drawRange.count / 3]);
  return r;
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
  const los = () => { if (u.href === location.href) location.reload(); else location.replace(u.href); };
  // neu Gerechnetes vorher noch merken (höchstens 4 s warten), sonst rechnet der nächste Start alles noch einmal
  const merken = K.fertig && K.w5merken ? K.w5merken() : null;
  if (merken) Promise.race([merken, new Promise((r) => setTimeout(r, 4000))]).then(los, los);
  else setTimeout(los, 120);
}
