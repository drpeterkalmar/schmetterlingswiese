# W4 – Die fünf Welten (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W4, Nachtrag 2: Reihenfolge Abend → Teich → Sonnenblumen →
Kirschblüten → Morgen, Stil „cosy“). Schalter wie W2/W3: `index.html?welt=tal`. Neu: `?w4=0` = Stand W3 (alle
W4-Änderungen aus); zur Laufzeit `__talKern.w4(true|false)` (A/B-Fotos in derselben Sitzung, eingefroren) und
`__talKern.w4fein({ schluessel: wert })` (Feinwerte zur Laufzeit; Liste mit Standardwerten im Kopf von `tal/src/spiel/tal_w4.js`).

**Stand:** in Arbeit (Notiz wird laufend ergänzt; Schlussstand unten, sobald geschrieben).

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

## (1) Glühwürmchen-Abend

**Geändert** (nur `welt=abend`, W4 an): Stunde bleibt 20:20 (Stand kurz vor Sonnenuntergang), darüber
- Licht: Mondlicht statt Sonne (kühl, 0,8 × (0,26; 0,33; 0,6), aus der Richtung des Monds, aber 34° hoch – sonst nur
  Halmspitzen und lange Schatten), Himmelslicht dunkelblau (× 0,6), Wolkenschatten im Mondlicht (0,5: helle/dunkle Flecken),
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

**Noten Startblick 5-1** (r1 = erste Fassung … r5): an 5 / 6 / – / 6 / **6,5**; aus (= W3) 6 (r1). Bank mit Laterne: r1 an 5,
r2 an 6 („Laterne … schönste Stelle im Bild“). Figur 13 m vor dem Ziel: r1 an 5, r2 an 5 (W3-Ausgang r6: 5).
Tageszeit ohne Vorgabe: aus „später Nachmittag / goldene Stunde … taghell, nicht nächtlich“; an ab r2 „eindeutig Nacht, klare
Vollmondnacht … sofort erkennbar“, r5 „Glühwürmchen: ja, viele kleine warme gelb-goldene Leuchtpunkte“.
Fotos: `tal/fotos/w4/r5/w4-r5-163654_abend_start_{an,aus}.jpg`, `tal/fotos/w4/r2_abend/w4-abend_ab2-161239_abend_bank_an.jpg`.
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
Fotos `tal/fotos/w4/r5/w4-r5-163654_teich_start_{aus,an}.jpg`. Kosten: kein gleiches Bild möglich (anderer Startpunkt):
aus 207 / 6 994 199, an 208 / 7 125 183.

## (3) Sonnenblumenfeld

**Geändert:** dichtes Feld kleiner Sonnenblumen in Reihen als reine Kulisse (InstancedMesh, ≈ 34 Dreiecke je Blume, eigene
Zufallsfolge, keine Spieldaten, keine Kollision), mitgemalt (Alpha 1), Köpfe schräg zum Himmel (r3: zur Sonne gedreht sah man
von hinten „dunkle Scheiben, wie verwelkt“), zur Laufzeit schaltbar. Die großen Sonnenblumen des Spiels (Landeplätze) unverändert.
**Noten Startblick 2-1** (r4, Kulisse v1): aus 6, an 6; an: „Links vorne liegt ein Sonnenblumenfeld mit vielen gelben Blüten“,
aus: einzelne Sonnenblumen „verstreut“. Gelbe Bildpunkte 582 → 3 106. Kosten r4: 180 / 6 997 163 → 181 / 7 028 768 (+1
Zeichenaufruf, +31 605 Dreiecke = +0,45 %). Danach dichter (Abstand × 0,8) und ab 10 statt 16 m (r7).

## (4) Kirschblütenhain

**Geändert:** Kronen der Tal-Bäume im Umkreis 140 m um den Spiel-Ursprung rosa (Patch des Laub- und Kern-Shaders, Uniform
`uTalRosa`, zur Laufzeit schaltbar), Kirschbäume der Wiese mitgemalt (Alpha 1: keine Tusche-Kontur), Blütenblätter (Ambient
„petals“, lagen wie die Glühwürmchen neben dem Bild) um O verschoben, 1,4× größer, 1,3× mehr.
**Noten Startblick 4-1** (r3, erste Fassung): an 6 („mehrere rosa blühende Bäume (kirschblütenartig)“, aber Kronen „pixelig,
verrauscht, wie Konfetti“), aus 6,5. Danach weicher (r6).

## (5) Morgen (Welt 1)

**Geändert:** Sonne einer späteren Spender-Stunde (Höhe und Farben), Richtung an der Talachse gespiegelt (Morgen- statt
Abendseite), frischere Farben (Himmelslicht kühler, heller blauer Dunst), mehr Dunst im Tal; Wolken einmal neu gemalt.
Schalter `morgen=0`. **Noten Startblick 1-1** (r5, Stunde 17,4, Dunst × 1,8): aus 6, an **7** – aber beide als „später
Vormittag bis Mittag“ gelesen → tiefer (18,2) und mehr Dunst (× 2,3) für r6.
