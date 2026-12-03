// Zählt Geometrie und Materialien: die sechs Spielfiguren der Wiese, Bär/Capybara, die Wiesen-Blumen und die fünf
// Insect-World-Arten (vor/nach dem Verschmelzen). Prüft auch, ob alle Figuren-Shader die Stelle haben, an der die Probe
// das Alpha für den Tal-Zeichner setzt. Aufruf (Wurzel des Arbeitsbaums):
//   node --import ./tal/tools/node_hilfe.mjs tal/tools/zaehle.mjs
const { Player } = await import('../../js/actors/player.js');
const { fullLook } = await import('../../js/actors/characters.js');
const { Animals } = await import('../../js/actors/npcs.js');
const { buildFlowers } = await import('../../js/world/nature.js');
const { WORLDS } = await import('../../js/game/worlds.js');
const { baueInsekten } = await import('../src/insekten.js');
const THREE = await import('three');

const ANKER = 'gl_FragColor = vec4(c, clamp(vCol.a + uEmis, 0.0, 1.0));';
function zaehle(root) {
  let tris = 0, meshes = 0;
  const mats = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    meshes++;
    const g = o.geometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    for (const m of [].concat(o.material || [])) if (m) mats.add(m);
  });
  const ohne = [...mats].filter((m) => m.fragmentShader && !m.fragmentShader.includes(ANKER) && !m.transparent);
  return { dreiecke: Math.round(tris), meshes, materialien: mats.size, ohneAnker_deckend: ohne.length };
}
const g = new THREE.Group();
const p = new Player(g);
for (const fig of ['schmetterling', 'marienkaefer', 'biene', 'libelle', 'hummel', 'mondfalter']) {
  p.setCharacter(fig, fullLook(fig, {}));
  console.log('Figur', fig.padEnd(14), JSON.stringify(zaehle(g)));
}
let z = 7;
const rnd = () => ((z = (z * 16807) % 2147483647) / 2147483647);
const an = new Animals(null);
an.setup([{ kind: 'baer', x: 3, z: 3, roam: 2, scale: 1 }, { kind: 'capy', x: 5, z: 3, roam: 2, scale: 1 }], rnd);
console.log('Tiere Bär+Capybara', JSON.stringify(zaehle(an.group)));
console.log('Wiesen-Blumen (1100)', JSON.stringify(zaehle(buildFlowers(WORLDS[0], rnd, 1100))));
const P = [0, 1, 2, 3, 4].map((i) => ({ x: i, y: 1, z: 0, yaw: 0 }));
for (const v of [false, true]) {
  const r = baueInsekten(P, null, { verschmelzen: v });
  console.log('Insekten verschmelzen=' + v, JSON.stringify(zaehle(r.group)), JSON.stringify(r.stats.arten.map((a) => [a.id, a.dreiecke, a.meshes])), 'Transmission-Materialien:', r.stats.transmission);
}
