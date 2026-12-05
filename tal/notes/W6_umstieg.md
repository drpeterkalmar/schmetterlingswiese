# W6a – Das Tal wird das Hauptspiel (Freigabe-Kandidat 4.0.0)

Zweig `talspiel`, Auftrag W6a. Ohne Schalter startet das Spiel im gemalten Tal; `?welt=alt` ist die alte Wiese (das Spiel
bis 3.3.0, unverändert bis auf den Titel-Knopf). Belege: Logs `tal/notes/w6_*.log` (Kopien aus `tal/out/`, das nicht
eingecheckt wird), Fotos `tal/fotos/w6/`.

## Stand

| Punkt | Stand | Beleg |
|---|---|---|
| (1) Standard umstellen | fertig | Node-Test `tests/node/test_welt_wahl.mjs` (14 Fälle), Testbrowser `w6_pruef.py` |
| (2) Sicherheitsnetz | fertig | Node-Test (Merker, keine Neulade-Schleife), Testbrowser: jeder Rückfall vorgeführt |
| (3) Service-Worker/offline | siehe Abschnitt (3) | `w6_pruef.py frisch umstieg` |
| (4) Bedienung | fertig | Rechtecke in 740×360, 915×412, 390×800; Mac-Fotos siehe (4) |
| (5) Version/Texte | fertig | `js/main.js` 4.0.0, README (Changelog, Schalter, Rückfall, Herkunft) |
| (6) Tests | siehe Abschnitt (6) | Node 94/94, smoke.py, spiel_rauch.py |
| (7) Veröffentlichung | Bericht unten | `tal/tools/w6_veroeffentlichung.py` |

## (1) Rangfolge und Merker

Die Entscheidung fällt im kleinen Skript im `<head>` von `index.html` (zwischen `WELTWAHL-ANFANG` und `WELTWAHL-ENDE`,
ohne Abhängigkeiten, jede Speicher-Abfrage in try/catch), bevor die EINE Import-Map geschrieben wird:

1. **Adresse:** `?welt=alt` → alte Wiese (Import-Map wörtlich wie 3.3.0: nur `three`), `?welt=tal` → Tal.
2. **Rückfall-Merker** `localStorage wiese_welt_rueck = {"b": <Build-Kennung>, "g": <Grund>, "t": <ms>}` – gilt nur, wenn
   `b` die Kennung dieser Seite ist (`<meta name="wiese-build">`, schreibt `tools/update_sw.py`). Gründe: `bau` (Ausnahme
   im Bau), `shader`, `kontext` (WebGL-Kontext vor „bereit“ verloren), `haengt` (240 s sichtbare Zeit ohne neuen
   Bau-Abschnitt), `fehler` (Einträge in `__talKern.fehler` vor „bereit“), `laden` (Modul fehlt / Ausnahme vor dem Start
   des Spiels), `absturz` (2c).
3. **Gemerkte Wahl** `localStorage wiese_welt = "tal" | "alt"` (Einstellungen → 🌍 Welt, Titel-Knopf der alten Wiese).
4. **Standard:** Tal.

Danach immer: **Geräteprüfung (2a)** – ein Wegwerf-Canvas mit `getContext('webgl2')` und
`EXT_color_buffer_float || EXT_color_buffer_half_float` (danach `WEBGL_lose_context`). Fehlt eins → alte Wiese, Grund
`geraet`, auch bei `?welt=tal` (ohne das zeichnet der Bild-Abschluss nichts). Begründung aus dem Code: three r186 kann nur
WebGL2; der Spender rendert in Half-Float-Ziele (`tal/src/pv/frame.js` Szene RGBA16F mit Tiefentextur, `clouds.js`
Würfelkarte RGBA16F, `backdrop.js` R16F) – in WebGL2 nur mit einer der beiden Erweiterungen farb-renderbar. Die
Höhentextur ist R32F mit `NearestFilter` (kein `OES_texture_float_linear` nötig), `fenceSync`/`clientWaitSync` sind
WebGL2-Kern, Arbeits-Threads haben einen Rückfall auf den Haupt-Thread. Die alte Wiese hat für fehlende Half-Float-Ziele
ihre eigene Rückfall-Kette.

