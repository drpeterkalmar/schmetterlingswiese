// W5 (Schalter ?welt=tal): Tempo und Start, ohne Browser.
//  - Automatik der Pixeldichte (tal/src/spiel/tal_w5_auto.js) mit künstlichen Bildzeiten: schwaches Gerät, gutes Gerät,
//    Ladephase, Tab im Hintergrund, Weltwechsel, Grenzfall genau 24 / knapp darunter, einzelne Ruckler, kein Hin und Her
//  - Boden auf mehrere Arbeits-Threads verteilt (bakeRowsAb) = bitgleich mit dem einen Job (bakeRows)
//  - Aufgaben-Schlange des ersten Starts (Haupt-Thread in Stücken) = Spender: Boden, Ebene, ferne Ebene (createHorizon) bitgleich
//  - Zwischenspeicher: Packen/Entpacken bitgleich, kaputter Eintrag wird erkannt
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./tal_aufloeser.mjs', import.meta.url);

const { neueAutomatik, AUTO_STUFEN, tiefer } = await import('../../tal/src/spiel/tal_w5_auto.js');

/** spielt Bilder ab: folge = [{ ms (Bildzeit), n (Anzahl), lage }]; gibt das Protokoll der Senkungen zurück */
function spiele(auto, folge, t0 = 10000) {
  let t = t0;
  const wechsel = [];
  for (const { ms, n, lage } of folge) {
    for (let i = 0; i < n; i++) {
      t += ms;
      const l = { flug: true, sichtbar: true, laden: false, seitWechselMs: 60000, ...lage };
      const neu = auto.bild(ms, l, t);
      if (neu) wechsel.push({ t, neu });
    }
  }
  return { wechsel, t };
}

test('Automatik: schwaches Gerät (20 Bilder/s im Flug) senkt 1,5 → 1,25 → 1,0 und bleibt dort', () => {
  const a = neueAutomatik({ start: 1.5 });
  const { wechsel } = spiele(a, [{ ms: 50, n: 20 * 60 }]); // eine Minute bei 20 Bildern/s
  assert.deepEqual(wechsel.map((w) => w.neu), [1.25, 1.0]);
  assert.equal(a.z.dpr, 1.0);
  // erste Senkung nach genau einem vollen Fenster (5 s), zweite frühestens nach Ruhe (2 s) + neuem Fenster (5 s)
  assert.ok(wechsel[0].t - 10000 >= 5000 && wechsel[0].t - 10000 <= 5100, 'erste Senkung nach 5 s: ' + (wechsel[0].t - 10000));
  assert.ok(wechsel[1].t - wechsel[0].t >= 6900, 'zweite Senkung frühestens 2 s Ruhe + 5 s Fenster später (ein Bild Toleranz): ' + (wechsel[1].t - wechsel[0].t));
  assert.equal(a.z.log.filter((e) => e.was === 'senke').length, 2);
});

test('Automatik: gutes Gerät (60 Bilder/s, einzelne Ruckler von 400 ms) bleibt bei 1,5', () => {
  const a = neueAutomatik({ start: 1.5 });
  const folge = [];
  for (let k = 0; k < 30; k++) folge.push({ ms: 16.7, n: 120 }, { ms: 400, n: 1 });
  const { wechsel } = spiele(a, folge);
  assert.equal(wechsel.length, 0);
  assert.equal(a.z.dpr, 1.5);
});

test('Automatik: Ladephase, Menü und Weltwechsel zählen nicht (langsam, aber kein Flug oder zu früh)', () => {
  const a = neueAutomatik({ start: 1.5 });
  const { wechsel } = spiele(a, [
    { ms: 200, n: 300, lage: { laden: true } }, // Tal im Bau: 5 Bilder/s, 60 s lang
    { ms: 100, n: 300, lage: { flug: false } }, // Menü/Karte/Pause: 10 Bilder/s
    { ms: 80, n: 37, lage: { seitWechselMs: 0 } }, // gleich nach einem Weltwechsel (≈ 3 s mit 12 Bildern/s)
    { ms: 16.7, n: 600 }, // danach flüssiger Flug
  ]);
  assert.equal(wechsel.length, 0, JSON.stringify(wechsel));
  assert.equal(a.z.dpr, 1.5);
});

test('Automatik: Tab im Hintergrund (nicht sichtbar, ein Bild von 30 s) senkt nicht', () => {
  const a = neueAutomatik({ start: 1.5 });
  const { wechsel } = spiele(a, [
    { ms: 16.7, n: 200 },
    { ms: 30000, n: 1 }, // erstes Bild nach der Rückkehr
    { ms: 500, n: 20, lage: { sichtbar: false } }, // gedrosselt im Hintergrund
    { ms: 16.7, n: 400 },
  ]);
  assert.equal(wechsel.length, 0);
  assert.equal(a.z.dpr, 1.5);
});

