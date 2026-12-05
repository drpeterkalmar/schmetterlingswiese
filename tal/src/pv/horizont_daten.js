// TAL W5: die Rechnung von createHorizon (tal/ref/painted-valley/src/valley/horizon.js, Painted Valley, MIT,
// Copyright (c) 2026 Patch) ohne Shader und ohne Material, damit sie im Arbeits-Thread laufen und im Zwischenspeicher
// liegen kann: Punkte, Normalen (three computeVertexNormals) und die Landkarte der fernen Ebene (farMap). Die Schleifen
// sind Zeichen für Zeichen die des Spenders; das Ergebnis ist bitgleich (Node-Test tests/node/test_tal_w5.mjs).
// Relativer three-Import: Module-Worker kennen die Import-Map der Seite nicht.
import * as THREE from '../../../lib/three.module.min.js';
import { fieldsAt, forestAt, heightAt } from '../../ref/painted-valley/src/valley/world.js';

/** wie horizon.js REACH */
export const REACH = 6200;

/** Indizes des Rings (billig, deshalb nicht im Zwischenspeicher) */
export function horizontIndizes(around = 1440, rings = 120) {
  const indices = new Uint32Array(rings * around * 6);
  let q = 0;
  for (let k = 0; k < rings; k++) {
    for (let i = 0; i < around; i++) {
      const a = k * around + i;
      const b = k * around + ((i + 1) % around);
      indices[q++] = a;
      indices[q++] = a + around;
      indices[q++] = b;
      indices[q++] = b;
      indices[q++] = a + around;
      indices[q++] = b + around;
    }
  }
  return indices;
}

/** Zeilen from..to der Landkarte (horizon.js farMap) in data; Zeile j landet bei j - ab (ab = 0: ganzes Feld) */
export function farMapZeilen(size, data, from, to, ab = 0) {
  const side = REACH * 2;
  for (let j = from; j < to; j++) {
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size - 0.5) * side;
      const z = ((j + 0.5) / size - 0.5) * side;
      const k = (i + (j - ab) * size) * 4;
      data[k] = 255 * forestAt(x, z);
      data[k + 1] = 255 * fieldsAt(x, z);
      data[k + 3] = 255;
    }
  }
  return data;
}
/** Landkarte der fernen Ebene (horizon.js farMap): Wald rot, Felder grün */
export function farMapDaten(size = 1024) {
  return farMapZeilen(size, new Uint8Array(size * size * 4), 0, size);
}

/** Punkte, Normalen und Landkarte wie createHorizon(field, inner) */
export function horizontDaten(inner = 512) {
  return { ...horizontPunkte(inner), far: farMapDaten() };
}
/** nur Punkte und Normalen (ohne Landkarte) */
export function horizontPunkte(inner = 512) {
  const around = 1440;
  const rings = 120;
  const edge = inner - 6;
  const reach = REACH / edge;
  const positions = new Float32Array(around * (rings + 1) * 3);
  let p = 0;
  for (let k = 0; k <= rings; k++) {
    const scale = Math.pow(reach, k / rings);
    for (let i = 0; i < around; i++) {
      const t = (i / around) * 4;
      const side = Math.floor(t);
      const u = (t - side) * 2 - 1;
      let x = side === 0 ? u : side === 1 ? 1 : side === 2 ? -u : -1;
      let z = side === 0 ? -1 : side === 1 ? u : side === 2 ? 1 : -u;
      const round = Math.min(1, k / (rings * 0.4));
      const len = Math.hypot(x, z);
      x *= edge * scale * (1 + (1 / len - 1) * round);
      z *= edge * scale * (1 + (1 / len - 1) * round);
      positions[p++] = x;
      const out = Math.min(1, Math.max(0, (Math.hypot(x, z) - 4000) / 2000));
      positions[p++] = heightAt(x, z) * (1 - 0.9 * out * out * (3 - 2 * out));
      positions[p++] = z;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(horizontIndizes(around, rings), 1));
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal').array;
  return { positions, normals, around, rings };
}
