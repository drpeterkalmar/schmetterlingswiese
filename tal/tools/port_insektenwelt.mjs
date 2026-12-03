// Portiert ausgewählte Insect-World-Builder (TypeScript) nach reinem ES-Modul-JavaScript:
// nur Typen entfernen (node:module stripTypeScriptTypes, Code bleibt Zeichen für Zeichen gleich),
// Import-Pfade für den Browser ohne Bundler umschreiben.
import { stripTypeScriptTypes } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const SRC = process.argv[2], OUT = process.argv[3];
const files = ['kit', 'surface', 'eyes', 'venation', 'monarch-butterfly', 'bumblebee', 'honeybee', 'ladybird', 'dragonfly'];
for (const f of files) {
  const ts = fs.readFileSync(path.join(SRC, f + '.ts'), 'utf8');
  let js = stripTypeScriptTypes(ts, { mode: 'strip' });
  js = js.replace(/from '(\.\/[a-z-]+)'/g, "from '$1.js'")
         .replace("from 'three/examples/jsm/utils/BufferGeometryUtils.js'", "from '../vendor/BufferGeometryUtils.js'");
  const head = `// Portiert aus Insect World (https://github.com/xr843/insect-world, MIT, Copyright (c) 2026 xr843),\n// Datei src/three/builders/${f}.ts – nur TypeScript-Typen entfernt und Import-Pfade angepasst (tal/tools/port_insektenwelt.mjs).\n`;
  fs.writeFileSync(path.join(OUT, f + '.js'), head + js);
  console.log(f, ts.length, '->', js.length);
}
