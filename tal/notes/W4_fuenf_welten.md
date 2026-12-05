# W4 – Die fünf Welten (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W4, Nachtrag 2: Reihenfolge Abend → Teich → Sonnenblumen →
Kirschblüten → Morgen, Stil „cosy“). Schalter wie W2/W3: `index.html?welt=tal`. Neu: `?w4=0` = Stand W3 (alle
W4-Änderungen aus); zur Laufzeit `__talKern.w4(true|false)` (A/B-Fotos in derselben Sitzung, eingefroren) und
`__talKern.w4fein({ schluessel: wert })` (Feinwerte zur Laufzeit; Liste mit Standardwerten im Kopf von `tal/src/spiel/tal_w4.js`).

**Stand (Ende W4):** Alle fünf Welten sind umgebaut und auf dem Mac mit A/B-Fotos geprüft. Am Startblick erkennt der
Bildprüfer ohne Vorgabe vier Orte und eine Tageszeit: Nacht (Abend), Kirschblüte, Teich, Sonnenblumenfeld. Nicht erreicht hat W4
die Morgenstimmung: In 4 Versuchen las der Prüfer jedes Mal „Vormittag bis Mittag“. Die Noten liegen vorher und nachher im
Streubereich des Prüfers (±1). Eingriffe unter js/: keine. Kosten je Bild: +0 bis +1 Zeichenaufruf, höchstens +1,3 % Dreiecke.

## Bauform

- Neues Modul `tal/src/spiel/tal_w4.js` (Schalter, Stärken als URL-Regler, Patches). Anschluss in `tal_kern.js` (`setHour`:
  Stimmung je Welt, Wolken-Würfelkarte genau einmal je Weltwechsel über einen Schlüssel Stunde + Stimmung; Patches von Himmel
  und Laub beim Bau; Figuren- und Blumenlicht; Teich-Radius in `setzeWelt`) und `world_tal.js` (`build`: Glühwürmchen,
  Blütenblätter, Laterne, Seerosen, Sonnenblumen-Kulisse, Blumenlicht; `update`: Ziel-Lichthöfe). Endbild
  `tal/src/pv/frame.js`: Farbabgleich `uTalSat/uTalKon/uTalTint/uTalLift` (Standard = unverändert; helle und warme Lichter
  ausgenommen).
- Kein neuer Vollbild-Pass, keine neue Schattenkarte, keine Textur. Sterne, Mond, Abendrot-Rest: im Himmels-Shader (je
  Himmelspunkt ein paar Rechenschritte). Laternenlicht im Gras: die Lampe des Spenders (`field.setLamp` → `lampAt`, schon in
  Gras/Blumen-Shadern). Sonnenblumen-Kulisse: ein InstancedMesh (≈ 34 Dreiecke je Blume).
- Die Wolken-Würfelkarte wird wie bisher bei jedem Weltwechsel einmal neu gemalt (vorher: `sky.setHour` bei jeder neuen
  Stunde; jetzt mit Schlüssel, damit Nacht/Morgen nicht doppelt malen). Nebenwirkung beim Start: die Menüwelt (wiese) ist mit
  W4 ein Morgen (Stunde 18,2) – die Wolken werden beim ersten `setHour` einmal mehr gemalt als in W3 (Startzeit = W5).
- Foto-Aufträge: `tal/tools/w4_auftrag.py` (Varianten `abend_ab`, `abend_ab2`, `mix`, `r4`, `r5`, `teich_ab`, `welt_ab`,
  `bogen`), Kosten je Bild und Weltwechsel im Ergebnis (`log` = [Name, Zeichenaufrufe, Dreiecke, w4, Mond/Ziel/Bank auf dem
  Bild, Blick], `kern.bau` = Weltwechsel „Welt ms/Stunde-ms“). Diagnose im Testbrowser: `tal/tools/w4_diag.py`
  (Zustand der Glühwürmchen/Ziele, Signalfarben-Foto), Teich-Startblick in Node: `tal/tools/w4_teich_probe.mjs`.

## Eingriffe unter js/

