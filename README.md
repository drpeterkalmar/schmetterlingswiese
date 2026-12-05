# 🦋 Schmetterlingswiese

Ein liebevolles 3D-Flugspiel für Kinder: Flieg als Schmetterling, Marienkäfer, Biene, Libelle, Hummel
oder Mondfalter über fünf verzauberte Welten, sammle Nektar, flieg durch Blumenringe, lande auf Seerosen,
besuche Bärenbabys und Capybaras – und schalte mit Sternen verrückte Sachen frei (Mini-Drache,
Einhorn-Falter, Flugkatze, Regenbogen-Schweif, Pups-Wölkchen, Pizza-Hut …).

**▶️ Spielen:** https://drpeterkalmar.github.io/schmetterlingswiese/
(am Handy „Zum Startbildschirm hinzufügen“ – läuft dann als App im Vollbild, auch offline)

**Neu in 4.0:** Das ganze Spiel läuft im **gemalten Tal** aus „Painted Valley“ – fünf Orte und Tageszeiten in einem Tal
statt fünf getrennter Wiesen. Missionen, Figuren, Werkstatt, Steuerung, Ton und Spielstände bleiben. Die alte Wiese ist
weiter da: ⚙️ Einstellungen → 🌍 Welt → 🌼 Alte Wiese (oder `?welt=alt` in der Adresse).

## Spielidee

- **5 Welten × 8 Missionen (v2.7, vorher 3)** – Frühlingswiese (Morgen), Sonnenblumenfeld (Mittag), Seerosenteich
  (Nachmittag), Kirschblütenhain (goldene Stunde), Glühwürmchen-Abend (Nacht mit Sternen). Die Missionsliste jeder
  Welt scrollt (▼ zeigt „da kommt noch mehr“). In einer Welt geht es der Reihe nach; die **nächste Welt öffnet schon
  nach 3 geschafften Missionen** der Welt davor (`?weltfrei=N` in der URL ändert die Zahl, A/B)
- **Aufgaben:** Nektartropfen sammeln, Flugring-Parcours, auf Blüten/Seerosen landen und
  Nektar naschen, Tierbabys besuchen, Beeren zu Capybaras bringen, Freuden-Schrauben & Sieger-Loopings,
  Wettfliegen gegen Flora Falter, Lilli Libelle, Hugo Hummel und Mona Mondfalter, Glühwürmchen und fallende
  Kirschblüten fangen, Kunststück-Missionen mit dem 🎪 STUNT-Knopf (zählt nur dort)
- **1–3 Sterne pro Level:** Aufgabe geschafft · schnell genug · Glitzerstern gefunden (Schwer: große Kombo);
  **Wettflüge (v2.5):** nur Zeiten zählen – Rennen gewonnen · schneller als par · ⚡ Blitzzeit (0,8 · par), kein Glitzerstern
- **Schwierigkeit:** 🌱 Leicht (kein Zeitdruck, Zielanzeige, Magnet, man kann nicht verlieren) ·
  🌼 Mittel · 🔥 Schwer (Zeitlimit, Windböen, freche Wespen, kleinere Ringe)
- **Werkstatt (v2.2):** alle 6 Grundfiguren ab Start, freie Farbwahl je Figur (24er-Palette + 🎲 Zufall),
  Größe, Flügelform, Fühler, Augenstil, Flügelmuster, Hüte – jede Figur merkt sich ihr eigenes Outfit
- **Verrückte Freischaltungen:** 22 Stufen von 2 bis 190 ⭐ (v2.7; bis v2.6: 95 ⭐ – schon Freigeschaltetes bleibt frei) (Spuren, Hüte, Extras, Flügel-Skins, Figuren,
  Riesen-/Winzling-Modus, Quietsch-Hupe) mit Konfetti-Karte „NEU freigeschaltet!“ und „Gleich anziehen“
- **Belohnungen:** Sammelalbum mit Natur-Fakten, Abzeichen und eine tägliche Aufgabe –
  ohne Käufe, ohne Werbung, ohne Wartezeiten
