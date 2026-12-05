// W4 – Die fünf Welten (nur mit ?welt=tal; ?w4=0 = Stand W3; zur Laufzeit window.__talKern.w4(an) für A/B-Fotos in
// derselben Sitzung, Feinwerte zur Laufzeit: __talKern.w4fein({ schluessel: wert })). Alles von außen, ohne Eingriff in js/:
//  (1) Glühwürmchen-Abend: frühe Nacht statt taghell. Der Spender kennt nur 12:00 bis Sonnenuntergang; genommen wird der
//      Stand kurz vor Sonnenuntergang, dann werden Licht, Himmel, Dunst, Wolkenfarben und der Farbabgleich des Endbilds
//      für die Nacht umgestellt (kein neuer Himmel, kein neuer Pass): Mondlicht statt Sonne (kühl, gedämpft, höher als der
//      gemalte Mond, damit die Wiese nicht nur Halmspitzen zeigt), Himmel dunkelblau-violett mit Rest des Abendrots im
//      Westen, Sterne und Mond im Himmels-Shader (je Himmelspunkt ein paar Rechenschritte), Glühwürmchen als warme
//      Leuchtpunkte (Kern nicht übermalt, Farbe additiv), Laterne an der Bank mit Lichthof und warmem Lichtkreis im Gras
//      (die Lampe des Spenders: field.setLamp, lampAt in Gras/Blumen – schon im Shader, kostet nichts extra).
//  Die Wolken-Würfelkarte wird je Weltwechsel genau EINMAL gemalt (wie bisher bei jeder neuen Stunde), nie je Bild.
import * as THREE from 'three';
import { ORT } from './terrain_tal.js';
import { HERO } from '../../ref/painted-valley/src/valley/world.js';

const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const num = (k, d) => (Q.has(k) && Number.isFinite(Number(Q.get(k))) ? Number(Q.get(k)) : d);

/** Stärken (URL-Regler zum Abstimmen, Standard = abgestimmter Stand); zur Laufzeit über __talKern.w4fein({...}) */
export const W4 = {
  an: Q.get('w4') !== '0',
  // (1) Nacht
  nachtMond: num('nachtMond', 0.8), // Stärke des Mondlichts (Sonnen-Ersatz) auf Wiese, Bäumen, Bergen
  nachtHimmel: num('nachtHimmel', 0.8), // Stärke des Himmelslichts (Umgebung)
  nachtLichtEl: num('nachtLichtEl', 34), // Höhe des Mondlichts in Grad (Licht für Wiese und Baumschatten)
  mondEl: num('mondEl', 14), // Höhe des gemalten Monds in Grad (Kamera sieht am Startplatz bis etwa 13° über den Horizont)
  mondAz: num('mondAz', 200), // Richtung des Monds in Grad, gemessen von der Richtung des Sonnenuntergangs
  mondR: num('mondR', 1.7), // Radius des Monds in Grad (größer als echt: am Handy sonst ein Punkt)
  sterne: num('sterne', 1), // Helligkeit der Sterne
  sternDichte: num('sternDichte', 0.4), // Anteil der Himmelszellen mit Stern (1 = 3 %; r1: 1 las sich „wie Schnee“)
  glut: num('glut', 1), // Rest des Abendrots über dem Sonnenuntergang
  dunst: num('nachtDunst', 1.4), // Dichte des Dunsts (Faktor auf den Wert bei Sonnenuntergang)
  belicht: num('nachtBelicht', 0.95), // Belichtung des Endbilds
  saett: num('nachtSaett', 0.55),
  kontrast: num('nachtKontrast', 1.22), // Kontrast im Endbild um ein mittleres Grau (r2: „kontrastarme, grau-grüne Fläche“)
  blumeNacht: num('blumeNacht', 0.5), // Licht auf Blumen/Bank in der Nacht (Anteil des Figurenlichts; r2: „selbstleuchtend, aufgeklebt“) // Sättigung im Endbild
  blau: num('nachtBlau', 1.5), // Stärke der kühlen Tönung im Endbild
  heben: num('nachtHeben', 0.5), // Anhebung der dunkelsten Töne (Lesbarkeit von Bäumen und Schatten)
  figur: num('nachtFigur', 0.9), // Helligkeit des Figurenlichts in der Nacht (1 = wie die alte Spielwelt)
  glueh: num('glueh', 1.5), // Größe der Glühwürmchen (Faktor)
  gluehHell: num('gluehHell', 1.2), // Helligkeit der Glühwürmchen
  gluehZahl: num('gluehZahl', 1.5), // Anzahl der Glühwürmchen (Faktor, höchstens 700 Punkte; Stufe handy: 160 × 0,85)
  gluehFeld: num('gluehFeld', 56), // Kantenlänge des Würfels um die Figur, in dem sie fliegen (Spiel: 70 m) → dichter in der Nähe
  wolkeNacht: num('wolkeNacht', 0.75), // Deckkraft der Wolken in der Nacht (r1: dunkle Wolken mit Treppen-Rändern)
  wolkenSchatten: num('wolkenSchatten', 0.5), // Wolkenschatten im Mondlicht (Spender 0,15): helle und dunkle Flecken auf der Wiese
  mondX: num('mondX', -0.946), mondZ: num('mondZ', 0.324), // waagrechte Richtung des Monds im Tal (0/0 = mondAz); Standard: im Startblick von 5-1, 22° rechts der Mitte
  zielWarm: num('zielWarm', 0), // Glühwürmchen-Ziele (Lichthof) in der Nacht warm golden statt gelbgrün (r1: „gelbgrün auf grün“)
  lampe: num('lampe', 2.4), // warmes Licht der Laterne im Gras (field.setLamp)
  lampeHof: num('lampeHof', 2.2), // Lichthof der Laterne (Faktor auf die Stärke)
  // (2) Seerosenteich
  teichR: num('teichR', 34), // Radius des Spiel-Teichs (W3: 40 m; Start des Spiels = Radius + 14 m vom Seemittelpunkt), 0 = wie W3
  lotusK: num('lotusK', 2.0), // Größe der Seerosenblüten (nur Darstellung)
  // (4) Kirschblütenhain
  rosa: num('rosa', 1), // Kronen der Tal-Bäume im Umkreis rosa (Stärke)
  rosaR: num('rosaR', 140), // Umkreis in m um den Spiel-Ursprung (Spielgrenze 108 m)
  blattK: num('blattK', 1.4), // Größe der fallenden Blütenblätter (Faktor)
  blattZahl: num('blattZahl', 1.3), // Anzahl der Blütenblätter (Faktor, höchstens 700)
  // (5) Morgen (Welt wiese)
  morgen: num('morgen', 1), // 1 = Morgenstimmung an
  morgenStunde: num('morgenStunde', 18.2), // Spender-Stunde für Sonnenhöhe und Farben (≈ 29° hoch), Richtung gespiegelt
  morgenDunst: num('morgenDunst', 2.3),
  morgenHimmel: num('morgenHimmel', 1), // Morgenhimmel + Endbild (0 = Farben der Stunde)
  morgenDreh: num('morgenDreh', 0), // 0 = Sonne an der Talachse gespiegelt; sonst um die Senkrechte gedreht (Grad; r9: 180 verworfen) // Dunst im Tal (Faktor auf den Wert der Stunde)
  // (3) Sonnenblumenfeld
  feldAbstand: num('feldAbstand', 0.8),
  sfBlick: num('sfBlick', 0.46), // Blickrichtung der Köpfe der Spiel-Sonnenblumen (Azimut, rad; −1 = wie W3 zur Tal-Sonne) // Abstand der Kulissen-Sonnenblumen (Faktor; 1 = 1,75 m in der Reihe, 2,05 m zwischen den Reihen)
};

