# W3 – Figuren im neuen Licht (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W3). Schalter wie W2: `index.html?welt=tal`. Ohne Schalter bleibt
das Spiel unverändert. Neu: `?w3=0` = Stand W2 (alle W3-Änderungen aus); zur Laufzeit `__talKern.w3(true|false)`
(A/B-Fotos in derselben Sitzung, eingefroren).

**Stand:** in Arbeit (Notiz wird laufend ergänzt).

## Ausgangslage (vor W3, Commit f983f78 = Probe 3719997)

Feste Motive (`tal/tools/w3_auftrag.py`, je Motiv eine feste Frage an den Bildprüfer, siehe unten), Mac mini, Stufe
handy, 844×390, Bild aus dem Canvas (ohne Anzeigen). Lauf r1 (13:29, nach 3 Bildern wegen Speicherdruck am Mac
abgebrochen):

| Motiv | Foto | Note | Kern der Kritik |
|---|---|---|---|
| wiese_ziel (1-2, Figur 16 m vor dem Tier) | `tal/fotos/w3/r1_vorher_tal/w3-tal-132904_wiese_ziel.jpg` | **4/10** | Figur aufgeklebt (kein Schatten, kein passendes Licht, harte Kontur); Herz über der eigenen Figur, Tropfen winzig oder am Rand; „schattenlose Mini-Sprites schweben über der Wiese … wie Fliegendreck“ |
| figur_nah (Kamera 2,4 m schräg vorn) | `…_figur_nah.jpg` | **4/10** | „eindeutig Plastik“ (harte weiße Glanzpunkte), dicke dunkle Konturen gegen die konturlose Malerei, kein grüner Abglanz/Himmelslicht/Randlicht |
| tier_nah (Capybara) | `…_tier_nah.jpg` | **5/10** | Füße „wie Aufkleber auf dem Gras“ (Gras davor platt gedrückt), kein Kontaktschatten, dunkle Kontur; nebenbei: harte senkrechte Wolkenkante im Himmel (Tal, nicht W3) |

**Was die „kleinen dunklen Punkte über der Wiese“ sind (belegt, Zoom auf r1 wiese_ziel):** die fliegenden Mitbewohner
aus `js/world/life.js` (Schmetterlinge, Käfer, Vögel), 6–12 Bildpunkte groß, „der schwarze Tusche-Umriss dominiert fast
immer; bei den kleinsten besteht das Objekt praktisch nur noch aus Umriss“. Ursache im Endbild des Spenders
(`tal/src/pv/frame.js` `inkAt`): die Linie ist für 1080 Zeilen gebaut und wächst bei kleiner Auflösung mit
(`max(1, 1/(texel.y·1080))` = 2,8 Bildpunkte je Seite bei 390 Zeilen → 5–6 Bildpunkte Rand). Dasselbe macht den dicken
Rand der Figur und der Ziele (Tropfen mit Linie = dunkler Fleck).

## Fotoläufe am Mac (höchstens 12)

| Nr. | Zeit | Auftrag | Zweck | Ergebnis |
|---|---|---|---|---|
| 1 | 13:29 | `w3_tal_vorher.json` | Ausgangsnote im Tal | abgebrochen (Speicherdruck Mac) nach 3 von 5 Bildern: wiese_ziel, figur_nah, tier_nah |
| 2 | 13:40 | `w3_alt.json` | Vergleich heutige Welt | abgebrochen (Speicherdruck Mac) nach 22 s, kein Bild |
| 3 | 14:04 | `w3_tal_ab.json` | A/B in einer Sitzung (W3 an/aus) | abgebrochen (Speicherdruck Mac, Tal nach 44 s noch nicht bereit, eine Queue-Aufgabe lief am Mac), kein Bild |
| 4 | 14:25 | `w3_tal_ab.json` | dto. | „belegt“ (Last 5,5 über 4 Kernen), kein Lauf |
| 5 | 14:35 | `w3_tal_ab.json` | dto. | „belegt“ (5 andere Test-Browser am Mac), kein Lauf |

Gegenmittel nach drei Abbrüchen: Test-Hebel `?tonlos` (nur mit `?welt=tal`, `tal_kern.js`): die Klänge werden nur kurz
lang vorgerendert (höchstens 3 s; 0,25 s brach `loopify` mit negativer Länge – Testbrowser, 2 Seitenfehler) – ein frischer Browser ohne IndexedDB-Cache rendert sonst alle Klänge und die Musik neu, neben dem Bau
des Tals; das Bild bleibt gleich. Aufträge kürzer (höchstens 6 Bilder, A/B in derselben Sitzung statt zweier Läufe).

