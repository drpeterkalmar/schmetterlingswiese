// Das gemalte Tal für das echte Spiel (W2, Schalter ?welt=tal). Gemeinsamer Kern von renderer_tal.js und world_tal.js:
// baut die Welt von Painted Valley (tal/ref/painted-valley/, MIT, Copyright (c) 2026 Patch; Kunst CC0) EINMAL und
// asynchron (Versprechen K.bereit), setzt je Spielwelt Ort und Stunde und zeichnet Tal + Spiel-Szene über den
// Bild-Abschluss des Spenders (tal/src/pv/frame.js). Vorlage: tal/src/tal.js (Probe, von Peter am Handy abgenommen).
//
// Koordinaten: das Tal bleibt in seinen eigenen Koordinaten, das Spiel in seinen (Ursprung = Wiesenmitte, Boden ≈ 0).
// Beim Zeichnen hängt die Spiel-Szene für die Dauer von frame.render am Ort O der Welt (terrain_tal.js ORT) und die
// Kamera wird um O verschoben; danach wird die Spiel-Szene wieder abgehängt und ihre Weltmatrizen zurückgerechnet
// (das Spiel liest matrixWorld zwischen den Bildern: Zielanzeige, Figurenhülle, Werkstatt).
//
// URL: ?q=hoch|mittel|niedrig|handy (sonst localStorage tal_stufe, Standard mittel, mit Fingerbedienung handy), einzelne Hebel wie in tal.js
// (samples, paint, dichte, ringe, skala, dpr, bloom, wolken, schritte, wolkenLive, berge, boden, karten, flaum, pvblumen,
// tusche, blumenK), stunde=12.5…20.4 (alle Welten), figlicht=heute|tal, tinte=0|1, punkte=alt, bild (Zeichenpuffer halten).
import * as THREE from 'three';
import { bakeGround, createField, createFrame, loadGroundTextures } from '../../ref/painted-valley/src/lib/index.js';
import { RINGS } from '../../ref/painted-valley/src/lib/blades.js';
import { createFluff, createStones } from '../../ref/painted-valley/src/valley/dressing.js';
import { createFarWoods } from '../../ref/painted-valley/src/valley/farwoods.js';
import { createFloor, FLOOR, paintFloor } from '../../ref/painted-valley/src/valley/floor.js';
import { createHorizon } from '../../ref/painted-valley/src/valley/horizon.js';
import { createSky, createSkyParts, SUNSET } from '../../ref/painted-valley/src/valley/sky.js';
import { createStrokes } from '../../ref/painted-valley/src/valley/strokes.js';
import { createTrees } from '../../ref/painted-valley/src/valley/trees.js';
import { createTarn } from '../../ref/painted-valley/src/valley/water.js';
import { fromValley, heightAt, HERO, paint, START, TARN } from '../../ref/painted-valley/src/valley/world.js';
import { G } from '../../../js/engine/gfx.js';
import { setzeOrt, setzeSee, spielModus, ORT } from './terrain_tal.js';
import { W3, U as U3, pvPatch, markiereSpiel, toonErsatz, figurLichtW3, anwenden, proBild } from './tal_w3.js';
import { W4, U4, art as w4Art, stimmung, himmelPatch, baumPatch, figurNacht, blumenLichtSetzen, objekteAnwenden } from './tal_w4.js';
import { W5, stufeW5, talDaten, horizontPunkte, farMapZeilen, neuerFortschritt, baumSichtEinrichten, baumSicht, baumStat, horizontSichtEinrichten, horizontStat, gpuUhr, cacheGroesse, cacheLeeren } from './tal_w5.js';
import { createHorizonAus } from '../pv/horizon_w5.js';
import { bakeRowsAb } from '../pv/bake.worker.js';
import { w6Anschluss, w6Pruefpunkt } from './tal_w6.js'; // W6 (4.0.0): Sicherheitsnetz, Welt-Wahl in den Einstellungen

const Q = new URLSearchParams(location.search);