/** gemeinsame Uniforms (per Referenz in den gepatchten Materialien) */
export const U4 = {
  uTalNacht: { value: 0 }, // 0 = Tag (Shader wie W3), 1 = Nacht
  uTalMond: { value: new THREE.Vector4(0, 0.15, 1, 0.026) }, // Richtung (xyz) und Radius (rad) des gemalten Monds
  uTalGlut: { value: new THREE.Vector4(1, 0, 0, 0) }, // xy = waagrechte Richtung des Sonnenuntergangs (Tal x, z)
  uTalGlutFarbe: { value: new THREE.Color(0, 0, 0) },
  uTalSterne: { value: new THREE.Vector2(1, 1) }, // x Helligkeit, y Dichte
  uTalWolke: { value: 1 }, // Deckkraft der Wolken (1 = wie W3)
  uTalGlueh: { value: 0 }, // Glühwürmchen im Tal-Stil (0 = wie W3)
  uTalBlattK: { value: 1 }, // Größe der Blütenblätter (1 = wie W3)
  uTalAmb: { value: 0 }, // Glühwürmchen/Blütenblätter um den Ort O verschoben (1; W3: 0 = unsichtbar, lagen neben dem Bild)
  uTalRosa: { value: new THREE.Vector4(0, 0, 1, 0) }, // Kirschblüten: Mitte x, z im Tal, Umkreis, Stärke (0 = aus)
  uTalGluehK: { value: 1 }, // Größe
  uTalGluehA: { value: new THREE.Color(1.0, 0.5, 0.12) },
  uTalGluehB: { value: new THREE.Color(1.0, 0.72, 0.28) },
};

// Welche Stimmung je Welt (W4.an): null = Spender-Stunde unverändert
export function art(welt) {
  if (!W4.an) return null;
  return welt === 'abend' ? 'nacht' : welt === 'kirsch' ? 'kirsch' : welt === 'wiese' && W4.morgen > 0 ? 'morgen' : null;
}

