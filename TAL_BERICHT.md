# TAL_BERICHT – Schmetterlingswiese im Painted-Valley-Tal (W1: erstes Bild und Tempo-Urteil)

Stand 03.12.2026 · Branch `tal` · Probe: `tal/index.html` · Spender: Painted Valley `e523a37` (MIT/CC0), Insect World
`f140a54` (MIT) · Messrechner: rog (AMD-Radeon-iGPU, Chromium headless über ANGLE/D3D11, vsync aus, `gl.finish()` je
Bild, je Messung 3 Seitenaufrufe → Median).

Kennzeichnung: **[belegt]** = mit Foto, Messung oder Testlauf in diesem Auftrag gezeigt (Quelle steht dabei);
**[abgeleitet]** = aus Quelltext, README oder anderen Messungen geschlossen, nicht direkt gemessen.

<!-- ABSCHNITT_1 -->

<!-- ABSCHNITT_2 -->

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
(`figlicht=heute`, nur die Sonnenrichtung kommt aus dem Tal); den Kontaktschatten der Figur (`Player.shadow`, in der
Wiese von `main.js` je Bild über `pl.updateShadow` gesetzt) ruft die Probe nicht auf – er ist deshalb in keinem Foto zu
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

<!-- ABSCHNITT_4_BEFUND -->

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

<!-- ABSCHNITT_6 -->

## Anhang: Dateien und Werkzeuge der Probe

| Pfad | Was |
|---|---|
| `tal/index.html` | Probeseite (Import-Map: `three` → `lib/`, `js/world/terrain.js` → `tal/src/spiel/terrain_tal.js`, Spender-`frame.js` → `tal/src/pv/frame.js`) |
| `tal/src/tal.js` | Aufbau wie `main.js` des Spenders + Spielfigur, Steuerung, Kamera, Tiere, Blumen, Insekten; Stufen und Hebel per URL |
| `tal/src/insekten.js` | Insect-World-Arten spieltauglich (Transmission aus, Verschmelzen, Alpha, Licht, Flügelschlag) |
| `tal/src/spiel/terrain_tal.js` | Boden des Tals für das Spiel (Ursprung je Ort) |
| `tal/src/pv/` | geänderte Spender-Kopien (`frame.js`, Arbeits-Thread) |
| `tal/ref/painted-valley/` | Spender unverändert (+ `HERKUNFT.md`) |
| `tal/tools/probe.py` | Fotos + Messung auf rog (eigener HTTP-Server, frischer Browser je Aufruf, Hänger-Statistik) |
| `tal/tools/jobs_machen.py` | erzeugt die Job-Listen (Fotos, Tempo, Hebel, gebackener Himmel) |
| `tal/tools/backen.py` | backt Wolken und Berge auf rog zu `tal/assets/himmel/<name>/` |
| `tal/tools/groesse.mjs` | Downloadgröße statisch (Import-Graph + Assets, gzip) |
| `tal/tools/jpg.py` | PNG → JPG ≤ 300 KB (auch nebeneinander) |
| `tal/tools/port_insektenwelt.mjs` | Typ-Strip-Port der Insect-World-Builder |
| `tal/tools/shot_url.py`, `rog_frei.ps1` | Basis-Messung / Belegt-Prüfung auf rog |
