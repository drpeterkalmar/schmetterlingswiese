# TAL_BERICHT – Schmetterlingswiese im Painted-Valley-Tal (W1: erstes Bild und Tempo-Urteil)

Stand 03.12.2026 · Branch `tal` · Probe: `tal/index.html` · Spender: Painted Valley `e523a37` (MIT/CC0), Insect World
`f140a54` (MIT) · Messrechner: rog (AMD-Radeon-iGPU, Chromium headless über ANGLE/D3D11, vsync aus, `gl.finish()` je
Bild, je Messung 3 Fenster à 2,6 s je Seitenaufbau → Median; Einzelheiten in 2.1). **Der rog ist seit dem 03.12.
gegen 20:48 gesperrt (drei Ausfälle, 2.8); Hebel-Tabelle, Painted-Valley-Gegenprobe und gebackener Himmel fehlen deshalb.**

Kennzeichnung: **[belegt]** = mit Foto, Messung oder Testlauf in diesem Auftrag gezeigt (Quelle steht dabei);
**[abgeleitet]** = aus Quelltext, README oder anderen Messungen geschlossen, nicht direkt gemessen.

## 1. Was steht

**Die Probe läuft auf dem Rechner mit Grafikkarte [belegt: rog, 03.12., Läufe `fotos`, `tempo_D`, `haenger`, `tempo_H`,
`tempo_H2`].** `tal/index.html` zeigt die Welt und den Zeichner von Painted Valley mit der Spielfigur der Wiese (echte
Flugsteuerung und Kamera aus `js/`, unverändert), Bärenbaby und Capybara, Wiesen-Blumen und fünf Insect-World-Insekten.
Stufen `?q=hoch|mittel|niedrig|handy`, Einzelhebel per URL. Alle Stufen liefern ein vollständiges Bild – auch
`niedrig` (ohne Kantenglättung, ohne Malfinish), anders als die Spender-Stufe `quality=low` (siehe 2.6). In keinem Lauf
gab es Seitenfehler; die Konsole zeigt nur Warnungen des HLSL-Übersetzers (X4122/X4000) und die in 2.3/2.8 genannten
Kontextverluste.

**Pflichtfotos** (JPG ≤ 300 KB, eingecheckt; Rohbilder bleiben in `tal/out/`, nicht eingecheckt). Urteile zu a–e in
Abschnitt 3.

| Foto | Datei | Format | Bildprüfer |
|---|---|---|---|
| a – Schmetterling von hinten, Dorf + Berge | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/a_flug_hinten.jpg` | 1280×720, hoch | 6/10 (Landschaft 8–9) |
| b – Nahaufnahme | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/b_nah.jpg`, mit Tal-Licht `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/b_nah_tallicht.jpg` | 1280×720, hoch | 6 / 6,5 |
| c – Bärenbaby + Capybara | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/c_baer_capybara.jpg` | 1280×720, hoch | 6/10 |
| d – Insect-World-Insekten nah | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/d_insekten.jpg` | 1280×720, hoch | 4/10 |
| e – Abend 19:42 / 20:12 | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/e_abend.jpg`, `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/e_abend_2012.jpg` | 1280×720, hoch | 4/10 als Abend (beide) |
| f – dieselbe Szene je Stufe | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/f_stufe_hoch_1280.jpg` … `_mittel_`, `_niedrig_`, `_handy_1280.jpg`, Raster `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/f_stufen_2x2.jpg` | 1280×720 | hoch 9 · mittel 8,5 · niedrig 7,5 · handy 6 |
| f – je Stufe im Handyformat | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/f_stufe_hoch_handyformat.jpg` … `_handy_handyformat.jpg`, Raster `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/f_stufen_handyformat_2x2.jpg` | 844×390, dpr 1,5, Touch | hoch 8 · mittel 8 · niedrig 7 · handy 6 |
| g – Handyformat mit Touch-Emulation | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/g_handyformat_touch_stufe_handy.jpg` (eingefroren), `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/g_handy_touch_flug.jpg` (Spielmodus) | 844×390, dpr 1,5, Touch | Tal 7/10 gegen Wiese heute 5,5/10 |
| Vergleich: Wiese heute im Flug | `/home/hermes/dev/schmetterlingswiese-tal/tal/fotos/wiese_heute_flug_1280.jpg` | 1280×720 | – |

Befunde aus den Stufenfotos [belegt: Fotos f + Bildprüfer]: Keine Stufe ist leer oder kaputt. `hoch` und `mittel` sind
kaum zu unterscheiden. `handy` fällt sichtbar ab: weicher (intern 844×390, hochskaliert), **sichtbare Grasgrenze** im
Mittelgrund mit kahlen hellen Bodenflecken, pixeliges Laub mit Löchern, wenige, dafür große Low-Poly-Blumen. `niedrig`
zeigt *mehr* kleine Blumen als `hoch` und unruhigeres Laub (Treppenkanten, flimmeranfällig) – vermutlich, weil ohne
Malfinish die kleinen Blüten nicht übermalt werden [abgeleitet].

**g – Tal gegen heute [belegt: Bildprüfer, Nebeneinander-Bild Tal-Stufe handy im Handyformat | Wiese heute
1280×720].** Das Tal wirkt „klar“ hochwertiger und stimmungsvoller (Landschaft, Licht, Tiefe: 7 gegen 5,5); die Figur
ist dagegen heute besser lesbar und eingebunden (Neigung, Licht der Szene), und das Tal verliert Schärfe, Gras direkt
unter der Figur und sichtbare Spielelemente („liest sich als Kulisse, nicht als Spielfeld“). Das Wiesen-Foto im
Handyformat (`wiese_flug_H.png` aus `tempo_H2`) liegt nur auf dem rog, weil er vor dem Zurückholen ausfiel.

**Touch [belegt: Lauf `fotos`, Job `touch_H`, Stufe handy, 844×390 dpr 1,5, CDP-Touch].** Rechte Zone 0,9 s halten:
Kurs 0,744 → −0,601 rad (Kurve); obere Mitte 0,9 s halten: Höhe 4,03 → 6,34 m (Steigen). Die Steuerung der Wiese
funktioniert in der Probe unverändert.

**Download [belegt].** Statisch (`node tal/tools/groesse.mjs`): 61 Dateien, 3,37 MB roh, ≈ 2,2 MB übertragen (gzip wie
GitHub Pages); davon 1,7 MB Bodentexturen (JPG). Auf dem rog ohne Cache und ohne gzip gemessen: 71 Anfragen, 4,8 MB
(der Probe-Server sendet `no-store`, deshalb laden Arbeits-Thread-Module und `three.core` doppelt).

