// Schmetterlingswiese im Tal – Probe (Branch tal). Welt und Zeichner aus Painted Valley (tal/ref/painted-valley/, MIT,
// Copyright (c) 2026 Patch; Kunst CC0), die Spielfigur mit der echten Flugsteuerung und Kamera der Wiese (js/,
// unverändert), Bärenbaby und Capybara der Wiese, dazu fünf Insekten aus Insect World (tal/src/insektenwelt/, MIT).
// Aufbau wie tal/ref/painted-valley/src/valley/main.js, ohne den Wanderer, Rapier und den Ton des Spenders.
//
// URL: ?q=hoch|mittel|niedrig|handy (Qualitätsstufe), einzelne Hebel überschreibbar (samples, paint, dichte, ringe,
// skala, dpr, bloom, wolken, wolkenLive, berge, karten, flaum, blumen, pvblumen, tusche), stunde=12.5…20.4,
// foto=a|b|c|d|e (feste Ansicht, eingefroren), figlicht=heute|tal, tinte=0|1 (Tusche-Linie um die Figuren),
// punkte=alt (Himmels-Alpha wie im Original: dunkle Punkte an Waldkanten), ort=start|teich.
import * as THREE from 'three';
import { bakeGround, createField, createFrame, loadGroundTextures } from '../ref/painted-valley/src/lib/index.js';
import { RINGS } from '../ref/painted-valley/src/lib/blades.js';
import { createFluff, createStones } from '../ref/painted-valley/src/valley/dressing.js';
import { createFarWoods } from '../ref/painted-valley/src/valley/farwoods.js';
import { createFloor, FLOOR, paintFloor } from '../ref/painted-valley/src/valley/floor.js';
import { createHorizon } from '../ref/painted-valley/src/valley/horizon.js';
import { createSky, createSkyParts, SUNSET } from '../ref/painted-valley/src/valley/sky.js';
import { createStrokes } from '../ref/painted-valley/src/valley/strokes.js';
import { createTrees } from '../ref/painted-valley/src/valley/trees.js';
import { createTarn } from '../ref/painted-valley/src/valley/water.js';
import { fromValley, heightAt, HERO, paint, START, TARN, TREE, VILLAGE } from '../ref/painted-valley/src/valley/world.js';
// das Spiel, unverändert (terrain.js wird per Import-Map durch tal/src/spiel/terrain_tal.js ersetzt)
import { G } from '../../js/engine/gfx.js';
import { Player } from '../../js/actors/player.js';
import { Animals } from '../../js/actors/npcs.js';
import { fullLook } from '../../js/actors/characters.js';
import { Input } from '../../js/input.js';
import { WORLDS } from '../../js/game/worlds.js';
import { STUNTS } from '../../js/game/stunts.js';
import { buildFlowers } from '../../js/world/nature.js';
import { setzeOrt, ORT, height } from '../../js/world/terrain.js';
import { baueInsekten, umgebung } from './insekten.js';

const T0 = performance.now();
const Q = new URLSearchParams(location.search);
const timings = {};
let lap = T0;
const mark = (name) => { const n = performance.now(); timings[name] = Math.round(n - lap); lap = n; };
const $ = (id) => document.getElementById(id);
const stage = async (label) => { const el = $('laden'); if (el) el.textContent = label; await new Promise((r) => setTimeout(r)); };
window.__errors = window.__errors || [];

