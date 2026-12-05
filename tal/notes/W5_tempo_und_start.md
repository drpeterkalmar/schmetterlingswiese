# W5 – Tempo und Start (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W5, Nachtrag 3: Reihenfolge Startzeit → Dreiecke → Automatik →
Umschalter → Schatten). Schalter wie W2–W4: `index.html?welt=tal`. Neu: `?w5=0` = Stand W4 (alle W5-Änderungen aus).
Ohne `?welt=tal` wird kein Tal-Modul geladen (unverändert seit W2).

**Stand:** fertig bis auf die offenen Punkte unten (letzter Code-Stand siehe Abschnitt „Tests und Stände“).

**Kurz:** (1) zweiter Start am Mac 8,1 s statt 19,8 s beim ersten (41 %; W4: 15,7 s / 11,8 s), Zwischenspeicher 8,4 MB;
der ERSTE Start ist in W5 nicht schneller geworden (Mac 18,0–20,0 s gegen W4 15,7 s, je ein Lauf). (2) Startblick Wiese
6,66 → 3,26 Mio. Dreiecke (49 %), GPU-Zeit 16,95 → 13,93 ms je Bild, 0 Pixel Unterschied. (3) Automatik mit Node-Test.
Teich 57,8 %, Kirsch 68,5 % – Richtwert „Hälfte“ dort nicht erreicht.
(4) Umschalter „Bild“ im Testbrowser durchgespielt. (5) Schatten in Flughöhe: Bildprüfer 1/10 → 7/10, tiefer Flug
unverändert (0 Pixel).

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
| 8 | 19:20 | `w5_r8_schatten2.json` (e3b6ba0, `w5teile=2`) | Schatten Runde 2 | **ok, aber wertlos**: `vor` des ersten Schritts hatte 2 041 Zeichen – `gpu_foto.py` verwirft über 2 000 still (`js_text`); seitdem prüft `w5_auftrag.py` die Längen |
| 9 | 19:27 | `w5_r9_schatten3.json` (4c22910) | Schatten Runde 2, erster Start mit 2 Threads | **ok**, 4 Bilder |
| 10 | 19:34 | `w5_r10_schluss.json` (29b44c0) | erster + zweiter Start auf dem Schluss-Code, Schatten Runde 3 | **ok**, 5 Bilder |

Verbraucht: **10 von 10** Läufen (4 davon abgebrochen_speicher, einer durch meinen Auftragsfehler wertlos).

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
| W5 4c22910 (Schlange, 2 Threads) | 19 961 (Lauf 9; Boden 10,9 s) | – | `tal/fotos/w5/r9_schatten3/*.json` |
| **W5 29b44c0 (Schluss-Code ohne „Ahnung“)** | **19 769** (Lauf 10) | **8 082** (Lauf 10) = **41 %** des ersten | `tal/fotos/w5/r10_schluss/*.json` |

Teilzeiten Lauf 4 (ms; erster / zweiter Start): auf den Boden warten 7 818 / 860 · Feld 1 052 / 872 · Bau 2 165 / 1 460 ·
auf den Himmel warten 33 / 7 · Shader 2 587 / 1 054 · Vorwärmen 1 564 / 936 · Himmel gesamt 1 677 / 724.
Zwischenspeicher im zweiten Start: alle drei Teile Treffer, Laden (Entpacken + Prüfsumme) Boden 1 965, Ebene 1 825,
Horizont 4 225 ms (gleichzeitig; der Horizont lag damit auf dem kritischen Weg, siehe Verbesserung unten).
Erster Start: die 4 Boden-Threads brauchten je 6,9 s für ein Viertel (zusammen 9,2 s) – genauso lang wie früher EIN Thread
für alles (9,1 s). Arbeits-Threads laufen am Mac also gedrosselt (vermutlich Effizienzkerne); Ebene 7,6 s, Horizont 12,3 s.
Der Mac meldet `EXT_disjoint_timer_query_webgl2` (GPU-Zeit je Bild messbar) und 8 Kerne.

