// Ersatz für js/world/terrain.js in der Tal-Probe (per Import-Map umgeleitet, die Spieldateien bleiben unverändert).
// Das Spiel rechnet in seinen eigenen Koordinaten (Ursprung = Mitte der Spielwiese, Boden dort ≈ 0 m, Flugdecke
// höchstens 46 m, Grenze 108 m um den Ursprung). Das Tal aus Painted Valley ist 2 km groß und liegt am Startpunkt
// 54 m hoch. Deshalb steht der Spiel-Ursprung an einem Ort O im Tal: Tal = Spiel + O. Die Spielfiguren hängen in
// einer Gruppe, die um O verschoben ist; die Kamera wird nach player.updateCamera() um O verschoben.
import { heightAt as talHoeheAnalytisch, TARN } from '../../ref/painted-valley/src/valley/world.js';

// Ort O (x, y, z) im Tal und die Bodenfunktion des Tals (bis die Wiese gebacken ist: die analytische)
export const ORT = { x: 0, y: 0, z: 0 };
let talBoden = talHoeheAnalytisch;

/** Setzt den Spiel-Ursprung auf den Talpunkt (x, z); y wird so gewählt, dass der Boden dort bei 0 liegt. */
export function setzeOrt(x, z, boden = talBoden) {
  talBoden = boden;
  ORT.x = x; ORT.z = z; ORT.y = boden(x, z);
  return ORT;
}
/** Bodenfunktion des Tals (field.heightAt: genau dort, wo das Gras steht). */
export function setzeBoden(boden) { talBoden = boden; }

export function height(x, z) { return talBoden(x + ORT.x, z + ORT.z) - ORT.y; }
export function normalAt(x, z, out) {
  const e = 0.5;
  return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
}
// Teich des Spiels = Bergsee des Tals (x, z, Radius, Tiefe) in Spielkoordinaten
export function pond() { return [TARN.at[0] - ORT.x, TARN.at[1] - ORT.z, 36, 1]; }
// Was das Spiel sonst aus terrain.js holt, braucht die Probe nicht (world.js wird nicht geladen)
export function setPatch() {}
export function patchAmt() { return 0; }
export function setTerrain() {}
export function buildTerrain() { throw new Error('Tal-Probe: buildTerrain gibt es hier nicht (das Gelände malt Painted Valley)'); }
export function buildFar() { throw new Error('Tal-Probe: buildFar gibt es hier nicht (die Berge malt Painted Valley)'); }
