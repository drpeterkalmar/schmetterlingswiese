#!/usr/bin/env python3
"""Erzeugt die Job-Listen für tal/tools/probe.py (Fotos, Tempo, Hebel) und shot_url.py (Painted-Valley-Diagnose).
Aufruf: python3 tal/tools/jobs_machen.py

Schonregeln rog (seit dem Ausfall 03.12. 17:37): Fenster höchstens 1280×720, Handyformat 844×390 mit dpr 1,5,
Messfenster höchstens 3 s (probe.py: 0,4 s Anlauf + 2,6 s), mehrere Fenster je Seitenaufbau, ein rog-Aufruf ≤ ~4 min
(deshalb je Liste höchstens ~6 Seitenaufbauten)."""
import json, os

H = os.path.dirname(__file__)
D = {'size': [1280, 720], 'dpr': 1, 'mobile': False}
M = {'size': [844, 390], 'dpr': 1.5, 'mobile': True}
HIDE = "document.head.insertAdjacentHTML('beforeend','<style>#hud,#ui,#zones,#guide,#stick,#touch,#bShow{display:none!important}</style>');"
W_SPIEL = 'window.__game && window.__app && __app.frames > 40'
FLUG = "__game.start('1-1','leicht'); await new Promise(r=>setTimeout(r,2500)); " + HIDE + " return __game.state().game;"
FENSTER = 2.6


def tal(name, q, fmt=D, fps=FENSTER, messungen=3, foto=True, settle=1200, diag=False, **kw):
    # diag=True: gl.finish() nach jedem Durchgang (tal.js ?diag=1). Ohne diese Synchronisierung lief im ersten Lauf
    # (tempo_D) die GPU-Warteschlange in Stufen ohne Kantenglättung voll: Bildzeiten von 1,5 ms, dann 3-s-Hänger,
    # einmal Kontextverlust. Mit diag=1 in 20 Fenstern kein einziger Hänger (haenger-Lauf).
    j = {'name': name, 'url': 'tal/index.html?' + q + ('&diag=1' if diag else ''), 'fps': fps, 'messungen': messungen, 'runden': 1, 'foto': foto, 'settle': settle, 'timeout': 150, **fmt}
    j.update(kw)
    return j


def wiese(name, flug, fmt=D):
    j = {'name': name, 'url': 'index.html?nosw', 'fps': FENSTER, 'messungen': 3, 'runden': 1, 'foto': True, 'settle': 2500 if not flug else 800, 'timeout': 90, 'wait': W_SPIEL, **fmt}
    if flug:
        j['pre'] = FLUG
    return j


# 1) Pflichtfotos (Stufe hoch, 1280×720) + Touch-Probe im Handyformat
fotos = [
    tal('foto_a', 'q=hoch&foto=a', fps=0), tal('foto_b', 'q=hoch&foto=b', fps=0), tal('foto_c', 'q=hoch&foto=c', fps=0),
    tal('foto_d', 'q=hoch&foto=d', fps=0), tal('foto_e', 'q=hoch&foto=e&stunde=19.7', fps=0),
    tal('foto_b_tallicht', 'q=hoch&foto=b&figlicht=tal', fps=0),
    # Touch: rechte Zone halten (drehen), dann obere Mitte halten (steigen); Spielmodus, nicht eingefroren
    tal('touch_H', 'q=handy', M, fps=0, foto=True, touch=[[780, 195, 900], [422, 40, 900]]),
]
# 2) Tempo: je Stufe ein Seitenaufbau mit Startfenster + 3 Messfenstern; dazu Flug (Kamera bewegt sich) und die Wiese
tempo_D = [tal('tal_hoch_D', 'q=hoch&foto=a'), tal('tal_mittel_D', 'q=mittel&foto=a'), tal('tal_niedrig_D', 'q=niedrig&foto=a'),
           tal('tal_handy_D', 'q=handy&foto=a'), tal('tal_handy_flug_D', 'q=handy', foto=False), wiese('wiese_flug_D', True)]
tempo_H = [tal('tal_hoch_H', 'q=hoch&foto=g', M), tal('tal_mittel_H', 'q=mittel&foto=g', M), tal('tal_niedrig_H', 'q=niedrig&foto=g', M),
           tal('tal_handy_H', 'q=handy&foto=g', M), tal('tal_handy_flug_H', 'q=handy', M, foto=False), wiese('wiese_flug_H', True, M)]
# 3) Hebel gegen die Stufe hoch (1280×720): was zur Laufzeit schaltbar ist (Malfinish, Tusche, Bloom, interne
#    Auflösung) im Wechsel A/B auf EINER Seite; Kantenglättung und Gras je eigener Seitenaufbau gegen eine Basis-Seite
B = "const f=__tal.frame; f.paint=3; f.ink=true; f.bloom=0.1; f.scale=1;"
WECHSEL = [('basis', ''), ('paint0', 'f.paint=0;'), ('paint1', 'f.paint=1;'), ('tusche0', 'f.ink=false;'), ('bloom0', 'f.bloom=0;'), ('skala07', 'f.scale=0.7;')]
fenster = [[n, B + js] for _ in range(2) for n, js in WECHSEL] + [['basis', B]]
HB = dict(diag=True, start_fenster=False)
hebel1 = [tal('hebel_laufzeit', 'q=hoch&foto=a', fenster=fenster, foto=False, **HB),
          tal('hebel_basis', 'q=hoch&foto=a', foto=False, **HB), tal('tal_mittel_D2', 'q=mittel&foto=a', foto=False, diag=True),
          tal('hebel_samples0', 'q=hoch&foto=a&samples=0', **HB)]