// ---- Qualitätsstufen -----------------------------------------------------------------------------------------
// hoch/mittel/niedrig = die drei Stufen des Spenders (main.js), niedrig auf rog noch nicht fotografiert (Leerbild der Spender-Stufe low ungeklärt); handy = neu
export const STUFEN = {
  hoch: { samples: 4, paint: 3, dichte: 1, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 2048, schritte: 240, wolkenLive: 1, berge: 12288, boden: 1536, karten: 1, flaum: 320, pvblumen: 1, blumen: 1100, tusche: 1 },
  mittel: { samples: 4, paint: 2, dichte: 0.7, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 1024, schritte: 240, wolkenLive: 1, berge: 4096, boden: 1536, karten: 0.8, flaum: 200, pvblumen: 1, blumen: 1100, tusche: 1 },
  niedrig: { samples: 0, paint: 0, dichte: 0.45, ringe: 'voll', skala: 1, dpr: 1.5, bloom: 0.1, wolken: 512, schritte: 150, wolkenLive: 0, berge: 4096, boden: 1024, karten: 0.6, flaum: 0, pvblumen: 1, blumen: 1100, tusche: 1 },
  handy: { samples: 0, paint: 1, dichte: 0.4, ringe: 'handy', skala: 1, dpr: 1, bloom: 0, wolken: 512, schritte: 150, wolkenLive: 0, berge: 4096, boden: 1024, karten: 0.5, flaum: 0, pvblumen: 0, blumen: 700, tusche: 1 },
};
const stufe = STUFEN[Q.get('q')] ? Q.get('q') : 'hoch';
const S = { ...STUFEN[stufe] };
for (const k of Object.keys(S)) if (Q.has(k)) S[k] = typeof S[k] === 'number' ? Number(Q.get(k)) : Q.get(k);
// Grasringe: 'handy' = weniger Kacheln je Ring und kürzere Reichweite des fernen Rings (die Ringe sind ein exportiertes
// Objekt des Spenders und werden vor createField angepasst, die Datei bleibt unverändert)
const RINGE = {
  voll: null,
  handy: { near: { tiles: 4 }, mid: { tiles: 6 }, wide: { tiles: 6 }, far: { tiles: 4, fade: [34, 48, 62, 80] } },
  knapp: { near: { tiles: 4 }, mid: { tiles: 6 }, wide: { tiles: 4, fade: [13, 21.6, 26, 32] }, far: { tiles: 0 } },
};
const ringe = RINGE[S.ringe];
if (ringe) for (const r of RINGS) Object.assign(r, ringe[r.name] || {});
const aktiveRinge = RINGS.filter((r) => r.tiles > 0);
let hour0 = Q.has('stunde') ? Number(Q.get('stunde')) : 15.5;
const foto = Q.get('foto');

// ---- Renderer -----------------------------------------------------------------------------------------------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('bild') });
renderer.info.autoReset = false; // Zählung über alle Durchgänge eines Bildes (tick setzt zurück)
// Draw-Calls und Dreiecke je Bild über alle Durchgänge: der Spender ruft renderer.render je Durchgang auf und setzt
// renderer.info dabei zurück (gemessen: info zeigte 1 Call), deshalb hier an info.update mitzählen
const proBild = { calls: 0, tris: 0 };
{
  const inf = renderer.info, upd = inf.update.bind(inf);
  inf.update = (count, mode, instances) => { const t = inf.render.triangles; upd(count, mode, instances); proBild.calls++; proBild.tris += Math.max(0, inf.render.triangles - t); };
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, S.dpr));
renderer.setSize(window.innerWidth, window.innerHeight);
const scene = new THREE.Scene();
// ?diag=1 (nur Hänger-Diagnose): nach jedem renderer.render gl.finish() und Dauer > 40 ms mit Ziel festhalten
// (szene = Hauptbild in rtScene, wolken = Würfelkarte des Himmels, b×h = Nachbearbeitung, bildschirm = Endbild)
if (Q.has('diag')) {
  const gl = renderer.getContext(), r0 = renderer.render.bind(renderer), passZeit = (window.__passZeit = []);
  renderer.render = (sc, cam) => {
    const a = performance.now();
    r0(sc, cam); gl.finish();
    const d = performance.now() - a, t = renderer.getRenderTarget();
    if (d > 40 && passZeit.length < 400) passZeit.push([Math.round(a), sc === scene ? 'szene' : t ? (t.isWebGLCubeRenderTarget ? 'wolken' : t.width + 'x' + t.height) : 'bildschirm', Math.round(d)]);
  };
}
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 40000);
const spielCam = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1400);
addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = spielCam.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix(); spielCam.updateProjectionMatrix();
});