**Absturz-Schutz (2c)** `localStorage wiese_welt_start = {"b": <Kennung>, "t": [<Start-ms>, …]}`: Jeder Tal-Start ohne
`?welt=tal` trägt sich ein; „bereit“ löscht die Liste (`__welt.bereit()` aus `tal_w6.js`). `pagehide` (Neuladen,
Schließen, Wegnavigieren) und `visibilitychange → hidden` (App wechseln, Bildschirm aus, Tab-Übersicht) nehmen den
eigenen Eintrag wieder heraus, wieder sichtbar trägt ihn neu ein. Übrig bleibt ein Eintrag also nur, wenn die Seite
**sichtbar** endete, ohne ein Ereignis zu senden: Absturz des Renderers, vom System beendet. Findet ein Start
**zwei** solche Einträge dieser Kennung aus den letzten **15 Minuten**, startet die alte Wiese (Grund
`rueckfall:absturz`, Merker wie oben), ohne Neuladen.
Begründung: Ein Kind, das während des Ladens neu lädt oder schließt, erzeugt nie einen Eintrag (Ereignis) – auch
achtmal hintereinander nicht (Node-Test). Ein einzelner Absturz kann Zufall sein (Browser-Update, andere App braucht
Speicher); zwei hintereinander nicht. 15 Minuten decken einen langsamen ersten Start (Mac 16–20 s, Testbrowser ohne
Grafikkarte 2–3 min) samt erneutem Versuch mehrfach ab; ein Absturz von gestern zählt nicht mehr.

**Neue Build-Kennung (2d):** Merker und Absturz-Liste einer anderen Kennung zählen nicht → das Tal wird wieder einmal
versucht. „bereit“ räumt den Merker einer alten Kennung weg.

**Neuladen (2b):** einziger automatischer Wechsel ist `__welt.rueckfall(grund)` – höchstens einmal je Seite, nur aus dem
Tal, Ziel ist dieselbe Adresse mit `welt=alt&rueck=<grund>`. Weil die Adresse dann „alte Wiese“ sagt, entsteht auch ohne
Speicher (privater Modus, Speicher gesperrt) keine Schleife; aus der alten Wiese wird nie automatisch ins Tal geladen.
Node-Test: Tal scheitert immer, 5 App-Starts, mit und ohne Speicher → je Start höchstens ein Neuladen (mit Speicher nur
beim ersten). Das Neuladen nach einem Service-Worker-Wechsel (`main.js`, unverändert) lädt dieselbe Adresse.

**Rückweg (4):** `__welt.waehle(w)` merkt die Wahl (ohne Speicher über die Adresse), löscht bei `tal` Rückfall- und
Absturz-Merker (= neuer Versuch) und lädt die Adresse ohne `welt`/`rueck` neu.

**Test-Hebel (2e)**, nur für die Prüfung: `?talfehler=webgl` (Gerät „kann kein Tal“), `bau` (Ausnahme im Bau),
`shader` (kaputter Shader im Bau), `haengt` (Bau bleibt stehen, Wächter nach 20 s). „Modul fehlt“ und „Absturz“ führt das
Prüfwerkzeug ohne Hebel vor (Anfrage abbrechen, CDP `Page.crash`).

Diagnose in der Seite: `window.__welt` (`welt`, `grund`, `build`, `kannTal`, `nachRueckfall`, `rueck`),
`tal_w6.js` → `W6.log`.

## Eingriffe außerhalb von tal/ (mit Begründung)