## 2. Tempo mit Urteil für Android

### 2.1 Messaufbau

rog: AMD-Radeon-iGPU 0x1681 (Treiber 31.0.14084), Chromium headless über ANGLE/D3D11, frischer Browser je
Seitenaufbau (`tal/tools/probe.py`). Je Seitenaufbau ein Startfenster direkt nach dem Laden und **3 Messfenster à
2,6 s** (+ 0,4 s Anlauf, also ≤ 3 s vsync aus am Stück), `gl.finish()` je Bild; zwischen den Fenstern steht die
Zeichenschleife 1,5 s still (Tal: `__tal.stop/start`, belegt durch 0 Bilder in den Pausen; Wiese erst ab `tempo_H2` über ein
geparktes `requestAnimationFrame` – in `tempo_D` lief sie in den Pausen weiter, ~500 Bilder je Pause). Tabelle = Median der 3 Fenster. **Sync** = zusätzlich `gl.finish()` nach jedem Durchgang (`?diag=1`); ohne
ihn liefen die Stufen ohne Kantenglättung aus dem Ruder (2.3), deshalb gelten für `niedrig`/`handy` nur die Sync-Zahlen.
Sync kostet wenig [belegt: Handyformat ohne/mit Sync: hoch 30,7 → 29,1, mittel 45,8 → 44,6 Bilder/s, also
+0,6 … +1,8 ms je Bild].

### 2.2 Tempo-Tabelle [belegt: Läufe `tempo_D`, `haenger`, `tempo_H`, `tempo_H2`]

Szene: Ansicht a/g (Figur von hinten, Dorf, Berge; eingefroren, Zeichnen voll). Bilder/s = Median über 3 Fenster.

| Stufe | 1280×720 (Puffer 1280×720): Bilder/s · p50 · p99 ms | Hänger > 50 ms | Handyformat 844×390 dpr 1,5 Touch: Bilder/s · p50 · p99 ms | Puffer | Hänger > 50 ms |
|---|---|---|---|---|---|
| hoch | **31,7** · 26,6 · 103,1 (ohne Sync) | 31 (50–191 ms) | **29,1** · 30,0 · 88,0 (Sync) | 1266×585 | 34 |
| mittel | **43,0** · 22,2 · 37,6 (ohne Sync) | 0 | **44,6** · 21,0 · 35,9 (Sync) | 1266×585 | 0 |
| niedrig | **90,5** · 11,0 · 12,9 (Sync) | 0 | **78,4** · 12,8 · 14,1 (Sync) | 1266×585 | 0 |
| handy | **84,7** · 11,8 · 12,9 (Sync) | 0 | **106,0** · 9,5 · 11,0 (Sync) | 844×390 | 0 |
| Wiese heute (Flug, Mission 1-1) | **288,5** · 3,4 · 5,9 | 0 | **347,6** · 2,9 · 3,6 | – | 0 |
| zum Vergleich: Painted Valley live `quality=high` (BASIS_MESSUNG) | 34,4 · 24,6 · 105,8 | – | – | – | – |

Zusatz (1280×720, Sync) [belegt: Lauf `haenger`]: hoch **ohne Live-Wolken** 47,0 · 21,2 · 25,1 (0 Hänger); mittel ohne
Kantenglättung 58,6 · 16,0 · 28,4; niedrig **mit** Kantenglättung 58,6 · 17,1 · 18,3. Einzelwerte je Fenster und
Startfenster: `python3 tal/tools/auswerten.py tal/out/<lauf> --haenger` (Rohdaten in `tal/out/`, nicht eingecheckt;
`tempo_H2` nur als Lauf-Protokoll, die JSON-Datei liegt auf dem rog).

**Ungültig (ohne Sync), nicht in der Tabelle:** `tempo_D` niedrig (Fenster mit p50 1,5–1,7 ms und je einem 3-s-Hänger),
`tempo_D` handy und `tempo_H` niedrig (Kontextverlust nach dem Startfenster, danach leere Bilder mit 55 Bilder/s),
`tempo_H` handy (rog-Ausfall, 2.8), `tempo_D` handy im Flug (erstes Fenster p50 0,9 ms). Die Zahl „Stufe handy 84,6
Bilder/s, p50 3,8 ms“ aus dem ersten Lauf gehört ebenfalls in diese Klasse (2-s-Hänger, p50 zu klein).

### 2.3 Die Hänger: zwei Ursachen

**A – Live-Wolken (hoch, schwächer mittel) [belegt: Messung; Mechanismus abgeleitet aus `clouds.js`].** In `hoch`
6–14 Hänger von 50–191 ms je 2,6-s-Fenster, mit und ohne Sync, in beiden Formaten. Die Zeit steckt ganz in der
Spielschleife (Tick = Bilddauer), kein neuer Shader (Programmzahl konstant 44), JS-Speicher +0,2 MB, keine fremden
Long-Tasks. Mit `wolkenLive=0` (sonst hoch): **0 Hänger**, p99 25 ms, 47 Bilder/s. Ursache: `clouds.js update()` malt in
jedem Bild einen Streifen einer Würfelseite der Wolken neu (Raymarching, 2048² und 240 Schritte in hoch); Streifen mit
dichten Wolken am Horizont kosten Dutzende bis Hunderte ms. In `mittel` (1024²) bleiben die Spitzen bei 33–42 ms (p99),
`niedrig`/`handy` haben keine Live-Wolken.