// ---- Qualitätsstufen (wie tal/src/tal.js; blumenK = Anteil der Spiel-Blumen je Welt) ------------------------------
export const STUFEN = {
  hoch: { samples: 4, paint: 3, dichte: 1, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 2048, schritte: 240, wolkenLive: 1, berge: 12288, boden: 1536, karten: 1, flaum: 320, pvblumen: 1, tusche: 1, blumenK: 1 },
  mittel: { samples: 4, paint: 2, dichte: 0.7, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 1024, schritte: 240, wolkenLive: 1, berge: 4096, boden: 1536, karten: 0.8, flaum: 200, pvblumen: 1, tusche: 1, blumenK: 1 },
  niedrig: { samples: 0, paint: 0, dichte: 0.45, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 512, schritte: 150, wolkenLive: 0, berge: 4096, boden: 1024, karten: 0.6, flaum: 0, pvblumen: 1, tusche: 1, blumenK: 0.8 },
  // 05.12.2026, Peter am Handy (Probe): Stufe handy „super flüssig“, pixelt aber; mit &dpr=1.5 „läuft perfekt und ist richtig
  // schön“; Stufe mittel nur rund 15 Bilder/s → handy mit Pixeldichte 1,5 (das Spiel nimmt das Minimum aus Gerät und Stufe)
  handy: { samples: 0, paint: 1, dichte: 0.4, ringe: 'handy', skala: 1, dpr: 1.5, bloom: 0, wolken: 512, schritte: 150, wolkenLive: 0, berge: 4096, boden: 1024, karten: 0.5, flaum: 0, pvblumen: 0, tusche: 1, blumenK: 0.64 },
};
const RINGE = {
  voll: null,
  handy: { near: { tiles: 4 }, mid: { tiles: 6 }, wide: { tiles: 6 }, far: { tiles: 4, fade: [34, 48, 62, 80] } },
  knapp: { near: { tiles: 4 }, mid: { tiles: 6 }, wide: { tiles: 4, fade: [13, 21.6, 26, 32] }, far: { tiles: 0 } },
};
let stufeWoher = 'w4';
function stufeWaehlen() {
  const finger = typeof matchMedia === 'function' && (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
  // W5 (4): eigener Speicher-Schlüssel des Spiels (wiese_tal_bild); Adresse schlägt gemerkte Wahl schlägt Standard
  if (W5.an) { const w = stufeW5(STUFEN, finger); stufeWoher = w.woher; return w.stufe; }
  let q = Q.get('q');
  if (!STUFEN[q]) { try { q = localStorage.getItem('tal_stufe'); } catch (e) { q = null; } }
  if (STUFEN[q]) return q;
  // 05.12.2026 (Peter: mittel am Handy nur rund 15 Bilder/s, handy mit Pixeldichte 1,5 „läuft perfekt“): ohne ?q= und ohne
  // gespeicherte Wahl auf Geräten mit Fingerbedienung handy, sonst wie bisher mittel
  return finger ? 'handy' : 'mittel';
}
const stufe = stufeWaehlen();
// Test-Hebel (W3, nur für Fotoläufe am Mac, dort bricht das Werkzeug bei Speicherdruck ab): ?tonlos → die Klänge werden
// höchstens 3 s lang vorgerendert (kürzer bricht loopify in synth.js: Überblendung bis 2 s) (ein frischer Browser ohne IndexedDB-Cache rendert sonst alle Klänge und die Musik neu, neben
// dem Bau des Tals). Ohne den Hebel unverändert; ohne ?welt=tal wird dieses Modul gar nicht geladen.
if (Q.has('tonlos') && typeof window !== 'undefined' && typeof window.OfflineAudioContext === 'function') {
  const O = window.OfflineAudioContext, kurz = (n, sr) => Math.max(1, Math.min(n, Math.ceil((sr || 44100) * 3)));
  const Kurz = function (a, len, sr) {
    return a && typeof a === 'object' ? new O({ ...a, length: kurz(a.length, a.sampleRate) }) : new O(a, kurz(len, sr), sr);
  };
  Kurz.prototype = O.prototype;
  window.OfflineAudioContext = Kurz;
}
const S = { ...STUFEN[stufe] };
for (const k of Object.keys(S)) if (Q.has(k)) S[k] = typeof S[k] === 'number' ? Number(Q.get(k)) : Q.get(k);

// ---- die fünf Welten: Ort im Tal (u, v = Meter talabwärts / nach rechts, fromValley) und vorläufige Stunde ----------
// Begründung mit Zahlen: tal/notes/W2_spiel_im_tal.md (tal/tools/orte_suchen.mjs: Höhenspanne im Umkreis 85/108 m,
// Neigung, Abstand zu Seeufer und Häusern)
export const WELT_ORTE = {
  wiese: { uv: [-14, 22], stunde: 12.5 }, // Hangschulter am Startbaum des Spenders (Ort der Probe)
  sonne: { uv: [260, -260], stunde: 13.5 }, // flachster Boden des Tals im Umkreis 85 m, links talabwärts
  teich: { uv: [415, 38], stunde: 15.5, see: { r: 40, tiefe: 1.85 } }, // Bergsee: Seemitte = Spiel-Ursprung
  kirsch: { uv: [240, 200], stunde: 19.0 }, // Talboden rechts, zwischen zwei Wäldchen
  abend: { uv: [-110, 110], stunde: 20 + 20 / 60 }, // hinter der Hangschulter am großen Wäldchen (Waldrand)
};

const EXTENT = 1280;
const GROUND = { extent: EXTENT, extentRes: EXTENT, centre: [0, 0] };
const TEXTUREN = new URL('../../assets/textures/', import.meta.url).href;
const wind = { angle: Math.atan2(HERO[1], HERO[0]) + 0.9, speed: 4.5 };

// ---- der Kern -------------------------------------------------------------------------------------------------
export const K = {
  stufe, S, renderer: null, scene: null, field: null, frame: null, sky: null, trees: null, farWoods: null,
  bereit: null, fertig: false, vorwaermen: false, fortschritt: 0, text: 'Tal wird gemalt …', timings: {}, fehler: [],
  welt: 'wiese', stunde: 12.5, spiel: null, beiFortschritt: null, beiFertig: [], proBild: { calls: 0, tris: 0 },
  bauZahl: 0, weltBau: [], stundeMs: 0, // Belege: Tal genau einmal gebaut, Kosten je Weltwechsel (Spiel-Objekte, Stunde)
  stufeWoher: null, wechselZeit: 0, // W5: woher die Stufe kommt; Uhr des letzten Weltwechsels (Automatik zählt danach 3 s nicht)
  figlicht: Q.get('figlicht') === 'tal' ? 'tal' : 'heute',
  alphaFigur: (Q.has('tinte') ? Q.get('tinte') !== '0' : true) ? '0.09' : '0.45',
};
window.__talKern = K;
// W3: Schalter zur Laufzeit (A/B-Fotos in derselben Sitzung); ?w3=0 = Stand W2
// W3 (5) Zielanzeige im Stil des Tals: Klasse welt-tal am <html> und eigene Stildatei (nur mit ?welt=tal geladen, weil nur
// dieses Modul sie einhängt; ohne Klasse gilt keine Regel daraus)
function zielanzeigeTal() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  document.documentElement.classList.toggle('welt-tal', W3.an);
  if (!W3.an || document.getElementById('zielanzeige-tal')) return;
  const l = document.createElement('link');
  l.id = 'zielanzeige-tal'; l.rel = 'stylesheet'; l.href = new URL('./zielanzeige_tal.css', import.meta.url).href;
  (document.head || document.documentElement).appendChild(l);
}
zielanzeigeTal();
K.w3 = (an) => {
  W3.an = !!an; anwenden(K); figurLicht(weltDef); zielanzeigeTal();
  const app = window.__app; // Schatten sofort neu (eingefroren ruft das Spiel world.update nicht auf)
  if (app && app.player) proBild(app, app.focus || app.player.pos, K);
  return W3.an;
};
Object.defineProperty(K, 'w3an', { get: () => W3.an, enumerable: true });
K.W3 = W3;
// W4: die fünf Welten (Stimmung je Welt); ?w4=0 = Stand W3; zur Laufzeit __talKern.w4(an) und __talKern.w4fein({...})
K.w4 = (an) => { W4.an = !!an; setHour(K.stunde); objekteAnwenden(K); return W4.an; };
K.w4fein = (o) => { Object.assign(W4, o || {}); setHour(K.stunde); objekteAnwenden(K); return { ...W4 }; };
Object.defineProperty(K, 'w4an', { get: () => W4.an, enumerable: true });
K.W4 = W4; K.U4 = U4;
// W5: Tempo und Start; ?w5=0 = Stand W4; zur Laufzeit __talKern.w5(an) (Bäume außerhalb des Bildes, Schatten der Figur)
K.W5 = W5; K.stufeWoher = stufeWoher; K.baumStat = baumStat; K.U3 = U3; K.horizontStat = horizontStat;
let sichtAn = W5.sicht;
K.w5sicht = (an) => { sichtAn = !!an && W5.an; return sichtAn; };
K.w5 = (an) => { K.w5sicht(an); W5.schattenAn = !!an && W5.schatten; const app = window.__app; if (app && app.player) proBild(app, app.focus || app.player.pos, K); return !!an; };
W5.schattenAn = W5.schatten;
K.w5schatten = (an) => { W5.schattenAn = !!an && W5.schatten; const app = window.__app; if (app && app.player) proBild(app, app.focus || app.player.pos, K); return W5.schattenAn; };
K.w5groesse = () => cacheGroesse();
K.w5leeren = () => cacheLeeren();
K.w5gpu = (an) => { if (!K.gpu && K.renderer) K.gpu = gpuUhr(K.renderer); if (K.gpu) { K.gpu.an = !!an; if (an) K.gpu.werte.length = 0; } return K.gpu ? K.gpu.da : null; };
spielModus();
/** Diagnose: Dreiecke je Teil des Tals (Instanzen × Dreiecke, ohne Sichtkegel-Test), größte zuerst */
K.dreiecke = () => {
  const out = [];
  if (!K.scene) return out;
  for (const top of K.scene.children) {
    let n = 0, meshes = 0;
    top.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      const g = o.geometry, idx = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0);
      const inst = o.isInstancedMesh ? o.count : (g.isInstancedBufferGeometry ? g.instanceCount : 1);
      n += (idx / 3) * (Number.isFinite(inst) ? inst : 1); meshes++;
    });
    out.push({ teil: top.name || top.type, meshes, dreiecke: Math.round(n) });
  }
  return out.sort((a, b) => b.dreiecke - a.dreiecke);
};