## Was W3 ändert (alles nur mit `?welt=tal`; `?w3=0` = Stand W2)

Neues Modul `tal/src/spiel/tal_w3.js` (Schalter, Stärken als URL-Regler, Patches), Anschluss in `tal_kern.js`
(`alphaPatch`, `figurLicht`, Bau) und `world_tal.js` (`update`), Endbild `tal/src/pv/frame.js` (Breite/Deckkraft der
Tusche-Linie), Stildatei `tal/src/spiel/zielanzeige_tal.css`. **Eingriffe unter `js/`: keine.**

1. **Kontaktschatten im gemalten Boden** (Figur + bis zu 7 Tiere/Häschen, die nächsten zur Kamera): die
   Bodenschattierung des Spenders (`cloudAt` in `painted-valley/src/lib/glsl.js`, dort schon für den Wanderer:
   `walkerShade`) bekommt per Laufzeit-Patch `talSchatten(xz)`: bis zu 8 weiche Ellipsen (Ort, Radius, Dunkelheit),
   längs von der Sonne weg gestreckt (wie `schatten.js kontaktParameter`). Gras, Boden, Blumen und Wasser des Tals werden
   dort dunkler (weniger Sonne, also das kühle Himmelslicht des Malers), der Pinsel malt den Schatten mit – keine
   Tusche-Linie, kein Fleck auf den Halmen (Falle 1: kein transparenter Schatten im Malkanal). Figur: Radius
   0,62 m × Figurengröße, mit der Flughöhe bis 2× größer, Dunkelheit 0,78 am Boden bis 0,2 × (ab 18 m), leicht von der
   Sonne weg versetzt (höchstens 1,6 m); Höhe über dem Boden aus `terrain_tal.height` (folgt dem Gelände), über dem
   Teich über dem Wasserspiegel. Bäume des Tals nicht gepatcht (ihre Kronen lesen `cloudAt` 30 m zur Sonne versetzt).
   Die eigenen Schattenflächen des Spiels (Figur, Tiere, Häschen) lagen unter den 0,5 m hohen Halmen (unsichtbar) und
   sind mit W3 aus. Kosten: eine Schleife über 8 Uniforms in `cloudAt` (Halme: je Ecke im Vertex-Shader, Boden: je Pixel).
2. **Figurenlicht aus der Sonne des Tals** (`figurLichtW3`): Farbe von Sonne, Himmel, Boden-Abglanz und Randlicht aus
   `field.uniforms` zur Stunde, Helligkeit (Leuchtdichte) wie in der Spielwelt (`worlds.js` sun/amb/rim) – die Figuren
   bleiben so hell wie heute, nehmen aber die Farbe des Tals an (Abend warm). Im Toon-Shader (nur Klasse „figur“:
   Spielfigur, Tiere, Häschen) Licht-Zuschlag auf die Flächen zur Sonne (helle Stoffe weniger), weicherer Glanz statt
   harter weißer Punkte, kühler Himmelssaum oben. Tusche-Linie 1,2 Bildpunkte statt 2,8 je Seite, Deckkraft 0,78 statt 0,92.
3. **Ziele** (Klasse „ziel“ = Aufgaben-Objekte mit Leuchten, erkannt an `game.tasks[*].<pool>.glow`): Alpha 0,45
   (nicht übermalt, keine Tusche-Linie) statt 0,09, hellerer Kern; Lichthof (`glowMat` der Aufgabe) Stärke ×1,6, Form
   weicher mit etwas dunklerer Mitte, Mindestgröße 7 % der Bildhöhe (ferne Ziele bleiben als Lichtpunkt sichtbar),
   Malmaske unverändert (Alpha-Mischung 0/1 statt addiert – in W2 sprang die Maske über einem Ziel über die Grenzen
   0,23/0,6: Tusche-Linie, verschmiertes Ziel).