**B – mehrsekündige Hänger, Kontextverluste (der „~2-s-Hänger“ des ersten Laufs) [belegt: Messung; Deutung
abgeleitet].** Nur ohne Sync und nur in den Stufen ohne Kantenglättung (niedrig, handy): `tempo_D` niedrig 3443 / 3046 /
2993 ms (je einer pro Fenster, kurz nach dem Wiederanlauf), dazwischen Bilder von 1,5 ms – physikalisch unmöglich, mit
Sync braucht dieselbe Ansicht 11 ms. Die Grafik-Warteschlange lief also voraus und wurde dann in einem Stück
abgearbeitet. Zweimal endete das im Verlust des WebGL-Kontexts (`GL_CONTEXT_LOST_KHR`, Puffer 0×0), einmal im Ausfall des
ganzen rog (2.8). Mit Sync: **kein mehrsekündiger Hänger und kein Kontextverlust in 9 Seitenaufbauten / 36 Fenstern** (5 im Lauf
`haenger`, 4 Tal-Stufen in `tempo_H2`; darunter 5 Seitenaufbauten ohne Kantenglättung). Ausgeschlossen sind: Shader-Übersetzung (keine neuen Programme in irgendeinem Fenster), Speicherbereinigung
(Heap ±0,2 MB im Hänger-Bild), Nachladen (alle Dateien geladen; der Hänger kommt nach jeder Pause wieder). Die Ursache ist
das Zusammenspiel von Treiber und ANGLE/D3D11 mit dem Messen bei vsync aus ohne Synchronisierung. In einem normalen
Browser begrenzt vsync auf 60 Hz, dann kann die Warteschlange nicht so weit vorauslaufen; am Handy ist B deshalb nicht zu
erwarten, aber nur dort prüfbar (nicht belegt).

### 2.4 Bereitzeit und Download

Erststart mit leerem Browser-Profil (kein Shader-Cache) [belegt: alle Seitenaufbauten der Läufe `fotos`, `tempo_D`,
`haenger`, `tempo_H`; `__tal.timings`]:

| Stufe | n | bereit (Seite), Median | Spanne | Himmel gesamt | davon Berge | Warten auf den Himmel | Shader Endbild | Boden-Worker |
|---|---|---|---|---|---|---|---|---|
| hoch | 10 | **11,8 s** | 11,7–12,1 s | 8,3 s | 6,6 s | 4,7 s | 2,8 s | 1,45 s |
| mittel | 3 | **11,8 s** | 10,8–12,3 s | 7,8 s | 6,5 s | 4,2 s | 3,3 s | 1,49 s |
| niedrig | 4 | **11,5 s** | 11,0–11,9 s | 7,9 s | 6,6 s | 4,3 s | 3,2 s | 1,45 s |
| handy | 4 | **11,5 s** | 11,4–11,9 s | 7,9 s | 6,6 s | 4,3 s | 3,2 s | 1,47 s |

Mit Browser-Start 0,1–2,0 s mehr. Die Stufe spielt beim Erststart fast keine Rolle: „Berge“ kostet in handy (4096 breit)
so viel wie in hoch (12 288 breit) – es ist **Shader-Übersetzung**, kein Malen. Beleg: im ersten Lauf (alle Seiten in
einem Browser, Shader schon übersetzt) brauchten die Berge 28–78 ms, und handy war in 4,2 s bereit. Die früheren Werte
„handy 4,4 s, hoch 10,7–12,7 s“ waren also kein Stufenunterschied; sie hingen davon ab, ob die Shader im selben
Browser schon übersetzt waren. Ein Zweitstart mit Shader-Cache
auf der Platte wurde nicht gemessen (Job `jobs_gebacken.json` mit dauerhaftem Profil liegt bereit). Download: siehe Abschnitt 1.

### 2.5 Hebel (nur teilweise gemessen)

Die geplante Tabelle (je ein Hebel gegen hoch: Malfinish, Tusche, Bloom, interne Auflösung zur Laufzeit im A/B-Wechsel;
Kantenglättung, Grasdichte, Grasreichweite, Live-Wolken je eigener Seitenaufbau; `jobs_hebel1.json`,
`jobs_hebel2.json`, alles mit Sync) ist **nicht gelaufen**: der rog fiel vorher aus. Was aus den anderen Läufen
belegbar ist:

| Hebel | Vergleich | Kosten |
|---|---|---|
| Kantenglättung (MSAA 4×) | niedrig ± `samples=4`, 1280×720, Sync | 90,5 → 58,6 Bilder/s = **+6,0 ms je Bild** [belegt] |
| Live-Wolken | hoch ohne Live-Wolken 47,0 (1280×720, Sync) gegen hoch 31,7 (1280×720, ohne Sync) / 29,1 (Handyformat, Sync) | etwa **+10 ms je Bild** und die Hänger A [abgeleitet: Verfahren/Format nicht gleich] |
| Stufe handy gegen niedrig, gleiche Pixelzahl | 84,7 gegen 90,5 (1280×720, Sync) | handy +0,8 ms: Malfinish Radius 1 kostet mehr, als weniger Gras/Blumen und kein Bloom sparen [abgeleitet, mehrere Hebel zugleich] |
| interne Auflösung (über dpr) | Handyformat: handy 844×390 = 106,0 gegen niedrig 1266×585 = 78,4 | −3,3 ms bei 0,33 statt 0,74 MPixel [abgeleitet, mehrere Hebel zugleich] |
| Malfinish, Tusche-Linie, Bloom, Grasdichte, Grasreichweite einzeln | – | **nicht gemessen** |

### 2.6 Kurzdiagnose: Painted Valley `quality=low` liefert ein leeres Bild [abgeleitet, nicht auf dem rog bestätigt]

`quality=low` heißt im Spender vor allem `samples: 0` (keine Kantenglättung) und `paint: 0` (`main.js` Z. 190/200).
Die Probe zeichnet `niedrig` über denselben Weg (`frame.js` mit `samples=0`, `paint=0`) und liefert ein richtiges Bild
(Fotos f). Der Code-Pfad ist also nicht grundsätzlich kaputt. Die Symptome der Basis-Messung passen dagegen genau zu
Hänger B: am Schreibtischformat „149 Bilder/s, p50 2,9 ms“ für eine volle Szene (so schnell geht es nur, wenn nicht
wirklich gezeichnet wird, wie bei uns ohne Sync 1,5 ms) und im Handyformat „56,8 Bilder/s, p50 17,5 ms, Puffer 0×0“ – genau das Leerlauf-Muster
unserer Seiten nach einem Kontextverlust (55–56 Bilder/s, p50 18 ms, Puffer 0×0). Diagnose: Das leere Bild ist ein
Kontextverlust bzw. Vorauslauf im Grafiktreiber unter Messung mit vsync aus, kein Fehler im Low-Zweig des Spenders.
Nicht geprüft: Painted Valley `quality=low` mit vsync (die Jobs `jobs_diag_pv.json` sind vorbereitet: `paint`/
Kantenglättung getrennt, Puffer-Status, alle Konsolenmeldungen; `shot_url.py` ohne Messfenster mit vsync).

### 2.7 Gebackener Himmel (nicht gemessen)