Keine. (`git diff ed996a2 -- js/ index.html css/ sw.js tools/ README.md CHANGELOG.md` leer.) Alle Patches an Spiel-Shadern
(Partikel, Lichthof, Toon-Licht der Blumen) passieren zur Laufzeit in `tal/src/spiel/` und nur mit `?welt=tal`.

## Feste Frage an den Bildprüfer (jedes Bild, vorher und nachher dieselbe)

„Dies ist ein Bild aus einem Kinderspiel (Querformat-Handy). Ein Kind steuert eine Figur (Schmetterling/Insekt) durch eine
gemalte Landschaft und soll Ziele anfliegen. Beantworte zuerst ohne Vorgabe: (0) Welche Tageszeit und welcher Ort ist das?
Woran erkennst du es? Dann: (1) Wo ist der Boden, wo sind Hindernisse (Bäume), wo ist das Ziel – ist alles gut lesbar?
(2) Wirkt das Bild weich, warm, gemalt („cosy“) oder gibt es harte, dunkle, grelle oder aufgeklebt wirkende Stellen? Note
1–10 (10 = wunderschönes, stimmiges gemaltes Bild, Ort und Tageszeit sofort erkennbar, alles lesbar; 7 = hübsches heutiges
Handyspiel; 4 = einfaches Browserspiel) und die drei größten Mängel.“ – Frage (0) ist die Tageszeit-/Ort-Frage ohne Vorgabe.
Motiv „Startblick“: Mission X-1 (leicht) gestartet, 1,5 s Spielzeit, eingefroren, Bild aus dem Canvas (ohne Anzeigen),
Stufe handy, 844×390, dpr 1; „aus“ = derselbe eingefrorene Augenblick mit `__talKern.w4(false)` (Teich: Neustart, s. dort).
Der Prüfer streut um etwa einen Punkt.

## Fotoläufe am Mac (höchstens 12)

| Nr. | Zeit | Auftrag | Zweck | Ergebnis |
|---|---|---|---|---|
| 1 | 16:05 | `w4_abend_ab.json` (dfbbe9a) | Abend: Start, Bank, Ziel je an/aus | ok, 6 Bilder, bereit 34 s |
| 2 | 16:12 | `w4_abend_ab2.json` (c13a6a4) | Abend nach r1 + hellere Variante | ok, 6 Bilder |
| 3 | 16:20 | `w4_mix_r3.json` (cf35940) | Startblick an/aus: Abend, Kirsch, Sonne | ok, 6 Bilder |
| 4 | 16:27 | `w4_r4.json` (01616bf) | Abend, Teich (Neustart ohne Neubau – ungültig), Sonne | ok, 6 Bilder |
| 5 | 16:36 | `w4_r5.json` (f06858a) | Abend, Teich aus/an (Welt neu gebaut), Morgen an/aus | ok, 6 Bilder |
| 6 | 16:43 | `w4_r6.json` (f71b96e) | Startblick an/aus: Abend, Kirsch, Morgen | ok, 6 Bilder |
| 7 | 16:51 | `w4_r7.json` (5102c88) | Teich aus/an (Neubau), Sonne an/aus, Morgen an/aus | ok, 6 Bilder |
| 8 | 16:58 | `w4_r8.json` (5e8281c) | Sonne an/aus (Köpfe), Morgen (Sonne gedreht), Kirsch, Abend | **abgebrochen_speicher** nach 1 Bild (Mac, nicht der Code) |

## Übersicht (Startblick Mission X-1, leicht; Noten des Bildprüfers, Streuung ±1)

