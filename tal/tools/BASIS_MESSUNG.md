# Basis-Messung 03.12.2026 (rog, AMD Radeon iGPU 0x1681, Chromium headless, D3D11, vsync aus, gl.finish je Bild)

Werkzeug: `tal/tools/shot_url.py jobs.json outdir` (Jobs: `jobs_vorlage.json`). Fotos: `tal/fotos/vorlage/`.

| Seite | Format | Bilder/s (Mittel) | p50 | p99 | Befund |
|---|---|---|---|---|---|
| Painted Valley live, quality=high | 1280×720, dpr 1 | 34,4 | 24,6 ms | 105,8 ms | Bild korrekt (pv_high.png) |
| Painted Valley live, quality=medium | 1280×720, dpr 1 | 48,7 | 18,9 ms | 56,5 ms | Bild korrekt |
| Painted Valley live, quality=low | 1280×720, dpr 1 | (149,1) | 2,9 ms | 23,2 ms | **Bild leer** (nur Löschfarbe, pv_low.png) – Zahl ungültig |
| Painted Valley live, quality=low | 844×390, dpr 3, Handy-Emulation | (56,8) | 17,5 ms | 19,4 ms | **Seite kaputt** (weiß, Absturz-Symbol, Puffer 0×0) – Zahl ungültig |
| Schmetterlingswiese 3.2.0 live, Startbild | 1280×720, dpr 1 | 301 | 3,3 ms | 3,9 ms | Welt hinter dem Titel sichtbar, keine Mission |
| Schmetterlingswiese 3.2.0 live, Startbild | 844×390, dpr 3 (Puffer 1688×780) | 217,6 | 4,5 ms | 7,1 ms | wie oben |

Bereit-Zeit Painted Valley (Laden + Vorab-Malen von Wolken und Bergen): 8,5–14,4 s auf rog.