Nicht gelaufen (rog gesperrt). Erwartung [abgeleitet aus 2.4]: Der Erststart wartet 4,2–4,7 s auf den Himmel, und der
Himmel ist fast nur Shader-Übersetzung. Ein gebackener Himmel (`tal/tools/backen.py`, `?himmel=<name>`) müsste den
Erststart auf dem rog von ~11,5 s auf ~7 s drücken. Die Downloadgröße der gebackenen Bilder ist unbekannt; der
Shader-Cache des Browsers könnte beim Zweitstart einen Teil davon ohnehin bringen.

### 2.8 rog-Ausfälle und was unmittelbar davor lief

Der rog ist am 03.12. dreimal ausgefallen. Seit dem dritten Ausfall läuft auf ihm nichts mehr (Stopp durch den
Auftraggeber); `tal/tools/rog_kette.sh` startet nur noch mit `ROG_FREIGABE=1`.

| Ausfall | Lauf unmittelbar davor (Befehl über `rog-gpu`) | Seiten / Stufe | Fenster | vsync | Sync | Befund |
|---|---|---|---|---|---|---|
| **17:37** (Ereignis 6008: unerwartet aus um 17:37:45; Kernel-Power 41 beim Neustart 19:32) | vorheriger Helfer, Lauf `erstbild`: `python tal\tools\probe.py tal\tools\jobs_erstbild.json tal\out\erstbild` (Stand bd0a386 des rog-Klons, alle 4 Seiten in *einem* Browser), letzte Datei 17:37:16; laut Auftrag lief parallel ein zweiter Grafik-Auftrag | hoch a, handy a (3-s-Messfenster), hoch c, hoch d | 1280×720, dpr 1 | **aus** (ganze Sitzung) | nein | Kontextverlust auf Seite 3, handy mit ~2-s-Hänger, hoch d erst nach 40 s bereit |
| **≈ 20:37:40** (Neustart 20:37:56 mit Kernel-Power 41; Ereignis 6008 nennt 20:22:58, das passt nicht zu den danach geschriebenen Dateien) | dieser Auftrag, Lauf `tempo_H`, Sperre ab 20:35:25: `python tal\tools\probe.py tal\tools\jobs_tempo_H.json tal\out\tempo_H` | hoch g, mittel g, niedrig g (**Kontextverlust** nach dem Startfenster), dann **handy g** (`tal/index.html?q=handy&foto=g`): Startfenster, Foto 20:37:37, Ausfall beim Übergang in die Messfenster | 844×390 CSS, dpr 1,5, Touch-Emulation, Puffer 844×390 | **aus** (ganze Browser-Sitzung; gezeichnet wurde unbegrenzt in Start-/Messfenstern und beim Foto, in den Pausen stand die Schleife) | **nein** | kein paralleler Lauf (der andere Helfer wartete an der Sperre) |
| **≈ 20:48** (ab 20:48:5x per SSH nicht erreichbar; Tailscale 20:49:27 „offline, last seen 1m ago“) | dieser Auftrag, Lauf `tempo_H2`, Sperre 20:45:36–20:48:07, Ende normal (rc 0): `python tal\tools\probe.py tal\tools\jobs_tempo_H2.json tal\out\tempo_H2` | Wiese Flug, hoch g, mittel g, niedrig g, handy g – alle Tal-Seiten mit `diag=1`; letzter Job handy g (106 Bilder/s, kein Hänger, kein Kontextverlust) | 844×390 CSS, dpr 1,5, Touch | **aus** (Browser-Sitzungen der Messjobs) | **ja** | Lauf vollständig und fehlerfrei beendet; Ausfall in der 45-s-Pause danach, ohne laufenden Grafik-Auftrag; Ursache unbekannt (Ereignisprotokoll nicht mehr gelesen) |

Zwischen den Ausfällen liefen ohne Ausfall: `fotos` (20:19–20:22, Stufe hoch + Touch-Probe, vsync aus, ohne Sync),
`tempo_D` (20:22–20:26, 1280×720, vsync aus, ohne Sync – darin die 3-s-Hänger in niedrig und der Kontextverlust in
handy), `haenger` (20:31–20:34, 1280×720, vsync aus, mit Sync) sowie zwei Läufe des anderen Helfers (20:29–20:30,
20:43–20:44). Nach dem Ausfall um 20:37 wurde umgestellt: vsync aus nur noch für Messjobs, Abbruch des ganzen Laufs beim
ersten Kontextverlust, Tal-Messungen nur mit Sync. Den dritten Ausfall hat das nicht verhindert.

### 2.9 Urteil für Android

- **Kosten gegenüber dem Original [belegt, rog].** Tal `hoch` kostet so viel wie Painted Valley `high` (31,7 gegen
  34,4 Bilder/s bei 1280×720). Die Stufe `handy` ist im Handyformat **3,6-mal** so schnell wie `hoch` (106,0 gegen 29,1) und
  bei 1280×720 2,5-mal so schnell wie das Original auf high. Die Wiese heute ist noch einmal gut 3-mal billiger als `handy`.
- **Folgerung [abgeleitet].** Auf Peters Handy lief das Original in seiner höchsten Stufe flüssig. Dann sollte dort die
  Stufe `handy` mit großem Spielraum laufen und `mittel` etwa wie das Original. `hoch` gehört nicht aufs Handy: die
  Live-Wolken ruckeln (Hänger A, 50–190 ms) auch auf dem rog. Standard für Android: `handy`, `mittel` als Wahl für starke
  Geräte. Die Kinder-Handys können schwächer sein als Peters; das ist nicht gemessen.
- **Was das Urteil einschränkt.** Bereitzeit beim Erststart ~11,5 s auf dem rog, fast nur Shader-Übersetzung; wie lange
  ein Android-Treiber dafür braucht, ist unbekannt. Hänger B und die rog-Ausfälle traten nur beim Messen mit vsync aus
  auf; ob ein Handy davon etwas zeigt, kann nur ein Test am Handy sagen. Die Stufe `handy` verliert sichtbar an Bild
  (Grasgrenze, weiches Bild, 6/10 gegen 8/10).

## 3. Figuren im neuen Licht

Grundlage: Fotos vom rog (Stufe hoch, 1280×720, eingefrorene Ansichten aus `tal.js` `fotoAnsicht`), je Foto ein
Bildprüfer-Durchgang (`vision_analyze`, Fragen: Erkennbarkeit, Einbindung, Bildfehler, Note). Die Look-Mängel werden in
diesem Auftrag **nicht** behoben (eigener Folgeauftrag); hier stehen nur Befund und Beleg.

