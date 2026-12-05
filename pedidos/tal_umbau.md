# Auftrag: Die Schmetterlingswiese zieht ganz ins gemalte Tal

Stand 05.12.2026. Auftraggeber: Peter (über Fable). Arbeitszweig: `talspiel` (abgezweigt von `main` = 3.3.0, Commit 32c6ef6).

## Peters Worte

- 03.12.: „Painted valley ist sehr schön. Die insekten kannst du ja von den anderen repo nehmen. Einfach passendes zusammensammeln“
- 03.12., nach dem Probeflug am Handy (`tal/`): „Absolut fantastisch.“ – „Beide perfekt - stell sie auf main“
- 05.12., auf die Frage, ob das ganze Spiel auf die neue Grafik umgebaut werden soll: „Ja bau die Wiese“

## Ziel

Das ganze Spiel läuft in der Welt von Painted Valley: Titel, Profile, Weltkarte, alle 5 Welten mit je 8 Missionen, Werkstatt,
Album, Ergebnis-Karten, Ton, Kunststücke, Tiere. Heute fliegt in `tal/` nur die Figur durchs Tal, ohne Spiel.

**Was bleibt (nicht anfassen, außer wo dieser Auftrag es ausdrücklich nennt):** Spiellogik (`js/game/*`), Figuren und
Werkstatt (`js/actors/*`), Steuerung (`js/input.js`), Kamera, Menüs (`js/ui/*`), Ton (`js/audio/*`), Spielstände und
Missions-IDs. Die Kinder spielen damit; jede Mission muss lösbar bleiben.

**Was neu wird:** Boden, Himmel, Gras, Bäume, Dorf, Berge, Wasser und der Bild-Abschluss (Malfinish) kommen aus
`tal/ref/painted-valley/` (MIT / CC0, unverändert) und den angepassten Kopien unter `tal/src/pv/`.

**Was dabei entfällt:** die heutige Landschaft der Wiese (Hügel, Bäume, Gras-Ringe, Himmel, Dunst, Farblook) samt den Teilen
aus Crimson Loong (keine Lizenz). Die fünf Welten werden fünf Orte und Tageszeiten in einem Tal (Tabelle in
`TAL_BERICHT.md` 5.1).

## Bauform (verbindlich)

Die Spiel-Module bleiben, drei werden per Import-Map auf Tal-Varianten umgeleitet. Der Schalter in der Adresse heißt
`?welt=tal`; ohne ihn bleibt das Spiel, wie es live ist. So ist der Umbau jederzeit rückholbar und vergleichbar.

| Spiel-Modul | Tal-Variante | Aufgabe |
|---|---|---|
| `js/world/terrain.js` | `tal/src/spiel/terrain_tal.js` (vorhanden) | Boden des Tals in Spielkoordinaten, Ort je Welt |
| `js/world/world.js` | `tal/src/spiel/world_tal.js` (neu) | Klasse `World` mit derselben Schnittstelle: baut das Tal einmal, setzt je Welt Ort und Stunde, baut die Spiel-Objekte der Welt (Blumen, Mitbewohner, Partikel, Spuren, Aufwind) |
| `js/engine/renderer.js` | `tal/src/spiel/renderer_tal.js` (neu) | Klasse `Renderer` mit derselben Schnittstelle: zeichnet Tal und Spiel über den Bild-Abschluss von Painted Valley |

- `index.html` hat heute eine feste Import-Map. Ein kleines Skript davor erzeugt die eine Import-Map des Dokuments je nach
  Schalter (mehrere Import-Maps kann nicht jeder Handy-Browser).
- Das Spiel rechnet weiter in Spielkoordinaten (Ursprung = Mitte der Spielwiese, Boden dort 0 m). Die Spiel-Szene hängt am
  Ort der Welt im Tal, die Kamera wird beim Zeichnen um den Ort verschoben (so macht es `tal/src/tal.js`).
- Das Tal wird einmal beim Start gebaut (dauert, läuft neben dem Vorrendern des Tons hinter dem Ladebalken des Titels). Ein
  Weltwechsel setzt nur Ort, Stunde und Spiel-Objekte neu.