// ---- Himmel: Rest des Abendrots, Sterne, Mond (Patch des Himmels-Shaders, einmal beim Bau) -------------------------
const SKY_DEKL = 'uniform vec2 uBackdropEl;';
const SKY_SONNE = '+ uSunColor * smoothstep(0.99988, 0.99996, sd) * 8.0;';
const SKY_NEU = /* glsl */ `+ uSunColor * smoothstep(0.99988, 0.99996, sd) * 8.0 * (1.0 - uTalNacht);
  // TAL W4: Nacht – Rest des Abendrots über dem Sonnenuntergang, Sterne, Mond (vor den Wolken: die decken sie zu)
  float talStern = 0.0;
  if (uTalNacht > 0.0) {
    vec2 talGq = normalize(d.xz + vec2(1e-5, 0.0));
    float talGlut = pow(max(dot(talGq, uTalGlut.xy), 0.0), 2.5) * (1.0 - smoothstep(-0.02, 0.3, d.y));
    col += uTalGlutFarbe * talGlut * uTalNacht;
    vec3 talSp = d * 110.0;
    float talPw = max(length(fwidth(talSp)), 1e-4);
    vec3 talZc = floor(talSp);
    vec4 talZr = talHash(talZc);
    if (talZr.w < 0.03 * uTalSterne.y) {
      vec3 talSc = normalize(talZc + 0.25 + 0.5 * talZr.xyz) * 110.0;
      float talSr = mix(0.3, 0.85, talZr.x * talZr.x * talZr.x) * talPw;
      float talS = smoothstep(talSr + talPw, max(talSr - 0.5 * talPw, 0.0), length(talSp - talSc)) * smoothstep(0.03, 0.2, d.y);
      float talHell = mix(0.25, 1.7, talZr.y * talZr.y * talZr.y) * (0.85 + 0.15 * sin(uTime * (1.3 + 2.5 * talZr.z) + talZr.x * 40.0));
      col += vec3(1.0, 0.94, 0.82) * talS * talHell * uTalSterne.x * uTalNacht;
      // die hellsten mit weichem Schein (gemalter Stern statt Bildpunkt)
      float talHof = step(0.86, talZr.y) * exp(-pow(length(talSp - talSc) / (2.6 * talPw), 2.0));
      col += vec3(0.5, 0.55, 0.75) * talHof * 0.35 * uTalSterne.x * uTalNacht;
      talStern = max(talS, talHof * 0.5);
    }
    float talMa = acos(clamp(dot(d, uTalMond.xyz), -1.0, 1.0));
    float talMpw = max(fwidth(talMa), 1e-5);
    float talScheibe = smoothstep(uTalMond.w + talMpw, uTalMond.w - talMpw, talMa);
    col += vec3(0.07, 0.08, 0.13) * exp(-talMa * talMa / 0.01) * uTalNacht;
    vec2 talMf = vec2(talHash(floor(d * 900.0)).x, 0.0);
    col = mix(col, vec3(1.3, 1.2, 0.95) * (0.93 + 0.07 * talMf.x), talScheibe * uTalNacht);
    talStern = max(talStern, talScheibe);
  }`;
const SKY_HASH = /* glsl */ `uniform vec2 uBackdropEl;
uniform float uTalNacht, uTalWolke; uniform vec4 uTalMond, uTalGlut; uniform vec3 uTalGlutFarbe; uniform vec2 uTalSterne;
vec4 talHash(vec3 p) { vec4 p4 = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); p4 += dot(p4, p4.wzxy + 33.33); return fract((p4.xxyz + p4.yzzw) * p4.zywx); }`;
/** Patcht den Himmels-Shader (vor dem Übersetzen). Sterne und Mond: Alpha 0,45 (nicht übermalt: der Pinsel des Endbilds
 * würde einzelne helle Punkte sonst wegglätten; über 0,23: keine Tusche-Linie). */
export function himmelPatch(material) {
  let s = material.fragmentShader;
  if (!s || s.includes('TAL W4')) return false;
  if (!s.includes(SKY_DEKL) || !s.includes(SKY_SONNE)) { console.warn('TAL W4: Himmel-Patch nicht gefunden'); return false; }
  s = s.replace(SKY_DEKL, SKY_HASH).replace(SKY_SONNE, SKY_NEU);
  s = s.replace(/outC = vec4\(col, (1\.0 - 0\.\d+ \* done)\);/, 'outC = vec4(col, mix($1, 0.45, step(0.2, talStern) * (1.0 - c.a) * (1.0 - done))); // TAL W4');
  material.fragmentShader = s;
  s = s.replace('vec4 c = texture(tClouds, d);', 'vec4 c = texture(tClouds, d) * uTalWolke; // TAL W4: Nacht etwas durchsichtiger');
  material.fragmentShader = s;
  Object.assign(material.uniforms, { uTalWolke: U4.uTalWolke, uTalNacht: U4.uTalNacht, uTalMond: U4.uTalMond, uTalGlut: U4.uTalGlut, uTalGlutFarbe: U4.uTalGlutFarbe, uTalSterne: U4.uTalSterne });
  material.needsUpdate = true;
  return true;
}