test('Automatik: Grenzfall – genau 24 Bilder/s senkt nicht, 23,5 senkt; 4,9 s schlecht senkt nicht', () => {
  const a = neueAutomatik({ start: 1.5 });
  assert.equal(spiele(a, [{ ms: 1000 / 24, n: 24 * 30 }]).wechsel.length, 0, 'genau 24');
  const b = neueAutomatik({ start: 1.5 });
  assert.equal(spiele(b, [{ ms: 1000 / 23.5, n: Math.ceil(23.5 * 5.2) }]).wechsel.length, 1, '23,5');
  const c = neueAutomatik({ start: 1.5 });
  // 4,9 s schlecht, dann eine Pause (Menü), dann 4,9 s schlecht: nie ein ganzes Fenster → keine Senkung
  assert.equal(spiele(c, [{ ms: 50, n: 98 }, { ms: 16.7, n: 10, lage: { flug: false } }, { ms: 50, n: 98 }]).wechsel.length, 0, 'nie 5 s am Stück');
});

test('Automatik: aus (auto=0), schon auf 1,0 oder gemerkter Wert – nie hoch', () => {
  const aus = neueAutomatik({ start: 1.5, an: false, grund: 'auto=0' });
  assert.equal(spiele(aus, [{ ms: 50, n: 2000 }]).wechsel.length, 0);
  assert.equal(aus.z.log[0].was, 'aus');
  const unten = neueAutomatik({ start: 1.0 });
  assert.equal(spiele(unten, [{ ms: 50, n: 2000 }]).wechsel.length, 0);
  // gemerkt 1,25 (Start dort): schwach → 1,0; danach 60 Bilder/s → bleibt 1,0 (steigt in der Sitzung nicht)
  const g = neueAutomatik({ start: 1.25 });
  const r = spiele(g, [{ ms: 50, n: 200 }, { ms: 16.7, n: 3000 }]);
  assert.deepEqual(r.wechsel.map((w) => w.neu), [1.0]);
  assert.equal(g.z.dpr, 1.0);
  assert.deepEqual(AUTO_STUFEN, [1.5, 1.25, 1.0]);
  assert.equal(tiefer(1.33), 1.25);
  assert.equal(tiefer(1.0), null);
});

test('Boden in Bändern (mehrere Arbeits-Threads) ist bitgleich mit dem ganzen Boden', async () => {
  const { bakeRows } = await import('../../tal/ref/painted-valley/src/lib/bake.js');
  const { bakeRowsAb } = await import('../../tal/src/pv/bake.worker.js');
  const { heightAt, paint } = await import('../../tal/ref/painted-valley/src/valley/world.js');
  for (const [R, E, teile] of [[160, 1280, 3], [128, 1280, 4], [96, 1000, 5]]) {
    const o = { heightAt, paint, extentMin: [-E / 2, -E / 2], texel: E / R, extentRes: R };
    const h1 = new Float32Array(R * R), m1 = new Uint8Array(R * R * 4);
    bakeRows(o, h1, m1, 0, R);
    const h2 = new Float32Array(R * R), m2 = new Uint8Array(R * R * 4), band = Math.ceil(R / teile);
    for (let from = 0; from < R; from += band) {
      const to = Math.min(R, from + band);
      const h = new Float32Array((to - from) * R), m = new Uint8Array((to - from) * R * 4);
      bakeRowsAb(o, h, m, from, to);
      h2.set(h, from * R); m2.set(m, from * R * 4);
    }
    assert.ok(Buffer.from(h1.buffer).equals(Buffer.from(h2.buffer)), `Höhen ${R}² in ${teile} Bändern`);
    assert.ok(Buffer.from(m1.buffer).equals(Buffer.from(m2.buffer)), `Wuchs-Karte ${R}² in ${teile} Bändern`);
  }
});