| Foto | Datei | Urteil Bildprüfer (Note) |
|---|---|---|
| a – Schmetterling von hinten, Dorf, Berge | `tal/fotos/a_flug_hinten.jpg` | Landschaft „sehr schön (eher 8–9)“, Gesamt **6/10**: Figur mittig, ~19 % der Bildbreite, Dorf/Kirchturm/Windmühle und Schneegipfel klar; Figur **wirkt aufgeklebt** (harte dunkle Kontur + flaches Cel-Shading gegen konturlose Malerei, kein Schatten, keine Umgebungsfarbe); Flügel in der Foto-Pose fast von der Kante → „liest sich eher als Biene/Libelle“; Treppenkanten an den dünnen Flügelkonturen; leichte Naht, wo die 3D-Wiese in die gemalte Ferne übergeht |
| b – Nahaufnahme | `tal/fotos/b_nah.jpg` | **6/10**: klar als Schmetterling erkennbar, aber Kamera zeigt den Hinterkopf (ein angeschnittenes Auge, kein Gesicht); **kein Boden-/Kontaktschatten** → „schwebend und aufgeklebt“; leichtes Aliasing an Fühlern und Flügelrand, orange Säume wirken als Halo |
| b mit Tal-Licht (`figlicht=tal`) | `tal/fotos/b_nah_tallicht.jpg` | **6,5/10**: Farbton näher am grünlich-diffusen Tal-Licht, „minimal besser eingebunden“; Unterschied zu b „sehr subtil“ – der fehlende Schatten bleibt das Hauptproblem |
| c – Bärenbaby + Capybara im Gras | `tal/fotos/c_baer_capybara.jpg` | **6/10**: Bär „sofort erkennbar und sehr niedlich“, Capybara erkennbar (Augen klein, Körper „Bohne“); beide enden unten in einer **harten waagrechten Kante** (wirken im Boden versenkt), kaum Kontaktschatten, dunkler und matter als die sonnige Wiese; eine Wiesen-Blume vorn rechts mit grau-blauen Low-Poly-Blättern „lenkt stark ab“ |
| d – Insect-World-Insekten nah | `tal/fotos/d_insekten.jpg` | **4/10**: Monarch und Hummel klar, Libelle und Biene **durchdringen sich**, Marienkäfer kaum erkennbar (keine Punkte, „zeckenartig“), angeschnittenes Objekt am linken Rand, ein flaches grünes Rechteck vor dem Gesicht der Comic-Figur und dunkle Linien über ihren Flügeln; „die Comic-Figur passt besser zum gemalten Hintergrund als die naturgetreuen Insekten“ |
| e – Abendstimmung (19:42) | `tal/fotos/e_abend.jpg` | **4/10 als Abend** (als Taglandschaft 7): lila Wolken mit hellen Oberkanten, Gras mittagshell, keine langen Schatten → „wirkt wie ein bewölkter Nachmittag“; Figur „zu unbeleuchtet“, kein warmes Randlicht |

Nachfoto 20:12 (`tal/fotos/e_abend_2012.jpg`, kurz vor Sonnenuntergang 20:24): **4/10** – „der Himmel sagt Abend
(lila/rosa Wolken, Alpenglühen am Gipfel), der Boden sagt Mittag“ (Wiese hell und gesättigt grün, keine langen Schatten);
die Figur „wirkt aufgeklebt“, Flügel „fast selbstleuchtend“. Das Tal-Licht des Spenders kommt an (`sky.setHour` →
`field.setLight`, gleicher Weg wie im Spender) – die Abendwirkung trägt dort vor allem der Himmel [belegt: Fotos e, e 20:12;
Weg im Code abgeleitet].

**Was daraus folgt [abgeleitet aus Fotos + `tal.js`].** Die Landschaft trägt, die Figuren nicht: In allen drei
Figuren-Fotos nennt der Bildprüfer unabhängig dieselben drei Punkte – (1) kein Kontaktschatten, (2) harte dunkle Kontur
gegen die konturlose Malerei, (3) Figurenlicht passt nicht zum Tal (zu dunkel/matt am Tag, ohne warmes Randlicht am
Abend). Ursachen im Code der Probe: die Figuren schreiben Alpha 0,09 (`ALPHA_FIGUR`), damit zieht das Endbild des
Spenders die Tusche-Linie um sie und malt sie nicht über; ihr Licht ist standardmäßig das der Frühlingswiese
(`figlicht=heute`, nur die Sonnenrichtung kommt aus dem Tal); den Kontaktschatten der Figur (`Player.shadow`) setzt die
Wiese in `main.js` je Bild über `pl.updateShadow`; die Probe ruft das nicht auf – er ist deshalb in keinem Foto zu
sehen. `figlicht=tal` allein bringt laut Prüfer nur +0,5. Für den Folgeauftrag in dieser Reihenfolge:
Kontaktschatten (Figur, Tiere), Figurenlicht aus `field.uniforms` mit warmem Randlicht je Stunde, Kontur weicher/heller,
Tiere nicht im Boden abschneiden, Flügelpose und Kamera der Fotos (Gesicht zeigen), Wiesen-Blumen größer und ohne
Low-Poly-Blätter, Insekten-Nahansicht neu stellen (Überschneidungen, Marienkäfer).

## 4. Insect World: was passt, Portieraufwand

**Was portiert ist [belegt].** Fünf Arten (Monarchfalter, Hummel, Honigbiene, Marienkäfer, Libelle) laufen in reinem
three.js r186 ohne React und ohne Bundler (`tal/src/insektenwelt/`, Herkunft und MIT-Vermerk in jeder Datei und in
`tal/ref/HERKUNFT.md`). Der Port ist mechanisch: `tal/tools/port_insektenwelt.mjs` entfernt nur die TypeScript-Typen
(`node:module stripTypeScriptTypes`, der Code bleibt sonst zeichengleich) und biegt die Importpfade um. Neun Dateien,
ein Lauf. Keine Fotos und keine Modelldateien übernommen (die Körper entstehen aus Code).