| Welt | vorher (W3, `w4` aus) | nachher (W4) | erkennt der Prüfer ohne Vorgabe … | Foto nachher (dpr 1,5) |
|---|---|---|---|---|
| (1) Abend | 6 (r1), „goldene Stunde … taghell“ | 6,5 (r5) · 6 (r6) · 6 (r9) | „eindeutig Nacht, Vollmond, Sterne, Glühwürmchen“ | `tal/fotos/w4/r9_bogen/w4-bogen-170957_abend_start.jpg` |
| (2) Teich | 6,5 (r5), Wasser „3–4 %“, Seerosen „kaum“ | 6 (r5) · 6 (r7) · 7 (r9) | Wasser „≈ 7 %, liest sich klar als Wasser“, Blätter „gut erkennbar“ | `…/r9_bogen/w4-bogen-170957_teich_start.jpg` |
| (3) Sonne | 6 (r4) · 6 (r7), „verstreute Sonnenblumen … welk“ | 6 (r4) · 6,5 (r7) · 6,5 (r8) · 6,5 (r9) | „dichtes Sonnenblumenfeld“ | `…/r9_bogen/w4-bogen-170957_sonne_start.jpg` |
| (4) Kirsch | 6,5 (r3) · 7 (r6) | 6 (r3) · 6,5 (r6) · 7,5 (r9) | „rosa Kirschbäume verlieren Blütenblätter … Frühling“ | `…/r9_bogen/w4-bogen-170957_kirsch_start.jpg` |
| (5) Morgen | 6 (r5) · 7 (r6) · 7 (r7) · 7 (r9) | 7 (r5) · 6 (r6) · 6,5 (r7) · 6,5 (r9, verworfen) | **nein**: jedes Mal „später Vormittag bis Mittag“ | Endstand = r7: `…/r7/w4-r7-165136_wiese_start_an.jpg` |

## Kosten je Bild (dasselbe eingefrorene Bild, `w4` zur Laufzeit an/aus; Zeichenaufrufe / Dreiecke, Stufe handy, Mac)

| Welt | Lauf | aus (= W3) | an (W4) | Zuwachs |
|---|---|---|---|---|
| Abend | r6 | 156 / 6 650 603 | 156 / 6 650 603 | 0 (Nacht = Uniforms; Glühwürmchen wie vorher 1 Punkte-Aufruf) |
| Kirsch | r6 | 160 / 6 703 913 | 160 / 6 703 913 | 0 (Rosa = Uniform im Laub-Shader; Blütenblätter = Punkte) |
| Morgen | r7 | 160 / 6 649 639 | 160 / 6 649 639 | 0 |
| Sonne | r7 | 178 / 7 011 447 | 179 / 7 066 057 | +1 Aufruf, +0,8 % Dreiecke (Kulissen-Feld, 1 InstancedMesh) |
| Teich | r7 | 208 / 7 039 439 | 209 / 7 128 339 | +1 Aufruf, +1,3 %. Kein gleiches Bild möglich (Teich kleiner → anderer Startpunkt) |

Kein neuer Vollbild-Pass, keine neue Schattenkarte, keine neue Textur.

## Weltwechsel (`weltBau`)

Gemessen am Mac mit W4 an (Einträge „Welt ms Spiel-Objekte / ms Stunde“ aus `__talKern.weltBau`):
- r6: Abend 110/35, Kirsch 150/50, Morgen 98/45
- r7: Teich 81/24, Sonne 182/42, Morgen 110/38
- r9: Sonne 101/21, Teich 102/30, Kirsch 105/39, Abend 83/25

Vorher (W2-Notiz, Mac): 170–228 ms je Weltwechsel. Vorher/nachher in derselben Sitzung (Testbrowser): siehe „Tests“.
`bauZahl` war in jedem Lauf 1, das Tal wird also genau einmal gebaut. Die Wolken-Würfelkarte wird je Weltwechsel höchstens
einmal gemalt (Schlüssel aus Stunde und Stimmung).

## (1) Glühwürmchen-Abend

**Geändert** (nur `welt=abend`, W4 an): Stunde bleibt 20:20 (Stand kurz vor Sonnenuntergang), darüber
- Licht: Mondlicht statt Sonne (kühl, 0,8 × (0,26; 0,33; 0,6), aus der Richtung des Monds, aber 34° hoch – sonst nur
  Halmspitzen und lange Schatten), Himmelslicht dunkelblau (× 0,8; nach r6 „Vordergrund zu dunkel“ von 0,6 angehoben), Wolkenschatten im Mondlicht (0,5: helle/dunkle Flecken),
  Dunst dunkelblau und 1,4× dichter, Belichtung 0,95;
