// W3 – Figuren im neuen Licht (nur mit ?welt=tal; ?w3=0 = Stand W2; zur Laufzeit window.__talKern.w3(an) für A/B-Fotos
// in derselben Sitzung). Alles von außen, ohne Eingriff in js/:
//  1. Kontaktschatten der Figur und der Tiere IM gemalten Boden: die Bodenschattierung des Spenders (cloudAt in
//     painted-valley/src/lib/glsl.js, dort schon für den Wanderer: walkerShade) bekommt bis zu 8 weiche Ellipsen
//     (Ort, Radius, Dunkelheit) – Gras, Boden, Blumen und Wasser des Tals werden dort dunkler, der Pinsel malt den
//     Schatten mit (keine Tusche-Linie, kein Fleck auf den Halmen). Größer und blasser mit der Flughöhe.
//  2. Figurenlicht aus der Sonne des Tals: Farbe von Sonne/Himmel/Boden-Abglanz des Tals zur Stunde, Helligkeit wie in der
//     Spielwelt (Figuren bleiben so hell wie heute), Licht-Zuschlag auf die Flächen zur Sonne (helle Stoffe weniger),
//     weicherer Glanz (harte weiße Glanzpunkte lasen sich als Plastik), kühler Himmelssaum oben; Tusche-Linie dünner.
//  3. Ziele: kein dunkler Tusche-Rand mehr (Alpha 0,45 = nicht übermalt, keine Linie), hellerer Kern, Lichthof additiv
//     und mit Mindestgröße in Bildpunkten, ohne die Malmaske zu verändern.
//  4. Kleine Mitbewohner (Schmetterlinge, Bienen, Käfer, Vögel von life.js) ohne Tusche-Linie: das waren die „kleinen
//     dunklen Punkte über der Wiese“ (Linie 2,8 Bildpunkte je Seite bei 390 Zeilen um 6–12 Bildpunkte große Tiere).
import * as THREE from 'three';
import { W5, schattenForm, schattenVersatz, schattenVorne } from './tal_w5.js';
import { G } from '../../../js/engine/gfx.js';
import { height, pond, ORT } from './terrain_tal.js';

const Q = new URLSearchParams(location.search);
const num = (k, d) => (Q.has(k) && Number.isFinite(Number(Q.get(k))) ? Number(Q.get(k)) : d);
const klemme = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Stärken (URL-Regler zum Abstimmen, Standard = abgestimmter Stand) */
export const W3 = {
  an: Q.get('w3') !== '0',
  schatten: num('schatten', 0.72), // Dunkelheit des Kontaktschattens am Boden (Anteil der Sonne, der fehlt)
  schattenR: num('schattenR', 0.9), // Radius am Boden je Figurengröße (m); r6: 0,62 las sich „schmaler als die Flügel“
  tuscheB: num('tuscheB', 1.2), // Breite der Tusche-Linie in Bildpunkten (Original am Handy 2,8)
  tuscheK: num('tuscheK', 0.78), // Deckkraft der Tusche-Linie (Original 0,92)
  licht: num('flicht', 0.3), // Licht-Zuschlag auf Flächen zur Sonne
  glanz: num('glanz', 0.95), // 0 = harter Glanz wie bisher, 1 = ganz weich (r6 mit 0,75: Kopf noch „glänzendes Spitzlicht“)
  strich: num('strich', 0.3), // Pinsel-Tonung der Figuren (Strich-Textur des Tals über die UV der Figur), 0 = aus
  dunst: num('dunst', 0.55), // Luftperspektive für Tiere und Mitbewohner ab 20 m (höchstens dieser Anteil Dunstfarbe)
  saum: num('saum', 0.35), // kühler Himmelssaum oben an der Figur
  halo: num('halo', 1.6), // Lichthof der Ziele: Stärke-Faktor
  haloMin: num('haloMin', 0.09), // Mindest-Durchmesser des Lichthofs als Anteil der Bildhöhe (0,07 = 27 von 390 Zeilen)
  tierSchieb: num('tierSchieb', 0.3), // Radius, in dem Tiere das Gras teilen (je Größe; W2: 0,5 → Füße standen auf platt gedrücktem Gras)
  // Werkstatt quer (Spiel: Abstand 6,0, Höhe 0,9 → Figur klein, Flügel nur von der Kante). r8 (A/B in einer Sitzung):
  // mit 4,2/1,45 6/10 gegen 4/10; r9 mit 3,8/1,75 nur 5/10 (Figur in Schräglage) → zurück auf die belegten Werte
  werkD: num('werkD', 4.2), // Kameraabstand je Figurengröße
  werkH: num('werkH', 1.45), // Kamerahöhe über der Figur
  tierS: num('tierS', 0.9), // Dunkelheit des Tierschattens (r9: im Seitenblick sonst nicht erkennbar)
  tierR: num('tierR', 1.35), // Kontaktschatten der Tiere: Radius je Schattenradius des Spiels (Rand ums Tier im Gras)
};

