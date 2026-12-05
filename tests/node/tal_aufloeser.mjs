// Modul-Auflöser für Node-Tests des Tals (W2): leitet dieselben Module um wie die Import-Map von index.html mit ?welt=tal.
// Wird von tests/node/test_tal_welt.mjs registriert (zusätzlich zu aufloeser.mjs aus umgebung.mjs).
const BASE = new URL('../../', import.meta.url);
const u = (p) => new URL(p, BASE).href;
const MAP = {
  [u('js/world/terrain.js')]: u('tal/src/spiel/terrain_tal.js'),
  [u('js/world/world.js')]: u('tal/src/spiel/world_tal.js'),
  [u('js/engine/renderer.js')]: u('tal/src/spiel/renderer_tal.js'),
  [u('tal/ref/painted-valley/src/lib/frame.js')]: u('tal/src/pv/frame.js'),
};
export async function resolve(spec, ctx, next) {
  const r = await next(spec, ctx);
  const ziel = MAP[r.url];
  return ziel ? { ...r, url: ziel, shortCircuit: true } : r;
}
