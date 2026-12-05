// W2 (Schalter ?welt=tal): alle 40 Missionen im gemalten Tal, ohne Browser. Lädt die echte Spiellogik (Game, Aufgaben,
// Glitzerstern, Tiere) mit den Tal-Varianten der Module (tal_aufloeser.mjs = Import-Map von index.html mit ?welt=tal) und
// prüft je Mission und Schwierigkeit: Ziele im Spielfeld (≤ 108 m), über dem Boden des Tals und unter der Flugdecke,
// nicht im Wasser des Bergsees – außer wo das Spiel Wasser will (Ringe/Tropfen über dem Teich, Seerosen, Enten).
// Boden = analytische Bodenfunktion des Spenders (im Browser die gebackene, Unterschied im cm-Bereich); die Bäume des
// Tals (Hindernisse) aus createTrees mit einer Feld-Attrappe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./tal_aufloeser.mjs', import.meta.url);

test('Tal: Ziele aller 40 Missionen im Spielfeld, über dem Boden, nicht im Wasser', { timeout: 600000 }, async () => {
  const THREE = await import('three');
  const { K, WELT_ORTE } = await import('../../tal/src/spiel/tal_kern.js');
  const { heightAt, tarnDistance, TARN } = await import('../../tal/ref/painted-valley/src/valley/world.js');
  const terrain = await import('../../js/world/terrain.js');
  assert.ok(terrain.ORT, 'js/world/terrain.js muss auf terrain_tal.js umgeleitet sein');
  const { ORT, height } = terrain;
  // Bäume des Tals (wie im Browser nach dem Bau): createTrees mit Feld-Attrappe
  try {
    const { createTrees } = await import('../../tal/ref/painted-valley/src/valley/trees.js');
    const uniforms = { uExtentMin: { value: new THREE.Vector2(-640, -640) }, uExtentInv: { value: 1 / 1280 }, tShade: { value: null } };
    K.trees = createTrees({ heightAt, uniforms }, { cards: 0.1 });
  } catch (e) { console.log('# Tal-Bäume in Node nicht gebaut:', e.message); }
  const { Bursts } = await import('../../js/world/particles.js');
  const { Player } = await import('../../js/actors/player.js');
  const { fullLook } = await import('../../js/actors/characters.js');
  const { Game } = await import('../../js/game/game.js');
  const { LEVELS, DIFFS, worldOf } = await import('../../js/game/levels.js');
  const { World } = await import('../../js/world/world.js');
  const { QUALITY, GRASS_MAX } = await import('../../js/engine/renderer.js');
  assert.equal(typeof World.prototype.build, 'function');
  const nix = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const scene = new THREE.Scene();
  const app = {
    scene, t: 0, timeScale: 1, audio: nix, haptics: nix, ui: nix, input: nix, progress: nix,
    renderer: { r: { getSize: (v) => v.set(412, 915) }, q: QUALITY[1], post: null, tier: 1 },
    camera: new THREE.PerspectiveCamera(62, 0.45, 0.1, 1400), qualityForBuild: () => ({ ...QUALITY[1], grassMax: GRASS_MAX, dekoK: 1 }),
    screenPan: () => 0, onPuff() {}, stat() {}, firstTime: () => false, album() {}, discover() {},
  };
  app.bursts = new Bursts(200);
  app.world = new World(scene);
  app.world.fx = { bursts: app.bursts, audio: nix, pan: () => 0 };
  app.player = new Player(scene);
  app.player.setCharacter('schmetterling', fullLook('schmetterling', {}));
  const game = new Game(app);
  app.game = game;

  const missionen = LEVELS.filter((l) => !l.daily);
  assert.equal(missionen.length, 40, 'Anzahl Missionen');
  const fehler = [], zahl = { ziele: 0, wasserErlaubt: 0, baeume: 0 };
  const proWelt = {};
  for (const lvl of missionen) for (const diff of Object.keys(DIFFS)) {
    game.load(lvl, diff);
    const w = worldOf(lvl);
    assert.ok(WELT_ORTE[w.id], 'Ort für Welt ' + w.id);
    const pw = proWelt[w.id] || (proWelt[w.id] = { ort: { ...ORT }, missionen: new Set(), minFrei: 1e9, maxHoch: 0, talBaeume: (app.world.trees.userData.tal || []).length });
    pw.missionen.add(lvl.id);
    if (app.world.pond) { pw.seerosen = app.world.pond.userData.pads.length; pw.seerosenWeg = app.world.pond.userData.padsWeg; }
    const P0 = terrain.pond();
    const pruefe = (art, p, o = {}) => {
      zahl.ziele++;
      const r = Math.hypot(p.x, p.z), boden = height(p.x, p.z), tx = p.x + ORT.x, tz = p.z + ORT.z;
      const wasser = tarnDistance(tx, tz) < 1 && heightAt(tx, tz) < TARN.level - 0.02;
      const unten = Math.max(boden, wasser ? 0 : -99);
      const tag = `${lvl.id}/${diff} ${art} (${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}) Boden ${boden.toFixed(2)}`;
      if (r > (o.rMax ?? 108)) fehler.push(`${tag}: außerhalb der Spielgrenze (${r.toFixed(1)} m)`);
      if (o.y !== false) {
        const frei = p.y - unten;
        pw.minFrei = Math.min(pw.minFrei, frei); pw.maxHoch = Math.max(pw.maxHoch, frei);
        if (frei < (o.min ?? 0.4)) fehler.push(`${tag}: zu tief (${frei.toFixed(2)} m über Boden/Wasser)`);
        if (p.y > Math.min(46, boden + 34) - 0.3) fehler.push(`${tag}: über der Flugdecke`);
      }
      if (wasser) { if (o.wasser) zahl.wasserErlaubt++; else fehler.push(`${tag}: im Wasser des Bergsees`); }
    };
    pruefe('Start', game.spawn, { min: 1 });
    for (const t of game.tasks) {
      const over = !!t.cfg.overWater;
      if (t.items) t.items.forEach((it, i) => pruefe(`${t.cfg.type}[${i}]`, it.base, { wasser: over && P0[2] > 1 }));
      if (t.pts) t.pts.forEach((q, i) => pruefe(`${t.cfg.type}-Ring[${i}]`, q, { wasser: P0[2] > 1, rMax: 108 }));
      if (t.spots) t.spots.forEach((s, i) => pruefe(`land-${s.seat.kind}[${i}]`, s.pos, { wasser: s.seat.kind === 'lily', min: 0 }));
      if (t.bushes) t.bushes.forEach((b, i) => { pruefe(`busch[${i}]`, b.pos, { min: -0.05 }); pruefe(`beere[${i}]`, b.berry, { min: 1 }); });
    }
    if (game.glitter) pruefe('Glitzerstern', game.glitter.pos, { min: 0 });
    for (const a of game.animals.list) pruefe(`Tier ${a.kind}`, a.pos, { y: false, wasser: a.kind === 'ente', rMax: 108 });
  }
  for (const [id, pw] of Object.entries(proWelt)) {
    console.log(`# ${id}: Ort (${pw.ort.x.toFixed(1)}, ${pw.ort.y.toFixed(2)}, ${pw.ort.z.toFixed(1)}), ${pw.missionen.size} Missionen, Tal-Bäume im Feld ${pw.talBaeume}, Ziele ${pw.minFrei.toFixed(2)}–${pw.maxHoch.toFixed(2)} m über Boden/Wasser${pw.seerosen !== undefined ? `, Seerosen ${pw.seerosen} auf dem See (${pw.seerosenWeg} über Land entfernt, letzte Mission)` : ''}`);
  }
  console.log(`# geprüft: ${zahl.ziele} Ziele, davon ${zahl.wasserErlaubt} gewollt über Wasser; Fehler ${fehler.length}`);
  if (fehler.length) console.log(fehler.slice(0, 40).join('\n'));
  assert.equal(Object.keys(proWelt).length, 5, 'alle fünf Welten');
  assert.equal(fehler.length, 0, fehler.slice(0, 8).join('\n'));
});
