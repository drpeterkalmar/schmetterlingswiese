// TAL W5: Kopie von tal/ref/painted-valley/src/valley/horizon.js (Painted Valley, MIT, Copyright (c) 2026 Patch).
// Shader und Material unverändert; die Rechnung (Punkte, Normalen, Landkarte) kommt fertig aus horizont_daten.js
// (Arbeits-Thread oder Zwischenspeicher) statt auf dem Haupt-Thread. Nur mit ?welt=tal und W5 an (tal_kern.js).
// What lies past the field's own ground, out to where the painted backdrop takes over: the valley's plain, with
// forest in masses, meadows between, a river winding through and fields round a hamlet. It is real ground, so it
// shifts as you walk; what stands on it (farwoods.js) is cheap. At its inner edge it is the same grass, lit the
// same way, as the ground it meets; at its outer edge it is lost in the same haze as the backdrop.
import * as THREE from 'three';
import { COMMON, LEAF_LIGHT } from '../../ref/painted-valley/src/lib/index.js';
import { HERO } from '../../ref/painted-valley/src/valley/world.js';
import { horizontIndizes } from './horizont_daten.js';

/** How far the plain reaches, metres. The backdrop begins a little inside this. */
export const REACH = 6200;

const vertex = /* glsl */ `
out vec3 vWorld;
out vec3 vNormal;
void main() {
  vWorld = position;
  vNormal = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
${COMMON}
${LEAF_LIGHT}
layout(location = 0) out vec4 outC;
in vec3 vWorld;
in vec3 vNormal;
uniform sampler2D tFar;     // forest, fields, over the square the plain covers
uniform float uFarInv;      // 1 / that square's side
uniform vec2 uAlong;        // the way the valley runs

// The river's middle: metres right of the valley's line at u metres down it (world.js riverLine).
float riverLine(float u) {
  return 60.0 + 330.0 * sin(u / 520.0 + 0.6) + 80.0 * sin(u / 170.0 + 2.0) + 900.0 * exp(-max(u, -400.0) / 350.0);
}

void main() {
  vec3 N = normalize(vNormal);
  if (N.y < 0.0) N = -N;
  vec2 xz = vWorld.xz;
  float dist = distance(vWorld, uCamPos);
  vec3 V = normalize(uCamPos - vWorld);
  float cloud = cloudAt(xz);
  float rel = slopeRel(N);
  float sunny = cloud * slopeSun(rel);

  // near: the meadow, exactly as the field's own ground paints it far off
  // the farmland, as it is painted (floor.js): fields, hedges, the road
  vec4 fl = floorAt(xz);
  float sx = strokeCoord(vWorld);
  float sw = fwidth(sx);
  float sy = strokeCoord2(xz);
  float syw = fwidth(sy);
  vec2 hq = heroAngle(vWorld);
  vec2 hw = fwidth(hq);
  vec3 g = paintGround(mix(meadowGreen(0.6 + (rel - 0.5) * 0.4), fl.rgb, fl.a), xz, dist, 0.0);
  g = heroPaint(landStrokes(landStrokes(g, xz, dist, sx, sw), xz, dist, sy, syw), vWorld, hq, hw, dist);
  vec3 near = g * meadowLight(sunny);

  vec4 a = texture(tNoiseHi, xz / 2300.0);
  vec4 b = texture(tNoiseHi, xz / 810.0 + 0.31);
  vec4 c = texture(tNoiseHi, xz / 230.0 + 0.57);
  vec4 e = texture(tNoiseHi, xz / 47.0 + 0.13);
  vec4 far4 = texture(tFar, xz * uFarInv + 0.5);

  // meadow: the same greens in broad soft patches, yellower on the rises, with a brush's streaks in it
  vec3 col = meadowGreen(0.5 + 0.2 * smoothstep(0.3, 0.7, a.g) + (rel - 0.5) * 0.4);

  col = paintGround(mix(col, fl.rgb, fl.a), xz, dist, 0.0);
  col = heroPaint(landStrokes(landStrokes(col, xz, dist, sx, sw), xz, dist, sy, syw), vWorld, hq, hw, dist);

  // forest floor: dark under the trees that stand on it, its edge ragged
  float forest = smoothstep(0.38, 0.62, far4.r + (c.r - 0.5) * 0.34 + (e.g - 0.5) * 0.2);
  col = mix(col, mix(vec3(0.03, 0.14, 0.07), vec3(0.06, 0.2, 0.08), e.b), forest);

  float sun = max(dot(N, uSunDir), 0.0);
  // (green land seen from far off is lit a little from every side)
  vec3 far = col * meadowLight(sunny);

  // the river: it holds the pale sky low down, and the sun where the sun is
  float u = dot(xz, uAlong);
  float v = dot(xz, vec2(-uAlong.y, uAlong.x));
  float slope = (330.0 / 520.0) * cos(u / 520.0 + 0.6) + (80.0 / 170.0) * cos(u / 170.0 + 2.0) - (u > -400.0 ? (900.0 / 350.0) * exp(-u / 350.0) : 0.0);
  float rd = abs(v - riverLine(u)) / sqrt(1.0 + slope * slope);
  float width = 15.0 + 8.0 * b.g + max(u, 0.0) * 0.0045;
  float water = (1.0 - smoothstep(width - 2.5, width + 1.5, rd + (e.a - 0.5) * 5.0)) * (1.0 - smoothstep(-2.0, 6.0, vWorld.y + u * 0.0035));
  // (a pale shingle bank on the inside of its bends)
  far = mix(far, vec3(0.62, 0.6, 0.48) * (uSunColor * 0.35 * cloud + uSkyColor * 0.5), (1.0 - smoothstep(width + 2.0, width + 9.0, rd)) * step(0.55, b.r) * 0.8);
  vec3 R = reflect(-V, vec3(0.0, 1.0, 0.0));
  vec3 mirror = mix(uFogColor * 1.08, uSkyColor * 1.45, smoothstep(0.0, 0.5, R.y)) + uSunColor * pow(max(dot(R, uSunDir), 0.0), 90.0) * 0.5;
  far = mix(far, mirror, water);

  vec3 outCol = mix(near, far, smoothstep(650.0, 1400.0, dist));
  outC = vec4(applyFog(outCol, vWorld), mix(1.0, 0.4, smoothstep(520.0, 700.0, dist)));
}
`;

/** wie createHorizon(field, inner), aber mit fertigen Daten aus horizontDaten(inner) */
export function createHorizonAus(field, d) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(horizontIndizes(d.around, d.rings), 1));
  geometry.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3));
  const far = new THREE.DataTexture(d.far, 1024, 1024, THREE.RGBAFormat, THREE.UnsignedByteType);
  far.minFilter = far.magFilter = THREE.LinearFilter;
  far.needsUpdate = true;
  const uniforms = { ...field.uniforms, tFar: { value: far }, uFarInv: { value: 1 / (REACH * 2) }, uAlong: { value: new THREE.Vector2(HERO[0], HERO[1]) } };
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 12 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