// ---- (4) Kirschblütenhain: Kronen der Tal-Bäume im Umkreis des Spiel-Ursprungs rosa (Patch des Laub-Shaders, einmal beim
// Bau; ohne uTalRosa.w > 0 unverändert). Nach dem Farbverlauf des Laubs, vor dem Licht: der Maler beleuchtet die Blüten
// wie das Laub (goldene Stunde: warm), Ton je Laubbüschel wie bisher.
const LAUB_ALT = 'col = mix(col, vec3(0.3, 0.56, 0.15), smoothstep(0.84, 0.92, tone));';
const KERN_ALT = 'col = mix(col, vec3(0.09, 0.33, 0.11), smoothstep(0.58, 0.7, tone));';
export function baumPatch(root) {
  let n = 0;
  root.traverse((o) => {
    const m = o.material;
    if (m && !Array.isArray(m) && m.fragmentShader && m.fragmentShader.includes(KERN_ALT) && !m.fragmentShader.includes('TAL W4')) {
      m.fragmentShader = m.fragmentShader.replace('layout(location = 0) out vec4 outC;', 'layout(location = 0) out vec4 outC;\nuniform vec4 uTalRosa;').replace(KERN_ALT, `${KERN_ALT}
  float talR = uTalRosa.w * (1.0 - smoothstep(uTalRosa.z * 0.8, uTalRosa.z, distance(vWorld.xz, uTalRosa.xy))); // TAL W4: Kern rosa
  if (talR > 0.0) col = mix(col, mix(vec3(0.24, 0.1, 0.15), vec3(0.52, 0.28, 0.35), smoothstep(0.35, 0.7, tone)), talR);`);
      m.uniforms.uTalRosa = U4.uTalRosa; m.needsUpdate = true; n++;
      return;
    }
    if (!m || Array.isArray(m) || !m.fragmentShader || !m.fragmentShader.includes(LAUB_ALT) || m.fragmentShader.includes('TAL W4')) return;
    m.fragmentShader = m.fragmentShader.replace('layout(location = 0) out vec4 outC;', 'layout(location = 0) out vec4 outC;\nuniform vec4 uTalRosa;').replace(LAUB_ALT, `${LAUB_ALT}
  // TAL W4: Kirschblüten-Hain
  float talR = uTalRosa.w * (1.0 - smoothstep(uTalRosa.z * 0.8, uTalRosa.z, distance(vWorld.xz, uTalRosa.xy)));
  if (talR > 0.0) {
    // (r3: kräftiger Verlauf + grüner Kern innen lasen sich als „Konfetti“: weicher Verlauf, Kern mit eingefärbt)
    vec3 talRosa = mix(vec3(0.3, 0.13, 0.18), vec3(0.5, 0.24, 0.31), smoothstep(0.3, 0.5, tone));
    talRosa = mix(talRosa, vec3(0.72, 0.45, 0.53), smoothstep(0.55, 0.75, tone));
    talRosa = mix(talRosa, vec3(0.85, 0.64, 0.7), smoothstep(0.84, 0.95, tone));
    col = mix(col, talRosa, talR);
  }`);
    m.uniforms.uTalRosa = U4.uTalRosa;
    m.needsUpdate = true;
    n++;
  });
  return n;
}

// ---- Licht je Stimmung (nach sky.setHour; gibt die Lichtrichtung für die Baumschatten zurück oder null) -------------
const _v = new THREE.Vector3(), _g = new THREE.Vector2(), _c = new THREE.Color();
const rgb = (c, r, g, b) => c.setRGB(r, g, b);
const NACHT_C = { sun: new THREE.Color(), sky: new THREE.Color(), bounce: new THREE.Color(), fog: new THREE.Color(), fogSun: new THREE.Color(), lit: new THREE.Color(), mid: new THREE.Color(), shade: new THREE.Color(), under: new THREE.Color() };
/** Endbild: Farbabgleich (tal/src/pv/frame.js uTalGrade/uTalTint/uTalLift; Standard = unverändert) */
export const GRADE_AUS = { sat: 1, tint: [1, 1, 1], lift: [0, 0, 0] };
export function stimmung(K, a) {
  const { sky, field } = K;
  U4.uTalNacht.value = 0; U4.uTalWolke.value = 1;
  if (K.frame) K.frame.grade = GRADE_AUS;
  U4.uTalRosa.value.set(ORT.x, ORT.z, W4.rosaR, a === 'kirsch' ? W4.rosa : 0);
  if (a === 'morgen' && sky && field) return morgenStimmung(K);
  if (a !== 'nacht' || !sky || !field) return null;
  // Richtung des Sonnenuntergangs (waagrecht) aus dem Spender-Stand kurz vor Sonnenuntergang
  _g.set(sky.sunDir.x, sky.sunDir.z).normalize();
  U4.uTalGlut.value.set(_g.x, _g.y, 0, 0);
  rgb(U4.uTalGlutFarbe.value, 0.32, 0.12, 0.045).multiplyScalar(W4.glut);
  // gemalter Mond: gegenüber dem Abendrot (gedreht um mondAz), tief über den Bergen
  const az = THREE.MathUtils.degToRad(W4.mondAz), el = THREE.MathUtils.degToRad(W4.mondEl);
  let mx = _g.x * Math.cos(az) - _g.y * Math.sin(az), mz = _g.x * Math.sin(az) + _g.y * Math.cos(az);
  if (W4.mondX || W4.mondZ) { const L = Math.hypot(W4.mondX, W4.mondZ); mx = W4.mondX / L; mz = W4.mondZ / L; }
  U4.uTalMond.value.set(mx * Math.cos(el), Math.sin(el), mz * Math.cos(el), THREE.MathUtils.degToRad(W4.mondR));
  U4.uTalSterne.value.set(W4.sterne, W4.sternDichte);
  // Licht des Monds für Wiese, Bäume, Berge: aus seiner Richtung, aber höher (sonst nur Halmspitzen und lange Schatten)
  const le = THREE.MathUtils.degToRad(W4.nachtLichtEl);
  sky.sunDir.set(mx * Math.cos(le), Math.sin(le), mz * Math.cos(le)).normalize();
  const m = W4.nachtMond, h = W4.nachtHimmel;
  field.setLight({
    sunDir: sky.sunDir,
    sunColor: rgb(NACHT_C.sun, 0.26 * m, 0.33 * m, 0.6 * m),
    skyColor: rgb(NACHT_C.sky, 0.05 * h, 0.065 * h, 0.15 * h),
    bounceColor: rgb(NACHT_C.bounce, 0.008, 0.01, 0.016),
    fogColor: rgb(NACHT_C.fog, 0.05, 0.055, 0.12),
    fogSunColor: rgb(NACHT_C.fogSun, 0.1, 0.1, 0.18),
    fogDensity: 0.00017 * W4.dunst,
    cloudShade: W4.wolkenSchatten,
  });
  const u = sky.uniforms;
  u.uZenith.value.setRGB(0.006, 0.011, 0.05);
  u.uMid.value.setRGB(0.025, 0.032, 0.105);
  u.uHorizon.value.setRGB(0.1, 0.085, 0.2);
  u.uGlow.value.setRGB(0.015, 0.018, 0.035);
  u.uBankLit.value.setRGB(0.075, 0.08, 0.15); // (r2: helle Ränder der Wolkenbank am Horizont)
  u.uBankShade.value.setRGB(0.04, 0.045, 0.095);
  // (r1: dunkle Wolken mit hellen Rändern zeigten die Treppen der 512er-Würfelkarte → Farben nah am Himmel, wenig Kontrast)
  sky.clouds.setLight({ sunDir: sky.sunDir, lit: rgb(NACHT_C.lit, 0.085, 0.09, 0.17), mid: rgb(NACHT_C.mid, 0.05, 0.055, 0.12), shade: rgb(NACHT_C.shade, 0.032, 0.037, 0.085), under: rgb(NACHT_C.under, 0.026, 0.03, 0.07), haze: NACHT_C.fog });
  U4.uTalWolke.value = W4.wolkeNacht;
  sky.exposure = W4.belicht;
  U4.uTalNacht.value = 1;
  const b = W4.blau, l = W4.heben;
  if (K.frame) K.frame.grade = { sat: W4.saett, kon: W4.kontrast, tint: [1 - 0.13 * b, 1 - 0.03 * b, 1 + 0.23 * b], lift: [0.004 * l, 0.006 * l, 0.014 * l] };
  return sky.sunDir;
}

