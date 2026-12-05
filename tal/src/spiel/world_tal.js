// Ersatz für js/world/world.js mit ?welt=tal (per Import-Map umgeleitet, W2). Gleiche Schnittstelle wie die Welt des
// Spiels (main.js, game.js, objectives.js, life.js lesen: def, seed, fx, windBoost, build, update, setQuality,
// applyPalette, dispose, trees.userData, flowers.userData, bushes.userData, pond, sunflowers, benchPos).
// Landschaft, Himmel, Gras, Bäume, Wasser malt das Tal (tal_kern.js, einmal gebaut). build(w, …) setzt nur Ort und
// Stunde der Welt und baut die Spiel-Objekte dieser Welt neu (TAL_BERICHT.md 5.2):
//   bleiben: Blumen (Landeplätze, Nektar; Alpha 1 → mitgemalt), Blütenteppiche, Sonnenblumen (Sonnenblumenfeld),
//     Seerosen + Schilf (Teich-Welt, auf dem Bergsee), Kirschbäume (Kirschblütenhain: Missionen „Blüten fangen“),
//     Bank, Partikel (Pollen/Blätter/Glühwürmchen), Mitbewohner (life.js)
//   entfallen: Gelände, ferne Berge, Gras-Ringe, Grasbüschel, Bäume/Büsche/Pilze/Steine der Wiese, Wolken, Himmel,
//     Wolkenschatten, Sternschnuppen, Deko (Wiesenblüten, Lichtstrahlen, Schirmchen)
//   neu: die Bäume des Tals im Spielfeld sind Hindernisse und Sitzplätze (trees.userData.tal), seine Büsche die Büsche
//     der Mitbewohner (bushes.userData.pts)
import * as THREE from 'three';
import { G } from '../../../js/engine/gfx.js';
import { rng, hashStr } from '../../../js/engine/geo.js';
import * as N from '../../../js/world/nature.js';
import { Ambient } from '../../../js/world/particles.js';
import { Life } from '../../../js/world/life.js';
import { height, pond } from './terrain_tal.js';
import { K, setzeWelt, figurLicht, merkeWeltDef, talBaeume, schieber } from './tal_kern.js';
import { W3, proBild, werkstattKamera } from './tal_w3.js';
import { W4, gluehPatch, laternePatch, objekteAnwenden, teichPatch, feldBauen, zielFarben, blumenLicht, blumenLichtSetzen } from './tal_w4.js';
import * as GEO from '../../../js/engine/geo.js';
import { W5, w5Oberflaeche } from './tal_w5.js';
import { toonMat } from '../../../js/engine/gfx.js';

// (Exporte von js/world/world.js, im Tal ohne Wirkung)
export const BAUM_STAERKE = 0.32;
export const HIMMEL_AN = false;
export const HIMMEL_ANTEIL = 0.7;
export const RINGE_AN = false;

// Alpha-Wert, den die Materialien einer Gruppe ins Bild schreiben (tal_kern.js alphaPatch)
function markiere(root, wert) {
  root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m) m.userData.talAlpha = wert; });
}
// Teich-Welt: Seerosen nur dort, wo wirklich Wasser ist (der Bergsee ist länglich: Ufer 17–44 m von der Mitte,
// der Spiel-Teich ein Kreis); das Wasser der Wiese ausblenden (das Tal hat seinen See)
const _o = new THREE.Object3D();
function seeAnpassen(grp) {
  const [water, padsM, lotusM] = grp.children;
  water.visible = false;
  const nass = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dz]) => height(x + dx, z + dz) < -0.2);
  const pads = grp.userData.pads, bleiben = [];
  pads.forEach((p, i) => {
    if (nass(p.x, p.z, p.s * 0.85)) { bleiben.push(p); return; }
    p.y = -60; // unsichtbar unter dem Boden (die Lotus-Animation liest p.y)
    _o.position.set(p.x, p.y, p.z); _o.rotation.set(0, p.rot, 0); _o.scale.setScalar(p.s); _o.updateMatrix();
    padsM.setMatrixAt(i, _o.matrix);
  });
  padsM.instanceMatrix.needsUpdate = true;
  let li = 0;
  pads.forEach((p, i) => {
    if (i % 3 !== 0) return;
    if (p.y < -50) { _o.position.set(p.x, -60, p.z); _o.scale.setScalar(0.01); _o.updateMatrix(); lotusM.setMatrixAt(li, _o.matrix); }
    li++;
  });
  lotusM.instanceMatrix.needsUpdate = true;
  grp.userData.pads = bleiben;
  grp.userData.padsWeg = pads.length - bleiben.length;
}

