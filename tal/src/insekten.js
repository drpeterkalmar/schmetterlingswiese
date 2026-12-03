// Insect-World-Insekten als Mitbewohner der Tal-Probe: fünf Arten aus dem portierten Code (tal/src/insektenwelt/,
// MIT, Copyright (c) 2026 xr843), ohne React, in reinem three.js. Hier nur: Materialien spieltauglich machen
// (kein Transmissions-Pass, Alpha für das Malfinish), auf Spielgröße bringen, schweben und flattern lassen.
import * as THREE from 'three';
import { buildMonarchButterfly } from './insektenwelt/monarch-butterfly.js';
import { buildBumblebee } from './insektenwelt/bumblebee.js';
import { buildHoneybee } from './insektenwelt/honeybee.js';
import { buildLadybird } from './insektenwelt/ladybird.js';
import { buildDragonfly } from './insektenwelt/dragonfly.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

export const ARTEN = [
  { id: 'monarch', name: 'Monarchfalter', bau: buildMonarchButterfly, groesse: 0.55, flug: 9 },
  { id: 'hummel', name: 'Hummel', bau: buildBumblebee, groesse: 0.32, flug: 28 },
  { id: 'biene', name: 'Honigbiene', bau: buildHoneybee, groesse: 0.3, flug: 30 },
  { id: 'marienkaefer', name: 'Marienkäfer', bau: buildLadybird, groesse: 0.24, flug: 22 },
  { id: 'libelle', name: 'Libelle', bau: buildDragonfly, groesse: 0.6, flug: 24 },
];

/**
 * Macht die PBR-Materialien des Spenders tauglich für den Tal-Zeichner:
 *  - transmission (Flügelhäute) erzwingt in three einen zweiten Szenen-Durchgang (die ganze Wiese noch einmal!) →
 *    aus, dafür halbdurchsichtig
 *  - deckende Teile schreiben Alpha 0,5: das Malfinish lässt sie scharf (Painted Valley: Alpha < 0,6 = nicht malen)
 */
function spieltauglich(group, stats) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    stats.meshes++;
    const g = o.geometry;
    stats.dreiecke += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    o.castShadow = o.receiveShadow = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.tal) continue;
      m.userData.tal = true;
      if (m.transmission > 0) {
        stats.transmission++;
        m.transmission = 0;
        m.transparent = true;
        m.opacity = Math.min(m.opacity ?? 1, 0.42);
        m.depthWrite = false;
      }
      if (!m.transparent) {
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a = 0.5; // TAL: nicht übermalen');
        };
        m.needsUpdate = true;
      }
    }
  });
}

/**
 * Draw-Calls sparen: alle starren Teile (alles außer den Flügeln, die schlagen) je Material zu einem Mesh verschmelzen.
 * Der Spender baut jede Art aus 50–290 Einzel-Meshes (Beinglieder, Fühlerringe, Härchen …).
 */
function zusammenfassen(model) {
  const root = model.group;
  root.updateMatrixWorld(true);
  // je Flügel-Gelenk (schlägt) und für den starren Rest getrennt verschmelzen, jeweils im eigenen Raum des Knotens
  const knoten = [...(model.rig?.wings || []).map((w) => w.pivot), root];
  const vergeben = new Set();
  let vorher = 0, nachher = 0;
  for (const k of knoten) {
    const inv = new THREE.Matrix4().copy(k.matrixWorld).invert();
    const gruppen = new Map();
    const weg = [];
    k.traverse((o) => {
      if (!o.isMesh || vergeben.has(o) || Array.isArray(o.material)) return;
      if (k === root && knoten.some((w) => w !== root && isUnder(o, w))) return;
      const g = o.geometry;
      const sig = Object.keys(g.attributes).sort().join(',') + (g.index ? '|i' : '|n');
      const key = o.material.uuid + '|' + sig;
      if (!gruppen.has(key)) gruppen.set(key, { mat: o.material, list: [] });
      const gg = g.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      for (const a of Object.keys(gg.morphAttributes)) delete gg.morphAttributes[a];
      gruppen.get(key).list.push(gg);
      weg.push(o);
      vergeben.add(o);
    });
    for (const { mat, list } of gruppen.values()) {
      const merged = list.length > 1 ? mergeGeometries(list, false) : list[0];
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.renderOrder = mat.transparent ? 2 : 0;
      k.add(mesh);
      vergeben.add(mesh);
      nachher++;
    }
    for (const o of weg) o.parent && o.parent.remove(o);
    vorher += weg.length;
  }
  return { vorher, nachher };
}
function isUnder(o, k) {
  for (let p = o.parent; p; p = p.parent) if (p === k) return true;
  return false;
}