// ---- (5) Morgen: Sonne der gewählten Spender-Stunde (tief, warm), Richtung an der Talachse gespiegelt (Morgen- statt
// Abendseite), frischere Farben (kühleres Himmelslicht, heller blauer Dunst), mehr Dunst im Tal. Wolken einmal neu gemalt.
const MORGEN_C = { sun: new THREE.Color(), sky: new THREE.Color(), fog: new THREE.Color(), fogSun: new THREE.Color(), lit: new THREE.Color(), mid: new THREE.Color(), shade: new THREE.Color(), under: new THREE.Color() };
function morgenStimmung(K) {
  const { sky, field } = K;
  // Standard: an der Talachse gespiegelt (Morgen- statt Abendseite). (r9: um 180° gedreht stand die Sonne hinter den
  //  Startblicken – Vordergrund dunkler, L 162 → 137, und trotzdem „Vormittag bis Mittag“ → verworfen; morgenDreh ≠ 0 dreht)
  const d = sky.sunDir;
  if (W4.morgenDreh) { const dw = THREE.MathUtils.degToRad(W4.morgenDreh), cw = Math.cos(dw), sw = Math.sin(dw); d.set(d.x * cw - d.z * sw, d.y, d.x * sw + d.z * cw).normalize(); }
  else { const L = Math.hypot(HERO[0], HERO[1]) || 1, hx = HERO[0] / L, hz = HERO[1] / L, dot = d.x * hx + d.z * hz; d.set(2 * dot * hx - d.x, d.y, 2 * dot * hz - d.z).normalize(); }
  const u = field.uniforms;
  field.setLight({
    sunDir: d,
    sunColor: MORGEN_C.sun.copy(u.uSunColor.value).lerp(_c.setRGB(2.8, 2.3, 1.7), 0.5),
    skyColor: MORGEN_C.sky.copy(u.uSkyColor.value).lerp(_c.setRGB(0.3, 0.46, 0.8), 0.6),
    fogColor: MORGEN_C.fog.copy(u.uFogColor.value).lerp(_c.setRGB(0.56, 0.7, 0.86), 0.6),
    fogSunColor: MORGEN_C.fogSun.copy(u.uFogSunColor.value).lerp(_c.setRGB(1.15, 1.0, 0.8), 0.5),
    fogDensity: u.uFogDensity.value * W4.morgenDunst,
  });
  sky.clouds.setLight({ sunDir: d, lit: MORGEN_C.lit.setRGB(1.4, 1.22, 1.0), mid: MORGEN_C.mid.setRGB(0.7, 0.72, 0.8), shade: MORGEN_C.shade.setRGB(0.38, 0.47, 0.66), under: MORGEN_C.under.setRGB(0.3, 0.4, 0.6), haze: MORGEN_C.fog });
  // (r6: weiter als „Mittag … kräftiges Blau des Himmels“ gelesen; lange Schatten gibt es im Tal nicht → Morgenhimmel:
  //  Zenit blasser, Horizont pfirsichfarben, Sonnenschein golden; Endbild etwas weicher und dunstiger. Relativ zu den Farben
  //  der Stunde, stimmung() läuft genau einmal nach jedem sky.setHour)
  const s = sky.uniforms, k = W4.morgenHimmel;
  s.uZenith.value.lerp(s.uHorizon.value, 0.22 * k);
  s.uMid.value.lerp(s.uHorizon.value, 0.18 * k);
  s.uHorizon.value.multiply(_c.setRGB(1 + 0.16 * k, 1 + 0.03 * k, 1 - 0.12 * k));
  s.uGlow.value.multiply(_c.setRGB(1 + 0.45 * k, 1 + 0.18 * k, 1 - 0.1 * k));
  if (K.frame) K.frame.grade = { sat: 1 - 0.08 * k, kon: 1, tint: [1 + 0.025 * k, 1, 1 - 0.04 * k], lift: [0.002 * k, 0.003 * k, 0.005 * k] };
  sky.exposure = 1;
  return d;
}

