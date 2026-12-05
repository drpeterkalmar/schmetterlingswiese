# W2 – Das Spiel läuft im Tal (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W2). Schalter: `index.html?welt=tal`. Ohne Schalter bleibt das
Spiel unverändert (gleiche Import-Map, kein Tal-Modul wird geladen – im Rauchtest belegt, siehe unten).

**Stand:** E1–E4 fertig und im Testbrowser belegt, E5 (a)–(d) gelaufen. Eingriffe unter `js/`: keine.

## Was steht

- **Schalter + Import-Map** (`index.html`): ein kleines Skript im `<head>` schreibt die EINE Import-Map des Dokuments
  (`document.write`, also wie statisches Markup und vor dem ersten Modul). Ohne `?welt=tal` enthält sie nur `three`
  (wie bisher), mit Schalter zusätzlich vier Umleitungen (Schlüssel relativ zum Dokument im Wurzelordner):
  - `./js/world/terrain.js` → `./tal/src/spiel/terrain_tal.js` (erweitert: Bergsee als Spiel-Teich, Spielmodus)
  - `./js/world/world.js` → `./tal/src/spiel/world_tal.js` (neu)
  - `./js/engine/renderer.js` → `./tal/src/spiel/renderer_tal.js` (neu)
  - `./tal/ref/painted-valley/src/lib/frame.js` → `./tal/src/pv/frame.js` (wie in `tal/index.html`)
- **Tal-Kern** `tal/src/spiel/tal_kern.js` (neu, von beiden Modulen benutzt): baut das Tal einmal und asynchron
  (Boden/Bodenbild im Worker, Himmel, Wiese, Bäume, Dorf, Berge, See; Stufen wie `tal.js`), wärmt die Shader mit der
  Spiel-Szene vor und meldet `K.fertig` / Versprechen `K.bereit`. Zeichnen je Bild: `zeichneBild(spielSzene, spielKamera, dt)`:
  die Spiel-Szene hängt nur während `frame.render` am Ort O, innere Kamera = Spielkamera + O (fern 40 km), danach
  `updateMatrixWorld(true)` in Spielkoordinaten. Alpha der Spiel-Materialien wie `tal.js` (Figuren/Ziele 0,09 →
  Tusche-Linie, nicht übermalt; Blumen und Blütenteppiche 1 → mitgemalt; `?tinte=0` → 0,45).
- **Ladebalken/Startsperre**: der Titel zählt Klänge und Tal zusammen („🏞️ Das Tal wird gemalt … %“, sobald die Klänge
  fertig sind); ein Tipp auf den Titel öffnet erst etwas, wenn das Tal steht.
- **Orte und Stunden** je Welt (`WELT_ORTE` in `tal_kern.js`), Abschnitt „Orte“.
- **Werkzeuge**: Node-Test `tests/node/test_tal_welt.mjs` + Auflöser `tests/node/tal_aufloeser.mjs` (dieselben
  Umleitungen wie die Import-Map), Rauchtest `tal/tools/spiel_rauch.py` (Schritte einzeln aufrufbar), Server
  `tal/tools/serve_tal.py`, Ortssuche `tal/tools/orte_suchen.mjs`, Kontaktbogen `tal/tools/kontaktbogen.py`.

### Schalter (nur mit `?welt=tal`)

`q=hoch|mittel|niedrig|handy` (sonst localStorage `tal_stufe`, Standard mittel), einzelne Hebel wie `tal.js`:
`samples, paint, dichte, ringe, skala, dpr, bloom, wolken, schritte, wolkenLive, berge, boden, karten, flaum, pvblumen,
tusche`, neu `blumenK` (Anteil der Spiel-Blumen); `stunde=12.5…20.4` (alle Welten), `figlicht=heute|tal`, `tinte=0|1`,
`punkte=alt`, `bild` (Zeichenpuffer halten, für Fotos), `baeume=0` (nur Test/Diagnose: Bäume des Tals unsichtbar,
Hindernisse bleiben). Diagnose in der Seite: `window.__talKern` (`timings`, `weltBau`, `bauZahl`, `dreiecke()`),
`__game.info().tal`.