/** gemeinsame Uniforms (per Referenz in allen gepatchten Materialien) */
export const U = {
  uTalSchatten: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uTalSchattenR: { value: new THREE.Vector3(1, 0, 1) },
  uTalFig: { value: new THREE.Vector4(0, 0, 0, 0) }, // x Licht-Zuschlag, y Glanz weich, z Himmelssaum, w Klassen an (0/1)
  uTalFig2: { value: new THREE.Vector4(0, 0, 0, 0) }, // x Pinsel-Tonung, y Dunst ab 20 m
  tTalStrich: { value: null }, // Strich-Textur des Tals (field.uniforms.tStrokes, Rot: Ton, 0,5 = neutral)
  uTalHalo: { value: new THREE.Vector4(0, 1, 0, 0) }, // x Mindest-Durchmesser (Anteil der Bildhöhe, 0 = aus), y Stärke, z Form (0 = Spiel, 1 = Tal)
};

// ---- 1. Schatten im Boden des Tals -------------------------------------------------------------------------------
const PV_ALT = 'return openAt(xz) * walkerShade(xz);';
const PV_DEF = 'float cloudAt(vec2 xz) {';
const PV_NEU = /* glsl */ `uniform vec4 uTalSchatten[8]; uniform vec3 uTalSchattenR;
// TAL W3: weiche Kontaktschatten (Spielfigur, Tiere): x, z im Tal, Radius (0 = keiner), Dunkelheit; längs von der Sonne weg
float talSchatten(vec2 xz) {
  float s = 1.0;
  vec2 ax = uTalSchattenR.xy, ay = vec2(-ax.y, ax.x);
  for (int i = 0; i < 8; i++) {
    vec4 p = uTalSchatten[i];
    if (p.z <= 0.0) continue;
    vec2 d = xz - p.xy;
    float r = length(vec2(dot(d, ax) / uTalSchattenR.z, dot(d, ay))) / p.z;
    if (r >= 1.0) continue;
    // r9 (Mac): mit Kern bis 0,62 r las sich der Schatten als „harter schwarzer Kreis“ (Profil: Kante in 15 px) →
    // weicher Verlauf über den ganzen Radius, mit der Höhe (kleine Dunkelheit) noch weicher
    float k = clamp(p.w / 0.8, 0.0, 1.0);
    float f = 1.0 - smoothstep(mix(0.0, 0.3, k), 1.0, r);
    s *= 1.0 - p.w * f * f * (3.0 - 2.0 * f);
  }
  return s;
}
float cloudAt(vec2 xz) {`;
const pvGesehen = new WeakSet();
/** Patcht die Materialien des Tals (einmal beim Bau, vor dem Übersetzen der Shader). Bäume nicht: deren Kronen lesen
 * cloudAt 30 m zur Sonne versetzt (ein Figurenschatten wäre dort ein Fleck in einer fremden Krone). */