Teilzeiten Lauf 10 (ms; erster / zweiter Start): vorab (Fassung + IndexedDB) 1 933 / 952 · auf den Boden warten 9 271 / 602 ·
Feld 1 154 / 861 · Bau 2 635 / 1 878 · Shader 1 410 / 1 138 · Vorwärmen 1 478 / 1 408. Zweiter Start: alle drei Teile Treffer,
nacheinander entpackt (Boden fertig nach 1 835, Ebene 2 570, Horizont 4 184 ms). Erster Start: Boden 10,9 s, Ebene 5,5 s,
Horizont 14,4 s in der Schlange (2 Threads + Haupt-Thread, 39 Stücke in Threads, 11 im Haupt-Thread mit zusammen 4,0 s).

**Was geändert wurde (und warum)**
- (a) Zwischenspeicher (IndexedDB `wiese_tal`, Speicher `daten`): Boden (Höhen + Wuchs-Karte), Ebene (Bodenbild) und ferne Ebene
  (Punkte + Landkarte; Normalen rechnet three beim Laden neu) – die drei teuersten Rechnungen, immer gleich. Gepackt mit
  gzip (CompressionStream) nach Bytes sortiert, Prüfsumme je Feld; Schlüssel = Teil + Fassung (SHA-256 über die 5 Quell-
  dateien der Rechnung + three-Version + Format) + Größe. Veraltete Einträge löscht das nächste Merken; ein kaputter Eintrag
  (Prüfsumme/Entpacken scheitert) wird neu gerechnet, der Fehler steht nur in `timings.w5.fehler`. Gemerkt wird 2 s nach
  „bereit“ in einer Leerlauf-Pause (und vor dem Neuladen durch den Umschalter).
  **Größe (Stufe handy): 8,39 MB gepackt** (22,49 MB roh: Höhen 3,79, Wuchs-Karte 1,97, Ebene 0,71, Horizont 1,49 + 0,43 MB;
  Node-Messung mit denselben Funktionen, `cache/scratch/w5_groesse.mjs`). Obergrenze 32 MB gepackt, und gemerkt wird nur bei
  ≥ 64 MB freiem Speicher laut `navigator.storage.estimate()` – der Eintrag soll am vollen Handy nicht der Grund sein, dass
  der Browser anderes verdrängt. Nicht gespeichert: Himmel/Wolken (in Stufe handy 0,6–1,4 s, abhängig von Stunde und Stufe)
  und die Shader (der Browser hat dafür eigene Zwischenspeicher).
- (b) Erster Start: Boden in Bändern auf Arbeits-Threads, Horizont im Thread statt im Bau auf dem Haupt-Thread, eine
  Aufgaben-Schlange (Ebene, Horizont-Punkte, 32 Boden-Bänder, 16 Landkarten-Bänder) für bis zu 2 Threads plus den
  Haupt-Thread in Stücken von ≈ 8 ms; Wolken der Menüwelt nur einmal malen (vorher zweimal); seit 7c62220 wartet der erste
  Start nicht mehr auf Fassung/IndexedDB, wenn `localStorage wiese_tal_cache` sagt, dass nichts gemerkt ist.
  **Ergebnis am Mac: kein Gewinn.** Mehrere Threads rechneten dort nicht schneller als W4 mit einem (4 Threads: 6,9 s für
  ein Viertel; W4: 7,3 s für alles) – vermutlich laufen Arbeits-Threads im Foto-Browser auf Effizienzkernen bzw. teilen sich
  Kerne mit Himmel und Shadern. Der erste Start lag in W5 bei 18,0 / 18,5 / 20,0 / 19,8 s (Läufe 4/6/9/10) gegen 15,7 s für
  W4 (Lauf 7) – je ein Lauf, Streuung am Mac unbekannt (W4 früher 19–26 s). Die „Ahnung“ (−1,9 s vorab) ist am Mac
  **nicht gemessen** (keine Läufe mehr).