## Schnittstellen der zwei neuen Module

### `renderer_tal.js` – `export class Renderer`, `QUALITY`, `GRASS_MAX`, `ENDBILD`

Gleiche Glieder wie `js/engine/renderer.js`, soweit das Spiel sie benutzt (grep: `main.js`, `game.js`, `fancam.js`):

| Glied | im Tal |
|---|---|
| `r` | `THREE.WebGLRenderer` (antialias aus, `preserveDrawingBuffer` nur mit `?bild`) |
| `render(scene, cam)` | vor `K.fertig`: Himmelsfarbe; beim Vorwärmen nichts; danach `zeichneBild` |
| `resize()` | Pixeldichte = min(Gerät, Stufe), setzt `PX` (Partikelgröße) auf die interne Auflösung |
| `post` | `null` (Fan-Cam blitzt dann über die DOM-Ebene, `fancam.js` prüft das schon) |
| `q`, `tier`, `mode`, `setMode(m)` | Stufe des Tals → Spielstufe (hoch 2, mittel 1, niedrig/handy 0); `setMode` ändert nur die Spielstufe (Partikel), meldet `onTier` |
| `dekoK` | 1 |
| `sample`, `probeVor`, `probeNach`, `schonen` | leer: die Stufen-Automatik ruht im Tal (W5) |
| `info()` | Draw-Calls/Dreiecke je Bild über alle Durchgänge, dazu `tal: { stufe, fertig, fortschritt, welt, stunde, ort, timings, fehler, programme, bauZahl, weltBau }` |

### `world_tal.js` – `export class World`, `height` (dazu die Konstanten von `world.js`, ohne Wirkung)

| Glied | im Tal |
|---|---|
| `constructor(scene)` | merkt die Spiel-Szene; Ladebalken/Startsperre; baut beim Fertigwerden des Tals die aktuelle Welt neu (gebackener Boden, Tal-Bäume) |
| `build(w, quality, seed)` | Ort + Stunde der Welt setzen (`setzeWelt`), Spiel-Objekte neu bauen (Tabelle) – das Tal selbst wird nicht neu gebaut |
| `update(dt, cam, focus)` | Teich, Mitbewohner, Partikel; Figur und Tiere teilen das Gras (`field.setPusher`, 6 Plätze) |
| `setQuality(q)` | Partikelzahl |
| `applyPalette(w)` | Figurenlicht (Standard „heute“ wie die Probe, `?figlicht=tal` aus den Tal-Farben), Wind |
| `def`, `seed`, `fx`, `windBoost`, `trees.userData`, `flowers.userData`, `bushes.userData.pts`, `pond`, `sunflowers`, `benchPos`, `dispose` | wie im Spiel |

Spiel-Objekte je Welt (TAL_BERICHT.md 5.2):

| Teil | im Tal |
|---|---|
| Blumen (`nature.js buildFlowers`), Blütenteppiche | bleiben, Alpha 1 (mitgemalt), Anzahl × Stufe (`blumenK`) |
| Sonnenblumen (Sonnenblumenfeld) | bleiben (Landeplätze), nicht unter Tal-Bäumen |
| Seerosen, Lotus, Schilf (Teich-Welt) | bleiben, auf dem Bergsee; Seerosen über Land werden entfernt (Node: 39 bleiben, 7 entfernt), das Wasser der Wiese ist aus |
| Kirschbäume der Wiese (Kirschblütenhain) | bleiben (Missionen „Blüten fangen“ hängen an ihnen) |
| Bank, Partikel, Mitbewohner (`life.js`) | bleiben |
| Bäume des Tals im Spielfeld (Umkreis 130 m) | **neu** als Hindernisse und Sitzplätze (`trees.userData.tal`, Spiel-Maßstab s = Krone/2,5, höchstens 1,4) |
| Büsche des Tals | **neu** als Büsche der Mitbewohner (`bushes.userData.pts`) |
| Gelände, Berge, Gras-Ringe, Grasbüschel, Bäume/Büsche/Pilze/Steine der Wiese, Wolken, Himmel, Deko | entfallen (malt das Tal) |