- Himmel: Zenit dunkelblau, Horizont violett, Rest des Abendrots über dem Sonnenuntergang, Sterne (Zellen auf der
  Himmelskugel, 1,2 % besetzt, Größe in Bildpunkten, meist schwach, die hellsten mit weichem Schein, zum Horizont blasser)
  und ein großer Mond (Radius 1,7°, 14° hoch, im Startblick von 5-1), Sterne/Mond mit Malmaske 0,45 (der Pinsel glättet sie
  nicht weg); Sonnenscheibe nachts aus; Wolken nachts in Farben nah am Himmel und zu 75 % deckend (r1: Treppen-Ränder);
- Endbild: Sättigung 0,55, kühle Tönung, Kontrast 1,22 um ein mittleres Grau, dunkelste Töne leicht angehoben – warme und helle
  Lichter (Glühwürmchen, Laterne, Mond, Ziele) ausgenommen (r4: Höfe wurden sonst khaki-grün);
- Glühwürmchen (`particles.js` Ambient „fireflies“): **lagen im Tal neben dem Bild** (die Partikel rechnen ihre Lage ohne
  `modelMatrix`, die Spiel-Szene hängt am Ort O – Beleg: Signalfarbe magenta im Testbrowser, 0 Bildpunkte; r1–r4: 0 warme
  Bildpunkte) → um O verschoben; orange-gold, 1,5× größer, 1,5× mehr, dichter um die Figur (Würfel 56 statt 70 m), flaches
  Band über dem Gras; Farbe additiv, großer Kern schreibt über MIN die Malmaske 0,45 (nicht übermalt, keine Tusche-Linie);
- Ziele (Glühwürmchen zum Fangen) behalten ihr Gelbgrün (r5: golden waren sie von den Deko-Glühwürmchen nicht zu unterscheiden);
- Laterne an der Bank: Lichthof 2,2× stärker, ohne Wirkung auf die Malmaske; warmer, flackernder Lichtkreis im Gras (Lampe des
  Spenders, Stärke 2,4);
- Figurenlicht nachts × 0,9; Blumen, Blütenteppiche und Bank nachts mit eigenem Licht × 0,5 (r2: „selbstleuchtend“).

**Noten Startblick 5-1** (r1 = erste Fassung … r9): an 5 / 6 / – / 6 / **6,5** / 6 / – / – / 6 (r9, dpr 1,5); aus (= W3) 6 (r1). Bank mit Laterne: r1 an 5,
r2 an 6 („Laterne … schönste Stelle im Bild“). Figur 13 m vor dem Ziel: r1 an 5, r2 an 5 (W3-Ausgang r6: 5).
Tageszeit ohne Vorgabe: aus „später Nachmittag / goldene Stunde … taghell, nicht nächtlich“; an ab r2 „eindeutig Nacht, klare
Vollmondnacht … sofort erkennbar“, r5 „Glühwürmchen: ja, viele kleine warme gelb-goldene Leuchtpunkte“.
Lesbarkeit der Nacht (r9, Zusatzfrage): „Den Boden erkennt ein Kind noch sicher. Bäume in der Nähe fehlen [im Startblick von
5-1], nahe Hindernisse wären in dieser Dunkelheit aber kaum lesbar. Die Ziele findet ein Kind nur mit Mühe“. Weitere Mängel:
„zu dunkel und kontrastarm“, Zielkugeln (gelbgrün) „konkurrieren mit den Glühwürmchen“ (orange-gold).
Fotos: `tal/fotos/w4/r9_bogen/w4-bogen-170957_abend_start.jpg` (dpr 1,5), `tal/fotos/w4/r5/w4-r5-163654_abend_start_{an,aus}.jpg`, `tal/fotos/w4/r2_abend/w4-abend_ab2-161239_abend_bank_an.jpg`.
Messung (Startblick, Mittel 0–255): Wiese unten links L 81 → 48, Himmel oben L 156 → 53; warme Bildpunkte r4 0 → r5 1 568.