- (c) Bedienbar im Bau: Titel, Profil, Weltkarte, Einstellungen; ein Missionsstart vor „bereit“ wartet mit Hinweis und
  startet dann von selbst. Ehrlicher Fortschritt: Abschnitte mit erwarteter Dauer (gemessen beim letzten Start dieses
  Geräts, `localStorage wiese_tal_zeiten`; sonst Mac-Werte), der Balken läuft gleichmäßig mit der Zeit und springt nie
  zurück; erst Klänge, dann das Tal (vorher begann „Tal“ bei 50 %).
  Testbrowser (`tal/tools/w5_start.py ui`, Log `tal/out/w5_start.log`): Titel, Weltkarte, Warten, Start, Eintrag „Bild“,
  Wechsel „Voll“, zurück, Weltkarte danach – alle ✓, 0 Seitenfehler. Foto im Bau: `tal/fotos/w5/r10_schluss/*_zweit_bau.jpg`.

**Belegt:** zweiter Start ≤ Hälfte des ersten (Lauf 10: 8 082 / 19 769 ms; Lauf 4: 6 849 / 17 972 ms); Daten aus dem
Zwischenspeicher bitgleich (Testbrowser: SHA-256 je Textur gleich, kaputter Eintrag → neu gerechnet, alte Fassung gelöscht,
`w5=0` liefert dieselben Daten; Node: Bänder, Horizont, Packen/Entpacken bitgleich). **Nicht belegt / nicht erreicht:**
schnellerer erster Start (am Mac langsamer gemessen), Wirkung der „Ahnung“ am Mac, Zeiten am Handy.

## (2) Dreiecke je Bild

**Vorher:** Stufe handy 6,6–7,1 Mio. Dreiecke je Bild, davon ≈ 5,15 Mio. von 1 063 Bäumen und Büschen in 27 InstancedMesh
ohne Sichtprüfung und 0,35 Mio. von der fernen Ebene (ein Mesh, Hülle um das ganze Tal).

**Geändert:** (a) Bäume: je InstancedMesh die Instanzen je Bild gegen den Sichtkegel prüfen (Kugel um jeden Baum aus seiner
Größe, großzügig), sichtbare nach vorn sortieren und `count` setzen – die Daten der Missionen (`trees.userData`) bleiben
unberührt, nur die Instanz-Reihenfolge im Puffer ändert sich (Zeichnen); die Bäume kommen nur im Hauptpass vor (keine
Schatten- oder Spiegelpässe im Spender). (b) Ferne Ebene: Dreiecke beim Bau nach Winkel in 48 Abschnitte sortiert, je
Abschnitt eine sichere Hülle aus 10 Punkten; je Bild nur der zusammenhängende Winkelbereich mit sichtbaren Abschnitten
(`drawRange`, über 0° ein zweites Mesh mit denselben Puffern). Undurchsichtig, Tiefentest – die Reihenfolge ändert das Bild
nicht. Ferne Bäume mit weniger Laubkarten: **nicht gemacht** (Ziel ohne sie erreicht; Risiko sichtbarer Änderung).

**Nachher – Mac (Lauf 6, Wiese, Startblick eingefroren, gleiche Pixeldichte 1,25):** 162 Aufrufe / **6 659 671 → 3 256 579
Dreiecke (48,9 %)**, Bäume 3 189 → 1 231 gezeichnet, **GPU-Zeit je Bild (Median von 24, EXT_disjoint_timer_query_webgl2)
16,95 → 13,93 ms**. Bildpaar `tal/fotos/w5/r6_schatten/*_w5_start.jpg` (an) / `*_sicht_aus_w5.jpg` (aus): **0 von 513 785
Bildpunkten geändert**. Lauf 9/10 (Pixeldichte 1,5, an): 3 256 959 / 3 245 967 Dreiecke, GPU 14,9 / 15,2 ms.

**Nachher – Testbrowser je Welt** (`tal/tools/w5_sicht.py`, Log `tal/out/w5_sicht3.log`; Startblick eingefroren, aus/an im
selben Bild, dazu volle Drehung der Kamera in 8 Schritten; Pixeldifferenz je Blick, Kontrolle = zweimal „aus“):