// ---- die langsamen Summen im Arbeits-Thread (wie im Spender) ---------------------------------------------------
const EXTENT = 1280;
const GROUND = { extent: EXTENT, extentRes: EXTENT, centre: [0, 0] };
const offThread = (message, here) => new Promise((done) => {
  let worker = null, settled = false;
  const fallback = (e) => {
    if (settled) return; settled = true; worker?.terminate();
    timings.workerFehler = String(e?.message || e || 'kein Worker');
    Promise.resolve(here()).then(done);
  };
  try {
    worker = new Worker(new URL('./pv/bake.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { if (settled) return; settled = true; worker.terminate(); done(e.data); };
    worker.onerror = fallback;
    worker.postMessage(message);
  } catch (e) { fallback(e); }
});
const groundJob = offThread({ job: 'ground', ...GROUND }, () => bakeGround({ heightAt, paint, ...GROUND }));
const floorJob = offThread({ job: 'floor', size: S.boden }, () => ({ pixels: paintFloor(S.boden) }));
await stage('Himmel wird gemalt …');

const groundTextures = loadGroundTextures(renderer, './assets/textures/');
// Himmel: entweder wie im Spender beim Laden gemalt (Wolken: Raymarching in eine Würfelkarte, Berge: Streifen), oder
// ?himmel=<Name> = einmal auf dem rog gebacken (tal/tools/backen.py) und als gzip-Rohdaten mitgeliefert
const himmelName = Q.get('himmel');
const gesehen = new Set(); // Render-Ziele, in die der Spender malt (für das Backen)
const setRT = renderer.setRenderTarget.bind(renderer);
if (Q.has('backen')) renderer.setRenderTarget = (t, ...a) => { if (t) gesehen.add(t); return setRT(t, ...a); };
async function ladeGz(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('fehlt: ' + url);
  const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(ds).arrayBuffer());
}
async function gebackenerHimmel(name) {
  const base = './assets/himmel/' + name + '/';
  const meta = await (await fetch(base + 'meta.json')).json();
  const [W, H] = meta.berge, C = meta.wolken;
  const berge = await Promise.all([0, 1, 2].map(async (i) => {
    const t = new THREE.DataTexture(await ladeGz(base + 'berge' + i + '.bin.gz'), W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
    return t;
  }));
  const faces = await Promise.all([0, 1, 2, 3, 4, 5].map(async (f) => {
    const d = f === 3 ? new Uint8Array(C * C * 4) : await ladeGz(base + 'wolken' + f + '.bin.gz');
    const t = new THREE.DataTexture(d, C, C, THREE.RGBAFormat, THREE.UnsignedByteType);
    return t;
  }));
  const cube = new THREE.CubeTexture(faces);
  cube.format = THREE.RGBAFormat; cube.type = THREE.UnsignedByteType; cube.generateMipmaps = false;
  cube.minFilter = cube.magFilter = THREE.LinearFilter; cube.needsUpdate = true;
  const nichts = () => {};
  return {
    meta,
    clouds: { texture: cube, uniforms: {}, setLight: nichts, drawAll: nichts, update: nichts, compile: async () => {} },
    backdrop: { textures: berge, el: meta.el, paint: nichts, compile: async () => {} },
    drawn: Number.NaN,
    light: nichts,
  };
}
const skyParts = himmelName ? await gebackenerHimmel(himmelName) : createSkyParts(renderer, { cloudSize: S.wolken, cloudSteps: S.schritte, liveClouds: !!S.wolkenLive, backdropWidth: S.berge });
if (himmelName) timings.himmelGeladenMs = Math.round(performance.now() - T0);
function gpuDone() {
  const gl = renderer.getContext();
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((done) => {
    const check = () => { if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(check, 2); gl.deleteSync(sync); done(); };
    check();
  });
}
const skyReady = (async () => {
  if (himmelName) { hour0 = skyParts.meta.stunde; return; }
  const from = performance.now();
  await skyParts.clouds.compile();
  await skyParts.backdrop.compile();
  skyParts.backdrop.paint();
  await gpuDone();
  timings.bergeMs = Math.round(performance.now() - from);
  skyParts.light(hour0);
  await gpuDone();
  timings.himmelMs = Math.round(performance.now() - from);
})();
mark('himmelBegonnen');
await stage('Tal wird angelegt …');
const baked = await groundJob;
timings.bodenWorkerMs = Math.round(baked.ms || 0);
mark('bodenWarten');
const field = createField({ heightAt, paint, ...GROUND, size: 256, baked, textures: await groundTextures, density: S.dichte, height: 0.5, seed: 3, flowers: !!S.pvblumen });
scene.add(field.group);
mark('wiese');
const floor = await floorJob;
field.uniforms.tFloor.value = createFloor(renderer, S.boden, floor.pixels);
field.uniforms.uFloor.value.set(HERO[0], HERO[1], FLOOR.u0, FLOOR.v0);
field.uniforms.uFloorInv.value = 1 / FLOOR.size;
field.uniforms.tStrokes.value = createStrokes(renderer);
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
await stage('Dorf wird gebaut …');
const frame = createFrame(renderer, field, { samples: S.samples, bloom: S.bloom });
frame.paint = S.paint;
frame.scale = S.skala;
frame.ink = !!S.tusche;
const sky = createSky(renderer, field, { parts: skyParts });
const trees = createTrees(field, { cards: S.karten });
const farWoods = createFarWoods(field);
scene.add(sky.mesh, createHorizon(field, EXTENT / 2), trees.group, farWoods.group, createTarn(field, sky));
const stones = createStones(field);
scene.add(stones.group);
if (S.flaum > 0) scene.add(createFluff(field, S.flaum));
mark('bau');

// TAL-Laufzeit-Korrektur der dunklen Punkte an Waldkanten und Laubrändern (siehe TAL_BERICHT.md): das Endbild zieht
// eine Tusche-Linie um alles, was Alpha < 0,23 schreibt (so markiert der Spender seine Figuren). Die gemalte Ferne
// schreibt 0,25, und die weich auslaufenden Ränder der Laubkarten (alphaToCoverage) mischen sich im MSAA-Mittel knapp
// darunter → einzelne dunkle Punkte. Abhilfe: Ferne schreibt 0,5 (bleibt < 0,6 = ungemalt); ohne MSAA schreiben die
// Laubkarten volles Alpha und schneiden bei 0,5 ab.
const punkteAlt = Q.get('punkte') === 'alt';
if (himmelName && !patchShader(sky.mesh.material, 'vec4 c = texture(tClouds, d);', 'vec4 c = texture(tClouds, d); c.rgb *= 2.0; // TAL: gebacken mit halber Helligkeit')) window.__errors.push('Himmels-Patch fehlt');
function patchShader(m, alt, neu) {
  if (!m.fragmentShader.includes(alt)) { console.warn('TAL-Patch nicht gefunden:', alt.slice(0, 40)); return false; }
  m.fragmentShader = m.fragmentShader.replace(alt, neu); m.needsUpdate = true; return true;
}
if (!punkteAlt) {
  patchShader(sky.mesh.material, 'outC = vec4(col, 1.0 - 0.75 * done);', 'outC = vec4(col, 1.0 - 0.5 * done); // TAL');
  if (S.samples === 0) {
    for (const grp of [trees.group, farWoods.group]) grp.traverse((o) => {
      if (o.material?.alphaToCoverage && o.material.fragmentShader?.includes('if (a < 0.04) discard;')) patchShader(o.material, 'if (a < 0.04) discard;', 'if (a < 0.5) discard; a = 1.0; // TAL: ohne MSAA');
    });
  }
}

// Hebel „bodenmalen=0“: die Tupfen-/Büschel-Malerei des fernen Bodens (heroPaint, zwei Zellrauschen je Pixel) weglassen
if (Q.get('bodenmalen') === '0') patchShader(field.ground.mesh.material, 'g = heroPaint(g, vWorld, hq, fwidth(hq), dist);', '/* TAL: heroPaint aus */');
if (Q.get('komp') === '1') frame.alwaysCompose = true; // Zusammensetz-Pass wie im Original (Diagnose)

// ---- das Spiel ------------------------------------------------------------------------------------------------
// Spiel-Ursprung im Tal: am Startpunkt des Spenders (Hangschulter, großer Baum, Blick ins Tal) oder am Bergsee
const ORTE = { start: fromValley(-14, 22), teich: fromValley(352, 30) };
const ortName = ORTE[Q.get('ort')] ? Q.get('ort') : 'start';
setzeOrt(ORTE[ortName][0], ORTE[ortName][1], field.heightAt);
const spiel = new THREE.Group();
spiel.position.set(ORT.x, ORT.y, ORT.z);
scene.add(spiel);
G.uBend.value = 0; // das Tal ist flach gemalt (keine Kugelwelt)
const welt = WORLDS[0];
function figurLicht(modus) {
  const w = welt, el = w.sun.el, az = w.sun.az;
  G.uSunDir.value.copy(sky.sunDir);
  if (modus === 'tal') {
    const u = field.uniforms;
    G.uSunCol.value.copy(u.uSunColor.value).multiplyScalar(0.46);
    G.uSkyAmb.value.copy(u.uSkyColor.value).multiplyScalar(0.9);
    G.uGndAmb.value.copy(u.uBounceColor.value).multiplyScalar(2.2);
    G.uRim.value.copy(u.uSunColor.value).multiplyScalar(0.3);
    G.uFogCol.value.copy(u.uFogColor.value); G.uFogSun.value.copy(u.uFogSunColor.value);
  } else {
    // wie heute in der Frühlingswiese (js/world/world.js), nur die Sonnenrichtung kommt aus dem Tal
    G.uSunCol.value.set(w.sun.col).multiplyScalar(w.sun.k);
    G.uSkyAmb.value.set(w.amb.sky).multiplyScalar(w.amb.k);
    G.uGndAmb.value.set(w.amb.gnd).multiplyScalar(w.amb.k);
    G.uRim.value.set(w.rim);
    G.uFogCol.value.set(w.fog.col); G.uFogSun.value.set(w.fog.sun);
    void el; void az;
  }
  G.uFog.value.set(w.fog.near, w.fog.far, 0, w.fog.max);
  G.uSkyHor.value.set(w.sky.horizon); G.uSkyZen.value.set(w.sky.zenith);
  G.uLuft.value.copy(G.uSkyHor.value).lerp(G.uSkyZen.value, 0.55);
  G.uHimmel.value = 0;
}
const figlicht = Q.get('figlicht') === 'tal' ? 'tal' : 'heute';

// Was die Spielfiguren ins Alpha schreiben: Painted Valley liest daraus „nicht übermalen“ (< 0,6) und die Tusche-Linie
// (< 0,23, je Teil eine Nummer). Die Wiese schreibt dort ihre Leucht-Maske (meist 0). Laufzeit-Patch der toonMat-Shader.
const tinte = Q.has('tinte') ? Q.get('tinte') !== '0' : true;
const ALPHA_FIGUR = tinte ? '0.09' : '0.45';
function figurAlpha(root, wert) {
  root.traverse((o) => {
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.talAlpha || !m.fragmentShader) continue;
      m.userData.talAlpha = true;
      const alt = 'gl_FragColor = vec4(c, clamp(vCol.a + uEmis, 0.0, 1.0));';
      if (m.fragmentShader.includes(alt)) { m.fragmentShader = m.fragmentShader.replace(alt, `gl_FragColor = vec4(c, ${wert}); // TAL`); m.needsUpdate = true; }
    }
  });
}