/** Ort und Stunde der Welt setzen (vor dem Bau des Tals: analytischer Boden, danach der gebackene field.heightAt). */
export function setzeWelt(id) {
  const o = WELT_ORTE[id] || WELT_ORTE.wiese;
  K.welt = WELT_ORTE[id] ? id : 'wiese';
  K.wechselZeit = performance.now();
  const [x, z] = fromValley(o.uv[0], o.uv[1]);
  setzeOrt(x, z, K.field ? K.field.heightAt : heightAt);
  // W4 (2): Spiel-Teich kleiner (W4.teichR) → der Start (Spiel: Radius + 14 m) liegt näher am See, der See groß im Bild
  if (o.see) { ORT.x = TARN.at[0]; ORT.z = TARN.at[1]; ORT.y = TARN.level; setzeSee(W4.an && W4.teichR > 0 ? { ...o.see, r: W4.teichR } : o.see); } else setzeSee(null);
  K.stunde = Q.has('stunde') ? Number(Q.get('stunde')) : o.stunde;
  if (K.sky) setHour(K.stunde);
  return ORT;
}

/** Figurenlicht: 'heute' = Farben der Spielwelt, Sonnenrichtung aus dem Tal (wie die Probe); 'tal' = aus field.uniforms. */
export function figurLicht(w) {
  if (!w) return;
  G.uBend.value = 0; // das Tal ist flach gemalt (keine Kugelwelt)
  if (K.sky) G.uSunDir.value.copy(K.sky.sunDir);
  else { const el = w.sun.el, az = w.sun.az; G.uSunDir.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize(); }
  // W3: Farbe aus der Sonne des Tals, Helligkeit wie in der Spielwelt (?figlicht=heute|tal = Fassungen von W2)
  if (!Q.has('figlicht') && figurLichtW3(w, K.field)) { /* gesetzt */ }
  else if (K.figlicht === 'tal' && K.field) {
    const u = K.field.uniforms;
    G.uSunCol.value.copy(u.uSunColor.value).multiplyScalar(0.46);
    G.uSkyAmb.value.copy(u.uSkyColor.value).multiplyScalar(0.9);
    G.uGndAmb.value.copy(u.uBounceColor.value).multiplyScalar(2.2);
    G.uRim.value.copy(u.uSunColor.value).multiplyScalar(0.3);
    G.uFogCol.value.copy(u.uFogColor.value); G.uFogSun.value.copy(u.uFogSunColor.value);
  } else {
    G.uSunCol.value.set(w.sun.col).multiplyScalar(w.sun.k);
    G.uSkyAmb.value.set(w.amb.sky).multiplyScalar(w.amb.k);
    G.uGndAmb.value.set(w.amb.gnd).multiplyScalar(w.amb.k);
    G.uRim.value.set(w.rim);
    G.uFogCol.value.set(w.fog.col); G.uFogSun.value.set(w.fog.sun);
  }
  G.uFog.value.set(w.fog.near, w.fog.far, 0, w.fog.max);
  G.uSkyHor.value.set(w.sky.horizon); G.uSkyZen.value.set(w.sky.zenith);
  G.uLuft.value.copy(G.uSkyHor.value).lerp(G.uSkyZen.value, 0.55);
  G.uHimmel.value = 0;
  G.uWaterY.value = w.terrain && w.terrain.pond ? 0 : -99;
  G.uNight.value = 0;
  figurNacht(G); // W4: in der Nacht etwas gedämpft
  blumenLichtSetzen(G); // W4: Blumen/Bank in der Nacht dunkler als die Figur
}
let weltDef = null;
export function merkeWeltDef(w) { weltDef = w; }