**Kosten je Bild** (dasselbe eingefrorene Bild an/aus): r1 153 / 6 630 215 = 153 / 6 630 215; r5 163 / 6 774 543 =
163 / 6 774 543 (Zeichenaufrufe / Dreiecke) → **+0**. Glühwürmchen sind Punkte (1 Zeichenaufruf wie vorher, 204 statt 136).

## (2) Seerosenteich

**Geändert:** Spiel-Teich r 40 → 34 m (W4.teichR) → der Start des Spiels (Radius + 14 m) liegt 6 m näher am See. Kleinere
Radien gehen nicht: mit 30/28/22 m stellt das Spiel Tiere und einen Beerenbusch ins Wasser außerhalb des Kreises
(`test_tal_welt.mjs`: 3/4/8 Fehler; 34: 0). Node-Probe `w4_teich_probe.mjs` (Raumwinkel der Wasserfläche im Startblick,
Näherung): r 40 0,5 % → r 34 ≈ 0,8 % → r 20 2,2 % des Bildes – die Startkamera (flach, Blick 0,9 rad am See vorbei, Spiellogik)
begrenzt, wie groß der See werden kann. Seerosenblätter mitgemalt (Alpha 1), Blüten ohne Tusche-Linie (Alpha 0,45) und 2×
größer (nur Darstellung; Lage/Größe der Blätter als Landeplätze unverändert). Alles beim Bau der Welt: A/B nur mit Neubau
(`__app.world.def = null` vor dem Start).
**Noten Startblick 3-1** (r5): aus 6,5 („Wasser 3–4 %“, Seerosen „kaum erkennbar“) → an 6 („Wasser 5–7 %, liest sich als
Wasser ✅“, Blätter „teilweise erkennbar“, Blüten „kaum“). Wasserblaue Bildpunkte (untere ¾): 7 352 → 17 053 (2,3×).
r7 an 6 (Wasser „6–8 %“, Blätter „als grüne Ovale gut erkennbar“, Blüten „winzige rosa Punkte“), r9 (dpr 1,5) 7 (Wasser
„≈ 7 %, liest sich klar als Wasser“, Blätter „gut erkennbar“, Blüten „kaum“; Mangel: „blockige weiße Reflexion im Wasser“).
Wasserblaue Bildpunkte r7: 7 855 → 17 268. Fotos `tal/fotos/w4/r5/w4-r5-163654_teich_start_{aus,an}.jpg`,
`tal/fotos/w4/r7/w4-r7-165136_teich_start_{aus,an}.jpg`, `tal/fotos/w4/r9_bogen/w4-bogen-170957_teich_start.jpg`. Kosten: kein gleiches Bild möglich (anderer Startpunkt):
aus 207 / 6 994 199, an 208 / 7 125 183.

## (3) Sonnenblumenfeld

**Geändert:** dichtes Feld kleiner Sonnenblumen in Reihen als reine Kulisse (InstancedMesh, ≈ 34 Dreiecke je Blume, eigene
Zufallsfolge, keine Spieldaten, keine Kollision), mitgemalt (Alpha 1), Köpfe schräg zum Himmel (r3: zur Sonne gedreht sah man
von hinten „dunkle Scheiben, wie verwelkt“), zur Laufzeit schaltbar. Die großen Sonnenblumen des Spiels (Landeplätze) unverändert.
**Noten Startblick 2-1** (r4, Kulisse v1): aus 6, an 6; an: „Links vorne liegt ein Sonnenblumenfeld mit vielen gelben Blüten“,
aus: einzelne Sonnenblumen „verstreut“. Gelbe Bildpunkte 582 → 3 106. Kosten r4: 180 / 6 997 163 → 181 / 7 028 768 (+1
Zeichenaufruf, +31 605 Dreiecke = +0,45 %). Danach dichter (Abstand × 0,8) und ab 10 statt 16 m: r7 an 6,5 / aus 6, an „dichtes Feld gelber Sonnenblumen“, gelbe
Bildpunkte 605 → 7 356; Mangel in beiden: „rechts braune, verwelkte Sonnenblumen … harte Störpixel“. Ursache: Das Spiel dreht
die Köpfe seiner Sonnenblumen zur Sonne (`G.uSunDir`), im Tal zeigten sie dem Startblick die dunkle Rückseite, dazu die
Tusche-Kontur bei 390 Zeilen. Daher werden die Köpfe zum Startblick gedreht (`sfBlick` 0,46 rad, nur die Drehung der
Instanzen; Lage und Zufallsfolge, also die Landeplätze, bleiben) und ohne Tusche mitgemalt. r8 an 6,5, nicht mehr „welk“; r9
(dpr 1,5) 6,5, „dichtes Sonnenblumenfeld“. Fotos `tal/fotos/w4/r7/w4-r7-165136_sonne_start_{an,aus}.jpg`,
`tal/fotos/w4/r8/w4-r8-165819_sonne_start_an.jpg`, `tal/fotos/w4/r9_bogen/w4-bogen-170957_sonne_start.jpg`.