| Datei | Änderung | Warum |
|---|---|---|
| `index.html` | Welt-Wahl vor der Import-Map (ersetzt das W2-Skript), `<meta name="wiese-build">`, Fehler-Wächter im zweiten Skript (`rueckfall('laden')`, solange `__app` fehlt) | (1), (2): die Wahl muss vor dem ersten Modul fallen; ein fehlendes Modul verhindert sonst den Start ganz (schwarzes Bild) |
| `js/ui/ui.js` | Titel-Knopf `talgo` nur noch in der alten Wiese und nur, wenn das Gerät das Tal kann („🏞️ Zurück ins gemalte Tal“, nach Rückfall „🏞️ Gemaltes Tal nochmal versuchen“), Aktion `__welt.waehle('tal')` statt `tal/index.html`; Fußzeile der Einstellungen „4.0“ statt „3.0“ | (4); die alte Wiese lädt kein Tal-Modul, ihr Titel kommt nur aus `ui.js` |
| `js/main.js` | `VERSION = '4.0.0'` | (5) |
| `js/build.js`, `sw.js` | neu erzeugt von `tools/update_sw.py` | (3) |
| `tools/update_sw.py` | Tal-Dateien in die Vorab-Liste (Import-Graph ab `js/main.js` mit den Umleitungen aus `var TAL` in `index.html`, Arbeits-Thread ohne Import-Map, `new URL(…, import.meta.url)`, dazu die 4 Bodenbilder); Build-Kennung auch in `index.html`, für den Hash ohne diesen Wert (idempotent, zweimal ausgeführt = gleiche Kennung) | (3), (2) |
| `tools/sw.template.js` | `/tal/`-Ausnahme: Navigationen unter `/tal/` ins Netz (nie die Spielseite), alle anderen Abrufe aus dem Cache; nicht vorab gecachte Dateien unter `/tal/` (Flug-Probe) aus dem Netz, ohne sie in den Versions-Cache zu legen | (3) |
| `tools/load_size.py` | zählt auch `.jpg` | (3): die Bodenbilder stehen jetzt in der Vorab-Liste |
| `tests/testwelt.py` (neu), `tests/util.py`, `tests/perf_gate.py` (je eine Zeile) | jede Spiel-Adresse ohne `welt=` bekommt `welt=alt` (`Page.goto` eingehängt); `TESTWELT=tal` schaltet ab | (6): alle Browser-Tests unter `tests/` importieren `util.py` oder `perf_gate.py`; kein Test einzeln umgeschrieben |
| `tests/node/test_welt_wahl.mjs` (neu) | Node-Test der Welt-Wahl | (1), (2e) |
| `README.md` | Neu in 4.0, Schalter, Rückfall, Changelog 4.0.0, Herkunft/Lizenzen | (5); ein eigenes CHANGELOG gibt es nicht, der Changelog steht im README |

## Belege (2) Sicherheitsnetz

Node: `tests/node/test_welt_wahl.mjs` – 14 Fälle, alle grün (Rangfolge, 2a–2d, „Kind lädt achtmal neu“, „Tal scheitert
immer, mit und ohne Speicher“). Testbrowser (SwiftShader, 640×300, Stufe handy, `nosw`; Log `tal/notes/w6_pruef_lauf1.log`
und `w6_pruef_lauf2.log`, Werkzeug `tal/tools/w6_pruef.py rueckfall absturz`):

