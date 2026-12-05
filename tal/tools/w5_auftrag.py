#!/usr/bin/env python3
# W5 – Foto-Aufträge für den Mac (mac_foto.py). Messwerte stehen in den Rückgaben der Schritte („vor“, ≤ 500 Zeichen),
# damit ein abgebrochener Lauf (Speicherdruck am Mac) die schon gemessenen Werte behält.
#   start <w5:0|1>   erster Start (Zwischenspeicher leer), dann Neuladen (zweiter Start) – Zeiten je Abschnitt
#   sicht            Startblick je Welt: Bäume außerhalb des Bildes aus/an (Bildpaar aus demselben eingefrorenen Bild),
#                    Aufrufe/Dreiecke, GPU-Zeit je Bild (falls EXT_disjoint_timer_query_webgl2)
# Aufruf: python3 tal/tools/w5_auftrag.py start 1 > tal/fotos/w5/auftraege/w5_r3_start.json
import json, sys

BASIS = 'https://drpeterkalmar.github.io/spiele-probe/wiese-talspiel/?welt=tal&q=handy&nosw&bild&tonlos'
FERTIG = "window.__talKern&&__talKern.fertig===true&&window.__app&&__app.frames>2"
# kompakte Zeiten (Kürzel: b=bereitMs, n=seit Navigation, bw=Boden warten, bo=Boden/Feld, ba=Bau, hw=Himmel warten,
# sh=Shader, vw=Vorwärmen, hi=Himmel gesamt, wk=Boden-Worker, c=Zwischenspeicher, l=Laden ms, r=Rechnen ms, t=Threads)
ZEITEN = ("(()=>{const K=__talKern,t=K.timings,w=t.w5||{},c=w.cache||{};const g=__app.renderer.r.getContext();return JSON.stringify({"
          "b:t.bereitMs,n:t.bereitSeitNavigation,bw:t.bodenWarten,bo:t.boden,ba:t.bau,hw:t.himmelWarten,sh:t.shader,vw:t.vorwaermen,hi:t.himmelMs,wk:t.bodenWorkerMs,"
          "c:Object.values(c).map(x=>x[0]).join(''),l:w.ladeMs,r:w.rechneMs,t:w.teile,vb:t.w5vorwaermBilder,hc:navigator.hardwareConcurrency,"
          "tq:!!g.getExtension('EXT_disjoint_timer_query_webgl2'),f:(window.__errors||[]).length+K.fehler.length,st:K.stufe})})()")

def start(w5):
    q = BASIS + ('' if w5 == '1' else '&w5=0')
    return {
        'id': f'w5-start{w5}', 'url': q, 'bedingung': FERTIG, 'warte_s': 70, 'abstand_ms': 200,
        'breite': 844, 'hoehe': 390, 'dpr': 1.5, 'handy': True, 'qualitaet': 0.7, 'quelle': 'canvas',
        'schritte': [
            {'name': 'erst', 'vor': ZEITEN},
            {'name': 'zweit_bau', 'vor': "(sessionStorage.w5erst=" + ZEITEN + ",window.__alt=1,setTimeout(()=>location.reload(),30),1)",
             'bedingung': "!window.__alt&&" + FERTIG, 'warte_s': 60},
            {'name': 'zweit', 'vor': ZEITEN},
        ],
        'info': "({erst:sessionStorage.w5erst||null,zweit:" + ZEITEN + ",gemerkt:__talKern.timings.w5&&__talKern.timings.w5.gemerkt||null})",
    }

if __name__ == '__main__':
    art = sys.argv[1] if len(sys.argv) > 1 else 'start'
    if art == 'start':
        print(json.dumps(start(sys.argv[2] if len(sys.argv) > 2 else '1'), ensure_ascii=False, indent=1))
