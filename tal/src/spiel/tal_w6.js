// W6 (4.0.0): Das Tal ist der Standard. Sicherheitsnetz und Bedienung auf der Tal-Seite; die Wahl der Welt selbst fällt
// im Kopf von index.html (window.__welt, Rangfolge und Merker dort und in tal/notes/W6_umstieg.md).
//  (2b) Scheitert der Bau des Tals – Ausnahme im Bau (K.bereit verworfen), Einträge in K.fehler vor „bereit“, Shader-Fehler,
//       verlorener WebGL-Kontext vor „bereit“, oder ein Bau, der 240 s sichtbarer Zeit keinen Abschnitt weiterkommt –,
//       ruft das window.__welt.rueckfall(grund): Merker für diese Build-Kennung, EIN Neuladen in die alte Wiese.
//  (2c) Bei „bereit“ window.__welt.bereit(): der Absturz-Merker dieses Starts wird gelöscht.
//  (4)  Einstellungen: Eintrag „🌍 Welt: 🏞️ Gemaltes Tal / 🌼 Alte Wiese“ (merkt die Wahl, lädt neu) und eine Zeile Herkunft.
// Test-Hebel (nur für die Prüfung im Testbrowser): ?talfehler=bau (Ausnahme im Bau), shader (kaputter Shader im Bau),
// haengt (Bau bleibt stehen, Wächter nach 20 s statt 240 s), webgl (Gerät „kann kein Tal“, wirkt in index.html).
// Ohne window.__welt (Node-Tests, Flug-Probe) tut dieses Modul nichts außer den Prüfpunkten.
import * as THREE from 'three';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
const TEST = Q.get('talfehler');
export const W6 = { haengtNachS: TEST === 'haengt' ? 20 : 240, gemeldet: null, waechter: null, log: [] };

const welt = () => (typeof window !== 'undefined' ? window.__welt : null);
function melde(K, grund, text) {
  if (W6.gemeldet) return;
  W6.gemeldet = grund;
  W6.log.push({ t: Math.round(performance.now()), grund, text: String(text || '').slice(0, 300) });
  const w = welt();
  if (w && typeof w.rueckfall === 'function') w.rueckfall(grund);
}

/** Prüfpunkt im Bau (tal_kern.js bau): Test-Hebel bau/haengt */
export async function w6Pruefpunkt(stelle) {
  if (stelle !== 'boden') return;
  if (TEST === 'bau') throw new Error('Test-Hebel talfehler=bau');
  if (TEST === 'haengt') await new Promise(() => {});
}

/** aus tal_kern.js starte(): Wächter an Renderer und Bau-Versprechen hängen */
export function w6Anschluss(K, renderer) {
  try {
    // Shader-Fehler: three meldet sie sonst nur in der Konsole und zeichnet weiter (schwarzes oder falsches Bild)
    const dbg = renderer.debug;
    if (dbg) {
      dbg.onShaderError = (gl, program, vs, fs) => {
        let text = '';
        try { text = gl.getProgramInfoLog(program) || gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || ''; } catch (e) { /* */ }
        console.error('TAL Shader-Fehler', text);
        K.fehler.push('Shader: ' + text.slice(0, 200));
        if (!K.fertig) melde(K, 'shader', text);
      };
    }
    const cv = renderer.domElement;
    if (cv && cv.addEventListener) cv.addEventListener('webglcontextlost', () => { K.fehler.push('WebGL-Kontext verloren'); if (!K.fertig) melde(K, 'kontext'); });
  } catch (e) { K.fehler.push('W6: ' + e.message); }
  if (TEST === 'shader') {
    try {
      const m = new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(0.0); }', fragmentShader: 'void main() { kaputt }' });
      const rt = new THREE.WebGLRenderTarget(4, 4), sz = new THREE.Scene();
      sz.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m));
      setTimeout(() => { renderer.setRenderTarget(rt); renderer.render(sz, new THREE.PerspectiveCamera()); renderer.setRenderTarget(null); }, 1500);
    } catch (e) { K.fehler.push('W6 Test-Shader: ' + e.message); }
  }
  // Bau-Wächter: kein neuer Abschnitt (K.text) und keine neue Teilzeit (K.timings) in 240 s sichtbarer Zeit → gescheitert.
  // Längster Abschnitt bisher: Vorwärmen im Testbrowser ohne Grafikkarte 75 s (W2), Mac 1,5 s, Handy nicht gemessen.
  let sig = '', seit = 0, letzt = performance.now();
  W6.waechter = setInterval(() => {
    const jetzt = performance.now(), dt = jetzt - letzt;
    letzt = jetzt;
    if (K.fertig || W6.gemeldet) { clearInterval(W6.waechter); return; }
    const s = K.text + '|' + Object.keys(K.timings).length;
    if (s !== sig) { sig = s; seit = 0; return; }
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    seit += Math.min(dt, 5000);
    if (seit > W6.haengtNachS * 1000) melde(K, 'haengt', 'Abschnitt: ' + K.text);
  }, 1000);
  K.bereit.then(() => {
    if (K.fehler.length) { melde(K, 'fehler', K.fehler.join(' | ')); return; }
    const w = welt();
    if (w && typeof w.bereit === 'function') w.bereit();
  }, (e) => melde(K, 'bau', e && (e.stack || e.message)));
  Promise.resolve().then(() => w6Oberflaeche(K));
}

// ---- (4) Einstellungen: Welt-Wahl und Herkunft --------------------------------------------------------------------
const WELTEN = [['tal', '🏞️ Gemaltes Tal'], ['alt', '🌼 Alte Wiese']];
function w6Oberflaeche(K) {
  const app = typeof window !== 'undefined' ? window.__app : null, ui = app && app.ui;
  if (!ui || ui.__w6 || typeof ui.s_settings !== 'function') return;
  ui.__w6 = true;
  const altSet = ui.s_settings.bind(ui);
  ui.s_settings = (d) => {
    let html = altSet(d);
    const w = welt();
    const anker = '<div class="set stack"><span>✨ Grafik</span>';
    if (w && html.includes(anker)) {
      const zeile = `<div class="set stack"><span>🌍 Welt</span><div class="opts">${WELTEN.map(([v, n]) => `<button data-a="welt" data-v="${v}" class="${w.welt === v ? 'sel' : ''}">${n}</button>`).join('')}</div></div>`;
      html = html.replace(anker, zeile + anker);
    }
    const fuss = '· offline spielbar</div>';
    if (html.includes(fuss)) html = html.replace(fuss, fuss + '<div class="small">🏞️ Gemaltes Tal: „Painted Valley“ von Patch (Code MIT, Bilder CC0) · Bodenbilder: ambientCG (CC0)</div>');
    return html;
  };
  if (!ui.root) return;
  ui.root.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-a="welt"]') : null;
    if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { app.audio.sfx('tap'); } catch (err) { /* */ }
    const w = welt(), v = b.dataset.v;
    if (!w || !WELTEN.some(([x]) => x === v) || v === w.welt) return;
    const los = () => w.waehle(v);
    // neu Gerechnetes vorher noch merken (wie der Umschalter „Bild“, höchstens 4 s), sonst rechnet die Rückkehr alles neu
    const merken = K.fertig && K.w5merken ? K.w5merken() : null;
    if (merken) Promise.race([merken, new Promise((r) => setTimeout(r, 4000))]).then(los, los);
    else setTimeout(los, 120);
  }, true);
}
