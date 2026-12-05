// Ersatz für js/world/terrain.js im Tal (per Import-Map umgeleitet, die Spieldateien bleiben unverändert): Probe
// (tal/index.html) und echtes Spiel mit ?welt=tal (index.html, W2).
// Das Spiel rechnet in seinen eigenen Koordinaten (Ursprung = Mitte der Spielwiese, Boden dort ≈ 0 m, Flugdecke
// höchstens 46 m, Grenze 108 m um den Ursprung). Das Tal aus Painted Valley ist 2 km groß und liegt am Startpunkt
// 54 m hoch. Deshalb steht der Spiel-Ursprung an einem Ort O im Tal: Tal = Spiel + O. Die Spiel-Szene hängt beim
// Zeichnen am Ort O; die Kamera wird um O verschoben (tal/src/tal.js, tal/src/spiel/tal_kern.js).
import { heightAt as talHoeheAnalytisch, TARN, tarnDistance } from '../../ref/painted-valley/src/valley/world.js';

// Ort O (x, y, z) im Tal und die Bodenfunktion des Tals (bis die Wiese gebacken ist: die analytische)
export const ORT = { x: 0, y: 0, z: 0 };
let talBoden = talHoeheAnalytisch;
// W2: Spiel-Teich = Bergsee (nur in der Teich-Welt gesetzt): Radius des Spiel-Teichs (Kreis um den Ursprung) und Tiefe.
// Der Ursprung liegt dann in der Seemitte und O.y auf dem Wasserspiegel (Spiel: Wasser bei y = 0 wie im Spiel-Teich).
let SEE = null;

/** Setzt den Spiel-Ursprung auf den Talpunkt (x, z); y wird so gewählt, dass der Boden dort bei 0 liegt. */
export function setzeOrt(x, z, boden = talBoden) {
  talBoden = boden;
  ORT.x = x; ORT.z = z; ORT.y = boden(x, z);
  return ORT;
}
/** Bodenfunktion des Tals (field.heightAt: genau dort, wo das Gras steht). */
export function setzeBoden(boden) { talBoden = boden; }
/** W2 Teich-Welt: { r, tiefe } (Ursprung = Seemitte, O.y = Wasserspiegel) oder null (kein Teich). */
export function setzeSee(s) { SEE = s ? { r: s.r, tiefe: s.tiefe ?? 1.8, r2: (s.r * 1.05) ** 2 } : null; }

export function height(x, z) {
  const h = talBoden(x + ORT.x, z + ORT.z) - ORT.y;
  // W2: Wasser des Bergsees außerhalb des Spiel-Teich-Kreises (der See ist länglich, 17–44 m Uferabstand) zählt im
  // Spiel als Boden auf dem Wasserspiegel – dort legt das Spiel sonst Ziele/Blumen auf den Seegrund
  if (SEE && h < 0 && x * x + z * z > SEE.r2 && tarnDistance(x + ORT.x, z + ORT.z) < 1.1) return 0;
  return h;
}
export function normalAt(x, z, out) {
  const e = 0.5;
  return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
}
// Teich des Spiels (x, z, Radius, Tiefe) in Spielkoordinaten. Spiel mit ?welt=tal: nur in der Teich-Welt (setzeSee).
// Probe (tal/index.html, ohne setzeSee): der Bergsee, aber nur, wenn er im Spielfeld liegt. Sonst „kein Teich“
// (Radius 0): das Spiel verwirft bei einem Teich alle Blumen/Ziele unter 0,25 m Höhe (dort wäre Wasser), und vom Hang
// aus liegt fast das ganze Tal tiefer als der Ursprung → es gäbe kaum Blumen.
let probe = true;
export function spielModus() { probe = false; }
export function pond() {
  if (SEE) return [0, 0, SEE.r, SEE.tiefe];
  const x = TARN.at[0] - ORT.x, z = TARN.at[1] - ORT.z;
  return probe && Math.hypot(x, z) < 160 ? [x, z, 30, 1] : [x, z, 0, 0];
}
// Sand-/Pfad-Flecken der alten Wiese gibt es im Tal nicht
export function setPatch() {}
export function patchAmt() { return 0; }
export function setTerrain() {}
export function buildTerrain() { throw new Error('Tal: buildTerrain gibt es hier nicht (das Gelände malt Painted Valley)'); }
export function buildFar() { throw new Error('Tal: buildFar gibt es hier nicht (die Berge malt Painted Valley)'); }