// Richtungen in Spielkoordinaten: vorn = ins Tal (Spiel: vorn = (sin yaw, cos yaw)), rechts = Bildschirm-rechts
const YAW_TAL = Math.atan2(HERO[0], HERO[1]);
const VORN = [Math.sin(YAW_TAL), Math.cos(YAW_TAL)], RECHTS = [-Math.cos(YAW_TAL), Math.sin(YAW_TAL)];
const am = (v, r) => [VORN[0] * v + RECHTS[0] * r, VORN[1] * v + RECHTS[1] * r];
const player = new Player(spiel);
player.setCharacter(Q.get('figur') || 'schmetterling', fullLook(Q.get('figur') || 'schmetterling', {}));
player.bounds = 380;
const input = new Input($('touch'));
input.mode = 'zones';
let zufall = 7;
const rnd = () => ((zufall = (zufall * 16807) % 2147483647) / 2147483647);
const tiere = new Animals(null);
const TIERE = [{ kind: 'baer', x: am(13.5, 6.2)[0], z: am(13.5, 6.2)[1], roam: 2.5, scale: 1.1 }, { kind: 'capy', x: am(13.5, 7.8)[0], z: am(13.5, 7.8)[1], roam: 2.5, scale: 1.1 }];
const mitTieren = Q.get('tiere') !== '0';
if (mitTieren) { tiere.setup(TIERE, rnd); spiel.add(tiere.group); }
let blumen = null;
if (S.blumen > 0) { blumen = buildFlowers(welt, rnd, S.blumen); spiel.add(blumen); }
figurAlpha(spiel, ALPHA_FIGUR);
// Blumen: Teil der gemalten Wiese (Alpha 1 → das Malfinish nimmt sie mit), nicht umrandet
if (blumen) blumen.traverse((o) => { for (const m of [].concat(o.material || [])) if (m?.fragmentShader) { m.fragmentShader = m.fragmentShader.replace(`gl_FragColor = vec4(c, ${ALPHA_FIGUR}); // TAL`, 'gl_FragColor = vec4(c, 1.0); // TAL'); m.needsUpdate = true; } });

