// Downloadgröße der Tal-Probe ohne Browser: folgt allen Modul-Importen ab tal/src/tal.js (mit der Import-Map aus
// tal/index.html), dem Arbeits-Thread und den Bildern, die geladen werden. Zählt Rohgröße und gzip-Größe (GitHub Pages
// liefert JS/HTML/JSON gzip-komprimiert aus, JPG/PNG nicht).  Aufruf: node tal/tools/groesse.mjs [himmel=<name>]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..', '..');
const html = readFileSync(join(ROOT, 'tal/index.html'), 'utf8');
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const base = join(ROOT, 'tal');
const MAP = new Map(Object.entries(map).map(([k, v]) => [k.startsWith('.') ? resolve(base, k) : k, resolve(base, v)]));
const seen = new Map();
const re = /^\s*\*(?!\/).*$|\/\/.*$|\b(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url\)/gm;
function walk(file, worker = false) {
  if (seen.has(file)) return;
  if (!existsSync(file)) { console.log('FEHLT', relative(ROOT, file)); return; }
  const src = readFileSync(file);
  seen.set(file, src);
  if (!file.endsWith('.js') && !file.endsWith('.mjs')) return;
  for (const m of src.toString().matchAll(re)) {
    const spec = m[1] || m[2] || m[3] || m[4];
    if (!spec) continue; // Kommentarzeile
    let target;
    if (!spec.startsWith('.') && !spec.startsWith('/')) target = worker ? null : MAP.get(spec);
    else {
      target = resolve(dirname(file), spec);
      if (!worker && MAP.has(target)) target = MAP.get(target);
    }
    if (!target) { console.log('nicht auflösbar', spec, 'in', relative(ROOT, file)); continue; }
    walk(target, worker || !!m[4]);
  }
}
walk(join(ROOT, 'tal/index.html'));
walk(join(ROOT, 'tal/src/tal.js'));
for (const f of readdirSync(join(ROOT, 'tal/assets/textures'))) walk(join(ROOT, 'tal/assets/textures', f));
const himmel = process.argv.find((a) => a.startsWith('himmel='))?.slice(7);
if (himmel) for (const f of readdirSync(join(ROOT, 'tal/assets/himmel', himmel))) walk(join(ROOT, 'tal/assets/himmel', himmel, f));
let roh = 0, gz = 0;
const zeilen = [];
const gruppe = {};
for (const [f, src] of seen) {
  const r = relative(ROOT, f);
  const komprimierbar = /\.(js|mjs|html|json)$/.test(f);
  const g = komprimierbar ? gzipSync(src, { level: 9 }).length : src.length;
  roh += src.length; gz += g;
  const k = r.startsWith('lib/') ? 'three (lib/)' : r.startsWith('js/') ? 'Spiel (js/)' : r.startsWith('tal/ref/') ? 'Painted Valley (tal/ref/)' : r.startsWith('tal/assets/textures') ? 'Bodentexturen' : r.startsWith('tal/assets/himmel') ? 'gebackener Himmel' : r.startsWith('tal/src/insektenwelt') || r.startsWith('tal/src/vendor') ? 'Insect World + Utils' : 'Tal-Probe (tal/src, html)';
  gruppe[k] = gruppe[k] || { dateien: 0, roh: 0, gz: 0 };
  gruppe[k].dateien++; gruppe[k].roh += src.length; gruppe[k].gz += g;
  zeilen.push([r, src.length, g]);
}
const kb = (n) => (n / 1024).toFixed(0).padStart(6) + ' KB';
for (const [k, v] of Object.entries(gruppe)) console.log(k.padEnd(28), String(v.dateien).padStart(3), 'Dateien', kb(v.roh), 'roh', kb(v.gz), 'übertragen');
console.log('SUMME'.padEnd(28), String(seen.size).padStart(3), 'Dateien', kb(roh), 'roh', kb(gz), 'übertragen', `(${(gz / 1048576).toFixed(2)} MB)`);
if (process.argv.includes('-v')) for (const z of zeilen.sort((a, b) => b[1] - a[1])) console.log(kb(z[1]), kb(z[2]), z[0]);