export function pvPatch(root) {
  let n = 0;
  root.traverse((o) => {
    for (const m of [].concat(o.material || [])) {
      if (!m || pvGesehen.has(m)) continue;
      pvGesehen.add(m);
      let neu = false;
      for (const k of ['vertexShader', 'fragmentShader']) {
        const s = m[k];
        if (!s || !s.includes(PV_ALT) || !s.includes(PV_DEF) || s.includes('uSunDir.xz * 30.0')) continue;
        m[k] = s.replace(PV_DEF, PV_NEU).replace(PV_ALT, 'return openAt(xz) * walkerShade(xz) * talSchatten(xz); // TAL W3');
        neu = true;
      }
      if (neu) { m.uniforms.uTalSchatten = U.uTalSchatten; m.uniforms.uTalSchattenR = U.uTalSchattenR; m.needsUpdate = true; n++; }
    }
  });
  return n;
}

// ---- 2.–4. Spiel-Materialien: Klassen und Patches ------------------------------------------------------------------
// Klassen (material.userData.talKlasse): 'figur' (Spielfigur, Tiere, Häschen), 'ziel' (Aufgaben-Objekte mit Leuchten),
// 'klein' (fliegende Mitbewohner); sonst wie W2 (Alpha aus userData.talAlpha bzw. 0,09).
function setzeKlasse(root, klasse) {
  if (!root) return;
  root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m && !m.userData.talKlasse) m.userData.talKlasse = klasse; });
}
const glowGesehen = new WeakSet(), glows = new Set();
function glowPatch(m) {
  if (!m || glowGesehen.has(m) || !m.vertexShader || !m.vertexShader.includes('mv.xy += position.xy * sc;')) return;
  glowGesehen.add(m);
  const dekl = 'uniform vec4 uTalHalo;\nvoid main(){';
  m.vertexShader = m.vertexShader.replace('void main(){', dekl).replace('mv.xy += position.xy * sc;',
    `// TAL W3: Lichthof nie kleiner als der Anteil uTalHalo.x der Bildhöhe (Durchmesser), solange das Ziel sichtbar ist
  if (uTalHalo.x > 0.0 && sc > 0.002) sc = max(sc, uTalHalo.x * 2.0 * max(-mv.z, 0.1) / projectionMatrix[1][1] * (1.0 + uPulse * sin(uTime * 3.0 + ph)));
  mv.xy += position.xy * sc;`);
  m.fragmentShader = m.fragmentShader.replace('void main(){', dekl).replace('* a * uIntensity *', '* a * uIntensity * uTalHalo.y *')
    // Tal-Form: weicher Hof mit etwas dunklerer Mitte, damit das Ziel darin seine Form behält (Spiel: Spitze in der Mitte)
    .replace('0.6 * pow(max(1.0 - d, 0.0), 8.0);', '0.6 * pow(max(1.0 - d, 0.0), 8.0);\n  a = mix(a, pow(max(1.0 - d, 0.0), 1.6) * mix(0.4, 1.0, smoothstep(0.1, 0.55, d)), uTalHalo.z); // TAL W3');
  m.uniforms.uTalHalo = U.uTalHalo;
  m.needsUpdate = true;
  glows.add(m);
  glowMischung(m);
}
// Lichthof: Farbe additiv wie bisher; Alpha (= Malmaske des Tals) unverändert lassen (W2: Alpha addiert → Lichthof
// wurde übermalt, über dem Ziel sprang die Maske über die Grenzen 0,23/0,6 → Tusche-Linie und verschmiertes Ziel)
function glowMischung(m) {
  if (m.blending !== THREE.CustomBlending) return;
  m.blendSrcAlpha = W3.an ? THREE.ZeroFactor : THREE.OneFactor;
  m.blendDstAlpha = THREE.OneFactor;
}

