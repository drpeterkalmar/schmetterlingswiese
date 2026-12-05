# W6a – Das Tal wird das Hauptspiel (Freigabe-Kandidat 4.0.0)

Zweig `talspiel`, Auftrag W6a. Ohne Schalter startet das Spiel im gemalten Tal; `?welt=alt` ist die alte Wiese (das Spiel
bis 3.3.0, unverändert bis auf den Titel-Knopf). Belege: Logs `tal/notes/w6_*.log` (Kopien aus `tal/out/`, das nicht
eingecheckt wird), Fotos `tal/fotos/w6/`.

## Stand (Endstand dieser Etappe, Build-Kennung 3453e2ddb1)

| Punkt | Stand | Beleg |
|---|---|---|
| (1) Standard umstellen | **belegt** | Node `tests/node/test_welt_wahl.mjs` 15/15 (führt den Skripttext aus `index.html` aus); Testbrowser: Tal ohne Schalter (`grund: standard`), `?welt=alt` |
| (2) Sicherheitsnetz | **belegt** | jeder Rückfall im Testbrowser vorgeführt (2a, 2b ×5 Ursachen, Knopf, 2c Neuladen/Absturz, 2d); Node: keine Neulade-Schleife |
| (3) Service-Worker/offline | **belegt** | frische Installation + zweiter Start offline bis „bereit“, 0 fehlgeschlagene Abrufe; Umstieg von 3.3.0 nach 2 Neuladen, keine gemischten Fassungen, Spielstand da; Flug-Probe eigene Seite; `welt=alt` offline |
| (4) Bedienung | **belegt** | Rechtecke in 740×360, 915×412, 390×800; Fotos mit Grafikkarte (Titel Tal, Einstellungen mit Welt/Bild, Titel alte Wiese mit Knopf, Titel nach Rückfall) |
| (5) Version/Texte | **erledigt** | `VERSION` 4.0.0, README (Neu, Schalter, Rückfall, Changelog, Herkunft), Lizenztexte im Repo geprüft, Danksagung in den Einstellungen |
| (6) Tests | **belegt** | Node 95/95; `tests/smoke.py` OK; `spiel_rauch.py` 8/9, „titel“ nach Korrektur einzeln OK |
| (7) Veröffentlichung | **Bericht** | Abschnitt (7): 351 Dateien / 20,4 MB neu öffentlich, Fundstellen mit Vorschlag, kein `.nojekyll` |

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
| 2c zweimal abgestürzt | Lauf 3 (`tal/notes/w6_pruef_absturz.log`): zweimal das Tal gestartet und nach 8 s den Renderer-Prozess der Seite hart beendet (SIGKILL über die PID aus CDP `SystemInfo`, wie der Speicher-Wächter des Handys; beide Male `crash`-Ereignis) → Absturz-Liste mit 2 Einträgen; der dritte Start: **alte Wiese ohne Neuladen**, Grund `rueckfall:absturz`, Merker `{"b":"3453e2ddb1","g":"absturz"}`, Liste geleert, Knopf „nochmal versuchen“. (Lauf 2 versuchte es mit `chrome://crash` – das brach im Testbrowser nur die Navigation ab, kein Beleg; CDP `Page.crash` kehrte in Lauf 1 nicht zurück.) |

## Belege (3) Service-Worker und offline

