#!/usr/bin/env python3
"""Erzeugt die Job-Listen für tal/tools/probe.py (Fotos, Tempo-Tabelle, Hebel). Aufruf: python3 tal/tools/jobs_machen.py"""
import json, os

H = os.path.dirname(__file__)
D = {'size': [1280, 720], 'dpr': 1, 'mobile': False}
M = {'size': [844, 390], 'dpr': 3, 'mobile': True}
HIDE = "document.head.insertAdjacentHTML('beforeend','<style>#hud,#ui,#zones,#guide,#stick,#touch,#bShow{display:none!important}</style>');"
W_SPIEL = 'window.__game && window.__app && __app.frames > 40'
FLUG = "__game.start('1-1','leicht'); await new Promise(r=>setTimeout(r,2500)); " + HIDE + " return __game.state().game;"


def tal(name, q, fmt=D, fps=4, runden=3, foto=True, settle=1200, **kw):
    j = {'name': name, 'url': 'tal/index.html?' + q, 'fps': fps, 'runden': runden, 'foto': foto, 'settle': settle, 'timeout': 150, **fmt}
    j.update(kw)
    return j


def wiese(name, flug, fmt=D, runden=3):
    j = {'name': name, 'url': 'index.html?nosw&takt=0', 'fps': 4, 'runden': runden, 'foto': True, 'settle': 2500 if not flug else 800, 'timeout': 90, 'wait': W_SPIEL, **fmt}
    if flug:
        j['pre'] = FLUG
    return j


tempo = [
    wiese('wiese_start_D', False), wiese('wiese_flug_D', True),
    tal('tal_hoch_D', 'q=hoch&foto=a'), tal('tal_mittel_D', 'q=mittel&foto=a'), tal('tal_niedrig_D', 'q=niedrig&foto=a'),
    tal('tal_handy_D', 'q=handy&foto=a'), tal('tal_handy_flug_D', 'q=handy', foto=False),
    wiese('wiese_start_H', False, M), wiese('wiese_flug_H', True, M),
    tal('tal_hoch_H', 'q=hoch&foto=g', M), tal('tal_mittel_H', 'q=mittel&foto=g', M), tal('tal_niedrig_H', 'q=niedrig&foto=g', M),
    tal('tal_handy_H', 'q=handy&foto=g', M), tal('tal_handy_dpr15_H', 'q=handy&foto=g&dpr=1.5', M),
]
# mit dem auf dem rog gebackenen Himmel (tal/tools/backen.py handy_1530 "q=handy&stunde=15.5")
gebacken = [tal('tal_handy_gebacken_D', 'q=handy&himmel=handy_1530&foto=a'), tal('tal_handy_gebacken_H', 'q=handy&himmel=handy_1530&foto=g', M)]
hebel = [tal('hebel_' + n, 'q=handy&foto=a' + q, runden=3, foto=(n in ('basis', 'skala07', 'knapp', 'paint0', 'dichte02', 'voll')))
         for n, q in [('basis', ''), ('paint0', '&paint=0'), ('tusche0', '&tusche=0'), ('dichte02', '&dichte=0.2'), ('knapp', '&ringe=knapp'),
                      ('voll', '&ringe=voll'), ('skala07', '&skala=0.7'), ('skala05', '&skala=0.5'), ('samples4', '&samples=4'),
                      ('bloom', '&bloom=0.1'), ('ohnefig', '&insekten=0&tiere=0&blumen=0'), ('pvblumen', '&pvblumen=1'), ('karten1', '&karten=1'), ('bodenmalen0', '&bodenmalen=0')]]
fotos = [
    tal('foto_a', 'q=hoch&foto=a', fps=0, runden=1), tal('foto_b', 'q=hoch&foto=b', fps=0, runden=1),
    tal('foto_c', 'q=hoch&foto=c', fps=0, runden=1), tal('foto_d', 'q=hoch&foto=d', fps=0, runden=1),
    tal('foto_e', 'q=hoch&foto=e&stunde=19.7', fps=0, runden=1), tal('foto_g', 'q=handy&foto=g', M, fps=0, runden=1),
    tal('foto_b_cel', 'q=hoch&foto=b&tinte=1', fps=0, runden=1), tal('foto_b_ohne_tinte', 'q=hoch&foto=b&tinte=0', fps=0, runden=1),
    tal('foto_b_tallicht', 'q=hoch&foto=b&figlicht=tal', fps=0, runden=1), tal('foto_b_handy', 'q=handy&foto=b', fps=0, runden=1),
    tal('foto_a_punkte_alt', 'q=hoch&foto=a&punkte=alt', fps=0, runden=1),
    tal('foto_h_beide', 'q=hoch&foto=h', fps=0, runden=1), tal('foto_h_pvblumen', 'q=hoch&foto=h&blumen=0', fps=0, runden=1),
    tal('foto_h_wiesenblumen', 'q=hoch&foto=h&pvblumen=0', fps=0, runden=1), tal('foto_h_handy', 'q=handy&foto=h', fps=0, runden=1),
]
for n, js in [('jobs_tempo.json', tempo), ('jobs_hebel.json', hebel), ('jobs_fotos.json', fotos), ('jobs_gebacken.json', gebacken)]:
    json.dump(js, open(os.path.join(H, n), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(n, len(js), 'Jobs', sum(j.get('runden', 1) for j in js), 'Aufrufe')
