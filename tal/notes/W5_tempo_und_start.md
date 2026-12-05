# W5 – Tempo und Start (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W5, Nachtrag 3: Reihenfolge Startzeit → Dreiecke → Automatik →
Umschalter → Schatten). Schalter wie W2–W4: `index.html?welt=tal`. Neu: `?w5=0` = Stand W4 (alle W5-Änderungen aus).
Ohne `?welt=tal` wird kein Tal-Modul geladen (unverändert seit W2).

**Stand:** in Arbeit (diese Notiz wird nach jedem Schritt ergänzt).

## Bauform

- Neues Modul `tal/src/spiel/tal_w5.js` (Schalter, Zwischenspeicher, Aufgaben-Schlange des ersten Starts, Fortschritt,
  Sichtprüfung der Bäume, GPU-Uhr, Menüs im Bau, Umschalter „Bild“, Schattenform) und `tal/src/spiel/tal_w5_auto.js`
  (Automatik, reine Logik ohne DOM). Anschluss in `tal_kern.js` (`bau`, `zeichneBild`, Stufenwahl), `world_tal.js`
  (Ladebalken/Startsperre), `renderer_tal.js` (Automatik, Deckel der Pixeldichte), `tal_w3.js` (Schattenform).
- Neue Kopien unter `tal/src/pv/` (Painted Valley, MIT): `horizont_daten.js` (die Rechnung von `createHorizon` ohne
  Shader, für Arbeits-Thread und Zwischenspeicher) und `horizon_w5.js` (Shader/Material von `horizon.js` unverändert,
  Mesh aus fertigen Daten). `bake.worker.js` kann neu Bänder des Bodens (`groundRows`), Punkte des Horizonts
  (`hzPunkte`) und Bänder der Landkarte (`farRows`).
- Schalter (nur mit `?welt=tal`): `w5=0` (alles aus = W4), `w5cache=0`, `w5teile=N` (Arbeits-Threads, Standard
  min(2, Kerne − 2); bis 46c6c82: min(4, …)), `w5horizont=0`, `w5sicht=0`, `w5menue=0`, `w5schatten=0` (+ Regler `w5schattenAb`, `…Wachsen`,
  `…RMax`, `…DMin`), `auto=0`. Zur Laufzeit: `__talKern.w5(an)` (Sichtprüfung + Schatten), `__talKern.w5sicht(an)`,
  `__talKern.w5gpu(an)` (GPU-Zeit je Bild in `__talKern.gpu.werte`), `__talKern.w5groesse()`, `__talKern.w5leeren()`.

## Eingriffe unter js/

Keine. Alles über die Import-Map und von außen (wie W2–W4): Menü-Eintrag „Bild“ durch Einhüllen von `ui.s_settings`,
Klicks in der Capture-Phase auf `ui.root`, Hinweis als eigenes Element am `body`.

## Fotoläufe am Mac (höchstens 10)

| Nr. | Zeit | Auftrag | Zweck | Ergebnis |
|---|---|---|---|---|
| 1 | 18:00 | `w5_r1_basis.json` (Probe b952f95 = Code W4) | Startzeit vorher: erster Start + Neuladen | **abgebrochen_speicher** nach 17 s (Mac, nicht der Code), 1 Bild (Titel im Bau), keine Werte |
| 2 | 18:19 | `w5_r2_basis.json` (dasselbe) | Wiederholung | **abgebrochen_speicher** nach 38 s, keine Werte |
| 3 | 18:30 | `w5_r3_start1.json` (a4f9316) | erster Start W5 + Neuladen; Werte in den Schritt-Rückgaben | **abgebrochen_speicher** nach 34 s – Werte des ersten Starts kamen an (Schritt 1) |
| 4 | 18:43 | `w5_r4_start1.json` (a4f9316) | dasselbe, Schritt 1 wartet aufs Merken | **ok**, 3 Bilder, beide Starts gemessen |
| 5 | 18:56 | `w5_r5_sicht.json` (0602d13) | Bäume aus/an, Schatten | **abgebrochen_speicher** nach 28 s, kein Bild |
| 6 | 19:07 | `w5_r6_schatten.json` (46c6c82) | Schatten W5/W3 im Startblick, Bäume aus/an, GPU-Zeit, Schatten tief | **ok**, 5 Bilder (Automatik senkte dabei die Pixeldichte 1,5 → 1,25 → 1,0, siehe (3)) |
| 7 | 19:14 | `w5_r7_start0.json` (e3b6ba0, `w5=0`) | Stand W4: erster Start + Neuladen | **ok**, 3 Bilder, beide Starts gemessen |

Lehre: Der Mac geht in diesen Läufen bei 37–41 % freiem Speicher auf Druckstufe 2. Messwerte deshalb in die Rückgabe
(`vor`) jedes Schritts legen (≤ 500 Zeichen) – die Bilder und Schritt-Rückgaben bis zum Abbruch kommen zurück, `info` nicht.

## Messungen am Server (Node, nice 19, ohne Grafikkarte – nur relative Werte)