test('Aufgaben-Schlange (ohne Arbeits-Threads: Haupt-Thread in Stücken) = Spender: Boden, Ebene, ferne Ebene bitgleich', { timeout: 120000 }, async () => {
  const THREE = await import('three');
  const { createHorizon } = await import('../../tal/ref/painted-valley/src/valley/horizon.js');
  const { createHorizonAus } = await import('../../tal/src/pv/horizon_w5.js');
  const { rechnerStarten, horizontPunkte, farMapZeilen, horizontNormalen } = await import('../../tal/src/spiel/tal_w5.js');
  const { bakeRowsAb } = await import('../../tal/src/pv/bake.worker.js');
  const { bakeRows } = await import('../../tal/ref/painted-valley/src/lib/bake.js');
  const { heightAt, paint } = await import('../../tal/ref/painted-valley/src/valley/world.js');
  const { paintFloor } = await import('../../tal/ref/painted-valley/src/valley/floor.js');
  const GROUND = { extent: 1280, extentRes: 160, centre: [0, 0] };
  const T = { fehler: [] };
  const r = rechnerStarten({ GROUND, boden: 64, inner: 640 }, new Set(['boden', 'ebene', 'horizont']), T, { heightAt, paint, bakeRowsAb, farMapZeilen, ebeneHier: () => ({ pixels: paintFloor(64) }), punkteHier: (i) => horizontPunkte(i) });
  const [b, e, h] = await Promise.all([r.boden, r.ebene, r.horizont]);
  assert.equal(T.teile, 0, 'in Node gibt es keine Arbeits-Threads');
  assert.ok(T.stuecke.haupt >= 4 + 16 + 2, 'Haupt-Thread hat alle Aufgaben gerechnet: ' + JSON.stringify(T.stuecke));
  const gleich = (a, c) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(c.buffer, c.byteOffset, c.byteLength));
  const R = GROUND.extentRes, h1 = new Float32Array(R * R), m1 = new Uint8Array(R * R * 4);
  bakeRows({ heightAt, paint, extentMin: [-640, -640], texel: 1280 / R, extentRes: R }, h1, m1, 0, R);
  assert.ok(gleich(b.heights, h1) && gleich(b.map, m1), 'Boden');
  assert.ok(gleich(e.pixels, paintFloor(64)), 'Ebene');
  const field = { uniforms: { uExtentMin: { value: new THREE.Vector2(-640, -640) }, uExtentInv: { value: 1 / 1280 } } };
  const alt = createHorizon(field, 640), neu = createHorizonAus(field, h);
  assert.ok(gleich(alt.geometry.attributes.position.array, neu.geometry.attributes.position.array), 'Punkte');
  assert.ok(gleich(alt.geometry.attributes.normal.array, neu.geometry.attributes.normal.array), 'Normalen');
  assert.ok(gleich(alt.geometry.attributes.normal.array, horizontNormalen(h.positions, h.around, h.rings)), 'Normalen beim Laden aus dem Zwischenspeicher neu gerechnet');
  assert.ok(gleich(alt.geometry.index.array, neu.geometry.index.array), 'Indizes');
  assert.ok(gleich(alt.material.uniforms.tFar.value.image.data, neu.material.uniforms.tFar.value.image.data), 'Landkarte');
  assert.equal(alt.material.vertexShader, neu.material.vertexShader);
  assert.equal(alt.material.fragmentShader, neu.material.fragmentShader);
  for (const k of ['side', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'glslVersion']) assert.equal(alt.material[k], neu.material[k], k);
  assert.deepEqual(Object.keys(alt.material.uniforms), Object.keys(neu.material.uniforms));
});

test('Schatten der Figur: bis 1,5 m Flughöhe genau wie W3, darüber größer, leiser und vorgerückt', async () => {
  const { schattenForm, schattenVersatz, schattenVorne } = await import('../../tal/src/spiel/tal_w5.js');
  const r0 = 0.9, d0 = 0.72;
  const w3 = (h) => [r0 * Math.min(1.8, 1 + 0.04 * h), d0 * Math.min(1, Math.max(0.25, 1 - h / 22))];
  for (const h of [0, 0.3, 0.8, 1.2, 1.5]) {
    assert.deepEqual(schattenForm(h, r0, d0, true), w3(h), `Form bei ${h} m`);
    assert.equal(schattenVersatz(h, true), 1); assert.equal(schattenVorne(h, true), 0);
  }
  for (const h of [2, 3.8, 8, 20]) {
    assert.deepEqual(schattenForm(h, r0, d0, false), w3(h), 'aus = W3');
    assert.equal(schattenVorne(h, false), 0); assert.equal(schattenVersatz(h, false), 1);
    const [r, d] = schattenForm(h, r0, d0, true);
    // Runde 4: in Flughöhe größer als W3, aber leiser (höchstens so dunkel wie W3, mindestens die Hälfte davon)
    assert.ok(r > w3(h)[0] && d < d0 && d >= 0.5 * w3(h)[1], `größer, nie so dunkel wie am Boden, mindestens halb so dunkel wie W3 bei ${h} m`);
    if (h <= 8) assert.ok(d <= w3(h)[1], `in üblicher Flughöhe leiser als W3 bei ${h} m`); // ganz oben hält dMin ihn sichtbar
    assert.ok(schattenVorne(h, true) > 0 && schattenVorne(h, true) <= 3.5);
  }
});