| Welt | Startblick aus → an | Anteil | Drehung aus [min, max] | Drehung an [min, max] | Pixel geändert |
|---|---|---|---|---|---|
| Wiese | 6 607 803 → 3 208 043 | 48,6 % | [6 533 813, 6 953 921] | [2 117 429, 4 425 553] | 0 (alle Blicke) |
| Abend | 6 652 883 → 1 727 355 | 26,0 % | [6 526 949, 6 952 039] | [1 727 355, 4 702 677] | 0 (alle Blicke) |
| Teich | 7 140 087 → 4 128 983 | **57,8 %** | [6 435 139, 7 140 087] | [1 614 655, 4 871 003] | 0 (alle Blicke) |
| Kirsch | 6 768 613 → 4 634 417 | **68,5 %** | [6 563 205, 7 061 841] | [1 833 401, 4 634 417] | 0 (alle Blicke) |
| Sonne | nicht gemessen (Testlauf nach 55 min am Zeitlimit beendet) | – | – | – | – |

Node-Test (`tests/node/test_tal_w5.mjs`): ferne Ebene – dieselben Dreiecke, jedes Dreieck mit einer Ecke im Sichtkegel
wird gezeichnet (32 Blicke, 3,2 Mio. geprüfte Dreiecke), im Mittel 65 % nicht gezeichnet.

**Belegt:** kein Pixel Unterschied und kein Aufpoppen beim Umsehen (0 Pixel in jedem Blick aller vier Welten); Hälfte im
Startblick nur in Wiese (48,6–48,9 %) und Abend (26 %). **Richtwert nicht erreicht** in Teich (57,8 %) und Kirsch (68,5 %):
dort schaut der Startblick über viele Bäume (1 427 bzw. 2 064 von 3 189 Instanzen im Bild). **Nicht belegt:** Wirkung am Handy (GPU-Zeit nur am Mac M1). Beim Umsehen
steigt die Last im ungünstigsten Blick bis 4,4–4,7 Mio. (Blick über das Tal) – dort hilft nur weniger Laub (W6).

## (3) Automatik der Pixeldichte

`tal/src/spiel/tal_w5_auto.js` (reine Logik), angeschlossen in `renderer_tal.js`. Stufen 1,5 → 1,25 → 1,0; gemessen wird
nur im Flug (Spielzustand `play`, nicht eingefroren), Tab sichtbar, nicht in Ladephasen/Vorwärmen, nicht in den ersten
3 s nach einem Welt- oder Größenwechsel, Einzelbilder ≥ 1 s zählen nicht. Fenster 5 s, Grenze im Mittel < 24 Bilder/s;
nach einer Senkung 2 s Ruhe und neues Fenster. Nie wieder hoch in der Sitzung; der tiefste Wert wird je Gerät gemerkt
(`localStorage wiese_tal_auto_dpr`) und gilt beim nächsten Start als Deckel. Eine eigene Wahl im Umschalter löscht ihn.
Aus: `auto=0`. Protokoll: `__talKern.auto` (an, dpr, gemerkt, log mit Zeit, fps, alt → neu) und in `__app.info().tal.auto`.
Node-Test (`tests/node/test_tal_w5.mjs`, 5 Fälle): schwaches Gerät (20 Bilder/s → nach ≈ 5 s auf 1,25, nach ≈ 7 s mehr auf
1,0, nie tiefer), Ladephase und Weltwechsel (nichts), Tab im Hintergrund (nichts), Grenzfall genau 24 Bilder/s (bleibt),
gutes Gerät mit einzelnen Rucklern (bleibt).
Beobachtung am Mac (Lauf 6): Im Foto-Browser senkte die Automatik 1,5 → 1,25 → 1,0, während das Spiel für die Fotos
eingefroren war (Bildschirmfotos, GPU-Uhr). Seit 4c22910 zählen eingefrorene Bilder nicht als Flug; Fotoläufe laufen mit
`auto=0`. **Belegt:** Logik (Node-Test). **Nicht belegt:** Verhalten an einem echten schwachen Handy.

## (4) Umschalter „Bild“

