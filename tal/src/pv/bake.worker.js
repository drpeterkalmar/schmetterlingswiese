// TAL: Arbeits-Thread der Tal-Probe, nach tal/ref/painted-valley/src/valley/bake.worker.js (Painted Valley, MIT,
// Copyright (c) 2026 Patch). Gleiche zwei Aufgaben (Boden in die Wiesen-Karten lesen, die Ebene malen), aber mit
// relativen Importpfaden, weil Module-Worker die Import-Map der Seite nicht kennen.
import { bakeRows } from '../../ref/painted-valley/src/lib/bake.js';
import { heightAt, paint } from '../../ref/painted-valley/src/valley/world.js';
import { paintFloor } from './floor_worker.js';

self.onmessage = ({ data }) => {
  const t0 = performance.now();
  if (data.job === 'ground') {
    const { extent, extentRes, centre } = data;
    const heights = new Float32Array(extentRes * extentRes);
    const map = new Uint8Array(extentRes * extentRes * 4);
    bakeRows({ heightAt, paint, extentMin: [centre[0] - extent / 2, centre[1] - extent / 2], texel: extent / extentRes, extentRes }, heights, map, 0, extentRes);
    self.postMessage({ heights, map, ms: performance.now() - t0 }, [heights.buffer, map.buffer]);
  } else if (data.job === 'floor') {
    const pixels = paintFloor(data.size);
    self.postMessage({ pixels, ms: performance.now() - t0 }, [pixels.buffer]);
  }
};