// Ladebalken des Titels: wartet auf Klänge UND Tal; der Start (Tipp auf den Titel) erst, wenn das Tal steht
function ladeHaken(app) {
  if (!app || !app.ui || app.ui.__talHaken) return;
  const ui = app.ui, orig = ui.loadProgress.bind(ui);
  ui.__talHaken = true;
  let ton = ui.loadK || 0, gezeigt = 0;
  const zeige = () => {
    const tal = K.fertig ? 1 : K.fortschritt;
    let k = ton >= 1 && tal >= 1 ? 1 : Math.min(0.99, (Math.min(ton, 1) + tal) / 2);
    // W5 (1c): ehrlich – erst die Klänge, dann das Tal mit seinem eigenen Fortschritt (vorher begann „Tal“ bei 50 %)
    if (W5.menue && k < 1) k = Math.min(0.99, ton < 1 ? ton : tal);
    // W6: der Balken springt nie zurück (beim Wechsel Klänge → Tal fiel er im Rauchtest von 71 auf 68 %)
    if (k < 1) k = Math.max(k, gezeigt);
    gezeigt = k;
    orig(k);
    if (k < 1 && ui.current === 'title' && ui.root) {
      const t = ui.root.querySelector('.loadtxt');
      if (t) t.textContent = ton < 1 ? `🎵 Klänge werden gezaubert … ${Math.round(k * 100)} %` : `🏞️ Das Tal wird gemalt … ${Math.round(k * 100)} %`;
    }
  };
  ui.loadProgress = (k) => { ton = k; zeige(); };
  K.beiFortschritt = zeige;
  zeige();
  if (ui.root) ui.root.addEventListener('click', (e) => {
    if (K.fertig) return;
    const a = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
    if (a && a.dataset.a === 'start' && !W5.menue) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  // W5: Titel, Profil und Karte schon während des Baus; Mission/Werkstatt warten mit Hinweis; Umschalter „Bild“
  if (W5.an) w5Oberflaeche(app, K);
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.group = null; this.grass = null; this.ringe = null; this.ambient = null; this.life = null;
    this.sky = null; // den Himmel malt das Tal
    this.windBoost = 0;
    // größter Spiel-Maßstab eines Tal-Baums: Kugel 2,5·s in 4,4·s Höhe (liegt in der viel größeren gemalten Krone), Glitzerstern
    // 2,8·s neben dem Stamm 2,2 m über dessen Fuß; mit s = 2 fand die Ringbahn in 2-8 (Sonnenblumenfeld) keinen Platz (Ring im Boden)
    this.baumS = 1.4;
    // sobald das Tal steht: Spiel-Objekte der aktuellen Welt auf dem gebackenen Boden und mit den Tal-Bäumen neu bauen
    K.beiFertig.push((phase) => {
      if (phase !== 'vor' || !this.def) return;
      const s = this.seed;
      this.build(this.def, this._q, this._seedStr);
      this.seed = s;
    });
    Promise.resolve().then(() => ladeHaken(window.__app));
  }

  applyPalette(w) {
    merkeWeltDef(w);
    figurLicht(w);
    G.uWind.value.set(w.wind[0], w.wind[1], 0);
  }

  build(w, quality, seedStr = w.id) {
    const t0 = performance.now(), stunde0 = K.stunde, welt0 = K.welt;
    this.dispose();
    this.def = w; this._q = quality; this._seedStr = seedStr;
    setzeWelt(w.id);
    this.applyPalette(w);
    const rnd = rng(hashStr(seedStr));
    const g = this.group = new THREE.Group();
    const tal = talBaeume(130);
    const P0 = pond();
    const avoidPond = P0[2] > 1 ? (x, z) => Math.hypot(x - P0[0], z - P0[1]) < P0[2] * 1.35 : null;
    const sfC = w.sunflowers ? { x: 0, z: 0, R: 62 } : null;
    const unterBaum = (x, z, gap) => tal.baeume.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.crown * 0.6 + gap) ** 2);
    const avoid = (x, z) => (avoidPond && avoidPond(x, z)) || (sfC && Math.hypot(x - sfC.x, z - sfC.z) < sfC.R + 4) || Math.hypot(x, z) < 10 || unterBaum(x, z, 1);
    const k = (K.S.blumenK ?? 1) * (quality.deco ?? 1);
    this.flowers = N.buildFlowers(w, rnd, Math.round(w.flowerN * k)); g.add(this.flowers);
    markiere(this.flowers, '1.0'); blumenLicht(this.flowers); // W4: eigenes Licht (Nacht gedämpft)
    // Bäume: die des Tals (Hindernisse, Sitzplätze der Vögel); im Kirschblütenhain dazu die Kirschbäume der Wiese
    this.trees = w.id === 'kirsch' ? N.buildTrees(w, rnd, avoid) : new THREE.Group();
    if (w.id === 'kirsch' && W4.an) markiere(this.trees, '1.0'); // W4 (4): Kirschbäume der Wiese mitgemalt (keine Tusche-Kontur, weicher)
    this.trees.userData.tal = tal.baeume.map((t) => ({ x: t.x, z: t.z, s: Math.min(this.baumS, Math.max(0.6, t.crown / 2.5)), kind: 'tal' }));
    g.add(this.trees);
    const carpet = N.buildCarpet(w, rnd, Math.round(22 * k), (x, z) => (avoidPond && avoidPond(x, z)) || unterBaum(x, z, 0));
    g.add(carpet); markiere(carpet, '1.0'); blumenLicht(carpet);
    this.bushes = new THREE.Group();
    this.bushes.userData.pts = tal.buesche.map((b) => ({ x: b.x, y: height(b.x, b.z), z: b.z, s: b.scale }));
    if (w.sunflowers) {
      // W4 (3): Das Spiel dreht die Köpfe zur Sonne (G.uSunDir); im Tal steht sie so, dass der Startblick die dunklen
      // Rückseiten zeigte (r7: „braune, verwelkte Sonnenblumen … harte Störpixel“) → Köpfe zum Startblick (sfBlick), nur die
      // Drehung der Instanzen; Lage und Zufallsfolge (Landeplätze) unverändert. Mitgemalt ohne Tusche-Kontur.
      const sd = W4.an && W4.sfBlick >= 0 ? G.uSunDir.value.clone() : null;
      if (sd) G.uSunDir.value.set(Math.sin(W4.sfBlick), 0.5, Math.cos(W4.sfBlick)).normalize();
      this.sunflowers = N.buildSunflowers(rnd, Math.round(w.sunflowers * k), sfC.x, sfC.z, sfC.R, (x, z) => unterBaum(x, z, 0.5));
      if (sd) G.uSunDir.value.copy(sd);
      if (W4.an) markiere(this.sunflowers, '1.0');
      g.add(this.sunflowers);
    }
    else this.sunflowers = null;
    // W4 (3): dichtes Feld kleiner Sonnenblumen als Kulisse (eigene Zufallsfolge, keine Spieldaten)
    if (w.sunflowers) {
      const gross = this.sunflowers.userData.pts || [];
      const frei = (x, z) => !unterBaum(x, z, 1.5) && !gross.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 2.6) && height(x, z) > -0.3;
      const feld = feldBauen(GEO, rng(hashStr(seedStr + ':w4feld')), toonMat, G.uSunDir.value, { R: sfC.R + 2, rMin: 10, frei, boden: height });
      if (feld) { markiere(feld, '1.0'); feld.visible = W4.an; g.add(feld); }
    }
    if (w.terrain.pond && P0[2] > 1) { this.pond = N.buildPondStuff(rnd, w.pads || 30); seeAnpassen(this.pond); teichPatch(this.pond); g.add(this.pond); }
    else this.pond = null;
    // Bank am Teich bzw. Bank mit Laterne am Abend (wie world.js)
    this.benchPos = null;
    laternePatch(null);
    if (w.bench) {
      const trees = Object.values(this.trees.userData).flat();
      for (let i = 0; i < 40; i++) {
        const a = rnd() * 6.28, r = P0[2] > 1 ? P0[2] * 1.2 : 32 + rnd() * 16;
        const x = (P0[2] > 1 ? P0[0] : 0) + Math.cos(a) * r, z = (P0[2] > 1 ? P0[1] : 0) + Math.sin(a) * r;
        if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 49) || unterBaum(x, z, 2) || height(x, z) < 0.3) continue;
        const bank = N.buildBench(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)), w.bench === 'lantern');
        g.add(bank); blumenLicht(bank);
        if (w.bench === 'lantern') laternePatch(bank); // W4: Laterne leuchtet in der Nacht
        this.benchPos = new THREE.Vector3(x, height(x, z), z);
        break;
      }
    }
    this.ambient = new Ambient(w.particles, quality.particles); g.add(this.ambient.points);
    gluehPatch(this.ambient); // W4: Glühwürmchen als warme Leuchtpunkte (nur in der Nacht wirksam)
    this.life = new Life(this, w, rnd, this.fx); g.add(this.life.group);
    this.scene.add(g);
    blumenLichtSetzen(G); objekteAnwenden(K); // W4
    const neueStunde = K.sky && (stunde0 !== K.stunde || welt0 !== K.welt);
    K.weltBau.push({ welt: w.id, seed: seedStr, ms: Math.round(performance.now() - t0), stundeMs: neueStunde ? K.stundeMs : 0, talFertig: K.fertig, bauZahl: K.bauZahl });
    if (K.weltBau.length > 40) K.weltBau.shift();
    return this;
  }

  update(dt, cam, focus) {
    if (this.pond) this.pond.userData.update(dt, G.uTime.value);
    if (this.life) this.life.update(dt, G.uTime.value, focus, cam);
    if (this.ambient) this.ambient.update(dt, focus);
    // die Figur und die Tiere teilen das Gras (Spender: setPusher)
    schieber(0, focus, -0.25, 0.45);
    const tiere = window.__app && window.__app.game && window.__app.game.animals ? window.__app.game.animals.list : null;
    for (let i = 0; i < 5; i++) {
      const a = tiere && tiere[i];
      // W3: kleinerer Radius – sonst standen die Füße auf platt gedrücktem Gras (Foto r1 tier_nah: „wie Aufkleber auf dem Gras“)
      if (a) schieber(1 + i, a.pos, 0.25, (W3.an ? W3.tierSchieb : 0.5) * (a.scale || 1));
      else if (K.field) K.field.setPusher(1 + i, 0, 0, 0, 0);
    }
    // W3: Kontaktschatten (Figur, Tiere) im Boden des Tals; Werkstatt-Kamera im Querformat
    if (window.__app) { proBild(window.__app, focus, K); werkstattKamera(window.__app, cam); zielFarben(window.__app); }
  }

  setQuality(q) {
    if (this.ambient) this.ambient.setCount(q.particles);
  }
  skyQ() {}

  dispose() {
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => m.dispose()); }
    });
    this.group = null;
  }
}
export { height };
