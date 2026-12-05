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
- **Der rog bleibt aus** (Peter ist bis 08.12. nicht zuhause). Nichts davon abhängig machen.
- Tempo am Handy kann weder der Server noch der Mac belegen; das beurteilt Peter am Probelink.