## Eingriffe unter `js/`

**Keine.** Alles läuft über die Import-Map und von außen:
- Ladebalken: `world_tal.js` ersetzt nach dem Start (Mikroaufgabe, dann gibt es `window.__app`) `app.ui.loadProgress`
  durch eine Hülle, die Klänge und Tal zusammen zählt, und fängt Tipps auf `[data-a=start]` ab, bis das Tal steht.
- Gras teilen statt Wake-Spur: `world.update` (wird schon je Bild aufgerufen) setzt `field.setPusher`.
- Weltmatrizen: die Spiel-Szene hängt nur während `frame.render` am Ort; danach `updateMatrixWorld(true)` in
  Spielkoordinaten (das Spiel liest `matrixWorld` zwischen den Bildern: `game.js` Zielanzeige/Figurenhülle,
  `characters.js` Werkstatt-Hülle).

## Orte (Begründung mit Zahlen)

`node tal/tools/orte_suchen.mjs` (Bodenfunktion des Spenders; Spanne = Höhenspanne des Bodens im Umkreis 85 m (Ziele) /
108 m (Spielgrenze), Neigung = 90-%-Quantil aus 2-m-Differenzen, See = kleinste tarnDistance im Umkreis 108 m
(Uferzone < 2,2), Haus = Abstand zum nächsten Dorf-/Hof-/Mühlengebäude):

| Welt | Ort (u, v) | Stunde | Spanne 85/108 m | Neigung 90 % | See | Haus | Grund |
|---|---|---|---|---|---|---|---|
| Frühlingswiese | (−14, 22) | 12:30 | 14,8 / 20,6 m | 21 % | 10,1 | 701 m | Ort der Probe (Peter: „Absolut fantastisch“), Hangschulter am Startbaum |
| Sonnenblumenfeld | (260, −260) | 13:30 | 10,0 / 14,8 m | 20 % | 6,0 | 381 m | flachster Boden des Tals (Rastersuche 10 m über u −200…520, v −360…360) |
| Seerosenteich | (415, 38) Seemitte | 15:30 | 17,8 / 19,6 m | 29 % | 0 | 282 m | Bergsee; Ursprung = Seemitte, O.y = Wasserspiegel |
| Kirschblütenhain | (240, 200) | 19:00 | 23,8 / 28,1 m | 26 % | 4,5 | 438 m | Talboden rechts zwischen zwei Wäldchen |
| Glühwürmchen-Abend | (−110, 110) | 20:20 | 23,0 / 25,8 m | 28 % | 15,3 | 786 m | hinter der Hangschulter, am großen Wäldchen (Waldrand) |

Zum Vergleich: die alte Wiese hat im Umkreis 85 m rund ±4 m Hügel (Spanne ≈ 8–9 m); die Flugdecke des Spiels ist
min(46 m, Boden + 34 m), der Node-Test prüft alle Ziele dagegen. Ein Fluss liegt erst ≈ 700 m vom Talursprung (außerhalb
des 3D-Bodens mit 1 280 m Kante), echter Wald erst ab 820 m, die Felder am Dorf ab 545 m – dort gibt es kein Gras in 3D;
deshalb liegen Sonnenblumenfeld und Abend nicht am Dorf/Fluss, wie TAL_BERICHT 5.1 vorschlug. Kein Haus liegt näher als
282 m an einem Ursprung (Spielgrenze 108 m). Tal-Bäume im Spielfeld (130 m, Node): 9 / 26 / 11 / 17 / 16.

Teich: Ufer des Bergsees 17–44 m von der Mitte (Mittel 28 m). Spiel-Teich = Kreis r = 40 m (Ziele „über Wasser“,
Enten, Startpunkt r + 14 m); Seerosen streut das Spiel bis 0,62 r = 25 m – die über Land werden entfernt. Wasser
außerhalb des Kreises (bis 44 m) meldet `height()` als Boden auf dem Wasserspiegel (sonst lägen dort Ziele am Seegrund).
Tal-Bäume als Hindernisse mit s ≤ 1,4: mit s ≤ 2 fand die Ringbahn in 2-8 (Sonnenblumenfeld, 26 Bäume) keinen Platz
und legte einen Ring 2 m in den Boden (Node-Test rot) – ein Rückfall der Spiellogik, den die alte Wiese nie traf.