## (4) Kirschblütenhain

**Geändert:** Kronen der Tal-Bäume im Umkreis 140 m um den Spiel-Ursprung rosa (Patch des Laub- und Kern-Shaders, Uniform
`uTalRosa`, zur Laufzeit schaltbar), Kirschbäume der Wiese mitgemalt (Alpha 1: keine Tusche-Kontur), Blütenblätter (Ambient
„petals“, lagen wie die Glühwürmchen neben dem Bild) um O verschoben, 1,4× größer, 1,3× mehr.
**Noten Startblick 4-1** (r3, erste Fassung): an 6 („mehrere rosa blühende Bäume (kirschblütenartig)“, aber Kronen „pixelig,
verrauscht, wie Konfetti“), aus 6,5. Danach weichere Verläufe und rosa Kern: r6 an 6,5 / aus 7 (an: „Kirschblüte“, rosa
Bildpunkte 332 → 2 725), r9 (dpr 1,5) **7,5**: „Rosa Kirschbäume verlieren Blütenblätter … überwiegend weich, warm und gemalt,
also sehr cosy“. Mangel: Laub der Tal-Bäume „pixelig-blockig“, gilt auch für die grünen Bäume in W3. Fotos
`tal/fotos/w4/r6/w4-mix-abend-kirsch-wiese-164357_kirsch_start_{an,aus}.jpg`, `tal/fotos/w4/r9_bogen/w4-bogen-170957_kirsch_start.jpg`.

## (5) Morgen (Welt 1)

**Endstand:** Höhe und Farben der Sonne kommen aus der Spender-Stunde 18,2 (tief, warm), die Richtung ist an der Talachse
gespiegelt (Morgen- statt Abendseite). Das Himmelslicht ist kühler, der Dunst heller blau und 2,3× dichter. Der Morgenhimmel
ist relativ zu den Farben der Stunde umgestellt: Zenit blasser, Horizont pfirsichfarben, Sonnenschein golden. Im Endbild
Sättigung 0,92 und eine leichte warme Tönung. Die Wolken werden einmal neu gemalt. Schalter: `morgen=0` (aus),
`morgenStunde`, `morgenDunst`, `morgenHimmel`, `morgenDreh`.
**Versuche** (Prüfer, an / aus): r5 (17,4, Dunst × 1,8) 7 / 6 · r6 (18,2, × 2,3) 6 / 7 · r7 (+ Morgenhimmel) 6,5 / 7 · r9
(Sonne um 180° gedreht, dpr 1,5) 6,5 / 7. Alle acht Bilder las der Prüfer als „später Vormittag bis Mittag“. Die Morgenstimmung
ist damit **nicht belegt**; das Bild wird dadurch aber auch nicht schlechter (Unterschiede im Streubereich).
Messung r7: Himmel oben RGB (160, 200, 225) → (189, 206, 218), warme Bildpunkte 2 420 → 23 925, Wiese unten L 162 → 162
(gleich hell). Die Drehung um 180° (r9) machte den Vordergrund dunkler (L 162 → 137) und brachte keine Morgen-Wirkung; sie ist
verworfen, der Endstand entspricht r7. Weil das Tal keine langen Schlagschatten hat, fehlt das stärkste Morgen-Signal.
Fotos: `tal/fotos/w4/r7/w4-r7-165136_wiese_start_{an,aus}.jpg` (Endstand), `tal/fotos/w4/r9_bogen/w4-bogen-170957_wiese_start{,_aus}.jpg`
(verworfene Drehung, dpr 1,5).

