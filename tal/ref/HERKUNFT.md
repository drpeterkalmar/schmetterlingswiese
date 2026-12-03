# Herkunft der Spender-Quelltexte

## painted-valley/

Unverändert aus https://git.patch.gg/blendi/painted-valley.git, Commit `e523a37e6c86df433a960a46702b09776e73a0e2`
(Release 1.1.1), geholt am 03.12.2026. Lizenz: Code MIT (`painted-valley/LICENSE`, Copyright (c) 2026 Patch), Kunst
CC0 1.0 (`painted-valley/LICENCE-NOTES.md`, `painted-valley/public/LICENSES/CC0-1.0.txt`).

Nicht mit abgelegt (alles andere ist Byte für Byte das Original):

| Datei(en) | Warum nicht |
|---|---|
| `src/figure/rapier/rapier.mjs` (4,3 MB) | Rapier-Physik (Apache-2.0) für den Wanderer; die Probe braucht weder ihn noch Rapier. Lizenz liegt trotzdem bei (`src/figure/rapier/LICENSE`). |
| `public/figure/*.glb`, `shots/*.jpg` | Im Spender-Repo nur Git-LFS-Zeiger; Figur und Fotos werden nicht gebraucht. |
| `public/textures/Ground048_*.jpg`, `Ground103_*.jpg` | Echte Dateien (ambientCG, CC0) liegen unter `tal/assets/textures/` (über die Patch-API aus dem LFS geholt). |
| `public/audio/footstepOnGrass*.ogg` | Kenney (CC0), nicht gebraucht: der Ton bleibt der der Wiese. Die fünf Sonniss-Aufnahmen sind ohnehin nicht im Spender-Repo und werden nicht verwendet. |

Eigene Änderungen liegen getrennt unter `tal/src/pv/` (je Datei ein Kopfkommentar mit Herkunft, jede Änderung mit
„TAL:“ markiert): `frame.js` (Bild-Abschluss: interne Auflösung, Bloom/Zusammensetzen/Tusche abschaltbar) wird in
`tal/index.html` per Import-Map an die Stelle des Originals gesetzt; `floor_worker.js` und `bake.worker.js` sind Kopien
für den Arbeits-Thread mit relativen Importpfaden (Module-Worker kennen keine Import-Map).

## Insect World (tal/src/insektenwelt/)

Aus https://github.com/xr843/insect-world (MIT, Copyright (c) 2026 xr843), Commit `f140a541239c16ac70fe774d077d4d1d8083a9dd` (geholt am 03.12.2026): die Builder
`kit`, `surface`, `eyes`, `venation`, `monarch-butterfly`, `bumblebee`, `honeybee`, `ladybird`, `dragonfly`.
Portiert mit `tal/tools/port_insektenwelt.mjs`: nur die TypeScript-Typen entfernt (`node:module`
`stripTypeScriptTypes`) und Import-Pfade für den Browser ohne Bundler angepasst. Keine Fotos übernommen
(`NOTICE-photos.md` dort: eigene, teils nicht kommerzielle Lizenzen).

`tal/src/vendor/BufferGeometryUtils.js`: three.js 0.186.1 (MIT), `examples/jsm/utils/BufferGeometryUtils.js`.