## Regel für Browser-Läufe am Server

Peter 05.12.2026: „Nur abkacken sollte der Server nicht dabei“ (7,7 GB RAM, kein Auslagerungsspeicher; bei Speichermangel
wäre das Hermes-Gateway ein Kandidat für den Kernel-Abschuss). Jeden Browser-Lauf nur so starten:
`/home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh <sekunden> /home/hermes/standby/skript-venv/bin/python <skript> <argumente…>`
(Sperre, Speicherprüfung ≥ 1500 MB frei, Speicher-Käfig 1800 MB, nice 19, Zeitlimit; kein zusätzliches `flock` auf
dieselbe Sperre). Rückgaben: 75 = nicht gestartet → ohne Browser weiter, später erneut; 137 = Käfig überschritten →
kleineres Fenster/Stufe handy/kleinere interne Auflösung (MAX_MB nicht erhöhen); 124 = Zeitlimit.
Gemessen: der Testbrowser (640×300, handy, skala 0,5) braucht ≈ 1 GB RSS. Den Test-Server (`serve_tal.py`, Zeitlimit
3000 s) vor jedem Lauf prüfen – einmal war er abgelaufen (`ERR_CONNECTION_REFUSED`).

## Belegt

Testbrowser ohne Grafikkarte (Chromium headless, SwiftShader), Fenster 640×300, `?q=handy&skala=0.5`; ab dem zweiten
Lauf zusätzlich `dichte=0.05&ringe=knapp&baeume=0` (sonst 2–3 s je Bild). Protokolle: `tal/notes/rauch_e2.log`,
`tal/notes/rauch_e3.log` (+ `.json`), Fotos `tal/fotos/w2/`.

| Etappe | Beleg |
|---|---|
| E1 Titel im Tal | Lauf 1 (volles handy-Bild): Titel, Tal bereit nach **133 s** ab Navigation (Boden-Worker 8,6 s, Himmel 56 s, Vorwärmen 75 s = 6 Bilder mit GPU-Warten, Shader 0,6 s), **131 Draw-Calls und 6,48 Mio. Dreiecke je Bild**, 45 Programme, 0 Fehler; Foto `w2_titel.jpg` dieses Laufs (mit Bäumen; Bildprüfer: keine groben Fehler) liegt in Commit 3ca8f91 – die heutige Datei stammt aus Lauf E3 ohne Bäume. Spätere Läufe mit `baeume=0`: bereit nach 135 s / 91 s, 88–93 Draw-Calls, 0,76 Mio. Dreiecke. |
| E1 ohne Schalter | Schritt `ohne` (eigener Seitenaufbau `?nosw`): kein Tal-Modul geladen (`__talKern` fehlt, `info().tal` null), Mission 1-1 gelöst, Ergebnis-Karte, 0 Fehler |
| E2 Welt 1 | Schritt `profil` (Tipp auf Titel → Profil anlegen → Weltkarte) und `welt:wiese`: 1-1 über Weltkarte + Missionskarte gestartet, HUD (Aufgaben-Chip, `body.playing`, Uhr), erstes Ziel 0 → 1, mit `__game.step()` gelöst, Ergebnis-Karte („Wunderbar! 🎉 ⭐⭐⭐ … 🗺️ Karte 🔄 Nochmal 🎁 Überraschung!“), zurück zur Weltkarte, 0 Fehler (`rauch_e2`: 5 von 5 Schritten OK) |
| E3 alle Welten | `rauch_e3` (7 von 7 OK): 2-1 Sonnenblumenfeld 13:30, 3-1 Seerosenteich 15:30 am Bergsee, 4-1 Kirschblütenhain 19:00, 5-1 Abend 20:20 – je Start, erstes Ziel, Sieg, Ergebnis-Karte, zurück zur Karte, 0 Fehler; Ort/Stunde laut `info().tal` wie geplant. **Tal genau einmal gebaut** (`bauZahl` 1 über alle Welten), Weltwechsel (Spiel-Objekte + Stunde) 107–277 ms Hauptthread, davon `setHour` 23–117 ms. Draw-Calls im Flug (Bäume aus): 93 / 172 / 130 / 127 |
| E4 | Werkstatt (`w2_werkstatt.jpg`), Menü-Hintergrund (`w2_titel.jpg`, `w2_menue_spur.jpg`), Regenbogen-Schweif im Menü und im echten Flug (Autopilot), Partikel und Konfetti, Blumen (451 in 1-2) – Bildprüfer: Spur sichtbar (lang in `w2_abend_ergebnis.jpg`), Konfetti ohne dunkle Säume, keine groben Fehler; Figuren-Alpha wie `tal.js` (Code) |
| E5 a | `tests/node/test_tal_welt.mjs`: 40 Missionen × 3 Schwierigkeiten mit echter Spiellogik im Tal, **2 164 Ziele, 0 Fehler** (im Spielfeld ≤ 108 m, über Boden/Wasser, unter der Flugdecke, nicht im Bergsee außer gewollt: 180 Ziele über Wasser = Ringe/Tropfen über dem Teich, Seerosen, Enten) |
| E5 b | `tal/tools/spiel_rauch.py` mit Schritten `titel profil welt:<id> welten werkstatt spur ohne`, Zustand im 3-s-Takt mit Uhrzeit ins Protokoll |
| E5 c | Kontaktbögen `tal/fotos/w2/bogen_e2.jpg`, `bogen_e3_flug.jpg`, `bogen_e4.jpg` je einmal vom Bildprüfer: kein schwarzes Bild, Boden/Himmel/Figur da, Ziele nicht im Boden/in der Luft, Wasser nur am See |
| E5 d | `bash tests/node/run.sh`: **69 Tests, 69 grün** (68 alte + der neue), 11 s |