In den Einstellungen (nur mit `?welt=tal`, denn ohne Schalter wird kein Tal-Modul geladen) ein Eintrag im Stil der
vorhandenen: „🖼️ Bild: 🦋 Schön & flüssig / ✨ Voll“. Eigener Schlüssel `wiese_tal_bild` (die Flug-Probe unter `tal/`
behält `tal_stufe`). Vorrang: Adresse (`q=`) vor gemerkter Wahl vor Standard (Fingerbedienung → handy, sonst mittel);
`__talKern.stufeWoher` sagt, woher die Stufe kam. Ein Wechsel merkt neu Gerechnetes, lädt die Seite neu und kehrt zum selben
Bildschirm zurück (`sessionStorage wiese_tal_zurueck`); eine Stufe aus der Adresse wird dabei in der Adresse ersetzt.
Testbrowser (`w5_start.py ui`): Eintrag sichtbar, „Voll“ → Neuladen → Einstellungen wieder offen, Stufe mittel;
„Schön & flüssig“ → handy, zurück zur Weltkarte; 0 Seitenfehler. **Belegt:** Ablauf im Testbrowser. **Nicht belegt:** am Handy.

## (5) Schatten der Figur

**Vorher (W3):** Radius 1,0 m, Dunkelheit verblasst mit der Höhe (×(1 − h/22)), bis 1,6 m Versatz von der Sonne weg.
Am Missionsstart fliegt die Figur 2,8–3,8 m hoch, die Kamera 6 m dahinter und 1,2 m darüber (Neigung −8,7°): der Punkt
unter der Figur liegt am **unteren Bildrand** – das war der Hauptgrund für „kein Schatten“, nicht das Verblassen.

**Geändert (`tal_w5.js` schattenForm/schattenVersatz/schattenVorne, Anschluss `tal_w3.js`):** bis 1,5 m Flughöhe genau W3.
Darüber wächst der Radius stärker (+0,4 m je m, höchstens 3,6 × Grundradius), die Dunkelheit fällt nicht unter 0,45 des
Grundwerts, der Versatz von der Sonne weg schwindet bis 3,5 m, und der Schatten rückt in Blickrichtung der Kamera vor
(1,3 × (h − 1,5) m, höchstens 3,5 m) – wie bei Sonne im Rücken; auf dem Bildschirm liegt er dann unter der Figur, sein
Abstand zur Figur zeigt die Höhe. Regler: `w5schattenAb`, `w5schattenWachsen`, `w5schattenRMax`, `w5schattenDMin`,
`w5schattenVersatz`, `w5schattenVorne`, `w5schattenVorneMax`; aus: `w5schatten=0`; zur Laufzeit `__talKern.w5schatten(an)`.

**A/B am Mac** (gleiches eingefrorenes Bild, nur der Schatten umgeschaltet; feste Frage an den Bildprüfer: „Ist unter oder
bei der Figur ein Schatten am Boden zu sehen, an dem man ihre Flughöhe abschätzen kann? … Note 1–10 für den Schatten als
Höhenhinweis und 1–10 fürs Gesamtbild“):

| Runde | Lauf | Höhe | Radius W3 → W5 | Pixel geändert (Anteil, max) | Bildprüfer Schatten W3 → W5 | Gesamtbild |
|---|---|---|---|---|---|---|
| 1 (größer) | 6 | 3,79 m | 1,04 → 1,65 m | 2,47 %, 45 | 1 → 3 | – |
| 2 (+ ohne Versatz) | 9 | 3,79 m | 1,04 → 1,86 m | 2,10 %, 52 | 1 → 2 | 7 / 7 |
| **3 (+ vorgerückt)** | **10** | **3,82 m** | **1,04 → 1,87 m** | **4,19 %, 71** (nur unteres Bildviertel) | **→ 7** („deutlich, senkrecht unter der Figur, weiche Ränder; Kern etwas zu dunkel“) | **7** |

