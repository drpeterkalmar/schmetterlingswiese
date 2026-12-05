# W2 – Das Spiel läuft im Tal (Notiz, wird mitgeschrieben)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W2). Schalter: `index.html?welt=tal`. Ohne Schalter bleibt das
Spiel unverändert (gleiche Import-Map, kein Tal-Modul wird geladen).

## Was steht

- **Schalter + Import-Map** (`index.html`): ein kleines Skript im `<head>` schreibt die EINE Import-Map des Dokuments
  (`document.write`, also wie statisches Markup und vor dem ersten Modul). Ohne `?welt=tal` enthält sie nur `three`
  (wie bisher), mit Schalter zusätzlich vier Umleitungen (Schlüssel relativ zum Dokument im Wurzelordner):
  - `./js/world/terrain.js` → `./tal/src/spiel/terrain_tal.js`
  - `./js/world/world.js` → `./tal/src/spiel/world_tal.js` (neu)
  - `./js/engine/renderer.js` → `./tal/src/spiel/renderer_tal.js` (neu)
  - `./tal/ref/painted-valley/src/lib/frame.js` → `./tal/src/pv/frame.js` (wie in `tal/index.html`)
- **Tal-Kern** `tal/src/spiel/tal_kern.js` (neu, von beiden Modulen benutzt): baut das Tal einmal und asynchron
  (Boden/Bodenbild im Worker, Himmel, Wiese, Bäume, Dorf, Berge, See; Stufen wie `tal.js`), wärmt die Shader mit der
  Spiel-Szene vor und meldet `K.fertig`/`K.bereit`. Zeichnen je Bild: `zeichneBild(spielSzene, spielKamera, dt)`.
- **Orte und Stunden** je Welt (`WELT_ORTE` in `tal_kern.js`), siehe Abschnitt „Orte“.
- **Node-Test** `tests/node/test_tal_welt.mjs` + Auflöser `tests/node/tal_aufloeser.mjs` (dieselben Umleitungen wie die
  Import-Map).
- **Rauchtest** `tal/tools/spiel_rauch.py` (Schritte einzeln aufrufbar), Server `tal/tools/serve_tal.py`, Ortssuche
  `tal/tools/orte_suchen.mjs`.

## Schnittstellen der zwei neuen Module

### `renderer_tal.js` – `export class Renderer`, `QUALITY`, `GRASS_MAX`, `ENDBILD`

Gleiche Felder/Methoden wie `js/engine/renderer.js`, soweit das Spiel sie benutzt (grep: `main.js`, `game.js`,
`fancam.js`):

| Glied | im Tal |
|---|---|
| `r` | `THREE.WebGLRenderer` (antialias aus, `preserveDrawingBuffer` nur mit `?bild`) |
| `render(scene, cam)` | vor `K.fertig`: Himmelsfarbe; danach `zeichneBild` (Tal + Spiel-Szene über `frame.render`) |
| `resize()` | Pixeldichte = min(Gerät, Stufe), setzt `PX` (Partikelgröße) auf die interne Auflösung |
| `post` | `null` (Fan-Cam blitzt dann über die DOM-Ebene, `fancam.js` prüft das schon) |
| `q`, `tier`, `mode`, `setMode(m)` | Stufe des Tals → Spielstufe (hoch 2, mittel 1, niedrig/handy 0); `setMode` ändert nur die Spielstufe (Partikel), meldet `onTier` |
| `dekoK` | 1 |
| `sample`, `probeVor`, `probeNach`, `schonen` | leer: die Stufen-Automatik ruht im Tal (W5) |
| `info()` | Draw-Calls/Dreiecke je Bild über alle Durchgänge, dazu `tal: { stufe, fertig, fortschritt, welt, stunde, ort, timings, fehler, programme }` |

### `world_tal.js` – `export class World`, `height`

| Glied | im Tal |
|---|---|
| `constructor(scene)` | merkt die Spiel-Szene; hängt sich in den Ladebalken des Titels (siehe unten) |
| `build(w, quality, seed)` | Ort + Stunde der Welt setzen (`setzeWelt`), Spiel-Objekte neu bauen (Tabelle unten) |
| `update(dt, cam, focus)` | Teich, Mitbewohner, Partikel; Figur und Tiere teilen das Gras (`field.setPusher`, 6 Plätze) |
| `setQuality(q)` | Partikelzahl |
| `applyPalette(w)` | Figurenlicht (Standard „heute“ wie die Probe, `?figlicht=tal` aus den Tal-Farben) |
| `def`, `seed`, `fx`, `windBoost`, `trees.userData`, `flowers.userData`, `bushes.userData.pts`, `pond`, `sunflowers`, `benchPos`, `dispose` | wie im Spiel |

Spiel-Objekte je Welt (TAL_BERICHT.md 5.2):

| Teil | im Tal |
|---|---|
| Blumen (`nature.js buildFlowers`), Blütenteppiche | bleiben, Alpha 1 (mitgemalt), Anzahl × Stufe (`blumenK`) |
| Sonnenblumen (Sonnenblumenfeld) | bleiben (Landeplätze) |
| Seerosen, Lotus, Schilf (Teich-Welt) | bleiben, auf dem Bergsee; Seerosen über Land werden entfernt, das Wasser der Wiese ist aus |
| Kirschbäume der Wiese (Kirschblütenhain) | bleiben (Missionen „Blüten fangen“ hängen an ihnen) |
| Bank, Partikel, Mitbewohner (`life.js`) | bleiben |
| Bäume des Tals im Spielfeld | **neu** als Hindernisse und Sitzplätze (`trees.userData.tal`, Maßstab s ≤ 1,4) |
| Büsche des Tals | **neu** als Büsche der Mitbewohner (`bushes.userData.pts`) |
| Gelände, Berge, Gras-Ringe, Grasbüschel, Bäume/Büsche/Pilze/Steine der Wiese, Wolken, Himmel, Deko | entfallen (malt das Tal) |