/** Blumen, Blütenteppiche und Bank: eigenes (in der Nacht gedämpftes) Licht statt des Figurenlichts. Die Toon-Materialien
 * teilen die Licht-Uniforms des Spiels (G) per Referenz; hier bekommen sie eigene, die figurLicht nachführt. */
export const U4B = { uSunCol: { value: new THREE.Color() }, uSkyAmb: { value: new THREE.Color() }, uGndAmb: { value: new THREE.Color() }, uRim: { value: new THREE.Color() } };
export function blumenLicht(root) {
  if (!root) return;
  root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m && m.uniforms && m.uniforms.uSunCol && m.uniforms.uSkyAmb) Object.assign(m.uniforms, U4B); });
}
export function blumenLichtSetzen(G) {
  const f = W4.an && U4.uTalNacht.value > 0 ? W4.blumeNacht : 1;
  for (const k in U4B) U4B[k].value.copy(G[k].value).multiplyScalar(f);
}

/** Figurenlicht in der Nacht etwas gedämpft (Figur bleibt gut erkennbar, leuchtet aber nicht wie am Tag) */
export function figurNacht(G) {
  if (U4.uTalNacht.value <= 0) return;
  const f = W4.figur;
  G.uSunCol.value.multiplyScalar(f); G.uSkyAmb.value.multiplyScalar(f); G.uGndAmb.value.multiplyScalar(f); G.uRim.value.multiplyScalar(f);
}

// ---- Spiel-Objekte je Welt (world_tal.build) ---------------------------------------------------------------------
const gluehMats = new Set();
/** Glühwürmchen (js/world/particles.js Ambient, Art „fireflies“): größer, warm, heller Kern; Farbe additiv, der Kern
 * schreibt über MIN die Malmaske 0,45 (nicht übermalt, keine Tusche-Linie), der Rest lässt die Maske unverändert. */
export function gluehPatch(ambient) {
  const m = ambient && ambient.mat;
  if (!m || !m.uniforms || !m.uniforms.uMode || !(m.uniforms.uMode.value === 1 || m.uniforms.uMode.value === 2) || m.userData.talW4) return false;
  const PS = 'gl_PointSize = size * uPx * projectionMatrix[1][1] * 0.5 / max(-mv.z, 0.1);';
  const FC = 'gl_FragColor = vec4(c, a * vA);';
  if (!m.vertexShader.includes(PS) || !m.fragmentShader.includes(FC)) { console.warn('TAL W4: Glühwürmchen-Patch nicht gefunden'); return false; }
  m.userData.talW4 = true;
  // (Diagnose r4, Signalfarbe magenta: 0 Bildpunkte – die Partikel rechnen ihre Lage in Weltkoordinaten ohne modelMatrix;
  //  im Tal hängt die Spiel-Szene am Ort O, also lagen sie Hunderte Meter neben dem Bild → mit uTalAmb = 1 um O verschoben)
  const WP = 'vec4 wp = bendW(vec4(p, 1.0));';
  const PY = 'p.y = uCenter.y - 3.0 + mod(base.y + drift.y, 9.0);';
  if (!m.vertexShader.includes(WP)) { console.warn('TAL W4: Partikel-Lage nicht gefunden'); return false; }
  // (r5: Glühwürmchen „bis hoch in den Himmel, vermischen sich mit den Sternen“ → im Tal ein flacheres Band über dem Gras)
  m.vertexShader = 'uniform float uTalGlueh, uTalGluehK, uTalBlattK, uTalAmb;\n' + m.vertexShader.replace(PY, 'p.y = uCenter.y - mix(3.0, 2.8, uTalGlueh) + mod(base.y + drift.y, mix(9.0, 4.2, uTalGlueh)); // TAL W4').replace(WP, 'vec4 wp = bendW(mix(vec4(p, 1.0), modelMatrix * vec4(p, 1.0), uTalAmb)); // TAL W4').replace(PS, PS + '\n  gl_PointSize *= uMode > 1.5 ? uTalBlattK : mix(1.0, uTalGluehK, uTalGlueh); // TAL W4');
  m.fragmentShader = 'uniform float uTalGlueh; uniform vec3 uTalGluehA, uTalGluehB;\n' + m.fragmentShader.replace(FC, `${FC}
  if (uTalGlueh > 0.5 && uMode > 0.5 && uMode < 1.5) { // TAL W4: warmer Leuchtpunkt
    // (r2: im Bild nicht zu finden – Blinken des Spiels meist bei 0,1, der Pinsel des Endbilds glättete die kleinen Höfe weg:
    //  Grundhelligkeit höher, großer Kern mit Malmaske 0,45, Hof weich und warm)
    float tg = length(gl_PointCoord - 0.5) * 2.0;
    float talA = clamp(vA * 2.5, 0.0, 1.0);
    float kern = smoothstep(0.55, 0.0, tg), hof = pow(max(1.0 - tg, 0.0), 1.8);
    gl_FragColor = vec4(mix(uTalGluehA, uTalGluehB, vK) * (hof * 0.9 + kern * 1.5) * talA, mix(1.0, 0.45, step(0.15, kern * talA)));
  }`);
  Object.assign(m.uniforms, { uTalAmb: U4.uTalAmb, uTalBlattK: U4.uTalBlattK, uTalGlueh: U4.uTalGlueh, uTalGluehK: U4.uTalGluehK, uTalGluehA: U4.uTalGluehA, uTalGluehB: U4.uTalGluehB });
  m.needsUpdate = true;
  gluehMats.add(m);
  ambient.__talZahl0 = ambient.geo.drawRange.count;
  gluehAnwenden(ambient);
  return true;
}
let gluehAmbient = null;
function gluehAnwenden(ambient) {
  gluehAmbient = ambient || gluehAmbient;
  const blatt = gluehAmbient && gluehAmbient.mat && gluehAmbient.mat.uniforms.uMode.value === 2;
  const blattAn = W4.an && blatt && U4.uTalRosa.value.w > 0;
  U4.uTalBlattK.value = blattAn ? W4.blattK : 1;
  U4.uTalAmb.value = W4.an ? 1 : 0;
  const an = W4.an && U4.uTalNacht.value > 0 && !blatt;
  U4.uTalGlueh.value = an ? 1 : 0;
  U4.uTalGluehK.value = W4.glueh;
  // (r5: gleiche Farbe wie die Ziele → Glühwürmchen orange-gold, Ziele behalten ihr Gelbgrün)
  U4.uTalGluehA.value.setRGB(1.0 * W4.gluehHell, 0.5 * W4.gluehHell, 0.12 * W4.gluehHell);
  U4.uTalGluehB.value.setRGB(1.0 * W4.gluehHell, 0.72 * W4.gluehHell, 0.28 * W4.gluehHell);
  for (const m of gluehMats) {
    if (m.uniforms.uMode.value === 2) continue;
    if (an) {
      m.blending = THREE.CustomBlending;
      m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor;
      m.blendEquationAlpha = THREE.MinEquation; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor;
    } else m.blending = THREE.AdditiveBlending;
  }
  const A = gluehAmbient;
  if (A && A.geo && A.__talZahl0 != null) A.geo.setDrawRange(0, Math.min(A.max || 700, Math.round(A.__talZahl0 * (an ? W4.gluehZahl : blattAn ? W4.blattZahl : 1))));
  if (A && A.mat && A.mat.uniforms.uBox && !blatt) { if (!A.__talBox0) A.__talBox0 = A.mat.uniforms.uBox.value.clone(); const k = an ? W4.gluehFeld / A.__talBox0.x : 1; A.mat.uniforms.uBox.value.set(A.__talBox0.x * k, A.__talBox0.y, A.__talBox0.z * k); }
}