test('ferne Ebene nur im Bild: gleiche Dreiecke, und jedes Dreieck mit einer Ecke im Sichtkegel wird gezeichnet', { timeout: 120000 }, async () => {
  const THREE = await import('three');
  const { horizontPunkte } = await import('../../tal/src/pv/horizont_daten.js');
  const { horizontIndizes } = await import('../../tal/src/pv/horizont_daten.js');
  const { horizontSichtEinrichten, horizontSichtTest } = await import('../../tal/src/spiel/tal_w5.js');
  const d = horizontPunkte(640);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
  g.setIndex(new THREE.BufferAttribute(horizontIndizes(d.around, d.rings), 1));
  const alt = g.index.array.slice();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const stat = horizontSichtEinrichten(mesh);
  const neu = g.index.array;
  const tri = (arr) => { const out = []; for (let t = 0; t < arr.length; t += 3) out.push(arr[t] + ',' + arr[t + 1] + ',' + arr[t + 2]); return out.sort(); };
  assert.deepEqual(tri(neu), tri(alt), 'dieselben Dreiecke (nur umsortiert)');
  const pos = d.positions, cam = new THREE.PerspectiveCamera(62, 844 / 390, 0.12, 40000), fr = new THREE.Frustum(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  let geprueft = 0, gespart = 0;
  for (const [ox, oz, oy] of [[0, 0, 30], [415, 38, 25], [-110, 110, 40], [260, -260, 20]]) {
    for (let k = 0; k < 8; k++) {
      cam.position.set(ox, oy, oz); cam.rotation.set(-0.15, (k / 8) * Math.PI * 2 + 0.2, 0, 'YXZ'); cam.updateMatrixWorld();
      const bereiche = horizontSichtTest(cam);
      m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m);
      const gezeichnet = (t) => bereiche.some(([a, b]) => t >= a && t < b);
      let n = 0;
      for (let t = 0; t < neu.length / 3; t++) {
        let drin = false;
        for (let c = 0; c < 3 && !drin; c++) { const i = neu[t * 3 + c]; v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); drin = fr.containsPoint(v); }
        if (drin) { geprueft++; assert.ok(gezeichnet(t), `Dreieck ${t} im Bild, aber nicht gezeichnet (Blick ${k}, Ort ${ox},${oz})`); }
        if (!gezeichnet(t)) n++;
      }
      gespart += n / (neu.length / 3);
    }
  }
  console.log(`# ferne Ebene: ${stat.dreiecke} Dreiecke, ${geprueft} Dreiecke im Bild geprüft, im Mittel ${(100 * gespart / 32).toFixed(0)} % nicht gezeichnet`);
  assert.ok(gespart / 32 > 0.3, 'spart im Mittel mehr als 30 %');
});

test('Zwischenspeicher: Packen/Entpacken bitgleich, kaputter Eintrag erkannt', async () => {
  const { packe, entpacke, pruefsumme } = await import('../../tal/src/spiel/tal_w5.js');
  const f = new Float32Array(50000); for (let i = 0; i < f.length; i++) f[i] = Math.sin(i / 300) * 40 + i * 1e-4;
  const u = new Uint8Array(70001); for (let i = 0; i < u.length; i++) u[i] = (i * 7) % 13 === 0 ? 255 : i & 3;
  for (const arr of [f, u]) {
    const p = await packe(arr);
    assert.equal(p.art, 'gz');
    const zur = await entpacke(p);
    assert.equal(zur.constructor, arr.constructor);
    assert.ok(Buffer.from(zur.buffer, zur.byteOffset, zur.byteLength).equals(Buffer.from(arr.buffer)), 'bitgleich');
    // ein Byte verfälscht (nach dem Entpacken) → Prüfsumme schlägt an
    const roh = new Uint8Array(await new Response(new Blob([p.buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    roh[roh.length >> 1] ^= 1;
    const kaputt = { ...p, buf: (await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()) };
    await assert.rejects(() => entpacke(kaputt), /Prüfsumme/);
  }
  assert.notEqual(pruefsumme(new Uint8Array([1, 2, 3, 4, 5])), pruefsumme(new Uint8Array([1, 2, 3, 4, 6])));
});