| Fall | Ergebnis |
|---|---|
| 2a `talfehler=webgl` | alte Wiese sofort (1 Navigation, kein Neuladen), Grund `geraet`, kein Tal-Modul (`__talKern` fehlt), **kein Titel-Knopf**, 0 Fehler |
| 2b `talfehler=bau` | Tal startet, Bau wirft im Abschnitt „Tal wird angelegt“, **genau ein** Neuladen (6,5 s nach dem Start) auf `…&welt=alt&rueck=bau`, Merker `{"b":"b4f576eb0a","g":"bau"}`, Knopf „🏞️ Gemaltes Tal nochmal versuchen“ |
| 2b Knopf | Tipp → `wiese_welt=tal`, Merker gelöscht, Tal versucht (Hebel steckt noch in der Adresse) → scheitert → wieder genau ein Neuladen in die alte Wiese, danach Ruhe (8 s beobachtet) |
| 2d | Merker mit fremder Kennung `aaaaaaaaaa` im Speicher → Tal wird versucht (`welt: tal`; Grund `wahl`, weil der Knopf davor `tal` gemerkt hatte – die Prüfbedingung verlangte im ersten Lauf `standard` und meldete deshalb FEHLER; Verhalten richtig, Bedingung seither korrigiert) |
| 2b `talfehler=shader` | kaputter Shader 1,5 s nach dem Start → `onShaderError` → ein Neuladen, `rueck=shader` |
| 2b `talfehler=haengt` | Bau bleibt stehen → Wächter (20 s mit Hebel, sonst 240 s) → ein Neuladen nach 44 s, `rueck=haengt` |
| 2b Modul fehlt | Anfrage `tal_w4.js` abgebrochen → `<script type=module>` meldet Fehler, `__app` fehlt → ein Neuladen, `rueck=laden`, alte Wiese läuft |
| 2c dreimal Neuladen im Bau | kein Rückfall, Absturz-Liste enthält nur den laufenden Start |
| 2c zweimal abgestürzt | siehe Lauf 2/3 unten |

## Belege (3) Service-Worker und offline

**Vorab-Liste vorher/nachher** (`python3 tools/load_size.py`, seit W6 mit `.jpg`):
- vorher (main 3.3.0, sw.js 0190fcec33): **52 Einträge, 1 743,3 KB roh, 640,6 KB gzip**;
- nachher (b4f576eb0a): **92 Einträge, 3 962,3 KB roh, 2 539,1 KB gzip** (+40 Dateien unter `tal/`: 21 aus
  `tal/ref/painted-valley/src` 277 KB, 5 aus `tal/src/pv` 58 KB, 10 aus `tal/src/spiel` 160 KB inkl.
  `zielanzeige_tal.css`, 4 Bodenbilder 1 716 KB – die Bilder sind 43 % des Ganzen und lassen sich nicht packen).
- Nicht in der Liste: `tal/ref/painted-valley/src/lib/frame.js` (per Import-Map auf `tal/src/pv/frame.js` umgeleitet),
  `tal/index.html`, `tal/src/tal.js`, `tal/src/insekten.js`, `tal/src/insektenwelt/`, Fotos, Notizen, Werkzeuge.
- Ermittelt aus den Importen (`update_sw.py`, Abbruch bei einem Import ohne Datei) und belegt mit den Abrufen eines Starts
  im Testbrowser: erster Start online **78 Abrufe, davon 0 nicht in der Vorab-Liste**.

| Prüfung | Ergebnis (Lauf 2, `tal/notes/w6_pruef_lauf2.log`) |
|---|---|
| 3a frische Installation | Tal ohne Schalter (`grund: standard`), Service-Worker steuert, bereit nach 65 s (SwiftShader), 0 Fehler |
| 3a zweiter Aufruf OFFLINE | Netz im Testbrowser aus (`context.set_offline`), Neuladen: **bereit nach 54 s, 83 Abrufe, 0 fehlgeschlagen, alle vom Service-Worker**, 0 Fehler |
| 3d `?welt=alt` offline | alte Wiese läuft, 0 fehlgeschlagene Abrufe, Titel-Knopf „🏞️ Zurück ins gemalte Tal“, 0 Fehler |
| 3c Nur-Fliegen-Seite | `tal/index.html` unter dem neuen Service-Worker: Titel „Schmetterlingswiese – Flug durchs Tal“, kein `__game`, Dokument **nicht** vom Service-Worker (aus dem Netz) |

Unter `tal/`: neu `tal/src/spiel/tal_w6.js` (Wächter, Einstellungen), `tal_kern.js` drei Zeilen (Import, Anschluss nach
`starte`, Prüfpunkt im Bau). Am Aussehen des Tals nichts geändert (`zielanzeige_tal.css`, Schattenwerte unberührt).
Neue Werkzeuge: `tal/tools/w6_pruef.py`, `tal/tools/w6_veroeffentlichung.py`; angepasst `tal/tools/spiel_rauch.py`.
