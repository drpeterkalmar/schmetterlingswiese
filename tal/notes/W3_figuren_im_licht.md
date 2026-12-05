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