## Tests

- `tests/node/test_tal_welt.mjs` (40 Missionen × 3 Schwierigkeiten) mit W4-Standard (Teich r 34): „2164 Ziele, davon 189
  gewollt über Wasser; Fehler 0“, nach jedem Schritt grün. Teich r 30/28/22 gab 3/4/8 Fehler und wurde deshalb verworfen.
- `bash tests/node/run.sh` (am Ende, nice 19): **69 Tests, 69 bestanden, 0 Fehler** (`tal/out/w4_node_suite.log`).
- Rauchtest im Testbrowser (SwiftShader, nur Ablauf; `tal/tools/spiel_rauch.py titel profil welten`, Stufe handy, halbe
  Auflösung, Tal-Bäume aus): **7 von 7 Schritten OK**. In jeder Welt wurde Mission X-1 gestartet und über `__game.step()` bis
  „gewonnen“ gelöst, die Ergebnis-Karte erschien („Wunderbar! 🎉 …“), danach ging es zurück zur Karte. Keine Seitenfehler
  (`tal/out/w4_rauch2.log`, Fotos `tal/fotos/w4/rauch2/`). Hinweis: Gelöst wurde mit dem Schritt-Lösen des Rauchtests, nicht
  mit `__game.autopilot`.
- Weltwechsel vorher/nachher in derselben Testbrowser-Sitzung (`tal/tools/w4_weltbau.py`, je Welt Neubau mit `w4` aus, dann
  an). Angaben in ms für Spiel-Objekte (SwiftShader, streut ±40 ms): Morgen 92 → 125, Sonne 136 → 173, Teich 122 → 82, Kirsch
  121 → 93, Abend 187 → 43. `bauZahl` blieb immer 1, keine Kern- oder Seitenfehler (`tal/out/w4_weltbau.log`). Die Kosten der
  Stunde samt Wolken stehen nur in den Einträgen „aus“ (25–144 ms, dort mit W4-Stimmung der Vorwelt). Beim Umschalten auf „an“
  in derselben Welt wurde die Stunde nicht neu gestellt; diese Kosten liefert die Mac-Messung oben (21–50 ms).

## Belegt / nicht belegt

**Belegt** (Foto am Mac, Messwert oder Test):
- Die Abend-Welt liest sich als Nacht mit Mond, Sternen, Glühwürmchen und Laterne. Den Boden erkennt man noch sicher (r9).
  Glühwürmchen: Vor W4 lagen sie im Tal neben dem Bild (0 Bildpunkte bei Signalfarbe), jetzt sind sie sichtbar (r5, r6, r9).
- Teich: Mehr Wasser im Startblick (blaue Bildpunkte 2,2×), Seerosenblätter erkennbar (r7, r9).
- Sonne: Das Kulissen-Feld liest sich als Sonnenblumenfeld (r7, r8, r9), die Köpfe der Spiel-Sonnenblumen wirken nicht mehr „welk“ (r8).
- Kirsch: rosa Hain mit fallenden Blütenblättern, Note 7,5 bei dpr 1,5 (r9).
- Kosten je Bild +0 bis +1 Zeichenaufruf, höchstens +1,3 % Dreiecke. Das Tal wird genau einmal gebaut. Keine Seitenfehler und
  keine Kern-Fehler in den Mac-Läufen r1–r9.

**Nicht belegt / nicht erreicht:**
- Morgenstimmung: in 4 Versuchen nicht als Morgen erkannt.
- Nahe Hindernisse in der Nacht: Im Startblick von 5-1 steht kein Baum in der Nähe, laut Prüfer wären sie „kaum lesbar“.
- Seerosenblüten: weiter „kaum erkennbar“.
- Ob die Zielkugeln in der Nacht deutlich genug von den Glühwürmchen abstechen: laut Prüfer „konkurrieren“ sie.
- Der Lauf am Handy selbst (Peter) wurde nicht gemessen; die Bildrate stammt nur aus der Rechnung (Aufrufe und Dreiecke unverändert).