- Boden des Tals (`bakeRows`, 1280², ein Faden): 4,2 s; Ebene (`paintFloor(1024)`): 0,8 s.
- Bau-Teile (Node, Leinwand-Attrappe): `createField` 0,49 s, Hangkarte 0,07 s, `createTrees` 0,21 s,
  `createFarWoods` 0,66 s, **`createHorizon` 2,45 s**, `createStones` 0,04 s.
- Größen roh → gzip: Höhen 6,55 MB → 5,86 MB (Bytes nach Ebenen sortiert: 3,98 MB), Wuchs-Karte 6,55 → 2,06 MB,
  Ebene 4,19 → 0,75 MB.
- Bäume des Tals (Node-Zählung, Stufe handy, `karten` 0,5): 1 063 Bäume und Büsche, 27 InstancedMesh,
  **5 151 240 Dreiecke** je Bild ohne Sichtkegel-Test; davon Büsche (Art 7/8: 334 + 315 Stück) 2,78 Mio.

## (1) Startzeit

### Woraus die Zeit bis „bereit“ besteht (vorher)

Ablauf in `tal_kern.js bau()` (Haupt-Thread, Versprechen `K.bereit`): Boden (Höhen + Wuchs-Karte, 1280², Arbeits-Thread) und
Ebene (Arbeits-Thread) starten → Himmel (Wolken- und Berg-Shader übersetzen, Berge malen, Wolken malen) läuft nebenher →
**warten auf den Boden** → Feld, Ebene, Hangkarte → Bäume, ferne Wälder, **ferne Ebene (`createHorizon`, Haupt-Thread)**,
See, Steine, Patches → warten auf den Himmel → Stunde setzen (Wolken der Menüwelt Morgen **ein zweites Mal** gemalt) →
Spiel-Szene abwarten → Shader übersetzen (`frame.compile`) → 6 Bilder vorwärmen. Teilzeiten in `__talKern.timings`.

Was das Kind in dieser Zeit sieht und darf (vorher, Code W4 + Foto `tal/fotos/w5/r1_basis/…_bau_erst.jpg`): den Titel mit
Ladebalken („🎵 Klänge werden gezaubert …“, dann „🏞️ Das Tal wird gemalt … NN %“ – die Zahl war (Klänge + Tal)/2, begann
beim Tal also bei 50 %, und sprang an festen Stufen 5/20/40/60/75/90 %, egal wie lang ein Abschnitt dauert); ein Tipp auf den
Titel tat nichts, bis das Tal stand (Startsperre). Hintergrund: einfarbig hellblau.

### Gemessen am Mac (Apple M1, Stufe handy, 844×390, Pixeldichte 1,5)

| Stand | erster Start `bereitMs` | zweiter Start (Neuladen) `bereitMs` | Quelle |
|---|---|---|---|
| W4 (vorher) | 19 000–26 409 (W2/W4-Notizen; Boden-Worker 9,1 s, Himmel 6,2 s, Bau 5,7 s, Shader 4,8 s, Vorwärmen 2,3 s) | **nicht gemessen** (Läufe 1 und 2 abgebrochen) | W2-Notiz Nachtrag 13:14, W4-Notiz r10 (bereit 25,5 s) |
| W4 (`w5=0`, Lauf 7, gleiche Probe) | **15 715** (Boden-Worker 7,3 s, Horizont auf dem Haupt-Thread im Bau 3,5 s) | **11 769** (Boden-Worker 4,4 s) = 75 % | `tal/fotos/w5/r7_start0/*.json` |
| W5 a4f9316 (Zwischenspeicher, 4 Boden-Threads, Horizont im Thread) | 21 232 (Lauf 3) · **17 972** (Lauf 4) | **6 849** (Lauf 4) = 38 % des ersten | Schritt-Rückgaben in `tal/fotos/w5/r3_start1/*.json`, `tal/fotos/w5/r4_start1/*.json` |
| W5 46c6c82 (Aufgaben-Schlange: 4 Threads + Haupt-Thread) | 18 545 (Lauf 6; Boden 11,6 s) | – | `tal/fotos/w5/r6_schatten/*.json` |

Teilzeiten Lauf 4 (ms; erster / zweiter Start): auf den Boden warten 7 818 / 860 · Feld 1 052 / 872 · Bau 2 165 / 1 460 ·
auf den Himmel warten 33 / 7 · Shader 2 587 / 1 054 · Vorwärmen 1 564 / 936 · Himmel gesamt 1 677 / 724.
Zwischenspeicher im zweiten Start: alle drei Teile Treffer, Laden (Entpacken + Prüfsumme) Boden 1 965, Ebene 1 825,
Horizont 4 225 ms (gleichzeitig; der Horizont lag damit auf dem kritischen Weg, siehe Verbesserung unten).
Erster Start: die 4 Boden-Threads brauchten je 6,9 s für ein Viertel (zusammen 9,2 s) – genauso lang wie früher EIN Thread
für alles (9,1 s). Arbeits-Threads laufen am Mac also gedrosselt (vermutlich Effizienzkerne); Ebene 7,6 s, Horizont 12,3 s.
Der Mac meldet `EXT_disjoint_timer_query_webgl2` (GPU-Zeit je Bild messbar) und 8 Kerne.
