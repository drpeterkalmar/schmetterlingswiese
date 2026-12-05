# W5 – Tempo und Start (Notiz)

Zweig `talspiel`, Auftrag `pedidos/tal_umbau.md` (Etappe W5, Nachtrag 3: Reihenfolge Startzeit → Dreiecke → Automatik →
Umschalter → Schatten). Schalter wie W2–W4: `index.html?welt=tal`. Neu: `?w5=0` = Stand W4 (alle W5-Änderungen aus).
Ohne `?welt=tal` wird kein Tal-Modul geladen (unverändert seit W2).

**Stand:** in Arbeit (diese Notiz wird nach jedem Schritt ergänzt).

## Fotoläufe am Mac (höchstens 10)

| Nr. | Zeit | Auftrag | Zweck | Ergebnis |
|---|---|---|---|---|
| 1 | 18:00 | `w5_r1_basis.json` (Probe b952f95 = Code W4) | Startzeit vorher: erster Start + Neuladen | **abgebrochen_speicher** nach 17 s (Mac, nicht der Code), 1 Bild (Titel im Bau) |

## Messungen am Server (Node, nice 19, ohne Grafikkarte – nur relative Werte)

- Boden des Tals (`bakeRows`, 1280², ein Faden): 4,2 s; Ebene (`paintFloor(1024)`): 0,8 s.
- Bau-Teile (Node, Leinwand-Attrappe): `createField` 0,49 s, Hangkarte 0,07 s, `createTrees` 0,21 s,
  `createFarWoods` 0,66 s, **`createHorizon` 2,45 s**, `createStones` 0,04 s.
- Größen roh → gzip: Höhen 6,55 MB → 5,86 MB (Bytes nach Ebenen sortiert: 3,98 MB), Wuchs-Karte 6,55 → 2,06 MB,
  Ebene 4,19 → 0,75 MB.
- Bäume des Tals (Node-Zählung, Stufe handy, `karten` 0,5): 1 063 Bäume und Büsche, 27 InstancedMesh,
  **5 151 240 Dreiecke** je Bild ohne Sichtkegel-Test; davon Büsche (Art 7/8: 334 + 315 Stück) 2,78 Mio.
