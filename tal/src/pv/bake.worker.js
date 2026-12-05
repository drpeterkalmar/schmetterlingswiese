// TAL: Arbeits-Thread der Tal-Probe, nach tal/ref/painted-valley/src/valley/bake.worker.js (Painted Valley, MIT,
// Copyright (c) 2026 Patch). Gleiche zwei Aufgaben (Boden in die Wiesen-Karten lesen, die Ebene malen), aber mit
// relativen Importpfaden, weil Module-Worker die Import-Map der Seite nicht kennen.
// W5 (Startzeit): zwei weitere Aufgaben – 'groundRows' (ein Band Zeilen des Bodens, damit mehrere Arbeits-Threads den
// Boden gleichzeitig lesen; dieselbe Rechnung wie bakeRows, nur in ein kleines Feld ab Zeile `from`) und 'horizont'
// (Punkte, Normalen und Landkarte der fernen Ebene, sonst auf dem Haupt-Thread in createHorizon); dazu in Teilen
// 'hzPunkte' (Punkte + Normalen) und 'farRows' (ein Band Zeilen der Landkarte) für die Aufgaben-Schlange in tal_w5.js.
import { bakeRows } from '../../ref/painted-valley/src/lib/bake.js';
import { heightAt, paint } from '../../ref/painted-valley/src/valley/world.js';
import { paintFloor } from './floor_worker.js';
import { horizontDaten, horizontPunkte, farMapZeilen } from './horizont_daten.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** wie bakeRows (lib/bake.js), aber Zeile j landet bei j - from (Feld nur für das eigene Band); x, z gleich gerechnet */
export function bakeRowsAb({ heightAt, paint, extentMin, texel, extentRes }, heights, map, from, to) {
  for (let j = from; j < to; j++) {
    for (let i = 0; i < extentRes; i++) {
      const x = extentMin[0] + (i + 0.5) * texel;
      const z = extentMin[1] + (j + 0.5) * texel;
      const k = i + (j - from) * extentRes;
      heights[k] = heightAt(x, z);
      const p = paint(x, z);
      map[k * 4] = Math.round(255 * clamp01(p.dry ?? 0.3));
      map[k * 4 + 1] = Math.round(255 * clamp01(p.growth ?? 1));
      map[k * 4 + 2] = Math.round(255 * clamp01(p.wet ?? 0));
      map[k * 4 + 3] = Math.round(255 * clamp01(p.flowers ?? 0));
    }
  }
}

// nur im Arbeits-Thread (Node-Tests importieren bakeRowsAb aus dieser Datei)
if (typeof self !== 'undefined' && typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => {
  const t0 = performance.now();
  if (data.job === 'ground') {
    const { extent, extentRes, centre } = data;
    const heights = new Float32Array(extentRes * extentRes);
    const map = new Uint8Array(extentRes * extentRes * 4);
    bakeRows({ heightAt, paint, extentMin: [centre[0] - extent / 2, centre[1] - extent / 2], texel: extent / extentRes, extentRes }, heights, map, 0, extentRes);
    self.postMessage({ heights, map, ms: performance.now() - t0 }, [heights.buffer, map.buffer]);
  } else if (data.job === 'groundRows') {
    const { extent, extentRes, centre, from, to } = data;
    const heights = new Float32Array((to - from) * extentRes);
    const map = new Uint8Array((to - from) * extentRes * 4);
    bakeRowsAb({ heightAt, paint, extentMin: [centre[0] - extent / 2, centre[1] - extent / 2], texel: extent / extentRes, extentRes }, heights, map, from, to);
    self.postMessage({ heights, map, from, to, ms: performance.now() - t0 }, [heights.buffer, map.buffer]);
  } else if (data.job === 'horizont') {
    const d = horizontDaten(data.inner);
    self.postMessage({ ...d, ms: performance.now() - t0 }, [d.positions.buffer, d.normals.buffer, d.far.buffer]);
  } else if (data.job === 'hzPunkte') {
    const d = horizontPunkte(data.inner);
    self.postMessage({ ...d, ms: performance.now() - t0 }, [d.positions.buffer, d.normals.buffer]);
  } else if (data.job === 'farRows') {
    const { size, from, to } = data;
    const far = farMapZeilen(size, new Uint8Array((to - from) * size * 4), from, to, from);
    self.postMessage({ far, from, to, ms: performance.now() - t0 }, [far.buffer]);
  } else if (data.job === 'floor') {
    const pixels = paintFloor(data.size);
    self.postMessage({ pixels, ms: performance.now() - t0 }, [pixels.buffer]);
  }
};