Tiefer Flug (1,34 m, Läufe 6 und 9; Testbrowser Wiese 1,36 m): W5 und W3 **0 Pixel Unterschied**; Node-Test: bis 1,5 m
liefern die Funktionen exakt die W3-Werte. Bilder: `tal/fotos/w5/r10_schluss/*_w5_start.jpg` / `*_schatten_w3_start.jpg`,
`tal/fotos/w5/r9_schatten3/*_tief.jpg`. **Belegt:** sichtbar in Flughöhe (Bildprüfer 7/10), tiefer Flug unverändert.
**Offen:** Bildprüfer findet den Kern etwas zu dunkel (Dunkelheit = W3-Wert 0,6 in 3,8 m) – nicht mehr geprüft.

## Tests und Stände

- Node: `bash tests/node/run.sh` auf 7c62220 – **80 Tests, 80 bestanden, 0 fehlgeschlagen** (17 s; Log `tal/out/w5_node.log`),
  davon 11 neu in `tests/node/test_tal_w5.mjs` (Automatik ×5, Bänder bitgleich, Aufgaben-Schlange bitgleich zum Spender-Horizont,
  Packen/Entpacken mit kaputten Einträgen, Schattenform, ferne Ebene nur im Bild).
- Testbrowser: `w5_start.py cache` (a4f9316: bitgleich, kaputter Eintrag, alte Fassung, `w5=0` gleich, 0 Seitenfehler),
  `w5_start.py ui` (0602d13-Stand, alle Schritte ✓), `w5_sicht.py` (Tabelle in (2)). Schluss-Code 7c62220: `w5_start.py cache` – bitgleich, kaputter Eintrag neu gerechnet, alte Fassung gelöscht, `w5=0` gleich, „Ahnung“ im ersten Start = nein, 0 Seitenfehler (Log `tal/out/w5_cache2.out`). Rauchtest `spiel_rauch.py titel profil welten werkstatt` (Log `tal/out/w5_rauch.log`, Fotos `tal/fotos/w5/rauch/`): titel FEHLER, profil OK, welt:wiese OK, welt:sonne OK, welt:teich OK, welt:kirsch OK; welt:abend gewonnen, die Ergebnis-Karte kam aber in 9 min nicht (zum Schluss dieser Etappe noch offen), Werkstatt und Seitenfehler-Zählung dadurch **nicht erreicht**. „titel FEHLER“ ist die W2-Prüfung der Startsperre (ein Tipp auf den Titel im Bau durfte nichts tun) – mit W5 (1c) ist der Titel im Bau absichtlich bedienbar; mit `w5menue=0` gilt die Sperre wie vorher.
- Commits: a4f9316 (Teile 1–4), 0602d13 (Schlange, Schatten), 46c6c82 (ferne Ebene), e3b6ba0 (Schatten Runde 2), 4c22910
  (2 Threads, Automatik/Einfrieren), 29b44c0 (Schatten Runde 3), 7c62220 („Ahnung“) und der Schluss-Commit dieser Notiz.

## Offen für W6

- Erster Start am Mac/Handy: Threads bringen dort nichts; nächster Hebel wäre, den Boden in kleinerer Auflösung zu rechnen
  (nur wenn das Bild gleich bleibt) oder ihn mit dem Spiel auszuliefern (Datei 8,4 MB gepackt, vom Service-Worker gehalten).
- Wirkung der „Ahnung“ (7c62220) am Mac messen; Streuung des ersten Starts am Mac (mehrere Läufe) bestimmen.
- Ferne Bäume mit weniger Laubkarten für den ungünstigsten Blick (4,4–4,7 Mio. Dreiecke beim Blick über das Tal).
- Schattenkern in Flughöhe etwas heller (Bildprüfer), mit A/B-Foto.
- Automatik am echten schwachen Handy beobachten (`__app.info().tal.auto`).

## Nachtrag 05.12.2026, 20:40–21:05: Gegenprüfung nach dem Helfer-Lauf (Fable)