- Eingriffe in Dateien unter `js/` nur, wo es ohne nicht geht, so klein wie möglich und ohne Wirkung ohne den Schalter. Jeder
  Eingriff steht mit Begründung in der Notiz.
- Vorlage und Fundgrube: `tal/src/tal.js` (läuft, von Peter am Handy abgenommen), `TAL_BERICHT.md` Abschnitt 5.2 (welche
  Datei ersetzt wird, welche bleibt) und Abschnitt 3 (Figuren im neuen Licht, Alpha-Kanal).

## Etappen

Jede Etappe endet mit einem Commit auf `talspiel` (und Push nach `origin/talspiel`).

- **W2 Grundlage – das Spiel läuft im Tal.** `?welt=tal`: Titel, Profil, Weltkarte, jede Welt startet, Missionen sind
  lösbar, Ergebnis-Karte, Werkstatt, Ton. Orte je Welt nach `TAL_BERICHT.md` 5.1; Stunden vorläufig aus dem Bereich des
  Spenders (Morgen 12:30, Sonnenblumenfeld 13:30, Seerosenteich 15:30, Kirschblütenhain 19:00, Glühwürmchen-Abend 20:20).
- **W3 Figuren im neuen Licht.** Kontaktschatten, Licht und Randlicht aus dem Tal, Kontur, Tiere nicht im Boden, Blumen
  zum Landen gut sichtbar, Leuchten der Werkstatt-Teile.
- **W4 Die fünf Welten.** Morgen und Nacht (der Spender hat beides nicht), Glühwürmchen, Sonnenblumen, Seerosen,
  Kirschblüten.
- **W5 Tempo und Start.** Stufen fürs Handy, Automatik über die interne Auflösung, gebackener Himmel, Startzeit.
- **W6 Abnahme und Umstieg.** Tal wird der Standard, alte Welt bleibt per Schalter; Offline-Liste, README, Lizenzhinweise,
  Version 4.0.0. Erst nach Peters Blick am Handy.

## Regeln für alle Helfer

- **Nicht auf `main`, kein Pages, keine Versionsnummer, kein `sw.js`, kein README/CHANGELOG.** Das macht der Auftraggeber.
- **Server schonen** (4 Kerne, wenig Speicher, Produktivrechner): Node und Python mit `nice -n 19`; immer nur ein Browser
  am ganzen Rechner: `flock /home/hermes/.hermes/profiles/fable/rogwait/browser.lock nice -n 19 …`; die volle
  Python-Browser-Suite gar nicht, einzelne Dateien nur bei Bedarf; die Node-Suite (`bash tests/node/run.sh`) einmal am Ende.
- **Der rog (Laptop mit Grafikkarte) ist gesperrt.** Kein Kontakt, kein Warten darauf. Bilder kommen vom Testbrowser ohne
  Grafikkarte (SwiftShader, klein, Stufe `handy`) und zeigen nur grobe Fehler; Aussehen beurteilt später ein Lauf mit
  Grafikkarte oder Peter am Handy.
- **Testbrowser:** `/home/hermes/standby/skript-venv/bin/python` (Playwright). Klicks und Abfragen per `page.evaluate`,
  Zustand im 3-s-Takt abfragen statt auf Lade-Ereignisse warten, Zwischenstände mit Uhrzeit in eine Logdatei (nie durch
  `tail`), Fotos aus dem Canvas (`toDataURL`, `?bild` hält den Zeichenpuffer), nie `requestAnimationFrame` bremsen.
- **Schrittgrenze 250 Werkzeugaufrufe:** Notiz von Anfang an mitschreiben, nach jedem lauffähigen Schritt committen und
  pushen, ab etwa 190 Aufrufen nichts Neues beginnen, dann der Bericht.
- **Belegt und nicht belegt trennen.** Kein „behoben“ ohne Lauf oder Foto.

## Nachtrag 05.12.2026: Wo gerechnet und fotografiert wird (ersetzt die zwei Regeln „Server schonen“ und „rog“ oben)