// Insect World: fünf Arten schweben in einer Reihe links vom Flugweg über den Blumen (Blick schräg von vorn)
const env = umgebung(renderer);
const mitInsekten = Q.get('insekten') !== '0';
const INS_REIHE = [-4.2, -5.3, -6.3, -7.2, -8.4].map((r, i) => { const [x, z] = am(10 + (i % 2) * 0.5, r); return { x, y: [1.25, 1.0, 1.15, 0.95, 1.3][i], z, yaw: YAW_TAL + Math.PI + 0.75 }; });
const insekten = baueInsekten(INS_REIHE, env, { verschmelzen: Q.get('verschmelzen') !== '0' });
for (const it of insekten.list) it.home.y += height(it.home.x, it.home.z), it.turn.position.y = it.home.y;
if (mitInsekten) spiel.add(insekten.group);
const sonne = new THREE.DirectionalLight(0xffffff, 2.2);
const himmelLicht = new THREE.HemisphereLight(0xa8c8ff, 0x4a6a30, 0.9);
scene.add(sonne, sonne.target, himmelLicht);
mark('spiel');

// ---- Wind und Stunde ------------------------------------------------------------------------------------------
const wind = { angle: Math.atan2(HERO[1], HERO[0]) + 0.9, speed: 4.5 };
function setHour(h) {
  sky.setHour(Math.min(SUNSET, Math.max(12, h)));
  trees.cast(sky.sunDir);
  figurLicht(figlicht);
  const u = field.uniforms;
  sonne.color.copy(u.uSunColor.value).multiplyScalar(0.45);
  sonne.position.copy(sky.sunDir).multiplyScalar(50).add(spiel.position);
  sonne.target.position.copy(spiel.position);
  himmelLicht.color.copy(u.uSkyColor.value).multiplyScalar(1.4);
  himmelLicht.groundColor.copy(u.uBounceColor.value).multiplyScalar(3);
}
await stage('Berge werden gemalt …');
await skyReady;
mark('himmelWarten');
setHour(hour0);
field.setWind(wind.angle, wind.speed);

