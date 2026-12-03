// Node-Hilfe für die Zählskripte: löst den nackten Import 'three' auf lib/three.module.min.js auf (wie die Import-Map
// der Probe) und stellt ein Mini-DOM bereit (2D-Canvas-Attrappe), damit die Bau-Funktionen von Spiel und Insect World
// ohne Browser laufen. Aufruf: node --import ./tal/tools/node_hilfe.mjs tal/tools/zaehle.mjs
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const three = pathToFileURL(join(dirname(new URL(import.meta.url).pathname), '..', '..', 'lib', 'three.module.min.js')).href;
const hook = `export async function resolve(spec, ctx, next) { return spec === 'three' ? { url: ${JSON.stringify(three)}, shortCircuit: true } : next(spec, ctx); }`;
register('data:text/javascript,' + encodeURIComponent(hook), import.meta.url);

const stub = () => new Proxy(function () {}, { get: (t, k) => (k === 'data' ? new Uint8ClampedArray(64 * 64 * 4) : k === 'width' || k === 'height' ? 64 : stub()), apply: () => stub(), set: () => true });
const ctx = new Proxy({}, {
  get: (t, k) => (k === 'getImageData' || k === 'createImageData' ? (x, y, w = 64, h = 64) => ({ data: new Uint8ClampedArray((w || 64) * (h || 64) * 4), width: w, height: h }) : k === 'canvas' ? null : typeof k === 'string' ? () => stub() : undefined),
  set: () => true,
});
globalThis.document = { createElement: () => ({ width: 64, height: 64, getContext: () => ctx, style: {} }) };
globalThis.location = { search: '' };
globalThis.window = globalThis;