Peter am 05.12.: „Nur abkacken sollte der Server nicht dabei“ und „Lieber den Mac riskieren als den Server“. Es gibt keinen
Zeitdruck.

- **Test-Browser am Server** nur über `/home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh <sekunden> <befehl …>`
  (eine Sperre für den ganzen Rechner, Speicher-Käfig, niedrigste Priorität; kein zusätzliches `flock`). Rückgabe 75 =
  nicht gestartet, später erneut; 137 = Käfig überschritten, kleiner fahren. Diese Läufe prüfen den ABLAUF (Mission
  lösbar, keine Fehler), nicht das Aussehen.
- **Aussehen wird mit Fotos von der Grafikkarte des Mac mini beurteilt.** Ablauf:
  1. Stand committen und pushen, dann `/home/hermes/.hermes/profiles/fable/werkbank/probe_wiese.sh` (stellt den Zweig als
     öffentliche Probe nach `https://drpeterkalmar.github.io/spiele-probe/wiese-talspiel/` und wartet, bis er live ist).
  2. Auftrag als JSON schreiben (Vorlage `/home/hermes/.hermes/profiles/fable/werkbank/auftraege/spiel.json`: Adresse,
     Bereit-Bedingung, bis zu 6 Schritte mit JavaScript davor und Bedingung, je Schritt ein Bild) und
     `python3 /home/hermes/.hermes/profiles/fable/werkbank/mac_foto.py <auftrag.json> --aus <ordner>` aufrufen.
  3. Das Werkzeug macht genau EINEN Lauf (höchstens 90 s am Mac) und gibt die Bildpfade aus.
  Regeln dazu (mit Opus vereinbart, das Werkzeug erzwingt die Pausen): kein Aufruf in einer Schleife, kein automatischer
  zweiter Versuch; zwischen zwei Läufen mindestens 5 Minuten, nach „belegt“ oder einem Abbruch mindestens 10 Minuten;
  der Mac meldet „belegt“, wenn dort gerade gebaut oder getestet wird – dann an anderem weiterarbeiten.
  Gemessen am 05.12.: Spiel im Tal, Stufe handy, 844×390: bereit nach 36 s, 4 Bilder in 52 s, Speicherlage des Mac blieb
  normal.
- **Der rog bleibt aus**. Nichts davon abhängig machen.
- Tempo am Handy kann weder der Server noch der Mac belegen; das beurteilt Peter am Probelink.

## Nachtrag 2 vom 05.12.2026 (nachmittags): Peters Urteil am Handy, Stilrichtung, Reihenfolge W4

Peter hat die Probe (Stand W2) am Handy gespielt:

- „Sieht absolut genial aus.“ Das Tagbild der Wiese ist also der Maßstab; daran nichts verschlechtern.
- Volle Stufe (`mittel`): spielbar, aber nur geschätzt 15 Bilder je Sekunde. Stufe `handy`: „super flüssig“, pixelt aber.
  `handy` mit anderthalbfacher Auflösung: „läuft perfekt und ist richtig schön“. Seit W3 hat `handy` deshalb `dpr 1,5` und
  ist bei Fingerbedienung der Standard. **Jede neue Zutat muss in dieser Stufe flüssig bleiben.**
- „Die Richtungspfeile und der Richtungsstern (nicht der Bonus-Stern, der ist schön) passen nicht zum cosy Ambiente.“ In W3
  umgestaltet (`tal/src/spiel/zielanzeige_tal.css`). **Stilrichtung in Peters Wort: cosy.** Weich, warm, gemalt; keine
  dicken dunklen Konturen, keine Knallfarben, nichts, das wie ein Aufkleber auf dem Bild sitzt.

Reihenfolge in W4 (nach Mangel sortiert, Urteil der Grafikkarten-Fotos): 1. Glühwürmchen-Abend (wirkt taghell),
2. Seerosenteich (vom Startplatz kaum Wasser, keine Seerosen erkennbar), 3. Sonnenblumenfeld, 4. Kirschblütenhain
(Comic-Bäume der alten Wiese zwischen gemalten Bäumen), 5. Morgen der ersten Welt.