- **Mehrere Spielerprofile** mit eigenem Namen, Fortschritt bleibt auf dem Gerät gespeichert
- **Lebendige Wiese (v2.3):** Singvögel fliegen von Baum zu Baum, Bienen besuchen Blüten, ein Schmetterlings-Schwarm
  tanzt über den Blumen, Marienkäfer krabbeln auf Büschen, ein Häschen hoppelt davon, im Teich springt ein Fisch;
  Glockenblumen, Mohn, Heide, Blütenteppiche, Wolkenschatten, Regenbogen, Sternschnuppen am Abend
- **Nektar naschen (v2.5):** Die Figur sitzt sichtbar auf der Blüte – Honig-Sonnenblumen schauen dafür in den Himmel,
  Seerosenblätter und Mondblumen tragen jede Figur, Größe, jeden Hut und Schmuck, ohne dass etwas durchschneidet;
  **v2.5.1:** Landen ist leichter – ▼ kurz tippen reicht im großen Leuchtkreis, die Blume „fängt“ die Figur und holt sie
  herein (▲ bricht ab); `?landen=<Faktor>` in der URL stellt den Fangbereich ein (1 = wie v2.5.0)
- **Zielanzeige (v2.6):** Ein leuchtender Stern schwebt über dem nächsten Ziel, solange es im Bild ist. Ist es
  außerhalb oder hinter dir, zeigt ein gelber Randpfeil neben ◀ bzw. ▶, wohin du drehen sollst. Liegt das Ziel deutlich
  höher oder tiefer, kommt ein kleines ▲/▼ dazu (= steigen/sinken). Auf Leicht und Mittel; `?ziel=pfeil` zeigt zum
  Vergleich den alten 3D-Pfeil aus v2.5
- **Blumenwiese & Lichtzauber (v2.8):** Rund um die Figur blüht ein bunter Blütenteppich, der sich im Wind wiegt
  (nachts glimmen die Blüten), Löwenzahn-Schirmchen und Sonnenstaub schweben in der Luft, Lichtstrahlen fallen im
  Gegenlicht durch den Dunst (am schönsten zur goldenen Stunde), Graswellen laufen über die Wiese, der Teich spiegelt den
  Himmel und glitzert, Glühwürmchen blinken mit Lichthof, nachts gibt es Milchstraße und einen Mond mit Mondmeeren,
  Flügel schimmern perlmuttartig, beim Landen und Nektar-Naschen funkelt es. **`?deko=0`** in der URL zeigt das
  Aussehen bis v2.7 (A/B-Vergleich), siehe `DEKO_BERICHT.md`
- **Schärfer, ruhiger, flüssiger (v2.9):** glattere Kanten am Handy, dichteres Gras direkt vor dir, Figuren nehmen
  die Farbe des Himmels an (abends violett, im Kirschhain golden), Schatten fallen zur richtigen Seite – auch unter den
  Bäumen –, nur noch Sonne, Glühwürmchen und Funken leuchten, und der Flug fühlt sich auf jedem Handy gleich an (auch mit
  120-Hz-Bildschirm). Die Grafik regelt sich selbst und holt Qualität zurück, wenn wieder Luft ist
- **Echter Kunstflug (v3.0):** 13 Figuren aus der Flugshow, auf den Schmetterling übertragen – Immelmann, Split-S,
  Hammerhead, Kubanische Acht, Fassrolle, Gerissene Rolle, Männchen (Tailslide), Trudeln, Kobra, Messerflug, Avalanche,
  Humpty Bump, Lomcovák. Jede zeigt beim Start ihren echten Namen mit Untertitel („Immelmann – halber Looping, dann
  umdrehen!“), zeichnet eine bunte Rauchspur an den Himmel und wird von der Seite gezeigt wie von der Zuschauerwiese.
  Figuren, die im echten Kunstflug umdrehen, haben einen Rückweg, der selbst eine Figur ist (Immelmann ↔ Split-S,
  Hammerhead + halber Looping). Die **Kunstflug-Fibel** (im 📖 Album) erklärt jede Figur in einem Satz und fliegt sie vor