/** Lichthof der Ziele (Glühwürmchen) in der Nacht warm golden; je Bild aus world.update, billig (nur neue Pools) */
const zielPools = new Set(), zielGesehen = new WeakSet(), _warm = new THREE.Color(1.1, 0.62, 0.5), _k = new THREE.Color();
export function zielFarben(app) {
  const g = app && app.game;
  if (g && g.tasks) for (const t of g.tasks) for (const k in t) {
    const v = t[k];
    if (!v || typeof v !== 'object' || !v.glow || !v.glow.material || zielGesehen.has(v)) continue;
    zielGesehen.add(v);
    const u = v.glow.material.uniforms;
    if (u && u.uColor) { u.uColor.userData0 = u.uColor.value.clone(); zielPools.add(u.uColor); }
  }
  const warm = W4.an && W4.zielWarm > 0 && U4.uTalNacht.value > 0;
  // (Farbe des Lichthofs = uColor × Instanzfarbe: als Faktor, damit auch gelbgrüne Instanzfarben golden werden)
  for (const c of zielPools) c.value.copy(c.userData0).multiply(_k.setRGB(1, 1, 1).lerp(_warm, warm ? Math.min(1, W4.zielWarm) : 0));
}

/** Laterne an der Bank (nature.js buildBench, lantern): Lichthof ohne Wirkung auf die Malmaske, stärker in der Nacht;
 * warmer Lichtkreis im Gras über die Lampe des Spenders (field.setLamp → lampAt in Gras, Blumen, Schnittgut). */
let laterne = null;
export function laternePatch(benchGroup) {
  laterne = null;
  if (!benchGroup) return;
  const gl = benchGroup.children.find((o) => o.isInstancedMesh);
  if (!gl || !gl.material || !gl.material.uniforms) return;
  const mm = new THREE.Matrix4(); gl.getMatrixAt(0, mm);
  const p = new THREE.Vector3().setFromMatrixPosition(mm);
  const m = gl.material;
  laterne = { p, m, k0: m.uniforms.uIntensity ? m.uniforms.uIntensity.value : 1 };
}
export function laterneAnwenden(K) {
  const an = W4.an && U4.uTalNacht.value > 0 && laterne;
  if (laterne && laterne.m) {
    const m = laterne.m;
    if (m.uniforms.uIntensity) m.uniforms.uIntensity.value = laterne.k0 * (an ? W4.lampeHof : 1);
    if (m.blending === THREE.CustomBlending) { m.blendSrcAlpha = an ? THREE.ZeroFactor : THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; }
  }
  if (!K.field) return;
  if (an) K.field.setLamp(laterne.p.x + ORT.x, laterne.p.y + ORT.y, laterne.p.z + ORT.z, W4.lampe);
  else K.field.setLamp(0, -9999, 0, 0);
}