/** Ordnet die Materialien des Spiels den Klassen zu (vor jedem Bild, billig: nur neue Objekte). */
let letzteFigur = null;
const tierMeshes = new WeakSet(), poolGesehen = new WeakSet();
export function markiereSpiel(app) {
  if (!app) return;
  const c = app.player && app.player.critter;
  if (c && c !== letzteFigur) { letzteFigur = c; setzeKlasse(c.root, 'figur'); }
  const g = app.game;
  const A = g && g.animals;
  if (A && A.meshes) for (const k in A.meshes) { const im = A.meshes[k]; if (im && !tierMeshes.has(im)) { tierMeshes.add(im); setzeKlasse(im, 'figur'); } }
  if (g && g.tasks) for (const t of g.tasks) for (const k in t) {
    const v = t[k];
    if (!v || typeof v !== 'object' || !v.mesh || !v.mesh.isInstancedMesh || poolGesehen.has(v)) continue;
    poolGesehen.add(v);
    if (v.glow) { setzeKlasse(v.mesh, 'ziel'); glowPatch(v.glow.material); }
  }
  const life = app.world && app.world.life;
  if (life && !life.__talW3) {
    life.__talW3 = true;
    if (life.bunMesh) setzeKlasse(life.bunMesh, 'figur');
    setzeKlasse(life.group, 'klein');
  }
}

const TOON_MAIN = 'varying vec3 vN; varying vec3 vWP; varying vec4 vCol; varying vec2 vUv;\nvoid main(){';
/** GLSL anstelle der Alpha-Zeile des Toon-Shaders (tal_kern.js alphaPatch); null = wie W2 */
export function toonErsatz(m, wertW2) {
  const k = m.userData.talKlasse;
  if (k !== 'figur' && k !== 'ziel' && k !== 'klein') return null;
  if (!m.fragmentShader.includes(TOON_MAIN)) return null;
  m.fragmentShader = m.fragmentShader.replace(TOON_MAIN, 'uniform vec4 uTalFig, uTalFig2; uniform sampler2D tTalStrich;\n' + TOON_MAIN);
  m.uniforms.uTalFig = U.uTalFig; m.uniforms.uTalFig2 = U.uTalFig2; m.uniforms.tTalStrich = U.tTalStrich;
  const DUNST = `float talD = distance(vWP, uCam), talK = smoothstep(20.0, 35.0, talD) * uTalFig.w;
  c = mix(c, uFogCol, smoothstep(20.0, 110.0, talD) * uTalFig2.y);`;
  // r6: ganz ohne Linie gingen die nahen Mitbewohner „fast im Hintergrund unter“ und blieben als dunkle Tiere doch Punkte:
  // nah dünne Linie, ab 20–35 m keine Linie und Luftperspektive wie die Landschaft
  if (k === 'klein') return `// TAL W3: kleine Mitbewohner
  ${DUNST}
  gl_FragColor = vec4(c, mix(${wertW2}, 0.45, talK));`;
  if (k === 'ziel') return `// TAL W3: Ziel – heller Kern, ohne Tusche-Linie (Alpha 0,45: nicht übermalt, keine Linie)
  c = mix(c, alb * 1.3 + uSunCol * 0.08, 0.5 * uTalFig.w);
  gl_FragColor = vec4(c, mix(${wertW2}, 0.45, uTalFig.w));`;
  return `// TAL W3: Figur im Licht des Tals
  {
    float talU = clamp(vCol.a + uEmis, 0.0, 1.0);
    float talL = dot(alb, vec3(0.2126, 0.7152, 0.0722));
    // Licht-Zuschlag auf die Flächen zur Sonne (Scheitel, Schultern, Flügeloberseiten), helle Stoffe weniger
    float talZ = smoothstep(0.05, 0.8, dot(N, uSunDir));
    c += alb * uSunCol * (talZ * uTalFig.x * (1.0 - 0.65 * smoothstep(0.3, 0.75, talL)) * (1.0 - talU));
    // weicherer Glanz: der harte weiße Punkt (toon: smoothstep 0,45–0,6) wird zu einem breiten, schwachen Schimmer
    if (uGloss > 0.0) {
      vec3 talH = normalize(uSunDir + V);
      float talS = pow(max(dot(N, talH), 0.0), 40.0);
      float talHart = smoothstep(0.45, 0.6, talS) * 0.9, talWeich = smoothstep(0.08, 0.9, talS) * 0.4;
      c += uSunCol * (uGloss * (talWeich - talHart) * uTalFig.y * (1.0 - talU));
    }
    // kühler Himmelssaum oben (hebt Kopf und Flügelkanten vom Gras ab)
    float talF = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.5);
    c += uSkyAmb * (talF * smoothstep(-0.1, 0.7, N.y) * uTalFig.z * (1.0 - talU));
    // Pinsel-Tonung: Strich-Textur des Tals über die UV der Figur (haftet an der Figur, ±Ton wie die gemalte Wiese)
    float talP = texture2D(tTalStrich, vUv * 2.3).r - 0.5;
    c *= 1.0 + talP * uTalFig2.x * (1.0 - talU);
  }
  ${DUNST}
  gl_FragColor = vec4(c, ${wertW2});`;
}