**Rauchtest zu Ende geführt** (Testbrowser): Die Abend-Mission lieferte ihre Ergebnis-Karte um 20:41 doch noch (677 s im
Software-Rendering, die Sieger-Einlage läuft dort mit unter 1 Bild je Sekunde – kein Fehler). Nachgeholt:
`titel profil werkstatt` – Werkstatt OK, 0 Seitenfehler (`tal/out/w5_rauch2.log`, Foto `tal/fotos/w5/rauch2/w2_werkstatt.jpg`);
der Schritt „titel“ meldet weiter FEHLER, weil das Werkzeug die absichtlich entfallene Startsperre prüft. `ohne` (Spiel
OHNE Schalter, alte Welt): 1 von 1 Schritten OK.

**Kontaktbogen des veröffentlichten Endstands am Mac** (Apple M1, Stufe handy, Pixeldichte 1,5, leerer Zwischenspeicher,
`auto=0`; Auftrag `tal/fotos/w5/auftraege/w5_bogen.json`; Bilder `tal/fotos/w5/r11_endstand/`, `r12_schatten4/`):

| Welt | Dreiecke je Bild W4 → W5 | Anteil | Zeichenaufrufe |
|---|---|---|---|
| Wiese | 6 648 787 → 3 246 111 | 49 % | 162 → 160 |
| Sonne | 7 049 741 → 2 958 769 | 42 % | 180 → 176 |
| Teich | 7 130 359 → 4 130 591 | 58 % | 208 → 215 |
| Kirsch | 6 725 729 → 4 565 109 | 68 % | 161 → 162 |
| Abend | 6 774 543 → 1 846 715 | 27 % | 161 → 159 |

Keine Seitenfehler, `bauZahl` 1, keine Löcher oder fehlenden Landschaftsteile im Bild (Bildprüfer, drei Welten).
**Erster Start** (`bereitMs`, je ein Lauf): 15 690 ms (Stand 6cd03df, 20:42) und 20 193 ms (Stand 9d698f6, 20:48) – am Mac
streut derselbe Code also zwischen rund 16 und 20 s; gegenüber W4 (15,7–19,0 s) ist der erste Start nicht belegbar
schneller oder langsamer. Zwischenspeicher nach dem ersten Start: 8,8 MB.

**(5) Schatten, Runde 4 und 5.** Am Kontaktbogen war der Schatten in Flughöhe ein großer dunkler Fleck (Bildprüfer in zwei
Welten: „zu groß, zu dunkel, dunkler als der Baumschatten, könnte für ein Loch im Gras gehalten werden“; rund 180×80 px bei
1266 px Bildbreite). Peter hat das Bild ohne sichtbaren Schatten in Flughöhe gelobt – der Schatten soll ein leiser
Höhenhinweis sein. Geändert in `tal_w5.js`: Radius wächst halb so stark (`wachsen` 0,4 → 0,2, Obergrenze 2,6 × statt
3,6 ×), und die Dunkelheit fällt oberhalb von 1,5 m weich auf `dFlug` × W3-Wert. Stufen im selben eingefrorenen Bild
(`tal/fotos/w5/r13_schatten_stufen/`, Auftrag `w5_schatten_stufen.json`, Regler zur Laufzeit über das Modul gesetzt):

| `dFlug` | Wiese, 3,8 m | Kirsch, 2,8 m |
|---|---|---|
| 0,55 | nicht zu sehen (Höhenhinweis 2/10) | „natürlich und dezent, eher zu zart“ (6/10) |
| 0,72 | „knapp erkennbar“ (3/10, Malstil 8/10) | Höhenhinweis 7/10, Malstil 6/10 („etwas zu dunkel und groß“) |
| 0,85 | „klar, weich“ (7/10, Malstil 8/10) | – |

Gewählt: `dFlug` 0,8 und `dUeber` 1,2 m (Dunkelheit 0,50 in 2,8 m, 0,48 in 3,8 m; Runde 3 hatte 0,6 bei fast doppeltem
Radius). Der gewählte Wert liegt zwischen zwei fotografierten Stufen und ist selbst NICHT fotografiert. Bis 1,5 m
Flughöhe unverändert wie W3 (Node-Test). Node-Suite danach: 80 von 80.