// ---- Kamera und Takt ------------------------------------------------------------------------------------------
const view = { aktiv: false, pos: new THREE.Vector3(), ziel: new THREE.Vector3(), fov: 50 };
let clock = 0, frei = false;
const _p = new THREE.Vector3();
function aktion(a, t) {
  if (a === 'flap') player.flatter(t);
  else if (a === 'loop' || a === 'roll') player.tryStunt(a);
  else if (a === 'show') { const d = STUNTS.filter((x) => !x.kf); player.tryShow(d[Math.floor(Math.random() * d.length)], Math.random() < 0.5 ? -1 : 1); }
}
function simuliere(dt) {
  clock += dt;
  G.uTime.value = clock;
  input.update(dt);
  for (const a of input.take()) aktion(a, clock);
  player.update(dt, clock, input);
  player.updateCamera(spielCam, dt, clock);
  if (mitTieren) tiere.update(dt, clock, player.pos);
}
function tick(dt) {
  if (!frei) simuliere(dt);
  if (mitInsekten) insekten.update(dt, clock, frei);
  if (view.aktiv) {
    camera.position.copy(view.pos).add(spiel.position);
    camera.fov = view.fov;
    camera.lookAt(_p.copy(view.ziel).add(spiel.position));
  } else {
    camera.position.copy(spielCam.position).add(spiel.position);
    camera.quaternion.copy(spielCam.quaternion);
    camera.fov = spielCam.fov;
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  G.uCam.value.copy(camera.position);
  // die Figur teilt das Gras, wenn sie tief fliegt oder sitzt (Spender: setPusher)
  _p.copy(player.pos).add(spiel.position);
  field.setPusher(0, _p.x, _p.y - 0.25, _p.z, 0.45);
  if (mitTieren) tiere.list.forEach((a, i) => field.setPusher(1 + i, a.pos.x + spiel.position.x, a.pos.y + spiel.position.y + 0.25, a.pos.z + spiel.position.z, 0.5 * a.scale));
  field.update(frei ? 0 : dt, camera);
  farWoods.update(frei ? 0 : dt, wind.speed);
  frame.update(dt, camera);
  sky.update(dt, camera);
  frame.exposure = sky.exposure;
  renderer.info.reset();
  proBild.calls = proBild.tris = 0;
  frame.render(scene, camera);
}

// Startaufstellung: die Figur fliegt den Hang hinunter ins Tal
function aufstellen(x, z, hoehe, yaw, sekunden = 1.2) {
  player.reset(new THREE.Vector3(x, height(x, z) + hoehe, z), yaw);
  view.aktiv = false;
  for (let i = 0; i < Math.round(sekunden * 60); i++) simuliere(1 / 60);
}
// Flügel für ein Standbild offen zeigen (beim Einfrieren stehen sie sonst zufällig hoch im V)
function fluegelOffen(phase = Math.PI + 0.36) {
  const c = player.critter;
  if (!c) return;
  c.flapT = phase;
  c.update(0, clock, { speed01: 0.7, landed: false });
}
function fotoAnsicht(name) {
  const [fx, fz] = VORN;
  if (name === 'a' || name === 'e' || name === 'f' || name === 'g') {
    aufstellen(-fx * 9, -fz * 9, 3.2, YAW_TAL + 0.1, 1.3);
    fluegelOffen();
  } else if (name === 'h') {
    // Tiefflug über die Blumen (Blumen der Wiese und/oder des Spenders im Vordergrund)
    aufstellen(-fx * 4 + RECHTS[0] * -3, -fz * 4 + RECHTS[1] * -3, 1.1, YAW_TAL - 0.35, 0.8);
    fluegelOffen();
  } else if (name === 'b') {
    aufstellen(-fx * 6, -fz * 6, 2.4, YAW_TAL + 0.1, 1.0);
    fluegelOffen();
    const P = player.pos, yaw = player.yaw;
    view.aktiv = true; view.fov = 38;
    view.pos.set(P.x + Math.sin(yaw + 2.45) * 2.5, P.y + 0.6, P.z + Math.cos(yaw + 2.45) * 2.5);
    view.ziel.set(P.x, P.y + 0.02, P.z);
  } else if (name === 'c') {
    // Bär und Capybara nebeneinander im Gras, Blick talwärts (Dorf dahinter); die Spielfigur schwebt hinter der
    // Kamera, damit die Tiere (Kopf zum Spieler) in die Kamera schauen
    const [mx, mz] = am(13.5, 7);
    const [kx, kz] = [mx - VORN[0] * 3.4, mz - VORN[1] * 3.4];
    aufstellen(mx - VORN[0] * 4.6, mz - VORN[1] * 4.6, 1.3, YAW_TAL, 0.1);
    fluegelOffen();
    if (mitTieren) {
      tiere.list.forEach((a, i) => {
        const s = i === 0 ? -0.8 : 0.8;
        a.pos.set(mx + RECHTS[0] * s, 0, mz + RECHTS[1] * s);
        a.home.copy(a.pos); a.tgt = null; a.wait = 999;
        a.yaw = Math.atan2(kx - a.pos.x, kz - a.pos.z);
      });
      for (let i = 0; i < 60; i++) tiere.update(1 / 60, clock + i / 60, player.pos);
    }
    view.aktiv = true; view.fov = 43;
    view.pos.set(kx, height(kx, kz) + 0.95, kz);
    view.ziel.set(mx, height(mx, mz) + 0.6, mz);
  } else if (name === 'd') {
    // Nahaufnahme: die fünf Arten dicht vor der Kamera (2–3 m), dazu die Spielfigur am rechten Rand zum Vergleich
    const [cx, cz] = am(7, -6);
    const cy = height(cx, cz) + 1.05;
    const at = (v, r, h) => [cx + VORN[0] * v + RECHTS[0] * r, cy + h, cz + VORN[1] * v + RECHTS[1] * r];
    // Raster 3 × 2 im Bild (Winkel → Abstand je Tiergröße, damit sich nichts überdeckt): [vor, seitlich, Höhe, Drehung]
    const NAH = { monarch: [2.85, -0.87, 0.37, 0.9], hummel: [1.7, -0.52, -0.25, -0.5], libelle: [3.16, 0.06, 0.5, 1.3], marienkaefer: [1.38, -0.02, -0.22, -0.4], biene: [1.64, 0.35, 0.3, 0.7] };
    const [px, py, pz] = at(3.71, 1.42, -0.49);
    aufstellen(px, pz, py - height(px, pz), YAW_TAL + Math.PI - 1.1, 0.05);
    player.pos.set(px, py, pz); player.update(0, clock, null);
    fluegelOffen(Math.PI / 2); // von der Seite, Flügel oben: so zeigt ein Falter seine Flügel
    for (const it of insekten.list) {
      const n = NAH[it.A.id];
      if (!n) continue;
      const [x, y, z] = at(n[0], n[1], n[2]);
      it.home.set(x, y, z); it.turn.position.set(x, y, z);
      it.turn.rotation.y = it.yaw0 = YAW_TAL + Math.PI + n[3];
    }
    view.aktiv = true; view.fov = 36;
    view.pos.set(cx, cy, cz);
    const [zx, zy, zz] = at(2, 0, 0);
    view.ziel.set(zx, zy, zz);
  }
  frei = true;
}

// ---- Vorwärmen wie im Spender: echte Bilder, jedes abgewartet --------------------------------------------------
await stage('Farben werden gemischt …');
aufstellen(-VORN[0] * 9, -VORN[1] * 9, 3.2, YAW_TAL + 0.1, 0.1);
tick(1 / 60);
await gpuDone();
await frame.compile(scene, camera);
mark('shader');
for (let i = 0; i < 12; i++) { tick(1 / 30); await gpuDone(); }
field.reset();
mark('vorwaermen');
if (foto) fotoAnsicht(foto); else aufstellen(-VORN[0] * 9, -VORN[1] * 9, 3.2, YAW_TAL + 0.1, 0.1);
tick(1 / 60);
await gpuDone();
timings.bereitMs = Math.round(performance.now() - T0);
timings.bereitSeitNavigation = Math.round(performance.now());

function zaehle() {
  const r = { draws: 0, meshes: 0 };
  scene.traverse((o) => { if (o.isMesh && o.visible) r.meshes++; });
  return r;
}
// Backen: Berge (3 RGBA8-Bilder, stundenunabhängig) und Wolken (5 Würfelseiten, für diese Stunde belichtet) auslesen,
// gzip-komprimiert als Base64 zurückgeben (tal/tools/backen.py schreibt sie nach tal/assets/himmel/<Name>/)
async function backen() {
  renderer.setRenderTarget = setRT;
  const cubeRT = [...gesehen].find((t) => t.isWebGLCubeRenderTarget);
  const backRT = [...gesehen].find((t) => t.textures && t.textures.length === 3);
  if (!cubeRT || !backRT) throw new Error('Render-Ziele nicht gefunden (?backen fehlt?)');
  const gz = async (u8) => {
    const blob = await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
    const b = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const out = { meta: { stunde: sky.hour, berge: [backRT.width, backRT.height], wolken: cubeRT.width, el: skyParts.backdrop.el, stufe, quelle: 'Painted Valley backdrop.js/clouds.js, gebacken mit tal/tools/backen.py' }, dateien: {} };
  for (let i = 0; i < 3; i++) {
    const buf = new Uint8Array(backRT.width * backRT.height * 4);
    renderer.readRenderTargetPixels(backRT, 0, 0, backRT.width, backRT.height, buf, undefined, i);
    out.dateien['berge' + i + '.bin.gz'] = await gz(buf);
  }
  const C = cubeRT.width;
  const copyRT = new THREE.WebGLRenderTarget(C, C, { type: THREE.UnsignedByteType, depthBuffer: false });
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: cubeRT.texture }, uFace: { value: 0 } },
    vertexShader: 'out vec2 vUv; void main(){ vUv = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; precision highp samplerCube; uniform samplerCube tC; uniform int uFace; in vec2 vUv; layout(location = 0) out vec4 outC;
      vec3 faceDir(vec2 st) {
        if (uFace == 0) return vec3(1.0, -st.y, -st.x);
        if (uFace == 1) return vec3(-1.0, -st.y, st.x);
        if (uFace == 2) return vec3(st.x, 1.0, st.y);
        if (uFace == 3) return vec3(st.x, -1.0, -st.y);
        if (uFace == 4) return vec3(st.x, -st.y, 1.0);
        return vec3(-st.x, -st.y, -1.0);
      }
      void main() { vec4 c = texture(tC, normalize(faceDir(vUv))); outC = vec4(c.rgb * 0.5, c.a); }`,
  });
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.Mesh(tri, mat); m.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(m);
  const cam = new THREE.Camera();
  for (const f of [0, 1, 2, 4, 5]) {
    mat.uniforms.uFace.value = f;
    renderer.setRenderTarget(copyRT); renderer.render(sc, cam); renderer.setRenderTarget(null);
    const buf = new Uint8Array(C * C * 4);
    renderer.readRenderTargetPixels(copyRT, 0, 0, C, C, buf);
    out.dateien['wolken' + f + '.bin.gz'] = await gz(buf);
  }
  copyRT.dispose(); mat.dispose(); tri.dispose();
  return out;
}
window.__tal = {
  backen,
  ready: true, stufe, S, timings, renderer, scene, camera, field, frame, sky, trees, farWoods, player, tiere, insekten, G, THREE,
  ringe: aktiveRinge.map((r) => ({ name: r.name, tiles: r.tiles, fade: r.fade })), ort: { ...ORT, name: ortName },
  info: () => ({ calls: proBild.calls, tris: proBild.tris, programme: renderer.info.programs?.length, buffer: [renderer.getContext().drawingBufferWidth, renderer.getContext().drawingBufferHeight], skala: frame.scale, insekten: insekten.stats, ...zaehle() }),
  foto: (n) => { fotoAnsicht(n); return n; },
  frei: (on = true) => { frei = on; },
  setHour: (h) => setHour(h),
  view,
  // für Fotos ohne Bildschirm-Abgriff (Server ohne Grafikkarte, ?bild): Schleife anhalten, ein Bild zeichnen
  stop: () => renderer.setAnimationLoop(null),
  start: () => { last = performance.now(); renderer.setAnimationLoop(schleife); }, // Messung: Schleife nur im Messfenster
  einBild: () => tick(0),
};
$('laden')?.remove();
document.body.classList.add('bereit');
let last = performance.now();
const tz = (window.__tal.tz = []); // Rechenzeit je Bild auf dem Haupt-Thread (ms), für die Messung
function schleife(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const a = performance.now();
  tick(dt);
  if (tz.length < 20000) tz.push(performance.now() - a);
}
renderer.setAnimationLoop(schleife);