| Art | Dreiecke | Meshes (Spender) | Meshes nach Verschmelzen | Flügel-Gelenke | Bauzeit (Node, 1. Aufruf) |
|---|---|---|---|---|---|
| Monarchfalter | 30 300 | 198 | 24 | 4 | 274 ms |
| Hummel | 26 248 | 136 | 19 | 4 | 99 ms |
| Honigbiene | 22 576 | 291 | 20 | 4 | 73 ms |
| Marienkäfer | 17 536 | 53 | 10 | 0 | 42 ms |
| Libelle | 34 808 | 140 | 21 | 4 | 155 ms |
| **zusammen** | **131 468** | **818** | **94** | | ≈ 640 ms |

Quelle: `node --import ./tal/tools/node_hilfe.mjs tal/tools/zaehle.mjs` (Bauzeiten aus einem ersten Lauf auf diesem
Server). Zum Vergleich mit derselben Zählung [belegt]: die sechs Spielfiguren der Wiese haben 3 022 (Schmetterling) bis
4 898 (Marienkäfer) Dreiecke in 6–8 Meshes, Bär + Capybara zusammen 8 692 Dreiecke in 3 Meshes, die 1 100
Wiesen-Blumen 146 432 Dreiecke (instanziert, 110 Meshes). Ein naturgetreues Insekt kostet so viel Geometrie wie sechs
bis zehn Spielfiguren.

**Was für das Spiel nötig war [belegt, `tal/src/insekten.js`].**
- *Transmission aus:* Hummel, Biene und Libelle haben Flügelhäute mit `transmission` (4 gemeinsam genutzte
  Materialien). Das zwingt three
  zu einem zweiten Durchgang der ganzen Szene in ein Transmissions-Ziel – mit dem Tal also die ganze Wiese doppelt.
  Ersetzt durch einfache Halbtransparenz (Deckkraft 0,42).
- *Verschmelzen:* je Material ein Mesh, Flügel je Gelenk getrennt (sie schlagen weiter): 818 → 94 Draw-Calls.
- *Malfinish:* deckende Teile schreiben Alpha 0,5 (Painted Valley malt nur Alpha ≥ 0,6 über) – die Insekten bleiben
  scharf wie die Figuren.
- *Licht:* die PBR-Materialien brauchen echtes three-Licht und eine Umgebung (Sonne + Himmelslicht aus den Tal-Farben,
  kleine PMREM-Umgebung), sonst spiegeln die Panzer schwarz.
- *Größe/Ausrichtung:* Spender-Achsen (+X vorn) auf Spielachsen (+Z vorn), auf 22–60 cm Spielgröße skaliert
  (die Wiese ist größer als die Natur: der Spieler-Schmetterling ist etwa so groß wie ein Spatz).

**Befund Foto d [belegt: `tal/fotos/d_insekten.jpg`, Bildprüfer 4/10].** Monarch und Hummel klar erkennbar, Libelle
und Biene durchdringen sich in der Nahansicht, der Marienkäfer ist ohne Punkte kaum zu erkennen; Flügel von Libelle und
Biene durchscheinend und geädert (die Halbtransparenz-Ersetzung trägt). Der Prüfer: „die Comic-Figur passt besser zum
gemalten Hintergrund als die naturgetreuen Insekten“ – das stützt das Urteil unten.

**Urteil [abgeleitet aus den Fotos d und b].** Die Insect-World-Tiere sind *naturkundlich*: kleine Köpfe, Facettenaugen,
Haare, Adern, echte Proportionen. Die Figuren der Wiese sind *Comic*: großer Kopf, Kulleraugen mit Glanzpunkt, Hut,
Werkstatt-Farben. Nebeneinander auf Augenhöhe sieht man zwei Welten. Darum:

- **taugt als:** *Sammelalbum / Insekten-Lexikon* (ein Album-Menü, das gefundene echte Arten groß zeigt und dreht –
  das ist genau die Stärke des Spenders, 63 Arten mit Namen), *ferne Mitbewohner* (ein Schwarm Bienen über dem
  Sonnenblumenfeld, eine Libelle über dem Teich – aus 3–10 m Abstand trägt der Realismus nicht mehr auf), *„echtes
  Vorbild“ einer Mission* („finde den echten Monarchfalter“ – Belohnung: Albumseite).
- **taugt nicht als:** *Spielfigur mit Werkstatt.* Farben, Flügelformen, Fühler, Augen und Hüte der Werkstatt setzen
  den Comic-Baukasten der Wiese voraus (Vertexfarben, Flügelmasken, Augen-Rig); die Spender-Körper haben feste
  PBR-Farben und Muster je Art. Auch das Tempo spricht dagegen: 17–35 Tsd. Dreiecke je Tier statt 3–5 Tsd.
- **Aufwand für die übrigen 58 Arten:** der Typ-Strip ist ein Lauf (Minuten). Je Art kommen hinzu: Größe/Achse,
  Flügelschlag über `rig.wings` (schon allgemein gelöst), Prüffoto. Für Schwärme braucht es zusätzlich eine
  Sparfassung (Instancing je Art und/oder vereinfachte Ferngeometrie): geschätzt 1–2 Tage für ein Album mit allen Arten,
  2–3 Tage zusätzlich für Schwärme mit Fernstufe [abgeleitet].
- Die Wiese hat schon eigene, niedliche Mitbewohner (`js/world/life.js`: Schmetterlings-Schwarm, Bienen, Marienkäfer,
  instanziert, je Art 1–2 Draw-Calls). Die bleiben die Regel; Insect World ist die Ausnahme zum Anschauen.

## 5. Plan für den vollen Umbau

### 5.1 Die fünf Welten im Tal

Painted Valley hat *ein* Tal (~2 km) mit Hangschulter, Dorf, Fluss, Bergsee und Wald, und Stunden von 12:30 bis
Sonnenuntergang (20:24). Vorschlag: jede Welt der Wiese wird ein *Ort* im Tal plus eine *Stunde*. Der Spiel-Ursprung
wird je Welt an den Ort gelegt (`tal/src/spiel/terrain_tal.js` `setzeOrt` – in der Probe schon so gelöst; die Spiellogik
rechnet weiter mit Boden ≈ 0 m in der Wiesenmitte und Grenze 108 m).