## Nicht belegt

- Aussehen und Tempo auf dem Handy / mit Grafikkarte (rog gesperrt): Fotos zeigen nur grobe Fehler; ab dem zweiten Lauf
  ohne Tal-Bäume und mit wenig Gras fotografiert.
- Missionen außer 1-1, 1-2 (nur Start + Autopilot), 2-1, 3-1, 4-1, 5-1 im Browser; die übrigen nur im Node-Test (Ziele).
- Stufen hoch/mittel/niedrig im Spiel (nur handy gelaufen).
- Kontaktschatten der Figur, Ton (das Spiel spielt ihn; im Testbrowser stumm), Album, Kunststück-Mission im Tal.

## Offen für W3–W6

- **W3** Leuchten (Bloom) der Werkstatt-Teile und Ziele geht im Tal verloren – der Alpha-Kanal trägt die Malmaske des
  Spenders (Figuren 0,09 = Tusche-Linie, Blumen 1 = mitgemalt) statt der Leucht-Maske der Wiese.
- **W3** Kleine dunkle Punkte über der Wiese in Menü-/Flugfotos (Bildprüfer): vermutlich Mitbewohner (`life.js`) mit
  Tusche-Linie bei kleiner Auflösung, evtl. Pollen – mit Grafikkarte prüfen. Partikel mit Transparenz mischen ihr Alpha
  in den Malkanal.
- **W3** Bäume des Tals als Hindernisse nur bis s = 1,4 (Kugel liegt in der viel größeren gemalten Krone): die Figur
  kann ins Laub fliegen, bevor sie abprallt. Werkstatt im Querformat: Figur links und klein, Flügel im Foto von der Kante.
- **W4** Morgen und Nacht hat der Spender nicht (12:30 als „Morgen“, 20:20 kurz vor Sonnenuntergang als „Abend“).
  Kirschbäume der Wiese (Comic) stehen zwischen gemalten Bäumen. Ferne Wiese ist für das Auge am Startpunkt gemalt
  (`uHeroEye`) – an den anderen Orten prüfen. Orte 3–5 haben 18–24 m Höhenspanne (alte Wiese 8–9 m).