Merkposten für W5:
- Im Spiel fehlt ein Umschalter „Bild: voll / sparsam“ (gibt es nur in der Flug-Probe `tal/`).
- Die gemerkte Stufe (`localStorage tal_stufe`) teilt sich den Schlüssel mit der Flug-Probe `tal/` auf derselben
  Adresse: Wer dort einmal umgeschaltet hat, startet auch das Spiel in dieser Stufe, egal was der Standard ist.
- Warum die volle Stufe am Handy langsam ist, ist nicht gemessen. Die Bäume stehen in beiden Stufen; verdächtig sind
  Kantenglättung (`samples 4`) und die Malpässe (`paint 2`). Klären mit Probelinks, die je einen Hebel ändern.

Lehren aus den Fotoläufen in W3 (12 Läufe: 7 mit Bildern, 3 Abbrüche wegen Speicherdruck am Mac, 2 „belegt“):
- An jede Foto-Adresse `&tonlos` hängen (spart am Mac Speicher, das Bild bleibt gleich).
- Vorher und nachher in EINEM Lauf fotografieren (Schalter zur Laufzeit), höchstens 6 Bilder je Lauf.
- Die alte Welt (ohne `?welt=tal`) nur mit `quelle: "seite"` fotografieren; ihr Zeichenpuffer ist sonst schwarz.

## Nachtrag 3 vom 05.12.2026 (abends): Stand nach W3/W4, Reihenfolge W5, Regel fürs Pushen

- Peters Urteil zum Stand W3 am Handy: „Rest perfekt“ – Lichtpunkt über dem Ziel, Schatten, Lichthöfe, Schärfe passen.
  Abgelehnt hat er nur die seitlichen Zielpfeile („nicht cosy genug und riesig am handy“); sie sind seither ein kleiner
  Lichttropfen (`tal/src/spiel/zielanzeige_tal.css`, Urteil dazu steht aus). **Was er gelobt hat, bleibt, wie es ist.**
- W4 ist gebaut (Notiz `tal/notes/W4_fuenf_welten.md`): Nacht, Teich, Sonnenblumenfeld und Kirschhain erkennt der
  Bildprüfer ohne Vorgabe; der Morgen liest sich weiter als Mittag. Peters Blick auf die fünf Welten steht aus.
- Gemessen am Mac (Stufe handy, Pixeldichte 1,5): 161–208 Zeichenaufrufe und **6,6–7,1 Millionen Dreiecke je Bild**;
  bereit nach 19–26 s (Fotoläufe: 25–45 s bis zur Bereit-Meldung).
- Reihenfolge W5: 1. Startzeit (zweiter Start aus dem Zwischenspeicher, erster Start kürzer), 2. Dreiecke je Bild
  senken, ohne dass sich das Bild sichtbar ändert, 3. Automatik, die auf schwächeren Handys die Pixeldichte senkt,
  4. Umschalter „Bild“ im Spiel mit eigenem Speicher-Schlüssel, 5. Schatten der Figur in üblicher Flughöhe.
- **Pushen:** Vor jedem `git push` ein `git pull --rebase origin talspiel`. Fable schiebt kleine Korrekturen an
  `tal/src/spiel/zielanzeige_tal.css` und an den Notizen dazwischen; diese Datei gehört nicht den Helfern.

## Nachtrag 4 vom 05.12.2026 (21 Uhr): Verlauf bereinigt, Regel für Repo-Texte

- Der Verlauf des Zweigs `talspiel` wurde ab dem Commit „W2: erste Fotos mit Grafikkarte …“ neu geschrieben (eine private
  Angabe aus diesem Auftragstext entfernt). **Commit-Kennungen in den Notizen W3–W5 aus der Zeit davor stimmen deshalb
  nicht mehr**; maßgeblich sind die Commit-Titel.
- Dieses Repo ist öffentlich. In Auftrags- und Notiztexten steht nichts über Peters Aufenthalt, Abwesenheit, Familie,
  Termine oder Geräte außerhalb des Spiels – solche Angaben gehören nur ins Gedächtnis der Agenten.