hebel2 = [tal('hebel_dichte04', 'q=hoch&foto=a&dichte=0.4', **HB), tal('hebel_ringe_handy', 'q=hoch&foto=a&ringe=handy', **HB),
          tal('hebel_ringe_knapp', 'q=hoch&foto=a&ringe=knapp', **HB), tal('hebel_basis2', 'q=hoch&foto=a', foto=False, **HB),
          tal('hebel_wolkenlive0', 'q=hoch&foto=a&wolkenLive=0', foto=False, **HB)]
# 2b) Hänger-Diagnose (?diag=1: gl.finish nach jedem Durchgang, Durchgänge > 40 ms mit Ziel): niedrig wiederholt,
#     niedrig mit Kantenglättung, mittel ohne Kantenglättung, handy wiederholt, hoch ohne Live-Wolken; dazu Abendfoto 20:12
haenger = [tal('hg_niedrig', 'q=niedrig&foto=a&diag=1', foto=False), tal('hg_niedrig_samples4', 'q=niedrig&foto=a&diag=1&samples=4', foto=False),
           tal('hg_mittel_samples0', 'q=mittel&foto=a&diag=1&samples=0', foto=False), tal('hg_handy', 'q=handy&foto=a&diag=1', foto=False),
           tal('hg_hoch_wolkenlive0', 'q=hoch&foto=a&diag=1&wolkenLive=0', foto=False), tal('foto_e2', 'q=hoch&foto=e&stunde=20.2', fps=0)]
# 5) gebackener Himmel (tal/tools/backen.py <name> "<parameter>")
#    Startzeit: Erststart (leeres Profil) und Wiederkehr (Shader-Cache auf der Platte) je mit und ohne gebackenen Himmel
gebacken = [tal('start_handy', 'q=handy&foto=a', fps=0, foto=False, profil='handy', runden=2),
            tal('start_handy_gebacken', 'q=handy&himmel=handy_1530&foto=a', fps=0, profil='handy_geb', runden=2),
            tal('start_hoch', 'q=hoch&foto=a', fps=0, foto=False, profil='hoch', runden=2)]

# 4) Painted Valley live, Leerbild bei quality=low: Malfinish und Kantenglättung getrennt schalten (paint ist ein
#    URL-Parameter des Spenders, samples hängt fest an quality), dazu Bildpuffer-Prüfung und alle Konsolenmeldungen
PV = 'https://01a1cd64361b77aabb85b391ef0c6f09-production.patchusercontent.com/?nosound&'
DIAG = ("const T=window.__tg; if(!T) return 'kein __tg'; const r=T.renderer, gl=r.getContext(), f=T.frame;\n"
        "const o={buf:[gl.drawingBufferWidth,gl.drawingBufferHeight], lost: gl.isContextLost(), samples: f.rtScene.samples, rt:[f.rtScene.width,f.rtScene.height], dpr: devicePixelRatio, paint: f.paint};\n"
        "o.err0=gl.getError(); r.setRenderTarget(f.rtScene); o.fb=gl.checkFramebufferStatus(gl.FRAMEBUFFER); r.setRenderTarget(null);\n"
        "try{ const b=new Uint16Array(4); r.readRenderTargetPixels(f.rtScene,o.rt[0]>>1,o.rt[1]>>1,1,1,b); o.pxScene=Array.from(b).map(v=>+T.THREE.DataUtils.fromHalfFloat(v).toFixed(3));}catch(e){o.pxErr=String(e).slice(0,160)}\n"
        "o.err2=gl.getError(); o.calls=r.info.render.calls; o.tris=r.info.render.triangles; o.timings=T.timings; o.keys=Object.keys(T).slice(0,40);\n"
        "return o;")
diag = [{'name': n, 'url': PV + q, 'wait': 'window.__tg && __tg.ready', 'timeout': 90, 'settle': 2000, 'konsole': 'alle', 'nach_foto': DIAG, **fmt}
        for n, q, fmt in [('pv_low_D', 'dpr=1&quality=low', D), ('pv_low_paint2_D', 'dpr=1&quality=low&paint=2', D),
                          ('pv_medium_paint0_D', 'dpr=1&quality=medium&paint=0', D), ('pv_medium_D', 'dpr=1&quality=medium', D),
                          ('pv_low_H', 'quality=low', M)]]

# 2c) Tempo mit diag=1 (Messverfahren nach dem haenger-Lauf), Wiese unverändert
tempo_D2 = [tal(j['name'], j['url'].split('?', 1)[1], {k: j[k] for k in ('size', 'dpr', 'mobile')}, foto=j['foto'], diag=True) if j['url'].startswith('tal/') else j for j in tempo_D]
tempo_H2 = [tal(j['name'], j['url'].split('?', 1)[1], {k: j[k] for k in ('size', 'dpr', 'mobile')}, foto=j['foto'], diag=True) if j['url'].startswith('tal/') else j
            for j in [tempo_H[i] for i in (5, 0, 1, 2, 3)]]  # Wiese, hoch, mittel, dann die Stufen ohne Kantenglättung
for n, js in [('jobs_tempo_D2.json', tempo_D2), ('jobs_tempo_H2.json', tempo_H2), ('jobs_haenger.json', haenger), ('jobs_fotos.json', fotos), ('jobs_tempo_D.json', tempo_D), ('jobs_tempo_H.json', tempo_H), ('jobs_hebel1.json', hebel1),
              ('jobs_hebel2.json', hebel2), ('jobs_gebacken.json', gebacken), ('jobs_diag_pv.json', diag)]:
    for j in js:
        assert j['size'][0] * j['size'][1] <= 1280 * 720 and j.get('dpr', 1) <= 1.5 and j.get('fps', 0) <= FENSTER, j['name']
    json.dump(js, open(os.path.join(H, n), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(n, len(js), 'Jobs', sum(j.get('runden', 1) for j in js), 'Seitenaufbauten')