- **Flugshow als Fan-Clip (v3.0):** Seltene Sieger-Einlage „Flugshow“ (Immelmann → Fassrolle → Split-S), inszeniert wie
  ein Fan-Edit auf TikTok: eigener Beat, harte Schnitte zwischen fünf Kameras genau auf den Schlägen, Zeitlupe am
  Höhepunkt jeder Figur und dann „zack“ schnell, Zoom-Stöße, Wisch-Schwenks, kurze Blitze nur auf den Drops, großer
  Figurname, am Ende Sterne und Zeit. Antippen = überspringen, „🎬 Clip nochmal“ auf dem Ergebnis-Bildschirm,
  Einstellungen: 🎬 Flugshow-Clip an/aus, ⚡ Blitze reduzieren; `?edit=0` = bisherige Sieger-Kamera
- **Flugschule (v3.1):** Fluggefühl inspiriert von klassischen 3D-Flugspielen der 90er – alles nur Zugabe, nichts wird
  schwerer: **Sturzflug macht schneller** (bis +45 %, Steigen kostet ein wenig, nie unter 75 %), wer länger in eine Richtung
  dreht, fliegt eine **engere Kurve** mit kräftigerer Schräglage, **kurz oben tippen = Flatter-Hüpfer** (bis 3 gestapelt,
  Halten steigt wie bisher), **jeder Ring gibt Rückenwind**, **5 Ringe am Stück = großer Rückenwind** mit Blütenwirbel und
  einem Ton, der mit jedem Ring steigt, Tropfen und Glühwürmchen **fliegen zur Figur** und werden erst dann gezählt,
  **Aufwind-Säulen** aus Löwenzahn-Schirmchen tragen dich im Kreis nach oben (einfach loslassen), **Lob beim Landen**
  („Federleicht!“, „Sanft gelandet!“, Zähler im Album), ein **Blütenblatt-Schweif** wächst mit jedem Treffer und glänzt
  während der Kombo, auf Mittel/Schwer **Ausweich-Rolle** per Doppeltipp (Wespen prallen ab). Jede Neuerung hat einen
  URL-Regler (siehe unten), `=0` = Verhalten wie v3.0; Bericht: `V31_VORLAGEN_BERICHT.md`
- **Tierbabys (v2.4):** Bärenbaby, Capybara, Häschen und Entchen mit Schnauze, Pfoten mit Ballen, Bauchfell und
  Schwänzchen; sie laufen mit echten Beinbewegungen, blinzeln, zucken mit den Ohren, schauen dich an, wenn du nah
  bist, und freuen sich über Besuch mit Hüpfer, ^ ^-Augen und Herzchen

## Steuerung

| Gerät | Bedienung |
|---|---|
| 📱 Tippen & Halten (Standard) | links/rechts halten = drehen · Mitte oben = steigen · Mitte unten = sinken/landen · Finger liegen lassen und hoch/runter schieben = steigen/sinken (auch beim Drehen, ohne loszulassen) |
| 🪽 Flatter-Hüpfer (v3.1) | Mitte oben **kurz tippen** (kürzer als 0,2 s) = ein Flügelschlag nach oben, bis zu 3 schnell hintereinander stapeln sich; Halten steigt wie gewohnt. Joystick: Stick kurz nach oben schnippen oder rechts tippen · Tastatur: ↑ kurz antippen |
| 🌀 Ausweich-Rolle (v3.1, Mittel/Schwer) | links oder rechts **zweimal schnell tippen** = Rolle 1,2 m zur Seite, Wespen prallen ab (Tastatur: ← ← bzw. → →). Normales Halten zum Drehen löst sie nie aus |
| 🕹️ Joystick (Einstellungen) | Daumen-Stick links |
| 🌀 🤸 Kunststücke | automatisch: jedes geschaffte Teilziel = Freuden-Schraube; ganze Aufgabe = 🏆 **Sieger-Einlage (v2.4)**: jedes Mal eine andere von 26 (Sieger-Looping, Doppel-Looping, Rakete, Bumerang, seit v3.0 auch alle Kunstflug-Figuren und selten die Flugshow als Clip), groß inszeniert mit Zeitlupe am Höhepunkt, Regenbogen-/Rauchschweif, Feuerwerk und Konfetti |
| 🎪 Stunt-Knopf (v2.3) | unten rechts tippen (Computer: Taste C) = eine von 24 zufälligen Flugeinlagen mit Effekten (Doppel-Looping, Feuerwerk-Rakete, Bumerang, seit v3.0 13 echte Kunstflug-Figuren …); nur Spaß, zählt nicht als Aufgabe, kurze Pause (Ring) bis zum nächsten Mal. In Kunststück-Missionen kommen nur die kürzeren Einlagen (Zeitziel bleibt fair) |
| ⌨️ Tastatur | Pfeile/WASD · P/Esc = Pause |