// ---- Licht der Figur aus der Sonne des Tals, Helligkeit wie in der Spielwelt ----------------------------------------
const _c = new THREE.Color();
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
function normiert(ziel, farbe, sollLum) {
  const l = lum(farbe);
  return l > 1e-5 ? ziel.copy(farbe).multiplyScalar(sollLum / l) : ziel.setScalar(sollLum);
}
/** true = Licht gesetzt (W3 an und Tal bereit) */
export function figurLichtW3(w, field) {
  if (!W3.an || !field || !w) return false;
  const u = field.uniforms;
  normiert(G.uSunCol.value, u.uSunColor.value, lum(_c.set(w.sun.col)) * w.sun.k);
  normiert(G.uSkyAmb.value, u.uSkyColor.value, lum(_c.set(w.amb.sky)) * w.amb.k);
  normiert(G.uGndAmb.value, u.uBounceColor.value, lum(_c.set(w.amb.gnd)) * w.amb.k);
  normiert(G.uRim.value, u.uSunColor.value, lum(_c.set(w.rim)));
  G.uFogCol.value.copy(u.uFogColor.value); G.uFogSun.value.copy(u.uFogSunColor.value);
  return true;
}

// ---- je Bild: Schatten (Figur + bis zu 7 Tiere), Schalter-Zustand ----------------------------------------------------
const _kand = [];
export function proBild(app, focus, K) {
  const S = U.uTalSchatten.value;
  let n = 0;
  const pl = app && app.player;
  // die eigenen Schatten-Flächen des Spiels liegen im Tal unter den Halmen (0,5 m hohes Gras) und sind unsichtbar;
  // mit W3 aus (Vergleich) bleiben sie, wie sie in W2 waren
  if (pl && pl.shadow) pl.shadow.visible = !W3.an;
  const A = app && app.game && app.game.animals;
  if (A && A.shadows) A.shadows.visible = !W3.an;
  const life = app && app.world && app.world.life;
  if (life && life.bunShadow) life.bunShadow.visible = !W3.an;
  if (W3.an && K.field && focus) {
    const sd = G.uSunDir.value, flat = Math.hypot(sd.x, sd.z) || 1e-3;
    const cot = 1 / Math.tan(Math.asin(klemme(sd.y, 0.08, 1)));
    const ax = -sd.x / flat, az = -sd.z / flat;
    U.uTalSchattenR.value.set(ax, az, klemme(1 + 0.32 * cot, 1, 1.8));
    const boden = (x, z) => {
      let gy = height(x, z);
      const P = pond();
      if (P[2] > 1 && Math.hypot(x - P[0], z - P[1]) < P[2] * 1.05) gy = Math.max(gy, 0);
      return gy;
    };
    // Figur: Radius wächst mit der Flughöhe (bis 2×), Dunkelheit nimmt ab (bis 0,2 des Bodenwerts), leicht von der Sonne weg
    const gr = (pl && pl.critter && pl.critter.size) || 1;
    const hh = Math.max(0, focus.y - boden(focus.x, focus.z));
    const off = Math.min(1.6, Math.min(hh, 4) * cot * 0.2) * schattenVersatz(hh, W5.an && W5.schattenAn); // W5 (5): in Flughöhe unter die Figur
    // W5 (5): bis 1,5 m Flughöhe wie hier in W3, darüber größer und weniger verblassend (tal_w5.js schattenForm; aus: w5schatten=0)
    const [rS, dS] = schattenForm(hh, W3.schattenR * gr, W3.schatten, W5.an && W5.schattenAn);
    let vx = 0, vz = 0; // W5 (5) Runde 3: in Flughöhe in Blickrichtung der Kamera vor (sonst am unteren Bildrand)
    const vS = schattenVorne(hh, W5.an && W5.schattenAn);
    if (vS > 0 && app.camera) { const dx = focus.x - app.camera.position.x, dz = focus.z - app.camera.position.z, l = Math.hypot(dx, dz) || 1; vx = (dx / l) * vS; vz = (dz / l) * vS; }
    S[n++].set(focus.x + ORT.x + ax * off + vx, focus.z + ORT.z + az * off + vz, rS, dS);
    // Tiere (auch Häschen der Mitbewohner): die 7 nächsten zur Kamera
    _kand.length = 0;
    const cam = app.camera ? app.camera.position : focus;
    if (A && A.list) for (const a of A.list) {
      if (a.onWater) continue;
      const im = A.meshes && A.meshes[a.kind];
      // r8: mit 0,95 × Schattenradius lag der Schatten fast ganz unter dem Körper (Gras darunter nur 7 % dunkler) → Rand ums Tier
      const r = (im && im.userData.shadow ? im.userData.shadow : 0.55) * (a.scale || 1) * W3.tierR * (1 - Math.min(0.45, (a.hop || 0) * 0.8));
      _kand.push({ x: a.pos.x, z: a.pos.z, r, d: (a.pos.x - cam.x) ** 2 + (a.pos.z - cam.z) ** 2 });
    }
    if (life && life.bunnies) for (const B of life.bunnies) {
      if (B.pos.x > 9000) continue;
      _kand.push({ x: B.pos.x, z: B.pos.z, r: (life.bunShadowR || 0.45) * 0.75 * W3.tierR * (1 - Math.min(0.45, (B.hop || 0) * 0.8)), d: (B.pos.x - cam.x) ** 2 + (B.pos.z - cam.z) ** 2 });
    }
    _kand.sort((a, b) => a.d - b.d);
    for (const t of _kand) { if (n >= 8) break; S[n++].set(t.x + ORT.x, t.z + ORT.z, t.r, W3.tierS); }
  }
  for (; n < 8; n++) S[n].set(0, 0, 0, 0);
}