| Welt (heute) | Ort im Tal | Stunde | Im Spender vorhanden? |
|---|---|---|---|
| Frühlingswiese (Morgen) | Hangschulter am Startbaum (Spender-Start) | Morgen | **nein** – Licht wie 16–17 Uhr, Sonne gespiegelt nach Osten (eigene Kopie von `sunAt`/`blend` in `sky.js`) |
| Sonnenblumenfeld (Mittag) | Felder am Dorfrand (`village.js`, `floor.js` Feldflächen) | 12:30–13:30 | ja (Sonnenblumen sind neu: aus `js/world/nature.js` oder als Blumen-Sorte in `flowers.js`) |
| Seerosenteich (Nachmittag) | Bergsee (`TARN`, `water.js`) | 15:00–16:00 | ja (Seerosen neu, Teich-Logik der Wiese bleibt) |
| Kirschblütenhain (goldene Stunde) | Baumgruppe am Hang (`trees.js`, Laub rosa umgefärbt) | 18:30–19:30 | ja (Blüten-Farbe der Bäume neu) |
| Glühwürmchen-Abend (Nacht) | Waldrand / Flussufer | Nacht | **nein** – braucht eigene Nacht-Farben (Himmel, Nebel, Belichtung), Mond/Sterne, dunkle Wolken, Glühwürmchen (Wiese: `life.js`/`particles.js`) |

Morgen und Nacht sind die größten neuen Stücke (je 1–2 Tage). Die Wolken stehen im Spender still; das passt zu
gebackenen Wolken (siehe 2.) – sie wandern dann nur, wenn man die gebackene Würfelkarte langsam dreht.

### 5.2 Was ersetzt wird, was bleibt

| Datei | Zukunft |
|---|---|
| `js/world/terrain.js` | **ersetzt** durch Tal-Boden (`heightAt` des Spenders + Ursprung je Welt; Probe: `terrain_tal.js`) |
| `js/world/world.js` | **ersetzt**: Licht/Himmel/Nebel kommen aus `sky.setHour` und `field.setLight`; bleibt als dünne Weiche Welt → Ort + Stunde |
| `js/world/grasringe.js`, Gras-Teil von `nature.js` | **ersetzt** durch `blades.js` (Gras) + `ground.js` (Boden) des Spenders |
| Bäume/Büsche/Hügel in `nature.js` | **ersetzt** durch `trees.js`, `farwoods.js`, `village.js`, `backdrop.js` |
| Blumen in `nature.js` | **bleiben** (Landeplätze, Nektar, Missionen hängen an ihnen), Darstellung an das Malfinish angepasst (in der Probe: Alpha 1 → mitgemalt) |
| `js/world/deko.js` (Wake-Spur, Deko-Blüten, Lichtstrahlen, Schirmchen) | Wake-Spur **ersetzt** durch `field.setPusher`; Rest prüfen (Lichtstrahlen entfallen) |
| `js/world/life.js`, `particles.js`, `trails.js`, `aufwind.js` | **bleiben** (Spiel: Mitbewohner, Spuren, Aufwind-Säulen), Farben/Alpha an das Malfinish anpassen |
| `js/engine/renderer.js` + `kern/hochskalieren.js` | **ersetzt** durch `frame.js` (Bild-Abschluss) mit `frame.scale` (interne Auflösung, in der Probe eingebaut) |
| `js/engine/gfx.js` | **teilweise**: `toonMat`/Figuren-Shader und `G`-Uniforms bleiben; Himmel/Nebel/Grading fallen weg (siehe 5.3) |
| `js/engine/himmelslicht.js` | **ersetzt** (Figurenlicht aus `field.uniforms`: Sonne, Himmel, Rückstrahlung) |
| `js/engine/schatten.js` | Kontaktschatten der Figuren **bleibt**; gebackene Baumschatten entfallen (der Spender wirft eigene: `trees.cast`) |
| `js/engine/qualitaet.js`, `kern/autopilot.js`, `kern/startprobe.js` | **bleiben**, steuern aber die neuen Hebel (siehe Tabelle in 2.: Malfinish, interne Auflösung, Grasringe, Dichte) |
| `js/engine/geo.js`, `textures.js`, `js/actors/*`, `js/game/*`, `js/input.js`, `js/audio*`, Menüs | **bleiben unverändert** (Figuren, Werkstatt, Missionen, Steuerung, Kamera, Ton) |

### 5.3 crimson-loong-Teile, die mit dem Umstieg entfallen

Laut `LOOK_BERICHT.md` (übernommen am 20.11.2026 aus ChetasLua/crimson-loong, Repo ohne Lizenz):

| Teil | Datei/Funktion | Ersatz im Tal |
|---|---|---|
| Luftperspektive/Dunst (`clFog`, zwei Medien) | `gfx.js` `applyFog`, `FAR_F` | Nebel und Ferne des Spenders (`fogColor`, `fogSunColor`, `backdrop.js`) |
| Farblook (ACES-Fit, Split-Tone, S-Kurve, Vignette, `?expo=`) | `gfx.js` `COMP_F` | `frame.js` Endbild (Belichtung, Malfinish, Tusche) |
| Cumulus-Schicht im Himmel, Abendband | `gfx.js` `SKY_F`, Wolkenmenge in `game/worlds.js` | `clouds.js` + `sky.js` (Würfelkarte, gebacken) |
| Wake-Spur (Halme biegen sich weg) | `gfx.js` `wakeBend`, `main.js` `wake()`, `world/deko.js` | `field.setPusher` (in der Probe für Figur und Tiere) |
| Wiesenton (gelbgrün, Halmfuß-Schatten, Bodenfleckung) | `gfx.js` `wiesenTon` | Gras/Boden des Spenders |

`?look=alt` (Schalter zurück zum alten Look) und die Konstante `LOOK`/`LOONG` in `js/engine/deko.js` entfallen mit.
`main.js` muss dafür an *einer* Stelle angefasst werden (`wake()` → `field.setPusher`); das ist die einzige Änderung
an der Spielschleife, die der Umbau braucht [abgeleitet aus dem Quelltext].

### 5.4 Service-Worker / Offline

- Heute cacht `sw.js` das Spiel für die PWA. Mit dem Tal kommen dazu: Spender-Module (~280 KB roh), vier Bodentexturen
  (1,7 MB JPG), gebackener Himmel (siehe 2.), Insect World nur wenn das Album kommt. Alles statisch → in die
  Vorab-Liste von `sw.js`, Cache-Name hochzählen (sonst behalten Android-Startbildschirm-Apps die alte Welt).
- Module-Worker (`bake.worker.js`) müssen mit in den Cache; sie kennen keine Import-Map → relative Importe
  (in der Probe gelöst: `tal/src/pv/bake.worker.js`, `floor_worker.js`).
- Die Probe selbst hat absichtlich *keinen* Service-Worker und kein Manifest (berührt die Caches des Live-Spiels nicht).