// ---- (2) Seerosenteich: Blätter mitgemalt (Alpha 1: der Pinsel des Tals malt sie mit dem Wasser), Blüten ohne
// Tusche-Linie (Alpha 0,45: nicht übermalt, kein dunkler Rand – bei 390 Zeilen wurden sie sonst zu dunklen Punkten) und
// größer (nur die Darstellung: Lage und Größe der Blätter als Landeplätze bleiben, wie das Spiel sie gestreut hat)
const _m4 = new THREE.Matrix4(), _s4 = new THREE.Matrix4();
export function teichPatch(pond) {
  if (!W4.an || !pond || !pond.children || pond.children.length < 3) return false;
  const [, padsM, lotusM] = pond.children;
  for (const m of [].concat(padsM.material)) if (m) m.userData.talAlpha = '1.0';
  for (const m of [].concat(lotusM.material)) if (m) m.userData.talAlpha = '0.45';
  const k = W4.lotusK;
  _s4.makeScale(k, k, k);
  for (let i = 0; i < lotusM.count; i++) { lotusM.getMatrixAt(i, _m4); _m4.multiply(_s4); lotusM.setMatrixAt(i, _m4); }
  lotusM.instanceMatrix.needsUpdate = true;
  const upd = pond.userData.update;
  // (die Spiel-Animation setzt jede dritte Blüte je Bild neu: danach dieselbe Vergrößerung, 5 Matrizen je Bild)
  pond.userData.update = (dt, t) => {
    upd(dt, t);
    for (let i = 0; i < lotusM.count; i += 3) { lotusM.getMatrixAt(i, _m4); _m4.multiply(_s4); lotusM.setMatrixAt(i, _m4); }
  };
  return true;
}

// ---- (3) Sonnenblumenfeld: dichtes Feld kleiner Sonnenblumen in Reihen als reine Kulisse (ein InstancedMesh, ≈ 34
// Dreiecke je Blume, mitgemalt), zwischen den großen Sonnenblumen des Spiels (Landeplätze, unverändert). Eigene
// Zufallsfolge: die des Spiels (Bank, Tiere) bleibt unberührt. Keine Kollision (wie Gras).
let feld = null;
export function feldBauen(geo, rngFn, toonMat, sunDir, { R = 64, rMin = 16, frei, boden }) {
  feld = null;
  const { Build, P, petalGeo } = geo;
  const b = new Build();
  b.add(P.box(0.05, 1.0, 0.05), 0x4f8f33, { p: [0, 0.5, 0] });
  b.add(petalGeo(0.36, 0.2, 0.05, 2), 0x5c9e3c, { p: [0, 0.5, 0], r: [0, 0.6, 0.6], order: 'YXZ' });
  const kopf = new THREE.CircleGeometry(0.3, 9); kopf.translate(0, 0, 0.02);
  const herz = new THREE.CircleGeometry(0.13, 7); herz.translate(0, 0, 0.045);
  const rueck = new THREE.CircleGeometry(0.22, 7); rueck.rotateY(Math.PI);
  // (r3: Köpfe zur Sonne gedreht, von hinten „dunkle Scheiben, wie verwelkt“ → schräg zum Himmel: aus der Flugsicht von allen
  //  Seiten gelb; Rückseite hellgrün)
  const neig = { p: [0, 1.02, 0.04], r: [-0.95, 0, 0] };
  b.add(kopf, 0xffbf1c, neig); b.add(herz, 0x6a3a14, neig); b.add(rueck, 0x8fbf55, neig);
  const g = b.build();
  const sy = Math.atan2(sunDir.x, sunDir.z);
  const pts = [];
  const dx = 1.75 * W4.feldAbstand, dz = 2.05 * W4.feldAbstand, rot = 0.5;
  const ca = Math.cos(rot), sa = Math.sin(rot);
  for (let i = -R; i <= R; i += dz) for (let j = -R; j <= R; j += dx) {
    const u = j + (rngFn() - 0.5) * 0.6, v = i + (rngFn() - 0.5) * 0.5;
    const x = u * ca - v * sa, z = u * sa + v * ca, r = Math.hypot(x, z);
    const zufall = rngFn();
    if (r < rMin || r > R) continue;
    // Lücken und weicher Rand (kein Kreis mit harter Kante)
    const welle = 0.5 + 0.25 * Math.sin(x * 0.07 + 1.3) + 0.25 * Math.sin(z * 0.09 - 0.4);
    if (zufall > welle * 1.6 + 0.25 || r > R - 10 * zufall) continue;
    if (frei && !frei(x, z)) continue;
    const s = 1.05 + rngFn() * 0.5;
    pts.push({ x, y: boden(x, z), z, s, rot: sy + (rngFn() - 0.5) * 0.8 });
  }
  const im = new THREE.InstancedMesh(g, toonMat({ vc: true, rim: 0.6, soft: 0.2, sway: 0.03, side: THREE.DoubleSide }), Math.max(1, pts.length));
  im.count = pts.length;
  const o = new THREE.Object3D();
  pts.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.rot, 0); o.scale.setScalar(p.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.userData.talW4Feld = pts.length;
  im.name = 'w4feld';
  feld = im;
  return im;
}

/** nach jedem Weltwechsel und Umschalten: alles, was an der Stimmung hängt */
export function objekteAnwenden(K) {
  if (feld) feld.visible = W4.an; // (3) Kulissen-Feld: zur Laufzeit schaltbar (A/B im selben Bild)
  gluehAnwenden(null);
  laterneAnwenden(K);
}
