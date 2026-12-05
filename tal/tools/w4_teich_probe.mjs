// W4 (2) Seerosenteich: wie groß liegt der See im Startblick? Lädt die echte Spiellogik wie tests/node/test_tal_welt.mjs
// und misst je Teich-Mission (3-1 … 3-8, leicht) für mehrere Radien des Spiel-Teichs (W4.teichR) den Raumwinkel der
// Wasserfläche im Sichtfeld der Startkamera (Näherung: Kamera 5 m hinter und 1,2 m über der Figur, Blick in Flugrichtung
// 8° nach unten, Sichtfeld 104° × 62° wie quer am Handy). Aufruf:
//   nice -n 19 node --import ./tests/node/umgebung.mjs tal/tools/w4_teich_probe.mjs 40 32 28 24
import { register } from 'node:module';
register('../../tests/node/tal_aufloeser.mjs', import.meta.url);
const THREE = await import('three');
const { K } = await import('../src/spiel/tal_kern.js');
const { W4 } = await import('../src/spiel/tal_w4.js');
const { heightAt, tarnDistance, TARN } = await import('../ref/painted-valley/src/valley/world.js');
const terrain = await import('../../js/world/terrain.js');
const { ORT } = terrain;
try {
  const { createTrees } = await import('../ref/painted-valley/src/valley/trees.js');
  const uniforms = { uExtentMin: { value: new THREE.Vector2(-640, -640) }, uExtentInv: { value: 1 / 1280 }, tShade: { value: null } };
  K.trees = createTrees({ heightAt, uniforms }, { cards: 0.1 });
} catch (e) { console.log('# Tal-Bäume in Node nicht gebaut:', e.message); }
const { Bursts } = await import('../../js/world/particles.js');
const { Player } = await import('../../js/actors/player.js');
const { fullLook } = await import('../../js/actors/characters.js');
const { Game } = await import('../../js/game/game.js');
const { LEVELS } = await import('../../js/game/levels.js');
const { World } = await import('../../js/world/world.js');
const { QUALITY, GRASS_MAX } = await import('../../js/engine/renderer.js');
const nix = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}) });
const scene = new THREE.Scene();
const app = {
  scene, t: 0, timeScale: 1, audio: nix, haptics: nix, ui: nix, input: nix, progress: nix,
  renderer: { r: { getSize: (v) => v.set(844, 390) }, q: QUALITY[1], post: null, tier: 1 },
  camera: new THREE.PerspectiveCamera(62, 2.16, 0.1, 1400), qualityForBuild: () => ({ ...QUALITY[1], grassMax: GRASS_MAX, dekoK: 1 }),
  screenPan: () => 0, onPuff() {}, stat() {}, firstTime: () => false, album() {}, discover() {},
};
app.bursts = new Bursts(200);
app.world = new World(scene);
app.world.fx = { bursts: app.bursts, audio: nix, pan: () => 0 };
app.player = new Player(scene);
app.player.setCharacter('schmetterling', fullLook('schmetterling', {}));
const game = new Game(app);
app.game = game;
const radien = process.argv.slice(2).map(Number).filter((x) => x > 0);
const teich = LEVELS.filter((l) => !l.daily && l.id.startsWith('3-'));
const halbB = THREE.MathUtils.degToRad(52), halbH = THREE.MathUtils.degToRad(31), neig = THREE.MathUtils.degToRad(8);
for (const R of radien.length ? radien : [40, 28]) {
  W4.teichR = R;
  const zeilen = [];
  let summe = 0, summeU = 0;
  for (const lvl of teich) {
    game.load(lvl, 'leicht');
    const s = game.spawn, yaw = game.spawnYaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const cx = s.x - fx * 5, cz = s.z - fz * 5, cy = s.y + 1.2; // Spielkoordinaten
    let omega = 0, nah = 1e9;
    for (let x = -60; x <= 60; x += 1) for (let z = -60; z <= 60; z += 1) {
      const tx = x + ORT.x, tz = z + ORT.z;
      if (!(tarnDistance(tx, tz) < 0.5 && heightAt(tx, tz) < TARN.level - 0.02)) continue;
      const dx = x - cx, dz = z - cz, dy = 0 - cy, L = Math.hypot(dx, dy, dz);
      nah = Math.min(nah, Math.hypot(x - s.x, z - s.z));
      const az = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz); // links/rechts der Blickrichtung
      const el = Math.atan2(dy, Math.hypot(dx, dz)) + neig;
      if (Math.abs(az) > halbB || Math.abs(el) > halbH) continue;
      omega += (-dy / L) / (L * L); // Raumwinkel einer waagrechten Fläche von 1 m²
    }
    const bild = omega / (4 * Math.tan(halbB) * Math.tan(halbH)); // Anteil der Bildfläche (Näherung)
    summe += bild; summeU += nah;
    zeilen.push(`${lvl.id}: Start r=${Math.hypot(s.x, s.z).toFixed(0)} m, Boden ${(s.y - 3.2).toFixed(1)} m, nächstes Wasser ${nah.toFixed(0)} m, See ≈ ${(bild * 100).toFixed(1)} % des Bildes`);
  }
  console.log(`# Spiel-Teich r = ${R}: Mittel ${(summe / teich.length * 100).toFixed(1)} % des Bildes, nächstes Wasser im Mittel ${(summeU / teich.length).toFixed(0)} m`);
  console.log(zeilen.join('\n'));
}