### 5.5 Lizenzhinweise

- **Painted Valley:** MIT-Vermerk `Copyright (c) 2026 Patch` + Lizenztext; Kunst CC0 (Bodentexturen ambientCG
  Ground048/Ground103 CC0). Die unveränderten Quellen liegen mit `LICENSE` und `LICENCE-NOTES.md` unter
  `tal/ref/painted-valley/`; geänderte Kopien (`tal/src/pv/`) tragen den Vermerk im Kopf.
- **Insect World:** MIT `Copyright (c) 2026 xr843` (`tal/src/insektenwelt/LICENSE`, Vermerk in jeder Datei). Fotos des
  Repos (eigene Lizenzen, `NOTICE-photos.md`) **nicht** verwenden.
- **three.js** (MIT) inkl. `BufferGeometryUtils.js`.
- Für das fertige Spiel: eine Datei `THIRD-PARTY.md` in der Wurzel mit diesen drei Einträgen + Liste der Dateien,
  und ein Satz im Spiel-Menü („Landschaft: Painted Valley von Patch (MIT/CC0)“). Die Sonniss-Tonaufnahmen des
  Spenders werden nicht verwendet (nicht weitergebbar); der Ton bleibt der der Wiese. Die crimson-loong-Teile (ohne
  Lizenz) fallen weg (5.3) – damit ist auch diese offene Lizenzfrage erledigt.

## 6. Offene Punkte (in dieser Reihenfolge)

1. **rog gesperrt.** Drei Ausfälle am 03.12. (2.8), zwei davon während/kurz nach Läufen dieses Auftrags. Kein Lauf mehr,
   bis der Auftraggeber freigibt; dann zuerst das Ereignisprotokoll lesen (`Get-WinEvent` System, Ids 41/6008/4101,
   ab 20:30) und nur mit Sync, kurzen Fenstern und vsync an außerhalb der Messfenster weitermachen. `rog_kette.sh`
   verlangt `ROG_FREIGABE=1`.
2. **Test am echten Android-Handy (wichtigster offener Punkt).** Stufe `handy` und `mittel`: Startzeit beim Erst- und
   Zweitstart, Bilder/s im Flug, Ruckler, Kontextverlust (schwarzes Bild), Touch-Steuerung, Wärme/Akku nach 10 Minuten.
   Erst danach ist das Tempo-Urteil belegt.
3. **Hebel-Tabelle** gegen hoch (`jobs_hebel1.json`, `jobs_hebel2.json`): belegt ist nur die Kantenglättung (+6 ms).
4. **Painted Valley `quality=low`** mit vsync laden (`jobs_diag_pv.json`), um die Diagnose 2.6 zu bestätigen.
5. **Gebackener Himmel** (`backen.py handy_1530`, `jobs_gebacken.json`): Erst-/Zweitstart mit und ohne, Downloadgröße.
6. **Look-Folgeauftrag** (Abschnitt 3): Kontaktschatten (`player.updateShadow`), Figurenlicht aus dem Tal mit warmem
   Randlicht, Kontur, Tiere nicht im Boden, Blumen, Insekten-Ansicht, Grasgrenze und Schärfe der Stufe `handy`.
7. **Auf dem rog liegen geblieben** (nicht zurückgeholt): `tal\out\tempo_H2\bericht.json` (Einzelfenster und
   Durchgangszeiten von hoch), `wiese_flug_H.png` und die Stufenfotos dieses Laufs.

## Anhang: Dateien und Werkzeuge der Probe

| Pfad | Was |
|---|---|
| `tal/index.html` | Probeseite (Import-Map: `three` → `lib/`, `js/world/terrain.js` → `tal/src/spiel/terrain_tal.js`, Spender-`frame.js` → `tal/src/pv/frame.js`) |
| `tal/src/tal.js` | Aufbau wie `main.js` des Spenders + Spielfigur, Steuerung, Kamera, Tiere, Blumen, Insekten; Stufen und Hebel per URL |
| `tal/src/insekten.js` | Insect-World-Arten spieltauglich (Transmission aus, Verschmelzen, Alpha, Licht, Flügelschlag) |
| `tal/src/spiel/terrain_tal.js` | Boden des Tals für das Spiel (Ursprung je Ort) |
| `tal/src/pv/` | geänderte Spender-Kopien (`frame.js`, Arbeits-Thread) |
| `tal/ref/painted-valley/` | Spender unverändert (+ `HERKUNFT.md`) |
| `tal/tools/probe.py` | Fotos + Messung auf rog (eigener HTTP-Server, frischer Browser je Seitenaufbau, 3 Fenster ≤ 3 s je Seite, Schleife steht in den Pausen, Hänger mit Aufschlüsselung Tick/finish/Rest/neue Shader/Heap, Touch per CDP, dauerhaftes Profil für Zweitstart, vsync aus nur in Messjobs, Abbruch beim ersten Kontextverlust) |
| `tal/tools/jobs_machen.py` | erzeugt alle Job-Listen: `jobs_fotos`, `jobs_tempo_D/H` (ohne Sync), `jobs_tempo_D2/H2` (Sync), `jobs_haenger`, `jobs_hebel1/2`, `jobs_gebacken`, `jobs_diag_pv` |
| `tal/tools/rog_kette.sh` | führt Läufe nacheinander über die Sperre `rog-gpu` aus und holt die Ergebnisse; **gesperrt** (startet nur mit `ROG_FREIGABE=1`) |
| `tal/tools/auswerten.py` | Tabellen aus `tal/out/<lauf>/bericht.json` (`--haenger`, `--hebel`, `--laden`) |
| `tal/src/tal.js` `?diag=1` | `gl.finish()` nach jedem Durchgang, Durchgänge > 40 ms mit Ziel (Szene, Wolken, Nachbearbeitung) in `window.__passZeit` |
| `tal/tools/backen.py` | backt Wolken und Berge auf rog zu `tal/assets/himmel/<name>/` (ungetestet, nicht gelaufen) |
| `tal/tools/groesse.mjs` | Downloadgröße statisch (Import-Graph + Assets, gzip) |
| `tal/tools/jpg.py` | PNG → JPG ≤ 300 KB (auch nebeneinander) |
| `tal/tools/port_insektenwelt.mjs` | Typ-Strip-Port der Insect-World-Builder |
| `tal/tools/shot_url.py`, `rog_frei.ps1` | Basis-Messung / Belegt-Prüfung auf rog |