/** Schalter-Zustand auf Uniforms, Endbild und Mischregeln übertragen */
export function anwenden(K) {
  U.uTalFig.value.set(W3.an ? W3.licht : 0, W3.an ? W3.glanz : 0, W3.an ? W3.saum : 0, W3.an ? 1 : 0);
  U.uTalHalo.value.set(W3.an ? W3.haloMin : 0, W3.an ? W3.halo : 1, W3.an ? 1 : 0, 0);
  U.uTalFig2.value.set(W3.an ? W3.strich : 0, W3.an ? W3.dunst : 0, 0, 0);
  if (K.frame) { K.frame.inkW = W3.an ? W3.tuscheB : 0; K.frame.inkK = W3.an ? W3.tuscheK : 0.92; }
  for (const m of glows) glowMischung(m);
}

// ---- Werkstatt im Querformat: Figur größer und etwas von oben (Flügelfläche sichtbar), Platz links der Karte wie bisher
// (main.js showcaseUpdate setzt die Kamera je Bild; world.update läuft danach – hier nur nachgeführt, nur im Querformat)
export function werkstattKamera(app, cam) {
  if (!W3.an || !app || app.mode !== 'showcase' || app.showcaseView !== 'wardrobe' || !(cam.aspect >= 1) || !app.showPos) return false;
  const sp = app.showPos, c = app.player && app.player.critter, zk = Math.max(1, c ? c.size : 1);
  const vf = 40, halfW = Math.tan(THREE.MathUtils.degToRad(vf / 2)) * cam.aspect, d = W3.werkD * zk;
  cam.fov = vf;
  cam.position.set(sp.x, sp.y + W3.werkH * zk, sp.z - d);
  cam.lookAt(sp.x - d * halfW * 0.47, sp.y + 0.25 * zk, sp.z); // (Testbild: Flügel sonst knapp am oberen Rand)
  cam.updateProjectionMatrix();
  return true;
}