4. **Kleine Mitbewohner** (`life.js`: Schmetterlinge, Bienen, Käfer, Vögel) Alpha 0,45: keine Tusche-Linie mehr.
5. **Tiere**: teilen das Gras nur noch im Radius 0,3 × Größe statt 0,5 (Füße stehen im Gras), Kontaktschatten wie 1.
6. **Werkstatt im Querformat**: Kamera 4,2 statt 6,0 × Figurengröße entfernt, 1,45 statt 0,9 m über der Figur, Platz links
   der Karte wie im Spiel (nachgeführt in `world.update`, das nach `showcaseUpdate` läuft).
7. **Zielanzeige** (Peter 05.12.: Pfeile und Richtungsstern passen nicht zum cosy Ambiente): Klasse `welt-tal` am
   `<html>` + `zielanzeige_tal.css` (beides aus `tal_kern.js`, also nur mit `?welt=tal`): Stern-Polygon und Glanz
   ausgeblendet, statt dessen ein warm leuchtender Lichtpunkt (heller Kern, Gold zum Rand, weicher dunkler Schein statt
   6-px-Kontur) mit runder cremegoldener Spitze aufs Ziel; Randpfeile rund, cremegold, weicher Schein; ▲/▼ cremeweiß;
   Bewegung langsamer (2,6 s statt 1,2 s, 4 statt 7 px). Markup und Logik unverändert.
8. **Bildstufe am Handy** (Peter 05.12.): `STUFEN.handy.dpr` 1 → 1,5; ohne `?q=` und ohne gespeicherte Wahl auf Geräten
   mit Fingerbedienung (`matchMedia('(pointer: coarse)')`) Stufe handy, sonst mittel.

URL-Regler zum Abstimmen (nur Tal): `schatten, schattenR, tuscheB, tuscheK, flicht, glanz, saum, halo, haloMin,
tierSchieb, werkD, werkH`; `tonlos` (Test).

## Feste Fragen an den Bildprüfer (vorher und nachher dieselben)

- **Szene** (wiese_ziel, abend_ziel, teich): „Dies ist ein Bild aus einem Kinderspiel (Querformat-Handy, 844×390). Ein Kind
  steuert die Figur (Schmetterling/Insekt) und soll Ziele anfliegen (hier: …). Beantworte: (1) Wo ist die Spielfigur,
  wirkt sie wie Teil der gemalten Landschaft oder aufgeklebt (Licht, Schatten, Kontur)? (2) Erkennt ein Kind sofort,
  wohin es fliegen soll – welche Ziele sind wo zu sehen und wie gut heben sie sich ab? (3) Stehen Tiere sichtbar auf dem
  Boden, mit Schatten? (4) Kleine dunkle Punkte über der Wiese – wo? Note 1–10 (10 = Figur und Ziele fügen sich perfekt
  in die gemalte Landschaft ein und Ziele sind sofort erkennbar; 7 = hübsches heutiges Handyspiel; 4 = einfaches
  Browserspiel) und die drei größten Mängel.“
- **Figur nah**: „Nahaufnahme einer Spielfigur in einer gemalten Landschaft. Beurteile die Figur: Material (Stoff/Plüsch
  oder Plastik), Farbe je Körperteil, Licht (woher, passt es zur Landschaft?), Randlicht/Kontur, Schatten, wirkt sie
  eingebunden oder aufgeklebt? Note 1–10 (10 = Figur wirkt wie Teil des Gemäldes und bleibt liebenswert erkennbar; 7 =
  hübsches heutiges Handyspiel; 4 = einfaches Browserspiel) und die drei größten Mängel.“
- **Tier nah**: „Nahaufnahme eines Tiers in einer gemalten Wiese. Beurteile: Steht es auf dem Boden (Füße sichtbar, im
  Gras, darüber schwebend oder im Boden versenkt – harte waagrechte Schnittkante?), Kontaktschatten, Licht passend zur
  Landschaft? Note 1–10 (10 = steht glaubhaft im gemalten Gras, eingebunden; 7 = hübsches heutiges Handyspiel; 4 =
  einfaches Browserspiel) und die drei größten Mängel.“
- **Zielanzeige** (ganze Seite): „Passt die Zielanzeige zum Malstil der Landschaft? Erkennt ein Kind sofort die
  Richtung?“ + Note 1–10 und die drei größten Mängel.
- **Werkstatt**: „Ist die Figur gut im Bild (Größe, Lage, nicht angeschnitten, nicht von der Karte verdeckt), sieht man
  ihre Flügel und Werkstatt-Teile gut?“ + Note 1–10 und die drei größten Mängel.