export function setHour(h) {
  const { sky, trees, field } = K;
  if (!sky) return;
  const t0 = performance.now();
  const a = w4Art(K.welt);
  // W4 (5): Morgen = Sonnenhöhe/Farben einer späteren Spender-Stunde, Richtung gespiegelt (tal_w4.js morgenStimmung)
  const hh = Math.min(SUNSET, Math.max(12, a === 'morgen' && !Q.has('stunde') ? W4.morgenStunde : h));
  // W4: Stimmung je Welt (Nacht) über dem Spender-Stand dieser Stunde. Die Wolken-Würfelkarte wird je Weltwechsel genau
  // EINMAL gemalt (Schlüssel Stunde + Stimmung), wie bisher bei jeder neuen Stunde; nie je Bild.
  const sp = K.skyParts;
  if (sp) sp.drawn = hh; // sky.setHour malt dann nicht selbst
  sky.setHour(hh);
  const lichtDir = stimmung(K, a);
  const key = hh + '|' + (a || '');
  if (sp && K.wolkenKey !== key) { sky.clouds.drawAll(); K.wolkenKey = key; }
  trees.cast(lichtDir || sky.sunDir);
  figurLicht(weltDef);
  objekteAnwenden(K);
  K.stundeMs = Math.round(performance.now() - t0);
  void field;
}