## Eingriffe unter `js/`

Keine. Alles läuft über die Import-Map und von außen:
- Ladebalken: `world_tal.js` ersetzt nach dem Start (Mikroaufgabe, dann gibt es `window.__app`) `app.ui.loadProgress`
  durch eine Hülle, die Klänge und Tal zusammen zählt, und sperrt den Tipp auf den Titel, bis das Tal steht.
- Gras teilen statt Wake-Spur: `world.update` (wird schon je Bild aufgerufen) setzt `field.setPusher`.
- Weltmatrizen: die Spiel-Szene hängt nur während `frame.render` am Ort; danach `updateMatrixWorld(true)` in
  Spielkoordinaten (das Spiel liest `matrixWorld` zwischen den Bildern: `game.js` Zielanzeige/Figurenhülle,
  `characters.js` Werkstatt-Hülle).

## Orte (Begründung mit Zahlen)

`node tal/tools/orte_suchen.mjs` (Bodenfunktion des Spenders; Spanne = Höhenspanne des Bodens im Umkreis 85 m (Ziele) /
108 m (Spielgrenze), Neigung = 90-%-Quantil, See = kleinste tarnDistance im Umkreis 108 m (Uferzone < 2,2), Haus =
Abstand zum nächsten Dorf-/Hofgebäude):

| Welt | Ort (u, v) | Stunde | Spanne 85/108 m | Neigung 90 % | See | Haus | Grund |
|---|---|---|---|---|---|---|---|
| Frühlingswiese | (−14, 22) | 12:30 | 14,8 / 20,6 m | 21 % | 10,1 | 701 m | Ort der Probe (Peter: „Absolut fantastisch“), Hangschulter am Startbaum |
| Sonnenblumenfeld | (260, −260) | 13:30 | 10,0 / 14,8 m | 20 % | 6,0 | 381 m | flachster Boden des Tals (Rastersuche 10 m über u −200…520, v −360…360) |
| Seerosenteich | (415, 38) Seemitte | 15:30 | 17,8 / 19,6 m | 29 % | 0 | 282 m | Bergsee; Ursprung = Seemitte, O.y = Wasserspiegel |
| Kirschblütenhain | (240, 200) | 19:00 | 23,8 / 28,1 m | 26 % | 4,5 | 438 m | Talboden rechts zwischen zwei Wäldchen |
| Glühwürmchen-Abend | (−110, 110) | 20:20 | 23,0 / 25,8 m | 28 % | 15,3 | 786 m | hinter der Hangschulter, am großen Wäldchen (Waldrand) |

Zum Vergleich: die alte Wiese hat im Umkreis 85 m rund ±4 m Hügel (Spanne ≈ 8–9 m). Ein Fluss liegt im Tal erst
≈ 700 m vom Ursprung (außerhalb des 3D-Bodens, 1 280 m Kante), echter Wald erst ab 820 m, die Felder am Dorf ab 545 m –
dort gibt es kein Gras in 3D, deshalb liegen Sonnenblumenfeld und Abend nicht am Dorf/Fluss (TAL_BERICHT 5.1 schlug das vor).
Kein Haus liegt näher als 282 m an einem Ursprung (Spielgrenze 108 m).

Teich: Ufer des Bergsees 17–44 m von der Mitte (Mittel 28 m). Spiel-Teich = Kreis r = 40 m (Ziele „über Wasser“,
Enten, Startpunkt r + 14 m); Seerosen streut das Spiel bis 0,62 r = 25 m – die über Land werden entfernt. Wasser
außerhalb des Kreises (bis 44 m) meldet `height()` als Boden auf dem Wasserspiegel (sonst lägen dort Ziele am Seegrund).

## Regel für Browser-Läufe am Server

Peter 05.12.2026: „Nur abkacken sollte der Server nicht dabei“ (7,7 GB RAM, kein Auslagerungsspeicher; bei Speichermangel
wäre das Hermes-Gateway ein Kandidat für den Kernel-Abschuss). Jeden Browser-Lauf nur so starten:
`/home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh <sekunden> /home/hermes/standby/skript-venv/bin/python <skript> <argumente…>`
(Sperre, Speicherprüfung ≥ 1500 MB frei, Speicher-Käfig 1800 MB, nice 19, Zeitlimit; kein zusätzliches `flock` auf
dieselbe Sperre). Rückgaben: 75 = nicht gestartet → ohne Browser weiter, später erneut; 137 = Käfig überschritten →
kleineres Fenster/Stufe handy/kleinere interne Auflösung (MAX_MB nicht erhöhen); 124 = Zeitlimit.

## Belegt / nicht belegt

(wird am Ende ausgefüllt)

## Offen für W3–W6

- W3: Leuchten (Bloom) der Werkstatt-Teile und Ziele geht im Tal verloren – der Alpha-Kanal trägt jetzt die Malmaske
  des Spenders (Figuren 0,09 = Tusche-Linie, Blumen 1 = mitgemalt) statt der Leucht-Maske der Wiese.
- W3: Partikel/Spuren (Punkte mit Transparenz) mischen ihr Alpha in den Malkanal → mögliche Tusche-/Mal-Säume.