## Technik

- Statisch, **kein Build nötig**: ES-Module + [three.js](https://threejs.org) r186 lokal in `lib/` (v2.9, gleiche Version wie Stuntbahn)
- **100 % prozedural:** Modelle, Texturen, Musik und Klänge entstehen im Code – keine fremden Assets (seit 4.0 lädt das
  gemalte Tal zusätzlich vier Bodenbilder von ambientCG, CC0)
  (v2.4 geprüft: kein CC0-Tierpaket passt im Stil zu ≥ 3 der 4 Tierbabys, siehe `V24_BERICHT.md`)
- Eigene Toon-Shader mit Rim-Light, Weltkrümmung, Wind-Gras (instanziert, folgt dem Spieler),
  Himmel mit Tageszeit, weiches Bloom + Tiefenunschärfe + Farbkorrektur als Post-Processing
- **Audio:** generative, adaptive Musik (Look-ahead-Scheduler, 5 Schichten), alle Klänge per
  `OfflineAudioContext` vorgerendert (inkl. Hall aus generierter Impulsantwort), Bus-Mix mit
  Hochpass, Kompressor und Limiter (≈ −16 LUFS), Ducking, Stereo-Panning, Haptik
- **Android-first:** große Touch-Ziele, Hoch- und Querformat, adaptive Grafikqualität,
  PWA mit Service-Worker (offline, installierbar)
- **Deko v2.8** (`js/world/deko.js`, `js/engine/deko.js`): alles prozedural auf der GPU, je Schicht 1 Draw-Call, keine
  Texturen; Stückzahl je Qualitätsstufe (Niedrig = aus und Shader wie v2.7), bei Auto-Drosselung halbiert;
  `prefers-reduced-motion` → kein Kamera-Ruckeln, halber Partikelregen, langsamere Schirmchen

- **Technik v2.9** (`TECHNIK_BERICHT.md`): schärfere Kanten auch auf Mittel (stufenlose Auflösung 60–100 % +
  kantenbewusstes Hochskalieren und Nachschärfen, `js/engine/kern/`), Grafik-Automatik aus dem gemeinsamen Grafik-Kern
  (misst die echte Arbeit je Bild, regelt auch wieder hoch, merkt sich das Gerät), Gras in 3 Ringen mit Kachel-Culling
  (nah dichter, fern Grasrauschen), weiches Himmelslicht je Welt, gerichtete Kontaktschatten und gebackene Baumschatten,
  Bloom nur noch auf Leuchtendem (Sonne, Glühwürmchen, Funken), fester Simulationstakt 60 Hz mit Interpolation (gleicher Flug
  auf 60/90/120-Hz-Schirmen). Jede Neuerung hat einen URL-Regler zum Vergleich: `?skala=0`, `?ringe=0`, `?cull=0`,
  `?himmel=0`, `?kontakt=0`, `?bloommaske=0`, `?takt=0`, `?startprobe=0`
- **Gemaltes Tal (v4.0, Standard):** Welt und Zeichner aus Painted Valley (`tal/ref/painted-valley/` unverändert,
  Anpassungen in `tal/src/pv/`); drei Spiel-Module werden per Import-Map auf Tal-Varianten umgeleitet (`tal/src/spiel/`),
  ein kleines Skript im Kopf von `index.html` wählt die Welt, bevor ein Modul lädt. Rangfolge: Adresse vor Rückfall-Merker
  vor gemerkter Wahl vor Standard Tal.
  **Schalter:** `?welt=alt` = alte Wiese (das Spiel bis 3.3.0; alle Regler dieser Liste gelten dort) · `?welt=tal` = Tal
  erzwingen · ⚙️ → 🌍 Welt (gemerkt, `localStorage wiese_welt`) · **Bild:** ⚙️ → 🖼️ Bild „Schön & flüssig“ (Stufe `handy`,
  Standard bei Fingerbedienung) / „Voll“ (`mittel`), in der Adresse `?q=handy|mittel|niedrig|hoch` und einzelne Hebel
  (`dpr=`, `samples=`, `paint=` …) · **Automatik:** senkt auf schwachen Geräten im Flug die Pixeldichte 1,5 → 1,25 → 1,0 und
  merkt sich das je Gerät (`?auto=0` = aus).
  **Rückfall ohne Zutun:** Ohne WebGL2 mit Half-Float-Zielen startet sofort die alte Wiese (dann ohne Tal-Knopf). Scheitert
  der Bau des Tals (Ausnahme, Shader-Fehler, verlorener WebGL-Kontext, 4 min ohne Fortschritt) oder bricht der Start
  zweimal binnen 15 min ab (Absturz, z. B. Speichermangel), startet die alte Wiese – gemerkt je Build-Kennung, höchstens ein
  automatisches Neuladen; eine neue Build-Kennung versucht das Tal wieder, der Titel-Knopf „Gemaltes Tal nochmal versuchen“
  sofort. Einzelheiten und Merker: Notiz `W6_umstieg.md` im Arbeitszweig `talspiel` (Arbeitsnotizen liegen nicht auf `main`)
- **Look v3.2** (`LOOK_BERICHT.md`): Luftperspektive, Cumulus-Himmel, Film-Grading, Wake-Spur nach dem Vorbild
  crimson-loong; `?look=alt` = Aussehen bis 3.1, `?expo=1.2` Belichtung vor der ACES-Kurve

### Entwickeln

```bash
python3 -m http.server 8471          # dann http://localhost:8471/
python3 tools/update_sw.py           # nach Änderungen: Service-Worker-Version (Cache-Busting)
tests/run_all.sh                     # Node-Tests + Headless-Tests (Python-Playwright, Pixel-7-Emulation)
BROWSER=open tests/run_all.sh        # dasselbe mit Browser per `open` (macOS-Queue: sonst gedrosselt auf ~8–15 Bilder/s)
bash tests/node/run.sh               # Node-Tests ohne Browser (~1 s): Autopilot, Gras-Ringe, Licht, Schatten, Takt, r186
python3 tests/perf_gate.py --ab vorher=../alt:: --ab nachher=   # Mess-Gate Mittelklasse-Android (Grafik-Kern, v2.9)
python3 tests/technik_abnahme.py --out <ordner> --var a=.::?nosw --var b=.::?nosw&ringe=0 --szenen wiese,teich  # Bild-A/B
python3 tests/test_autopilot.py / test_culling.py / test_takt.py   # v2.9-Abnahmen im Browser
python3 tests/flieger.py --diffs leicht,mittel,schwer --rennen   # Test-Flieger im Zeitraffer (alle Level)
python3 tests/v27_par.py             # par neuer Missionen aus den Flugzeiten
python3 tests/deko_shots.py <label> [query] [port]   # Deko-Rundgang hoch + quer (v2.8)
python3 tests/deko_perf.py <label> [query] [port]    # Bildzeiten mit CPU-Drosselung 4× (v2.8)
python3 tools/load_size.py           # Ladegröße (gzip) aller Spieldateien
python3 tal/tools/spiel_rauch.py titel profil welten werkstatt ohne   # Rauchtest im Tal ohne Schalter + alte Wiese (welt=alt)
python3 tal/tools/w6_pruef.py rueckfall frisch umstieg layout         # Rückfälle, offline, Umstieg von 3.3.0, Startbild
```

Die Browser-Tests unter `tests/` prüfen die alte Wiese: `tests/testwelt.py` hängt jeder Spiel-Adresse ohne Welt-Schalter
`welt=alt` an (`TESTWELT=tal` = Adressen unverändert). `tools/update_sw.py` nimmt seit 4.0 auch alle Dateien des Tals in
die Vorab-Liste des Service-Workers (Import-Graph ab `js/main.js` mit den Tal-Umleitungen) und schreibt die Build-Kennung
zusätzlich in `index.html` (`<meta name="wiese-build">`, für die Rückfall-Merker).

**Flugschule-Regler (v3.1, alle Werte in `js/game/flugschule.js`, Gruppe `FLUG`):** `?schwung=0` (Tempo fest wie v3.0) ·
`?kurve=0` (Kurve wie v3.0) · `?flatter=0` · `?ringschub=0` (Zahl = Zuschlag, Standard 0.2) · `?kette=0` (Zahl = Ringe je Kette,
Standard 5) · `?saugen=0` · `?aufwind=0` · `?landewertung=0` · `?schweif=0` · `?rolle=0` · `?expo=1.6` (feinere Eingabekurve
für Joystick/Schieben, Standard 1 = linear). Alle auf 0 = genau die v3.0-Flugbahn (Node-Test).
Tests: `tests/node/test_flugschule.mjs` (reine Funktionen + Flugmodell, Regler 0 = v3.0-Bahn ±1 cm), `tests/test_v31_flatter.py`,
`test_v31_ringe.py`, `test_v31_landen.py`, `test_v31_rolle.py`, Bildfolgen `tests/v31_shots.py`, Test-Flieger mit festem Zufall
`python3 tests/flieger.py --diffs leicht,mittel,schwer --rennen --seeds 5` + `tests/flieger_vergleich.py vorher.json nachher.json`.

Debug-Hilfe im Browser: `window.__game` (Zustand, Level starten, Autopilot, Einfrieren, Audio-Messung).
Stunt-Einlagen: `__game.stunts()` listet alle, `__game.stunt(n | 'id')` startet eine direkt; `?stunt=rakete` in der URL
legt den Knopf auf eine feste Einlage (A/B-Vergleich), z. B. `?stunt=immelmann`, `?stunt=hammerhead`, `?stunt=kubanisch`.
Sieger-Einlagen: `__game.finales()` listet alle 26, `__game.finale(n | 'id')` legt die nächste fest (`null` = Zufall);
`?finale=bumerang` in der URL erzwingt sie für jeden Sieg, `?finale=flugshow` den Fan-Cam-Clip (`&edit=0` ohne Clip).
Kunstflug-Bahnen: `js/game/kunstflug.js` (Bahn-Baukasten wie im Kunstflug-Katalog), Clip: `js/game/fancam.js`,
Bericht: `V30_BERICHT.md`. Tests: `tests/node/test_kunstflug.mjs` (Bahn), `tests/test_v30_fancam.py` (Clip, Beat-Schnitte),
`tests/v30_shots.py` (Bildfolgen je Figur).

## Changelog

- **4.0.0 (05.12.2026) – Das gemalte Tal wird die Wiese:** Das ganze Spiel – Titel, Profile, Weltkarte, alle 5 Welten mit
  je 8 Missionen, Werkstatt, Album, Ton, Kunststücke, Tiere – läuft jetzt in der Welt von „Painted Valley“: gemalter Boden,
  Himmel, Gras, Bäume, Dorf, Berge und Bergsee, die fünf Welten als fünf Orte und Tageszeiten in einem Tal (Morgen, Mittag
  im Sonnenblumenfeld, Nachmittag am Bergsee mit Seerosen, Abend im Kirschhain, Glühwürmchen-Nacht). Figuren mit Schatten
  und Licht aus dem Tal, Zielanzeige im weichen Malstil. Am Handy startet die flüssige Bildstufe (⚙️ → 🖼️ Bild), schwache
  Geräte senken die Auflösung selbst; der zweite Start ist dank Zwischenspeicher etwa doppelt so schnell. Die alte Wiese
  bleibt (⚙️ → 🌍 Welt, `?welt=alt`); Geräte ohne passendes WebGL2 oder mit gescheitertem/abgestürztem Tal starten von selbst
  die alte Wiese. Offline wie bisher (der Service-Worker hält jetzt auch die Dateien des Tals). Der Titel-Knopf zur
  Flug-Probe entfällt, `tal/index.html` bleibt als eigene Seite. Etappen, Messwerte und Fotos stehen in den
  Notizen W2 bis W6 im Arbeitszweig `talspiel`
- **3.3.0 (03.12.2026) – Flug durchs gemalte Tal (Probe):** Neuer Knopf am Startbild. Er öffnet `tal/`: Die Spielfigur
  fliegt mit der gewohnten Steuerung durch die Welt von „Painted Valley“ (gemalte Wiese, Dorf, Berge, Wolken), dazu Bärenbaby,
  Capybara und fünf Insekten aus „Insect World“. Nur fliegen – Missionen, Werkstatt und Ton gibt es dort noch nicht. Oben
  links geht es zurück ins Spiel, oben rechts schaltet „Bild: voll / sparsam“ die Grafikstufe um. Das Spiel selbst ist
  unverändert. Messwerte, Fotos und der Plan für den vollen Umbau: `TAL_BERICHT.md`
- **3.2.0 (20.11.2026) – Look nach „Crimson Loong“:** Luftperspektive mit zwei Medien (Wiesendunst + blaue Luft),
  Cumulus-Himmel im Himmels-Shader, Film-Grading (ACES, Split-Tone, S-Kurve, Vignette), Wake-Spur (Halme und Blüten
  federn hinter dem Falter nach), wärmeres Wiesengrün mit Halmfuß-Schatten und ziehenden Schattenfeldern, Abendband am
  Horizont, weicher Aufwind-Schlauch. Alles aus Code, keine neuen Dateien. Alter Look: `?look=alt`. Details: `LOOK_BERICHT.md`
- **3.1.0 (17.10.2026) – Flugschule:** Schwung im Sturzflug, Eng-Kurve, Flatter-Hüpfer per Tipp, Rückenwind je Ring und
  Ringkette, Einsaugen der Tropfen, Aufwind-Säulen, Lob beim Landen mit Album-Zähler, Blütenblatt-Schweif, Ausweich-Rolle.
  In Etappen ausgeliefert (3.1.0-e1 … -e6), jede mit eigenem URL-Regler. Details und Messwerte: `V31_VORLAGEN_BERICHT.md`
- **3.0.0 (09.10.2026):** echter Kunstflug (13 Figuren), Flugshow als Fan-Clip, Kunstflug-Fibel (`V30_BERICHT.md`)
- **2.9.0:** Technik – schärfer, ruhiger, fester Takt (`TECHNIK_BERICHT.md`) · **2.8:** Blumenwiese & Lichtzauber
  (`DEKO_BERICHT.md`) · **2.7:** 5 × 8 Missionen · ältere Stände: `V2*_BERICHT.md`

*Gebaut mit viel Liebe für die Familie. 🌸*

## Lizenz

MIT – siehe [LICENSE](LICENSE). three.js: MIT (`lib/THREE_LICENSE.txt`).

Herkunft des gemalten Tals (seit 4.0 die Welt des Spiels, in 3.3 die Flug-Probe `tal/`): Welt und Zeichner stammen aus
[Painted Valley](https://patch.gg/blendi/painted-valley) von Patch (Quelltext `https://git.patch.gg/blendi/painted-valley.git`,
Commit `e523a37`, Release 1.1.1; Code MIT, Kunst CC0 1.0; unverändert unter `tal/ref/painted-valley/` mit `LICENSE`,
`LICENCE-NOTES.md` und `public/LICENSES/CC0-1.0.txt`, angepasste Kopien unter `tal/src/pv/`, das Spiel im Tal unter
`tal/src/spiel/`). Die Bodenbilder Ground048 und Ground103 (`tal/assets/textures/`) sind von [ambientCG](https://ambientcg.com)
(CC0 1.0). Die Insekten der Flug-Probe `tal/index.html` stammen aus [Insect World](https://github.com/xr843/insect-world)
von xr843 (MIT, `tal/src/insektenwelt/LICENSE`), nach reinem three.js übertragen. Einzelheiten: `tal/ref/HERKUNFT.md`.

Herkunft v3.2-Look: Shader-Bausteine angepasst übernommen aus [crimson-loong](https://github.com/ChetasLua/crimson-loong)
von ChetasLua (05_glsl Luftperspektive `clFog`, 80_post Grading mit ACES-Fit/Split-Tone/S-Kurve, 66_wake Idee der
nachfedernden Pflanzen, 20_sky Cumulus-Licht über Dichte-Differenz zur Sonne – vereinfacht ohne 3D-Rauschen) –
mit ausdrücklicher Erlaubnis des Projektinhabers, privates Projekt.
