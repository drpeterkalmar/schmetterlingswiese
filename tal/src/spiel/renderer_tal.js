// Ersatz für js/engine/renderer.js mit ?welt=tal (per Import-Map umgeleitet, W2). Gleiche Schnittstelle wie der
// Renderer des Spiels (main.js, game.js, fancam.js lesen: r, render, resize, post, q, tier, mode, setMode, dekoK,
// schonen, sample, probeVor, probeNach, onTier, info; Export GRASS_MAX, QUALITY), aber gezeichnet wird das Tal von
// Painted Valley mit der Spiel-Szene über dessen Bild-Abschluss (tal_kern.js zeichneBild).
// Qualität: die Stufe des Tals steht beim Start fest (?q= oder localStorage tal_stufe, Standard mittel; Fingerbedienung handy). Die
// Stufen-Automatik des Spiels ruht im Tal (sample/probe sind leer); die Stufe der Einstellungen ändert nur die
// Stückzahlen der Spiel-Objekte (Partikel, Blumen) über onTier → world.setQuality.
import * as THREE from 'three';
import { PX } from '../../../js/world/particles.js';
import { K, starte, zeichneBild } from './tal_kern.js';
import { ORT } from './terrain_tal.js';
import { W5, SPEICHER, w5ls } from './tal_w5.js';
import { neueAutomatik } from './tal_w5_auto.js';

// gleiche Felder wie js/engine/renderer.js QUALITY (post = false: den Bild-Abschluss macht frame.js des Spenders)
export const QUALITY = [
  { id: 0, name: 'Niedrig', dpr: 1.0, dprMin: 0.75, post: false, samples: 0, depth: false, grass: 4500, deco: 0.64, particles: 160 },
  { id: 1, name: 'Mittel', dpr: 1.5, dprMin: 1.0, post: false, samples: 0, depth: false, grass: 8000, deco: 1.0, particles: 320 },
  { id: 2, name: 'Hoch', dpr: 2.0, dprMin: 1.25, post: false, samples: 4, depth: true, grass: 16000, deco: 1.0, particles: 480 },
];
export const GRASS_MAX = 16000;
export const ENDBILD = [null, null, null];
const STUFE_TIER = { hoch: 2, mittel: 1, niedrig: 0, handy: 0 };

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: new URLSearchParams(location.search).has('bild') });
    this.post = null; // fancam.js: ohne post blitzt die Fan-Cam über die DOM-Ebene
    this.mode = 'auto';
    this.tier = STUFE_TIER[K.stufe] ?? 1;
    this.maxTier = 2; this.onTier = null; this.w = 0; this.h = 0; this.dpr = 1;
    this.useSkala = false; this.skala = 1; this.dekoAus = false; this.ap = null; this.gpu = null; this.probe = null; this.startProbe = null;
    this._last = performance.now();
    // W5 (3): gemerkte Pixeldichte der Automatik (fürs Gerät); mit auto=0 oder dpr=… in der Adresse ohne Wirkung
    this.autoDeckel = Infinity; this._resizeT = 0; this._roh = performance.now();
    const gemerkt = W5.auto ? Number(w5ls.get(SPEICHER.autoDpr)) : NaN;
    if (Number.isFinite(gemerkt) && gemerkt >= 1 && gemerkt < 4) this.autoDeckel = gemerkt;
    this.resize(true);
    if (W5.an) {
      this.auto = neueAutomatik({ start: this.dpr, an: W5.auto && this.dpr > 1, grund: W5.autoGrund || (this.dpr > 1 ? '' : 'Pixeldichte schon 1') });
      K.auto = Object.assign(this.auto.z, { gemerkt: Number.isFinite(gemerkt) ? gemerkt : null });
    }
    starte(this.r);
  }
  get q() { return QUALITY[this.tier]; }
  get dprStufe() { return this.dpr; }
  get dekoK() { return 1; }
  setMode(m) {
    this.mode = m;
    if (m !== 'auto') this.tier = Math.max(0, Math.min(2, +m || 0));
    this.onTier && this.onTier(this.q);
  }
  resize(force) {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, K.S.dpr, this.autoDeckel ?? Infinity);
    if (!force && w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr; this._resizeT = performance.now();
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    // Punktgrößen der Spiel-Partikel in Pixeln der internen Auflösung des Bild-Abschlusses
    PX.value = Math.max(1, Math.round(h * dpr * Math.min(1, Math.max(0.25, K.S.skala || 1))));
  }
  render(scene, cam) {
    const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - this._last) / 1000));
    const rohMs = now - this._last;
    this._last = now;
    // W5 (3): Automatik – nur im Flug, sichtbar, nach dem Bau und nicht kurz nach Weltwechsel/Größenänderung
    if (this.auto && this.auto.z.an) {
      const app = window.__app, g = app && app.game;
      const lage = { flug: !!(g && g.state === 'play') && !window.__freeze, // eingefroren (nur Werkzeuge) ist kein Flug
      sichtbar: typeof document === 'undefined' || document.visibilityState !== 'hidden', laden: !K.fertig || K.vorwaermen, seitWechselMs: now - Math.max(K.wechselZeit || 0, this._resizeT || 0) };
      const neu = this.auto.bild(rohMs, lage, now);
      if (neu) { this.autoDeckel = neu; w5ls.set(SPEICHER.autoDpr, String(neu)); this.resize(true); }
    }
    K.spiel = { scene, cam };
    if (K.vorwaermen) return; // der Kern zeichnet gerade selbst (Vorwärmen)
    if (!K.fertig) { this.r.setRenderTarget(null); this.r.setClearColor(0x9cc6e8, 1); this.r.clear(); return; }
    zeichneBild(scene, cam, window.__freeze ? 0 : dt);
  }
  sample() {}
  probeVor() {}
  probeNach() {}
  schonen() {}
  info() {
    const i = this.r.info;
    return {
      calls: K.proBild.calls, tris: K.proBild.tris, geos: i.memory.geometries, tex: i.memory.textures, tier: this.tier, dpr: this.dpr, w: this.w, h: this.h,
      hdr: true, postFallbacks: 0, postFailed: false, skala: K.frame ? K.frame.scale : K.S.skala, rt: null, autopilot: null, apLog: null, startProbe: null,
      tal: { stufe: K.stufe, stufeWoher: K.stufeWoher, auto: K.auto ? { an: K.auto.an, dpr: K.auto.dpr, log: K.auto.log.slice(-4) } : null, fertig: K.fertig, fortschritt: K.fortschritt, text: K.text, welt: K.welt, stunde: K.stunde, ort: { ...ORT }, timings: K.timings, fehler: K.fehler.slice(-5), programme: i.programs ? i.programs.length : null, bauZahl: K.bauZahl, weltBau: K.weltBau.slice(-6) },
    };
  }
}