/** Bäume des Tals im Umkreis r um den Spiel-Ursprung, in Spielkoordinaten: [{ x, z, kind, scale, crown }] */
const KRONE = [11.5, 5.6, 4.6, 6.6]; // Kronenradius der vier nahen Baumarten (trees.js growTree crown)
export function talBaeume(r = 130) {
  const out = { baeume: [], buesche: [] };
  if (!K.trees) return out;
  const n = KRONE.length, busch0 = 7; // trees.js: 4 nahe Arten, 3 ferne (≥ 640 m), dann 2 Buscharten
  for (const [x, z, kind, scale] of K.trees.trees) {
    const gx = x - ORT.x, gz = z - ORT.z;
    if (gx * gx + gz * gz > r * r) continue;
    if (kind < n) out.baeume.push({ x: gx, z: gz, kind, scale, crown: KRONE[kind] * scale });
    else if (kind >= busch0) out.buesche.push({ x: gx, z: gz, scale });
  }
  return out;
}

// ---- Alpha der Spiel-Materialien (tal.js figurAlpha): Painted Valley liest Alpha < 0,6 als „nicht übermalen“ und
// < 0,23 als Tusche-Linie (je Teil eine Nummer); die Wiese schreibt dort ihre Leucht-Maske (meist 0). Figuren und
// Spielobjekte → 0,09 (Tusche-Linie, scharf), Blumen der Wiese → 1 (werden mitgemalt, world_tal markiert sie).
const ALPHA_ALT = 'gl_FragColor = vec4(c, clamp(vCol.a + uEmis, 0.0, 1.0));';
const gesehen = new WeakSet();
function alphaPatch(root) {
  markiereSpiel(window.__app); // W3: Klassen (Figur, Ziel, kleine Mitbewohner)
  root.traverse((o) => {
    const ms = o.material;
    if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) {
      if (!m || gesehen.has(m)) continue;
      gesehen.add(m);
      if (!m.fragmentShader || !m.fragmentShader.includes(ALPHA_ALT)) continue;
      const wert = m.userData.talAlpha ?? K.alphaFigur;
      const ersatz = m.userData.talAlpha ? null : toonErsatz(m, wert); // W3 (immer gepatcht, Wirkung über Uniforms)
      m.fragmentShader = m.fragmentShader.replace(ALPHA_ALT, ersatz ?? `gl_FragColor = vec4(c, ${wert}); // TAL`);
      m.needsUpdate = true;
    }
  });
}

// ---- Zeichnen: Spiel-Szene am Ort O, Kamera verschoben, Bild-Abschluss des Spenders ------------------------------
const innen = new THREE.PerspectiveCamera(62, 1, 0.12, 40000);
const _cam = new THREE.Vector3();
export function zeichneBild(spielSzene, spielCam, dt) {
  const { field, frame, sky, farWoods, scene } = K;
  innen.position.copy(spielCam.position).add(_cam.set(ORT.x, ORT.y, ORT.z));
  innen.quaternion.copy(spielCam.quaternion);
  innen.fov = spielCam.fov; innen.aspect = spielCam.aspect;
  innen.updateProjectionMatrix(); innen.updateMatrixWorld();
  G.uCam.value.copy(innen.position);
  field.update(dt, innen);
  farWoods.update(dt, wind.speed);
  frame.update(dt, innen);
  sky.update(dt, innen);
  frame.exposure = sky.exposure;
  if (spielSzene) {
    alphaPatch(spielSzene);
    spielSzene.position.set(ORT.x, ORT.y, ORT.z);
    scene.add(spielSzene);
  }
  K.proBild.calls = K.proBild.tris = 0;
  if (W5.an && K.trees) baumSicht(innen, sichtAn); // W5 (2): nur Bäume im Bild zeichnen
  const gq = K.gpu && K.gpu.an ? K.gpu.vor() : null;
  try { frame.render(scene, innen); if (K.gpu && K.gpu.an) K.gpu.nach(gq); }
  finally {
    if (spielSzene) {
      scene.remove(spielSzene);
      spielSzene.position.set(0, 0, 0);
      spielSzene.updateMatrixWorld(true);
    }
    G.uCam.value.copy(spielCam.position);
  }
}
/** Gras teilt sich um die Figur und die Tiere (Spender: setPusher, 6 Plätze); p in Spielkoordinaten */
export function schieber(i, p, y, r) {
  if (!K.field || i > 5) return;
  K.field.setPusher(i, p.x + ORT.x, p.y + ORT.y + y, p.z + ORT.z, r);
}