- **W5** Bereitzeit (SwiftShader 91–181 s; rog laut TAL_BERICHT ≈ 12 s). Die ≈ 1 060 Bäume des Tals kosten
  5,1 Mio. Dreiecke je Bild ohne Sichtkegel-Test (instanziert, Node-Zählung) – größter Posten. Jeder Weltwechsel mit neuer
  Stunde malt die Wolken-Würfelkarte neu (GPU, nicht gemessen). Stufen-Automatik ruht; gebackener Himmel nicht
  angeschlossen.
- **W6** `sw.js` nicht angefasst: ein installierter alter Service-Worker liefert `index.html` womöglich noch mit der
  festen Import-Map aus (dann startet `?welt=tal` die alte Wiese, bis er sich erneuert); Offline-Liste für `tal/`,
  README, Lizenzen. Der Titel-Link „🏞️ Neu: Flug durchs gemalte Tal“ zeigt weiter auf die Probe `tal/`. `?welt=tal` wird
  nicht gemerkt.

## Nachtrag

- **Startsperre belegt** (Lauf `tal/notes/rauch_sperre.log`, 12:12): Tipp auf den Titel 9 s nach dem Laden, Tal noch nicht
  fertig → Bildschirm bleibt `title`; nach dem Fertigwerden (bereit nach ≈ 200 s, Server stark belastet) Schritt `titel` OK.
- **Lauf mit Bäumen des Tals** (`tal/notes/rauch_baeume.log`, `?q=handy&skala=0.5&dichte=0.05&ringe=knapp`, Bäume an):
  Titel bereit nach 104 s, Startsperre wieder belegt; Mission 2-1 (Sonnenblumenfeld, 26 Tal-Bäume im Feld) gestartet,
  erstes Ziel, **gewonnen**, 0 Fehler, 167 Draw-Calls / 6,05 Mio. Dreiecke je Bild. Die Ergebnis-Karte kam in 15 min nicht
  (Sieger-Einlage bei 2–3 s je Bild in SwiftShader, Takt höchstens 3 Schritte je Bild → 1 s Spielzeit ≈ 1 min) – derselbe
  Ablauf ohne Bäume lief in allen fünf Welten durch. Foto `tal/fotos/w2/mit_baeumen/w2_sonne_flug.jpg`, Bildprüfer: Bäume
  stehen auf dem Boden, versperren nichts, Sonnenblumen am Boden, Ziel in vernünftiger Höhe, keine groben Fehler.

## Nachtrag 05.12.2026, 13:14: erste Fotos mit Grafikkarte (Mac mini, Apple M1, Stufe handy, 844×390)

Auftrag `spiel` über `mac_foto.py`: Titel, dann Mission 1-1, 3-1, 5-1 gestartet, je ein Bild der ganzen Seite (mit Anzeigen).
Bereit nach 36 s (`bereitMs` 26 409: Boden-Worker 9,1 s, Himmel 6,2 s, Bau 5,7 s, Shader 4,8 s, Vorwärmen 2,3 s), keine
Seitenfehler, Weltwechsel 170–228 ms. Bilder: `tal/fotos/w2/mac/spiel-131309_{titel,wiese,teich,abend}.jpg`.

Urteil des Bildprüfers (je ein Bild, eine Frage; streut um etwa einen Punkt):
- Titel: sauber, Tal als Hintergrund, alle Schriftzüge im Bild.
- Wiese 7/10: Landschaft und Himmel sehr schön. Figur ohne Schatten und flach beleuchtet („aufgeklebt“), Sammelziele im
  Bild nicht erkennbar, Baumkrone gerastert.
- Teich 5/10: am Startplatz ist vom See nur ein schmaler Streifen zu sehen, keine Seerosen erkennbar.
- Abend 6/10: Himmel abendlich, der Boden aber hell wie am Nachmittag; Glühwürmchen winzig und blass.
Das bestätigt die Reihenfolge W3 (Figur: Schatten, Licht, Kontur; Ziele sichtbar) und W4 (Welten: See und Seerosen,
Abend dunkler, Glühwürmchen).