**Vorab-Liste vorher/nachher** (`python3 tools/load_size.py`, seit W6 mit `.jpg`):
- vorher (main 3.3.0, sw.js 0190fcec33): **52 Einträge, 1 743,3 KB roh, 640,6 KB gzip**;
- nachher (Endstand 3453e2ddb1; Messläufe auf b4f576eb0a mit 3 962,3 KB): **92 Einträge, 3 962,5 KB roh, 2 539,2 KB gzip** (+40 Dateien unter `tal/`: 21 aus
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
| 3b Umstieg von 3.3.0 | siehe unten |

**3b Umstieg von 3.3.0** (derselbe Ursprung `127.0.0.1:8793`, erst `git archive origin/main` = 3.3.0, dann der Arbeitsbaum;
Server-Antworten mit `Cache-Control: max-age=600` wie GitHub Pages; Abrufe je Dokument über CDP-`loaderId`, Fassung jeder
Antwort über ihre SHA-256 gegen beide Vorab-Listen):
1. 3.3.0 geladen, alter Service-Worker steuert, Profil „Testkind“ angelegt, Mission 1-1 gewonnen (`worldCount('wiese') = 1`).
2. Server liefert den neuen Stand. **Neuladen 1** (von Hand): der alte Service-Worker liefert die alte `index.html` aus
   seinem Cache → Dokument „alt“ mit **42 Modulen „beide“ (in beiden Fassungen gleich) + 3 „alt“, 0 „neu“**. Daneben holt
   der Browser `sw.js` (neu), der neue Service-Worker legt seine 92 Einträge mit `cache: 'reload'` an, übernimmt
   (`skipWaiting`, `clients.claim`).
3. **Neuladen 2** (automatisch, `controllerchange` in `main.js` von 3.3.0, Titel-Bildschirm): neue `index.html` aus dem neuen
   Cache → Dokument „neu“ mit **34 „beide“ + 44 „neu“, 0 „alt“**; Welt-Wahl `tal`/`standard`, Version 4.0.0, Tal bereit, kein
   Titel-Knopf. Zwei weitere Abrufe ohne Dokument (Arbeits-Threads des Tals, Inhalt nicht abrufbar) ohne Fehler.
4. Spielstand danach unverändert: Profil „Testkind“, Wiese 1 Mission geschafft. 0 Seitenfehler, keine gemischten Fassungen.
   Ergebnis: nach **zwei** Neuladen läuft 4.0.0 im Tal (Log `tal/notes/w6_pruef_lauf2.log`).

Unter `tal/`: neu `tal/src/spiel/tal_w6.js` (Wächter, Einstellungen), `tal_kern.js` drei Zeilen (Import, Anschluss nach
`starte`, Prüfpunkt im Bau). Am Aussehen des Tals nichts geändert (`zielanzeige_tal.css`, Schattenwerte unberührt).
Neue Werkzeuge: `tal/tools/w6_pruef.py`, `tal/tools/w6_veroeffentlichung.py`; angepasst `tal/tools/spiel_rauch.py`.

## Belege (4) Bedienung

- Im Tal kein Titel-Knopf mehr (`ui.js talKnopf()` gibt dort nichts zurück); die Flug-Probe `tal/index.html` bleibt über
  ihre Adresse erreichbar. In der alten Wiese oben rechts „🏞️ Zurück ins gemalte Tal“, nach einem Rückfall (2b/2c)
  „🏞️ Gemaltes Tal nochmal versuchen“ (= neuer Versuch, löscht die Merker), bei Fall 2a kein Knopf (Testbrowser: 2a ohne
  Knopf, 2b/2c mit „nochmal versuchen“, 3d mit „Zurück“).
- Einstellungen im Tal: „🌍 Welt: 🏞️ Gemaltes Tal / 🌼 Alte Wiese“ neben „🖼️ Bild“ (Stil der vorhandenen Einträge,
  Auswahl `sel`), Tipp merkt die Wahl und lädt neu (vorher wird neu Gerechnetes wie beim Umschalter „Bild“ gemerkt);
  Fußzeile „Schmetterlingswiese 4.0 · Build … · offline spielbar“ und darunter die Herkunft (Painted Valley, ambientCG).
- **Startbild, Rechtecke aller Teile** (`w6_pruef.py layout`, Testbrowser, Werte [links, oben, rechts, unten]):

| Format | Welt | Ergebnis |
|---|---|---|
| 740×360 | Tal | alles im Bild (unterstes: Ladetext bis 349), kein Knopf, keine Überlappung |
| 740×360 | alt | Knopf [480, 10, 728, 44] im Bild, berührt nichts (Titel ab 65, 🦋 endet bei x 423) |
| 915×412 | Tal | alles im Bild (Ladetext bis 400), keine Überlappung |
| 915×412 | alt | Knopf [655, 10, 903, 44] im Bild, berührt nichts (Titel ab 75) |
| 390×800 | Tal | alles im Bild, keine Überlappung |
| 390×800 | alt | Knopf [67, 670, 323, 706] zwischen „Tippe, um loszufliegen“ (bis 657) und Ladebalken (ab 724) |

  Kein Bildlauf (`scrollHeight = clientHeight`). Das Werkzeug meldete im ersten Lauf „Überlappungen“, die keine sind
  (die Hülle `.logo` umfasst Titel und 🦋; seither ausgenommen) und 1–4 px zwischen dem hüpfenden 🦋 bzw. dem wackelnden
  „Neu:“-Schild und der Nachbarzeile – CSS-Animationen seit 2.x, je nach Moment der Messung, nicht vom Knopf.
- **Fotos mit Grafikkarte** (Foto-Rechner mit Apple M1 über `mac_foto.py`, 844×390, Pixeldichte 2, Probe ohne Welt-Schalter; `tal/fotos/w6/`):
  `r2_tal/…_titel_tal.jpg` (Tal bereit nach 31 s, gemalte Landschaft, kein Tal-Knopf, kein Ladebalken mehr),
  `r3_einst/…_einstellungen.jpg` und `…_einstellungen_unten.jpg` (Einstellungen im Bau; Herkunftszeile), `r3_einst/…_titel_alt.jpg`
  (alte Wiese mit „🏞️ Zurück ins gemalte Tal“ oben rechts, Bildprüfer: nichts abgeschnitten, keine Überlappung),
  `r4_welt/…_einstellungen_welt.jpg` (🌍 Welt mit „Gemaltes Tal“ gewählt neben 🖼️ Bild „Schön & flüssig“, vollständig
  lesbar), `r4_welt/…_titel_rueckfall.jpg` (nach `talfehler=bau`: alte Wiese mit „🏞️ Gemaltes Tal nochmal versuchen“).
  Mac-Läufe: **4 von 5** (r1 und r2 und r3 mit `abgebrochen_speicher` nach 29–39 s – Speicherdruck am Foto-Rechner, nicht der Code;
  r2 lieferte das Titelbild, r3 drei Bilder; r4 ok).
- Anmerkungen des Bildprüfers, nicht geändert (W5-Wortlaut bzw. altes Layout): „Voll“ ist für Kinder unklar, „Bild“ und
  „Grafik“ klingen ähnlich; im Querformat steht „✨ Grafik“ jetzt allein in der letzten Zeile (vorher neben „Bild“), der
  klebende „Fertig ✓“-Knopf und der Bau-Hinweis überdecken beim Bildlauf kurz den unteren Rand.

## Belege (6) Tests

| Test | Ergebnis |
|---|---|
| Node `bash tests/node/run.sh` (Endstand) | **95 von 95** (80 bisherige + 15 neue), 15 s |
| `tests/node/test_welt_wahl.mjs` (neu) | 15 von 15 |
| `tests/smoke.py` (alte Wiese über `tests/testwelt.py`, Pixel-7-Fenster, SwiftShader) | Titel → Profil → Karte → 1-1 → gewonnen (2 Sterne) → Ergebnis, `errors []` (`tal/notes/w6_smoke.log`) |
| `tal/tools/spiel_rauch.py titel profil welten werkstatt ohne` (Tal OHNE Schalter: `?nosw&bild&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0`) | **8 von 9 OK** (`tal/notes/w6_rauch.log`): Welt-Wahl `tal`/`standard`, bereit nach 80 s; Menü im Bau bedienbar (Tipp auf den Titel nach 14 s → `newprofile`); profil OK; 1-1 Wiese 12:30 (684 s), 2-1 Sonnenblumen 13:30 (640 s), 3-1 Teich 15:30 (366 s), 4-1 Kirsch 19:00 (297 s), 5-1 Abend 20:20 (675 s) je gestartet, erstes Ziel, gewonnen, Ergebnis-Karte, zurück zur Karte, 0 Fehler; Werkstatt OK; `ohne` = alte Wiese mit `welt=alt`, kein Tal-Modul, 1-1 gewonnen, Ergebnis-Karte, 0 Fehler. **titel FEHLER**: der Ladebalken fiel beim Wechsel Klänge → Tal einmal von 71 auf 68 % (W5-Verhalten); behoben in `world_tal.js` (Balken springt nie zurück), Nachprüfung siehe unten |
| `spiel_rauch.py titel` nach der Korrektur | **OK** (`tal/notes/w6_rauch_titel.log`): Welt-Wahl `tal`/`standard`, Tipp im Bau nach 12 s → `newprofile`, 12 Balkenwerte 5 → 100 % ohne Rücksprung, 0 Fehler |
| volle Python-Browser-Suite `tests/run_all.sh` | nicht gestartet (Auftrag: läuft später gesondert) |

`tests/util.py` und `tests/perf_gate.py` hängen über `tests/testwelt.py` an jede Spiel-Adresse ohne `welt=` ein `welt=alt`
(`Page.goto` eingehängt), damit die Browser-Tests der alten Wiese weiter die alte Wiese prüfen; kein Test einzeln geändert.
`tal/tools/spiel_rauch.py`: Tal ohne Schalter, Schritt „titel“ prüft Welt-Wahl, Menü im Bau, Balken ohne Rücksprung bis
„bereit“ (mit `w5menue=0` in `Q` die alte Startsperre); `ohne` = alte Wiese mit `welt=alt`.

## Belege (5) Version und Texte

- `js/main.js` `VERSION = '4.0.0'` (Testbrowser: `__game.version` 4.0.0), Fußzeile der Einstellungen „Schmetterlingswiese 4.0“
  (stand dort seit 3.0 fest auf „3.0“). `manifest.webmanifest` trägt keine Version.
- README: „Neu in 4.0“ oben, Technik-Abschnitt „Gemaltes Tal (v4.0, Standard)“ mit Rangfolge, Schaltern (`welt=alt`,
  `welt=tal`, ⚙️ Welt, Bild/`q=`, Automatik/`auto=0`) und Rückfall, Entwickeln (neue Werkzeuge, `tests/testwelt.py`,
  `update_sw.py`), Changelog-Eintrag 4.0.0 im Stil der bisherigen (ein eigenes CHANGELOG gibt es nicht), Lizenz-Abschnitt.
- Herkunft/Lizenzen geprüft, Texte liegen im Repo: Painted Valley `tal/ref/painted-valley/LICENSE` (MIT, Copyright (c) 2026
  Patch), `LICENCE-NOTES.md` (Code MIT, Kunst CC0 1.0), `public/LICENSES/CC0-1.0.txt`; Quelle
  `https://git.patch.gg/blendi/painted-valley.git`, Commit `e523a37e6c86df433a960a46702b09776e73a0e2` (Release 1.1.1,
  laut `tal/ref/HERKUNFT.md` und `TAL_BERICHT.md`); Bodenbilder ambientCG Ground048/Ground103 CC0 (laut `LICENCE-NOTES.md`);
  Insect World `tal/src/insektenwelt/LICENSE` (MIT, nur Flug-Probe); three.js `lib/THREE_LICENSE.txt` (MIT, deckt auch
  `tal/src/vendor/BufferGeometryUtils.js`).
- Danksagung im Spiel: einzige Info-Stelle ist die Fußzeile der Einstellungen; dort im Tal die Zeile „🏞️ Gemaltes Tal:
  „Painted Valley“ von Patch (Code MIT, Bilder CC0) · Bodenbilder: ambientCG (CC0)“ (Foto `r3_einst/…_einstellungen_unten.jpg`).

## Offene Punkte (nicht belegt)

- **Am echten Handy nichts geprüft:** Umstieg einer installierten App von 3.3.0 (nur im Testbrowser nachgestellt), Tempo
  und Speicher des ersten Starts, Absturz-Schutz unter echtem Speichermangel, Geräteprüfung auf einem Gerät ohne WebGL2 bzw.
  ohne Half-Float-Ziele (nur über den Test-Hebel), Verhalten in Firefox/Safari.
- Ein Gerät mit reinem Software-WebGL (gesperrte Grafikkarte) bekäme das Tal (wie der Testbrowser: 1–3 min bis „bereit“,
  Menüs bedienbar). Eine Prüfung mit `failIfMajorPerformanceCaveat` könnte solche Geräte in die alte Wiese schicken – nicht
  gebaut, weil dann auch jeder Testbrowser ohne Grafikkarte die alte Wiese bekäme (bräuchte einen Test-Schalter).
- Verlorener WebGL-Kontext NACH „bereit“ (z. B. App lange im Hintergrund) löst keinen Rückfall aus (würde ein spielendes
  Kind aus der Mission werfen); ob three/Painted Valley sich davon erholen, ist nicht geprüft.
- Ein Tal, das sehr langsam, aber stetig baut (kein Abschnitt länger als 240 s), wird nicht abgebrochen.
- Zwei gleichzeitig ladende Tabs desselben Spiels zählen füreinander als „unvollendet“ (Rand, nicht behandelt).
- Bildprüfer-Hinweise zu W5-Wortlaut („Voll“, „Bild“ neben „Grafik“) und zur Einstellungs-Karte im Querformat, siehe (4).
- `.nojekyll`, Aufräumen von `tal/fotos/` und absoluten Pfaden: Vorschläge in (7), nicht umgesetzt.
- Die Fotos des Rauchtests (`tal/fotos/w6/rauch/`, `rauch_titel/`) liegen nur lokal (nicht eingecheckt, vgl. (7)).
- Mac-Läufe: 4 von 5 verbraucht (3 × `abgebrochen_speicher` mit Teilergebnis, 1 × ok).

## (7) Veröffentlichungs-Prüfung

Werkzeug `tal/tools/w6_veroeffentlichung.py origin/main HEAD` (ändert nichts; Bericht `tal/out/`, hier zusammengefasst).
Gezählt ist, was gegenüber main neu oder geändert ist und nach dem Vorspulen von main von GitHub Pages ausgeliefert würde
(der Zweig `talspiel` selbst ist im öffentlichen Repo schon heute lesbar). Schon auf main (3.3.0) und daher nicht neu:
`tal/ref/`, `tal/assets/`, `tal/index.html`, `tal/src/tal.js`, `tal/src/insekten*`, Teile von `tal/src/pv/`, `TAL_BERICHT.md`.

| Ordner | Dateien | Größe |
|---|---|---|
| Wurzel (`index.html`, `sw.js`, `README.md`) | 3 | 34 KB |
| `js/` (`main.js`, `build.js`, `ui/ui.js`) | 3 | 70 KB |
| `pedidos/` | 1 | 12 KB |
| `tal/fotos/w2` … `w6` | 288 | 20,2 MB |
| `tal/notes/` | 14 | 0,2 MB |
| `tal/src/spiel/`, `tal/src/pv/` | 14 | 210 KB |
| `tal/tools/` | 18 | 127 KB |
| `tests/`, `tests/node/`, `tools/` | 10 | 67 KB |
| **zusammen** | **351** (337 neu, 14 geändert, 0 gelöscht) | **20,4 MB** |

**Fundstellen** (Datei – Art: Zeilen; ohne die Suchmuster im Werkzeug selbst):

- `pedidos/tal_umbau.md` – Person/Privates: Z. 3, 18, 46, 72, 82, 102, 106, 152; Pfad /home/: Z. 68, 73, 85, 90, 92, 94; Rechnername: Z. 70, 80, 101
- `tal/fotos/w3/…/*.json` – Pfad /home/ ×5
- `tal/fotos/w4/…/*.json` – Pfad /home/ ×6
- `tal/fotos/w5/…/*.json` – Pfad /home/ ×18
- `tal/notes/W2_spiel_im_tal.md` – Person/Privates: Z. 98, 118; Pfad /home/: Z. 120; Rechnername: Z. 147, 165
- `tal/notes/W3_figuren_im_licht.md` – Person/Privates: Z. 80, 85, 193, 204, 239, 255
- `tal/notes/W4_fuenf_welten.md` – Person/Privates: Z. 220
- `tal/notes/W5_tempo_und_start.md` – Person/Privates: Z. 273
- `tal/notes/rauch_e2.json` – Pfad /home/: Z. 44, 99, 100, 125, 149, 150, 151, 152
- `tal/notes/rauch_e2.log` – Pfad /home/: Z. 42, 47, 52, 54, 55
- `tal/notes/rauch_e3.json` – Pfad /home/: Z. 44, 99, 100, 150, 151, 201, 202, 252, 253, 285, 286, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301
- `tal/notes/rauch_e3.log` – Pfad /home/: Z. 32, 37, 44, 47, 53, 56, 62, 65, 70, 72, 73, 74
- `tal/src/spiel/tal_kern.js` – Person/Privates: Z. 4, 42, 59
- `tal/src/spiel/tal_w5.js` – Person/Privates: Z. 39
- `tal/src/spiel/zielanzeige_tal.css` – Person/Privates: Z. 2, 36
- `tal/tools/spiel_rauch.py` – Person/Privates: Z. 15; Pfad /home/: Z. 18, 19
- `tal/tools/w3_probe.py` – Pfad /home/: Z. 6
- `tal/tools/w4_diag.py` – Pfad /home/: Z. 4
- `tal/tools/w4_weltbau.py` – Pfad /home/: Z. 6
- `tal/tools/w5_sicht.py` – Pfad /home/: Z. 9
- `tal/tools/w5_start.py` – Pfad /home/: Z. 12

Keine Funde: Tailscale-Adressen 100.64–100.127, `/Users/`, Windows-Pfade, Tokens/Schlüssel, Mail-Adressen (in Dateien).
Zwei JPEGs mit der Bytefolge „GPS“ (`tal/fotos/w3/r8_ab2/w3-tal_ab2-150428_teich_aus.jpg`,
`tal/fotos/w5/rauch/w2_kirsch_ergebnis.jpg`): Zufall im komprimierten Bild, kein EXIF-Block (Canvas-Fotos) → bleibt.

**Vorschläge** (nichts davon umgesetzt; geändert habe ich nur eigene neue Dateien: `tal/fotos/w6/**/*.json` ohne
absolute Pfade, Notiz ohne Namen und ohne Liquid-Klammern):
- `tal/fotos/` (288 Dateien, 20 MB Test-Artefakte, Fotos und Auftrags-/Ergebnis-JSON mit absoluten Server-Pfaden):
  **raus aus dem, was Pages ausliefert** – vor dem Vorspulen auf talspiel löschen (bleibt im Verlauf) oder nach main
  nur ohne `tal/fotos/` übernehmen. Mindestens die `*.json` darin **umformulieren** (relative Pfade).
- `tal/notes/rauch_e2.*`, `rauch_e3.*` (absolute Pfade in Protokollen): **raus** oder Pfade relativ machen.
- `/home/…` in `pedidos/tal_umbau.md` (Z. 68–94), `tal/notes/W2_spiel_im_tal.md` (Z. 120) und den Werkzeug-Köpfen
  `tal/tools/spiel_rauch.py`, `w3_probe.py`, `w4_diag.py`, `w4_weltbau.py`, `w5_sicht.py`, `w5_start.py`: **umformulieren**
  (`~/…` oder Platzhalter); verrät Benutzername und Ordner des Servers, keine Geheimnisse.
- Rechnername „rog (Laptop mit Grafikkarte)“ in `pedidos/tal_umbau.md` (Z. 70, 80, 101) und W2-Notiz (Z. 147, 165):
  **umformulieren** („zweiter Rechner mit Grafikkarte“); steht so allerdings schon 28-mal im `TAL_BERICHT.md` auf main.
- Vorname des Auftraggebers mit Urteilen zum Spiel (Notizen W2–W5, Kommentare in `tal_kern.js` Z. 4/42/59, `tal_w5.js`
  Z. 39, `zielanzeige_tal.css` Z. 2/36, `spiel_rauch.py` Z. 15, Auftrag): keine Angaben zu Aufenthalt, Familie, Terminen →
  **bleibt** (oder einheitlich „Auftraggeber“). `pedidos/tal_umbau.md` Z. 18 („Die Kinder spielen damit“) → **bleibt**
  (README sagt Ähnliches seit 2.x). `zielanzeige_tal.css` gehört nicht den Helfern – dort nur, wenn Fable es will.
- Commit-Metadaten (nicht Pages, aber öffentlich im Repo, schon auf main): Autoren-Mail und Rechnernamen
  `hermes-standby`, `rog.local` – nur mit Verlaufsumschreibung änderbar → bleibt.

**Baum:** `.nojekyll` fehlt (Pages baut mit Jekyll). Dateien mit zwei öffnenden geschweiften Klammern liegen nur als `.py` im Baum (23 Testdateien und
Werkzeuge, von Jekyll unverändert kopiert); in `.md`/`.html` keine Liquid-Klammern (zwei geschweifte bzw. geschweift + Prozent) mehr (meine Notiz hatte eine Stelle, ersetzt) –
Jekyll rendert auf Pages auch Markdown ohne Kopfzeilen (optional-front-matter) und bräche an einer kaputten Liquid-Stelle
den ganzen Bau ab. Vorschlag: beim Live-Gang `.nojekyll` anlegen (die Seite braucht kein Jekyll) – nicht von mir angelegt.

## LIVE-GANG-LISTE (für den, der nach main übernimmt)

Voraussetzung: Der Auftraggeber hat den Probelink am Handy gesehen und den Umstieg freigegeben. Eigener Klon von `drpeterkalmar/schmetterlingswiese`, sauber.

```bash
# 0. Stand holen
git fetch origin && git status --porcelain            # leer
git checkout talspiel && git pull --ff-only origin talspiel

# 1. sw.js erzeugen und prüfen
python3 tools/update_sw.py                            # „sw.js Version <K> 91 Dateien, davon 40 unter tal/“
git diff --exit-code -- sw.js js/build.js index.html  # keine Änderung erwartet (sonst committen, pushen, Schritt 1 neu)
cat js/build.js; grep -o 'wiese-build" content="[0-9a-f]*' index.html   # dieselbe Kennung <K>
python3 tools/load_size.py                            # 92 Einträge, ≈ 3 962 KB roh / 2 539 KB gzip
bash tests/node/run.sh                                # 95 von 95
python3 -c "import re,os; f=re.findall(r\"^  '([^']+)'\",open('sw.js').read(),re.M); print(len(f),'Einträge, fehlen:',[x for x in f if x!='./' and not os.path.isfile(x)])"
git ls-files '*.md' '*.html' | xargs grep -l -e '{''{' -e '{''%'   # leer erwartet: Jekyll (kein .nojekyll) bräche sonst den Pages-Bau ab

# 2. Tag für den alten Stand (Rückweg)
git tag -a v3.3.0 origin/main -m "3.3.0 vor dem Umstieg ins gemalte Tal" && git push origin v3.3.0

# 3. Übernahme ohne Force-Push: talspiel ist Nachfahre von origin/main (main seit 3.3.0 unverändert) → Vorspulen
git merge-base --is-ancestor origin/main talspiel && git push origin talspiel:main
#    Falls main sich bewegt hat: git checkout -B uebernahme talspiel && git merge origin/main,
#    Schritt 1 wiederholen, dann git push origin uebernahme:main (nie --force)
```

**Danach live prüfen** (Pages braucht 1–3 min):

```bash
gh run list --repo drpeterkalmar/schmetterlingswiese --limit 3   # letzter „pages build and deployment“ = success
curl -s "https://drpeterkalmar.github.io/schmetterlingswiese/js/build.js?t=$(date +%s)"                 # = js/build.js lokal
curl -s "https://drpeterkalmar.github.io/schmetterlingswiese/index.html?t=$(date +%s)" | grep -o 'wiese-build" content="[0-9a-f]*'
python3 ~/.hermes/profiles/fable/skills/creative/3d-webgame-vision-loop/scripts/live_pruefsummen.py . https://drpeterkalmar.github.io/schmetterlingswiese/
#   Exit 0 = alle Dateien der Vorab-Liste live gleich (fehlt eine, scheitert die Installation des Service-Workers)
# zwei Rauchtest-Schritte gegen die Live-Adresse (Testbrowser nur über den Käfig):
BASE=https://drpeterkalmar.github.io/schmetterlingswiese/ ~/.hermes/profiles/fable/rogwait/browser_lauf.sh 1800 \
  ~/standby/skript-venv/bin/python tal/tools/spiel_rauch.py titel profil     # Tal ohne Schalter: Welt-Wahl tal/standard, Menü im Bau, bereit
BASE=https://drpeterkalmar.github.io/schmetterlingswiese/ ~/.hermes/profiles/fable/rogwait/browser_lauf.sh 900 \
  ~/standby/skript-venv/bin/python tal/tools/spiel_rauch.py ohne             # alte Wiese mit welt=alt: Mission bis Ergebnis-Karte
# Service-Worker live (Startseite laden, bis er steuert, dann Zustand): scripts/live_sw_probe.py <start-url> <ziel-url> \
#   "JSON.stringify({w: window.__welt && __welt.welt, b: window.__welt && __welt.build, f: window.__talKern && __talKern.fertig})"
```

Am Handy: Seite neu öffnen; installierte App lädt nach dem Wechsel des Service-Workers einmal von selbst neu (nur im
Menü, nie in einer Mission). Spielstände bleiben (gleiche Schlüssel). Erwartung: Titel im Tal, ⚙️ zeigt 🌍 Welt und 🖼️ Bild.

**Rückweg auf 3.3.0** (erst zurücknehmen, dann Ursache suchen; ohne Force-Push, Arbeitsordner unberührt):

```bash
git fetch origin
NEU=$(git commit-tree "v3.3.0^{tree}" -p origin/main -m "Zurück auf 3.3.0 (Umstieg ins gemalte Tal zurückgenommen)")
git diff --quiet v3.3.0 $NEU && git push origin $NEU:main
curl -s "https://drpeterkalmar.github.io/schmetterlingswiese/js/build.js?t=$(date +%s)"   # export const BUILD = '0190fcec33';
git worktree add --detach ../rueck-330 v3.3.0 && python3 ~/.hermes/profiles/fable/skills/creative/3d-webgame-vision-loop/scripts/live_pruefsummen.py ../rueck-330 https://drpeterkalmar.github.io/schmetterlingswiese/ ; git worktree remove ../rueck-330
```

Was dann auf den Geräten passiert: `sw.js` von 3.3.0 unterscheidet sich → er installiert sich, löscht beim Aktivieren den
Cache von 4.0.0, die Seite lädt im Menü einmal neu → 3.3.0. Spielstände bleiben. Übrig bleiben ungenutzt die Schlüssel
`wiese_welt*`, `wiese_tal_*` und die IndexedDB `schmetterlingswiese_tal` (≈ 8–9 MB, Zwischenspeicher des Tals). Eine
4.0.0-Seite, die gerade das Tal baut, während 3.3.0 übernimmt, findet unter `tal/src/spiel/` nichts mehr (der Service-Worker
von 3.3.0 lässt `/tal/` ins Netz) → Rückfall `laden`/`bau` → einmal neu laden → 3.3.0. Für einen späteren zweiten Versuch:
`talspiel` ist dann Vorfahre von `main` (Merge wäre leer) → Dateistand von talspiel wieder als neuen Commit auf main setzen
(`git commit-tree "talspiel^{tree}" -p origin/main …`). README/Auftrag im Arbeitszweig danach berichtigen.

## Nachtrag 05.12.2026, 22:55–23:45: Gegenprüfung, Freigabe, Live-Gang (Fable)

**Gegenprüfung des Helfer-Stands (Build 3453e2ddb1):** Node 95 von 95. `w6_pruef.py frisch umstieg` auf dem Endstand
(`tal/out/w6_nacht/pruef.log`): 6 von 6 Schritten OK – erster Start online, zweiter Start offline bis „bereit“, `welt=alt`
offline, Nur-Fliegen-Seite als eigene Seite, Umstieg von 3.3.0 nach 2 Neuladen mit Spielstand und ohne gemischte
Fassungen. `tests/test_pwa_input.py` (alte Wiese): Installierbarkeit, Service-Worker, Offline-Start, Tasten und Touch ohne
Fehler; der Test endete trotzdem mit Fehler, weil der Ordner `tests/out/` in diesem Klon fehlte (angelegt).
`tests/test_ui.py` lief am Server in ein Zeitlimit (wartet 20 s auf die Ergebnis-Karte; die Sieger-Einlage dauert ohne
Grafikkarte länger) – die zeitabhängigen Browser-Tests sind für den Rechner mit Grafikkarte geschrieben und am Server
ohne Aussage. `tests/test_levels.py` (alle Missionen der alten Wiese) lief beim Live-Gang noch, bis dahin alle gewonnen.
Ein übrig gebliebener Testserver des Helfers (Port 8792) wurde beendet.

**Vor der Übernahme geändert:** absolute Server-Pfade in Auftrag, Notizen, Protokollen und Werkzeug-Köpfen durch `~/`
ersetzt; `.nojekyll` angelegt; README ohne Verweise auf Arbeitsnotizen.

**Freigabe:** Der Auftraggeber hat den Freigabe-Kandidaten am Handy gespielt („sieht unglaublich gut aus und spielt sich
herrlich“) und den Umstieg freigegeben, mit einem Wunsch: „Vielleicht die seitlichen Wegweiserpfeile etwas kleiner und
weniger grell“. Umgesetzt in `zielanzeige_tal.css`: Randtropfen 26 → 22 px (am Bildschirm rund 21×15 statt 25×18 px),
heller Lichthof 16+7 px bei .55 → 10+4 px bei .36, Kern eine Spur wärmer, Schweif etwas kleiner; der Lichtpunkt über dem
Ziel ist unverändert. Fotos der gewählten Stufe im Spiel (Foto-Rechner, Stand ohne Welt-Schalter, keine Seitenfehler):
`tal/fotos/w6/r7_rand/` (erste, schwächere Stufe: `r6_rand/`). Helle Fläche des Tropfens im Foto: 243 CSS-px² gegenüber
401 in der Fassung von 17:42 (die am Handy gesehene Fassung war noch kräftiger und ist im Spiel nicht fotografiert). Der
Bildprüfer hält den Tropfen auf hellem Gras eher für zu unauffällig; maßgeblich ist das Urteil am Handy.

**Live-Gang 4.0.0 (23:37), anders als in der Liste oben:** main bekommt EINEN neuen Commit mit dem Dateistand von
`talspiel` OHNE Arbeitsmaterial – `pedidos/` und `tal/notes/` fehlen, `tal/fotos/` bleibt wie auf main (Grund: Was im
veröffentlichten Zweig liegt, liefert die Webseite öffentlich aus). Eltern des Commits: `origin/main` und `talspiel`, kein
Force-Push. Geprüft vor dem Schieben: außerhalb des Arbeitsmaterials gleich `talspiel`, jede Datei der Vorab-Liste im
Commit, Suchlauf nach privaten Spuren über alle 49 neuen/geänderten Dateien ohne Befund. Tag `v3.3.0` auf dem alten Stand.
Danach live: Build-Kennung 3bc605a8bb in `js/build.js`, `index.html` und `sw.js`; alle 92 Dateien der Vorab-Liste per
Prüfsumme gleich; Pages-Lauf „success“; `pedidos/…` und `tal/notes/…` liefern 404.
Künftige Live-Gänge deshalb nicht per `git push origin talspiel:main`, sondern wieder als gefilterter Commit
(`commit-tree <Baum ohne Arbeitsmaterial> -p origin/main -p talspiel`). Der Rückweg auf 3.3.0 bleibt wie oben beschrieben.