// ---- Bau ------------------------------------------------------------------------------------------------------
function gpuDone(renderer) {
  const gl = renderer.getContext();
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((done) => {
    const check = () => { if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(check, 2); gl.deleteSync(sync); done(); };
    check();
  });
}
const offThread = (message, here) => new Promise((done) => {
  let worker = null, settled = false;
  const fallback = (e) => {
    if (settled) return; settled = true; worker?.terminate();
    K.timings.workerFehler = String(e?.message || e || 'kein Worker');
    Promise.resolve(here()).then(done);
  };
  try {
    worker = new Worker(new URL('../pv/bake.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { if (settled) return; settled = true; worker.terminate(); done(e.data); };
    worker.onerror = fallback;
    worker.postMessage(message);
  } catch (e) { fallback(e); }
});
function patchShader(m, alt, neu) {
  if (!m.fragmentShader.includes(alt)) { console.warn('TAL-Patch nicht gefunden:', alt.slice(0, 40)); return false; }
  m.fragmentShader = m.fragmentShader.replace(alt, neu); m.needsUpdate = true; return true;
}

/** Startet den Bau des Tals (einmal, aus dem Renderer-Konstruktor). */
export function starte(renderer) {
  if (K.bereit) return K.bereit;
  K.renderer = renderer;
  K.bauZahl++;
  // Draw-Calls und Dreiecke je Bild über alle Durchgänge des Bild-Abschlusses (wie tal.js)
  const inf = renderer.info, upd = inf.update.bind(inf);
  inf.update = (count, mode, instances) => { const t = inf.render.triangles; upd(count, mode, instances); K.proBild.calls++; K.proBild.tris += Math.max(0, inf.render.triangles - t); };
  K.bereit = bau(renderer).catch((e) => { K.fehler.push(String(e && (e.stack || e.message) || e)); window.__errors && window.__errors.push('Tal: ' + String(e && e.message || e)); throw e; });
  w6Anschluss(K, renderer); // W6: scheitert der Bau, einmal in die alte Wiese (window.__welt.rueckfall); bei „bereit“ Absturz-Merker weg
  return K.bereit;
}

async function bau(renderer) {
  const T0 = performance.now();
  let lap = T0;
  const mark = (n) => { const t = performance.now(); K.timings[n] = Math.round(t - lap); lap = t; };
  const F = W5.an ? neuerFortschritt(K) : null; // W5 (1c): Fortschritt nach den Zeiten des letzten Baus auf diesem Gerät
  const stage = async (text, k, ph) => { K.text = text; if (F) F.phase(ph); else { K.fortschritt = k; K.beiFortschritt && K.beiFortschritt(); } await new Promise((r) => setTimeout(r)); };
  const scene = K.scene = new THREE.Scene();
  const ringe = RINGE[S.ringe];
  if (ringe) for (const r of RINGS) Object.assign(r, ringe[r.name] || {});
  setzeWelt(K.welt);
  let groundJob, floorJob, daten = null;
  if (W5.an) {
    // W5 (1a/b): Boden, Ebene, ferne Ebene aus dem Zwischenspeicher, sonst neu (Aufgaben-Schlange: Arbeits-Threads und
    // Haupt-Thread in kleinen Stücken; ferne Ebene nicht mehr am Stück auf dem Haupt-Thread); bitgleich (tests/node/test_tal_w5.mjs)
    daten = talDaten(K, { GROUND, boden: S.boden, inner: EXTENT / 2, hilfen: { heightAt, paint, bakeRowsAb, farMapZeilen, ebeneHier: () => ({ pixels: paintFloor(S.boden) }), punkteHier: (inner) => horizontPunkte(inner) } });
    groundJob = daten.boden; floorJob = daten.ebene;
    F.profil(await daten.profil);
  } else {
    groundJob = offThread({ job: 'ground', ...GROUND }, () => bakeGround({ heightAt, paint, ...GROUND }));
    floorJob = offThread({ job: 'floor', size: S.boden }, () => ({ pixels: paintFloor(S.boden) }));
  }
  await stage('Himmel wird gemalt …', 0.05, 'boden');
  const groundTextures = loadGroundTextures(renderer, TEXTUREN);
  const skyParts = createSkyParts(renderer, { cloudSize: S.wolken, cloudSteps: S.schritte, liveClouds: !!S.wolkenLive, backdropWidth: S.berge });
  const skyReady = (async () => {
    const from = performance.now();
    await skyParts.clouds.compile();
    await skyParts.backdrop.compile();
    skyParts.backdrop.paint();
    await gpuDone(renderer);
    // W5: hier nur das Licht der Wolken setzen; gemalt werden sie genau einmal in setHour (bisher in der Menüwelt Morgen
    // zweimal: erst Tag 12:30, dann Morgen). drawAll malt alle sechs Seiten ganz neu (gleiches Ergebnis).
    if (W5.an) { const da = skyParts.clouds.drawAll; skyParts.clouds.drawAll = () => {}; try { skyParts.light(K.stunde); } finally { skyParts.clouds.drawAll = da; } }
    else skyParts.light(K.stunde);
    await gpuDone(renderer);
    K.timings.himmelMs = Math.round(performance.now() - from);
  })();
  mark('himmelBegonnen');
  await stage('Tal wird angelegt …', 0.2, 'boden');
  await w6Pruefpunkt('boden'); // W6: Test-Hebel ?talfehler=bau|haengt (sonst ohne Wirkung)
  const baked = await groundJob;
  K.timings.bodenWorkerMs = Math.round(baked.ms || 0);
  mark('bodenWarten');
  if (F) F.phase('bau');
  const field = K.field = createField({ heightAt, paint, ...GROUND, size: 256, baked, textures: await groundTextures, density: S.dichte, height: 0.5, seed: 3, flowers: !!S.pvblumen });
  scene.add(field.group);
  const floor = await floorJob;
  field.uniforms.tFloor.value = createFloor(renderer, S.boden, floor.pixels);
  field.uniforms.uFloor.value.set(HERO[0], HERO[1], FLOOR.u0, FLOOR.v0);
  field.uniforms.uFloorInv.value = 1 / FLOOR.size;
  field.uniforms.tStrokes.value = createStrokes(renderer);
  U3.tTalStrich.value = field.uniforms.tStrokes.value; // W3: Pinsel-Tonung der Figuren
  {
    const RES = 512, data = new Uint8Array(RES * RES * 2), step = EXTENT / RES;
    const byte = (slope) => Math.round(255 * Math.min(1, Math.max(0, 0.5 + slope * 2)));
    for (let j = 0, k = 0; j < RES; j++) {
      const z = -EXTENT / 2 + (j + 0.5) * step;
      for (let i = 0; i < RES; i++) {
        const x = -EXTENT / 2 + (i + 0.5) * step;
        data[k++] = byte((field.heightAt(x + 24, z) - field.heightAt(x - 24, z)) / 48);
        data[k++] = byte((field.heightAt(x, z + 24) - field.heightAt(x, z - 24)) / 48);
      }
    }
    const slope = new THREE.DataTexture(data, RES, RES, THREE.RGFormat, THREE.UnsignedByteType);
    slope.minFilter = slope.magFilter = THREE.LinearFilter; slope.unpackAlignment = 1; slope.needsUpdate = true;
    field.uniforms.tSlope.value = slope;
    field.uniforms.uHeroEye.value.set(START[0], field.heightAt(START[0], START[1]) + 1.68, START[1]);
  }
  mark('boden');
  await stage('Dorf wird gebaut …', 0.4, 'bau');
  const frame = K.frame = createFrame(renderer, field, { samples: S.samples, bloom: S.bloom });
  frame.paint = S.paint;
  frame.scale = S.skala;
  frame.ink = !!S.tusche;
  const sky = createSky(renderer, field, { parts: skyParts });
  K.skyParts = skyParts; // W4: Wolken genau einmal je Weltwechsel malen (setHour)
  const trees = createTrees(field, { cards: S.karten });
  const farWoods = K.farWoods = createFarWoods(field);
  const horizont = daten ? createHorizonAus(field, await daten.horizont) : createHorizon(field, EXTENT / 2), see = createTarn(field, sky), steine = createStones(field).group;
  field.group.name = 'wiese'; sky.mesh.name = 'himmel'; horizont.name = 'horizont'; trees.group.name = 'baeume'; farWoods.group.name = 'ferne'; see.name = 'see'; steine.name = 'steine';
  scene.add(sky.mesh, horizont, trees.group, farWoods.group, see, steine);
  if (W5.an) { K.timings.w5baumMeshes = baumSichtEinrichten(trees); if (W5.horizontSicht) K.timings.w5horizont = horizontSichtEinrichten(horizont).dreiecke; } // W5 (2)
  if (S.flaum > 0) { const f = createFluff(field, S.flaum); f.name = 'flaum'; scene.add(f); }
  // nur Tests/Diagnose: ?baeume=0 blendet die Bäume des Tals aus (≈ 1 060 Bäume, 5,1 Mio. Dreiecke je Bild, ohne Sichtkegel-
  // Test, weil instanziert – im Testbrowser ohne Grafikkarte der größte Posten); Hindernisse im Spiel bleiben
  if (Q.get('baeume') === '0') trees.group.visible = false;
  // Laufzeit-Korrektur der dunklen Punkte an Waldkanten (tal.js, TAL_BERICHT.md)
  if (Q.get('punkte') !== 'alt') {
    patchShader(sky.mesh.material, 'outC = vec4(col, 1.0 - 0.75 * done);', 'outC = vec4(col, 1.0 - 0.5 * done); // TAL');
    if (S.samples === 0) {
      for (const grp of [trees.group, farWoods.group]) grp.traverse((o) => {
        if (o.material?.alphaToCoverage && o.material.fragmentShader?.includes('if (a < 0.04) discard;')) patchShader(o.material, 'if (a < 0.04) discard;', 'if (a < 0.5) discard; a = 1.0; // TAL: ohne MSAA');
      });
    }
  }
  K.timings.w3Materialien = pvPatch(scene); // W3: Kontaktschatten im Boden des Tals
  K.timings.w4Himmel = himmelPatch(sky.mesh.material); // W4: Rest des Abendrots, Sterne, Mond (nur in der Nacht wirksam)
  K.timings.w4Baeume = baumPatch(trees.group); // W4: Kirschblüten-Hain (nur dort wirksam)
  anwenden(K);
  mark('bau');
  // ab hier: gebackener Boden für das Spiel (Ort neu, gleiche Welt)
  setzeWelt(K.welt);
  await stage('Berge werden gemalt …', 0.6, 'himmel');
  await skyReady;
  mark('himmelWarten');
  K.wolkenKey = W5.an ? null : Math.min(SUNSET, Math.max(12, K.stunde)) + '|'; // W4: skyParts.light hat die Tag-Wolken dieser Stunde schon gemalt (W5: noch nicht)
  K.sky = sky; K.trees = trees;
  setHour(K.stunde);
  field.setWind(wind.angle, wind.speed);
  await stage('Farben werden gemischt …', 0.75, 'spiel');
  // Vorwärmen wie im Spender (frame.compile, dann echte Bilder, jedes abgewartet), mit der Spiel-Szene am Ort
  for (let i = 0; i < 400 && !K.spiel; i++) await new Promise((r) => setTimeout(r, 25));
  K.vorwaermen = true;
  if (F) F.phase('shader');
  for (const f of K.beiFertig) { try { f('vor'); } catch (e) { K.fehler.push('beiFertig: ' + e.message); } }
  const sp = K.spiel;
  const cam = sp ? sp.cam : new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 1400);
  if (sp) { alphaPatch(sp.scene); sp.scene.position.set(ORT.x, ORT.y, ORT.z); scene.add(sp.scene); }
  innen.position.copy(cam.position).add(_cam.set(ORT.x, ORT.y, ORT.z)); innen.quaternion.copy(cam.quaternion);
  innen.fov = cam.fov; innen.aspect = cam.aspect; innen.updateProjectionMatrix(); innen.updateMatrixWorld();
  try { await frame.compile(scene, innen); }
  finally { if (sp) { scene.remove(sp.scene); sp.scene.position.set(0, 0, 0); sp.scene.updateMatrixWorld(true); } }
  mark('shader');
  await stage('Farben werden gemischt …', 0.9, 'vorwaermen');
  const vw = [];
  for (let i = 0; i < 6; i++) { const tv = performance.now(); zeichneBild(sp ? sp.scene : null, cam, 1 / 30); await gpuDone(renderer); vw.push(Math.round(performance.now() - tv)); }
  if (W5.an) K.timings.w5vorwaermBilder = vw;
  field.reset();
  mark('vorwaermen');
  K.timings.bereitMs = Math.round(performance.now() - T0);
  K.timings.bereitSeitNavigation = Math.round(performance.now());
  K.vorwaermen = false;
  if (F) F.fertig();
  K.fertig = true; K.fortschritt = 1; K.text = 'Das Tal ist bereit';
  // W5 (1a): neu gerechnete Teile in den Zwischenspeicher – erst nach dem Start, wenn der Browser Luft hat
  if (daten) {
    K.w5merken = () => daten.merken().then(() => { K.w5gemerkt = true; }); // auch vor dem Neuladen durch den Umschalter
    setTimeout(() => { if (window.requestIdleCallback) requestIdleCallback(K.w5merken, { timeout: 4000 }); else K.w5merken(); }, 2000);
  }
  for (const f of K.beiFertig) { try { f('fertig'); } catch (e) { K.fehler.push('beiFertig: ' + e.message); } }
  K.beiFortschritt && K.beiFortschritt();
  return K;
}