/** Ein sanftes Himmel-/Boden-Umgebungslicht für die glänzenden Panzer (sonst spiegeln sie schwarz). */
export function umgebung(renderer, himmel = new THREE.Color(0.55, 0.7, 0.95), boden = new THREE.Color(0.2, 0.3, 0.12)) {
  const w = 64, h = 32, d = new Uint8Array(w * h * 4);
  const c = new THREE.Color();
  for (let j = 0; j < h; j++) {
    const v = 1 - (j + 0.5) / h; // 1 oben
    c.copy(boden).lerp(himmel, THREE.MathUtils.smoothstep(v, 0.42, 0.62));
    if (v > 0.5) c.lerp(new THREE.Color(0.9, 0.95, 1.0), Math.pow((v - 0.5) * 2, 3) * 0.4);
    for (let i = 0; i < w; i++) {
      const k = (i + j * w) * 4;
      d[k] = Math.min(255, c.r * 255); d[k + 1] = Math.min(255, c.g * 255); d[k + 2] = Math.min(255, c.b * 255); d[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(d, w, h);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromEquirectangular(tex).texture;
  pm.dispose(); tex.dispose();
  return env;
}

/**
 * @param plaetze [{x, y, z, yaw}] in Spielkoordinaten (Mitte des Schwebens), je Art einer
 * @param envMap Umgebungslicht (scene.environment gilt hier nicht, die Wiese hat keine three-Lichter)
 */
export function baueInsekten(plaetze, envMap, { verschmelzen = true } = {}) {
  const group = new THREE.Group();
  const stats = { meshes: 0, dreiecke: 0, transmission: 0, ms: 0, arten: [] };
  const list = [];
  ARTEN.forEach((A, i) => {
    const P = plaetze[i % plaetze.length];
    const t0 = performance.now();
    const model = A.bau();
    const vor = { meshes: stats.meshes, dreiecke: stats.dreiecke };
    const zf = verschmelzen ? zusammenfassen(model) : null;
    spieltauglich(model.group, stats);
    model.group.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && 'envMap' in m) { m.envMap = envMap; m.envMapIntensity = 0.8; } });
    const holder = new THREE.Group(); // Spender-Achsen: +X vorn, +Y oben, +Z rechts → Spiel: vorn = +Z
    const k = A.groesse / Math.max(1e-3, model.radius);
    model.group.scale.multiplyScalar(1);
    holder.add(model.group);
    holder.scale.setScalar(k);
    const turn = new THREE.Group();
    turn.add(holder);
    holder.rotation.y = -Math.PI / 2; // +X des Spenders → +Z
    turn.position.set(P.x, P.y, P.z);
    turn.rotation.y = P.yaw ?? 0;
    group.add(turn);
    const ms = performance.now() - t0;
    stats.ms += ms;
    stats.arten.push({ id: A.id, dreiecke: Math.round(stats.dreiecke - vor.dreiecke), meshes: stats.meshes - vor.meshes, ms: Math.round(ms), verschmolzen: zf });
    list.push({ A, model, turn, home: new THREE.Vector3(P.x, P.y, P.z), ph: i * 1.7, yaw0: P.yaw ?? 0 });
  });
  return {
    group,
    list,
    stats,
    /** Schweben (Acht über dem Platz) und Flügelschlag über die Gelenke des Spenders (rig.wings). */
    update(dt, t, frei = false) {
      for (const it of list) {
        const { turn, home, A, model } = it;
        const s = t * 0.6 + it.ph;
        if (!frei) {
          if (A.flug > 0) turn.position.set(home.x + Math.sin(s) * 0.35, home.y + Math.sin(s * 2.1) * 0.12, home.z + Math.sin(s * 2) * 0.18);
          turn.rotation.y = it.yaw0 + Math.sin(s * 0.7) * 0.25;
        }
        const wings = model.rig?.wings || [];
        for (const w of wings) {
          const a = A.flug > 0 ? Math.sin(t * A.flug + (w.role === 'hind' ? 0.6 : 0)) * (A.id === 'monarch' ? 0.55 : 0.35) : 0;
          w.pivot.rotation.x = w.rest.x + a * w.side;
        }
      }
    },
  };
}
