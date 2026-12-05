# W4 – Die fünf Welten (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W4, Nachtrag 2: Reihenfolge Abend → Teich → Sonnenblumen →
Kirschblüten → Morgen, Stil „cosy“). Schalter wie W2/W3: `index.html?welt=tal`. Neu: `?w4=0` = Stand W3 (alle
W4-Änderungen aus); zur Laufzeit `__talKern.w4(true|false)` (A/B-Fotos in derselben Sitzung, eingefroren) und
`__talKern.w4fein({ schluessel: wert })` (Feinwerte zur Laufzeit, Liste im Kopf von `tal/src/spiel/tal_w4.js`).

**Stand:** in Arbeit (Notiz wird laufend ergänzt).

## Bauform

- Neues Modul `tal/src/spiel/tal_w4.js` (Schalter, Stärken als URL-Regler, Patches), Anschluss in `tal_kern.js`
  (`setHour`: Stimmung je Welt, Wolken genau einmal je Weltwechsel; Himmels-Patch beim Bau; Figurenlicht) und
  `world_tal.js` (`build`: Glühwürmchen, Laterne), Endbild `tal/src/pv/frame.js` (Farbabgleich `uTalSat/uTalTint/uTalLift`,
  Standard = unverändert).
- Kein neuer Vollbild-Pass, keine neue Schattenkarte, keine neue Textur. Die Wolken-Würfelkarte wird wie bisher bei jedem
  Weltwechsel einmal neu gemalt (jetzt mit Schlüssel Stunde + Stimmung; vorher malte `sky.setHour` bei jeder neuen Stunde).
- Foto-Aufträge: `tal/tools/w4_auftrag.py` (Varianten `abend_ab`, `teich_ab`, `welt_ab`, `bogen`), Kosten je Bild und
  Weltwechsel im Ergebnis-JSON (`log[].pb`, `kern.weltBau`).

## Eingriffe unter js/

Keine (Stand dieser Notiz).

## (1) Glühwürmchen-Abend

Geändert (nur `welt=abend`, `w4` an): Stand kurz vor Sonnenuntergang (20:20) bleibt die Stunde; darüber
- Licht: Mondlicht statt Sonne (kühl, gedämpft, aus der Richtung des Monds, aber 34° hoch – sonst nur Halmspitzen und
  lange Schatten), Himmelslicht dunkelblau, Dunst dunkelblau und 1,4× dichter, Belichtung 1,0 statt 1,12;
- Himmel: Zenit dunkelblau, Horizont violett, Rest des Abendrots über dem Sonnenuntergang, Sterne (Zellen auf der
  Himmelskugel, Größe in Bildpunkten, zum Horizont blasser, leicht funkelnd) und ein großer, tief stehender Mond gegenüber
  dem Abendrot – alles im Himmels-Shader (Sterne/Mond mit Malmaske 0,45: der Pinsel glättet sie nicht weg);
- Wolken: Nachtfarben (dunkel blaugrau, Ränder im Mondlicht), einmal gemalt;
- Endbild: Sättigung 0,78, kühle Tönung, dunkelste Töne leicht angehoben (Lesbarkeit von Bäumen und Schatten);
- Glühwürmchen (`particles.js` Ambient „fireflies“): 1,9× größer, warm gelb-orange, heller Kern, 1,4× mehr; Farbe
  additiv, Kern schreibt über MIN die Malmaske 0,45 (nicht übermalt, keine Tusche-Linie);
- Laterne an der Bank: Lichthof 1,8× stärker, ohne Wirkung auf die Malmaske; warmer Lichtkreis im Gras über die Lampe des
  Spenders (`field.setLamp` → `lampAt` in Gras/Blumen, flackert mit `uFireColor`);
- Figurenlicht in der Nacht × 0,85.

Fotos/Noten/Kosten: folgen.

## (2) Seerosenteich – (3) Sonnenblumenfeld – (4) Kirschblütenhain – (5) Morgen

folgen.

## Fotoläufe am Mac (höchstens 12)

| Nr. | Zeit | Auftrag | Zweck | Ergebnis |
|---|---|---|---|---|

## Tests

folgen.