## Offen für W5–W6

- Morgen: Er braucht ein stärkeres, billiges Signal, zum Beispiel eine tiefe Sonne mit Schein im Startblick, Bodennebel in den
  Senken oder lange Schattenflecken. Sonst bleibt die Welt eine helle Tagwiese.
- Abend: Vordergrund etwas heller und kontrastreicher; Zielkugeln von den Glühwürmchen absetzen (Form oder Puls statt Farbe).
- Teich: Die Startkamera der Spiellogik begrenzt, wie groß der See im Bild wird. Die weiße, blockige Spiegelung im Wasser
  stammt aus W2/W3.
- Für alle Welten gilt laut Prüfer: Ziele zu klein, Figur „aufgeklebt“, Laub „pixelig“. Das gehört nicht zu W4 (Figur, Ziele).
- Startzeit (W5): Die Menüwelt ist jetzt der Morgen (Spender-Stunde 18,2). Ob dadurch beim Start einmal mehr Wolken gemalt
  werden, ist nicht gemessen.
- Teich-A/B geht nur mit Neubau der Welt (`__app.world.def = null` vor dem Start), weil Radius und Seerosen beim Bau entstehen.

## Nachtrag 05.12.2026, 17:50: Kontaktbogen des Endstands (Gegenprüfung nach dem Helfer-Lauf)

Der Helfer konnte den Endstand nicht mehr veröffentlichen (in `zielanzeige_tal.css` lag kurz eine fremde, noch nicht
committete Änderung – die neue Randanzeige, siehe Nachtrag in `W3_figuren_im_licht.md`). Nachgeholt: Probe mit Stand
b952f95 (Endstand W4 + neue Randanzeige) veröffentlicht und mit `tal/fotos/w4/auftraege/w4_bogen.json` am Mac fotografiert
(Apple M1, Stufe handy, dpr 1,5, bereit nach 25,5 s, keine Seitenfehler, `bauZahl` 1).
Bilder: `tal/fotos/w4/r10_endstand/w4-bogen-174822_{wiese,sonne,teich,kirsch,abend}_start.jpg` (+ `wiese_start_aus`).

| Welt | Zeichenaufrufe / Dreiecke je Bild | Weltwechsel ms (Objekte/Stunde) | Bildprüfer ohne Vorgabe | Note |
|---|---|---|---|---|
| Morgen (wiese) | 162 / 6 648 787 | 106 / 0 | „später Vormittag bis früher Nachmittag“ – Morgen NICHT erkannt | 6,5 |
| Sonnenblumenfeld | 180 / 7 049 741 | 133 / 24 | „Sonnenblumenfeld, Mittag“; Blumen „flach, geklont, aufgesetzt“ | 6 |
| Seerosenteich | 208 / 7 130 359 | 123 / 37 | „Weiher mit Seerosenblättern, Rohrkolben, Entenküken“; Wasser 5–7 % des Bildes, keine Blüten | 6 |
| Kirschblütenhain | 161 / 6 725 729 | 148 / 58 | „Frühling, Kirschblüte, fallende Blütenblätter“; Kronen „körnig“, Stilmix der Bäume | 6 |
| Glühwürmchen-Abend | 161 / 6 774 543 | 80 / 30 | „Nacht, Vollmond, Sterne, Glühwürmchen“; Boden „nur eingeschränkt lesbar“, Vordergrund zu dunkel | 6 |

Gemeinsame Kritik in allen fünf Bildern: Am Startplatz ist kein Schatten der Figur zu sehen (der Kontaktschatten aus W3
verblasst mit der Flughöhe) – die Höhe ist schwer zu schätzen. Für W5 merken: Schatten in Starthöhe prüfen.
Zum Durchsehen aller Welten ohne Durchspielen: `&weltfrei=0` an die Adresse (öffnet die erste Mission jeder Welt).
