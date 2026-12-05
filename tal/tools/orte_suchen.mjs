// W2: Orte der fünf Welten im Tal suchen und mit Zahlen begründen (ohne Browser, nur die Bodenfunktion des Spenders).
// Aufruf: nice -n 19 node tal/tools/orte_suchen.mjs [u v]   (ohne Argumente: Suche je Welt; mit u v: nur dieser Punkt)
// Je Kandidat (u, v = Meter talabwärts / nach rechts, Painted-Valley-Koordinaten über fromValley):
//   spanne85 / spanne108 = Höhenspanne des Bodens im Umkreis 85 m (Zielbereich der Missionen) / 108 m (Spielgrenze)
//   steil = größte Neigung im Umkreis 85 m (in %, aus 2-m-Differenzen), steil90 = 90-%-Quantil
//   see = kleinste tarnDistance im Umkreis 108 m (< 2,2 = Uferbereich des Bergsees), haus = Abstand zum nächsten Haus
//   (Dorf/Höfe/Mühle aus floor.js/world.js), baeume = Wäldchen-/Einzelbaum-Mittelpunkte aus trees.js im Umkreis 85 m
import { fromValley, heightAt, tarnDistance, TARN, VILLAGE, TREE } from '../ref/painted-valley/src/valley/world.js';

const FARMS = [[640, -370], [990, -90], [1040, -420], [748, 96], [1560, -150], [1320, 330]];
const MILL = [690, 150];
const HAEUSER = [VILLAGE, MILL, ...FARMS]; // (u, v); das Dorf ist 72 × 88 m groß → Abstand zur Dorfmitte − 60 m
// Wäldchen (u, v, Anzahl, Ausdehnung) und Einzelbäume aus tal/ref/painted-valley/src/valley/trees.js plant()
const COPSES = [[118, -104, 8, 15], [72, 70, 7, 13], [150, -245, 12, 26], [75, 228, 10, 24], [-165, 50, 16, 34], [340, -262, 12, 26],
  [300, 286, 10, 24], [-70, -228, 9, 22], [505, 100, 9, 20], [548, -40, 9, 20], [476, -176, 7, 16], [290, -130, 8, 17],
  [300, 150, 6, 13], [170, 70, 5, 10], [440, 185, 6, 14]];
const LONE = [[232, 98], [125, -62], [400, -112], [346, -36], [520, 30], [9, -13]];

export function bewerte(u, v, { R = 85, RG = 108 } = {}) {
  const [cx, cz] = fromValley(u, v);
  const h0 = heightAt(cx, cz);
  let lo85 = 1e9, hi85 = -1e9, lo = 1e9, hi = -1e9, see = 1e9;
  const steil = [];
  for (let r = 0; r <= RG; r += 4) {
    const n = Math.max(1, Math.round((2 * Math.PI * r) / 4));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const h = heightAt(x, z) - h0;
      lo = Math.min(lo, h); hi = Math.max(hi, h);
      see = Math.min(see, tarnDistance(x, z));
      if (r <= R) {
        lo85 = Math.min(lo85, h); hi85 = Math.max(hi85, h);
        const gx = (heightAt(x + 1, z) - heightAt(x - 1, z)) / 2, gz = (heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
        steil.push(Math.hypot(gx, gz) * 100);
      }
    }
  }
  steil.sort((a, b) => a - b);
  const haus = Math.min(...HAEUSER.map(([hu, hv], i) => Math.hypot(hu - u, hv - v) - (i === 0 ? 60 : 15)));
  const baeume = COPSES.filter(([cu, cv, , s]) => Math.hypot(cu - u, cv - v) < R + s).length + LONE.filter(([lu, lv]) => Math.hypot(lu - u, lv - v) < R).length;
  return { u, v, x: +cx.toFixed(1), z: +cz.toFixed(1), y: +h0.toFixed(2), spanne85: +(hi85 - lo85).toFixed(1), spanne108: +(hi - lo).toFixed(1),
    steil: +steil[steil.length - 1].toFixed(0), steil90: +steil[Math.floor(steil.length * 0.9)].toFixed(0), see: +see.toFixed(2), haus: Math.round(haus), baeume,
    rand: Math.round(Math.max(Math.abs(cx), Math.abs(cz)) + RG) };
}

// Uferlinie des Bergsees: Abstand vom Seemittelpunkt bis zur Wasserkante (Boden = Wasserspiegel) je Richtung
export function ufer() {
  const out = [];
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * 2 * Math.PI;
    let r = 0;
    while (r < 80 && heightAt(TARN.at[0] + Math.cos(a) * r, TARN.at[1] + Math.sin(a) * r) < TARN.level) r += 0.25;
    out.push(r);
  }
  return { min: Math.min(...out), max: Math.max(...out), mittel: out.reduce((s, r) => s + r, 0) / out.length, level: TARN.level };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = process.argv.slice(2).map(Number);
  if (arg.length === 2) { console.log(bewerte(arg[0], arg[1])); process.exit(0); }
  console.log('Bergsee-Ufer (m vom Mittelpunkt):', ufer());
  console.log('Probe-Start fromValley(-14, 22):', JSON.stringify(bewerte(-14, 22)));
  console.log('Probe-Teich fromValley(352, 30):', JSON.stringify(bewerte(352, 30)));
  console.log('Seemitte (415, 38):', JSON.stringify(bewerte(415, 38)));
  console.log('Großer Baum', TREE);
  // Suche: Raster 10 m, Rand des Bodens (Ausdehnung 1280 m um 0) mit Spielgrenze freihalten, kein Seeufer (außer Teich)
  const kand = [];
  for (let u = -200; u <= 520; u += 10) for (let v = -360; v <= 360; v += 10) {
    const b = bewerte(u, v, { RG: 108 });
    if (b.rand > 600 || b.haus < 150) continue;
    kand.push(b);
  }
  const zeig = (name, filt, sort) => { console.log('\n' + name); kand.filter(filt).sort(sort).slice(0, 6).forEach((b) => console.log(JSON.stringify(b))); };
  const flach = (a, b) => a.spanne85 + a.steil90 * 0.3 - (b.spanne85 + b.steil90 * 0.3);
  zeig('flach, ohne See, wenig Bäume (Sonnenblumenfeld)', (b) => b.see > 2.4 && b.baeume <= 1, flach);
  zeig('flach, ohne See, mit Wäldchen (Kirschblütenhain / Abend)', (b) => b.see > 2.4 && b.baeume >= 2, flach);
  zeig('flach, ohne See, insgesamt', (b) => b.see > 2.4, flach);
}
