#!/usr/bin/env python3
# W5 – Foto-Aufträge für den Mac (mac_foto.py). Messwerte stehen in den Rückgaben der Schritte („vor“, ≤ 500 Zeichen),
# damit ein abgebrochener Lauf (Speicherdruck am Mac) die schon gemessenen Werte behält.
#   start <w5:0|1>   erster Start (Zwischenspeicher leer), dann Neuladen (zweiter Start) – Zeiten je Abschnitt
#   sicht            Startblick je Welt: Bäume außerhalb des Bildes aus/an (Bildpaar aus demselben eingefrorenen Bild),
#                    Aufrufe/Dreiecke, GPU-Zeit je Bild (falls EXT_disjoint_timer_query_webgl2)
# Aufruf: python3 tal/tools/w5_auftrag.py start 1 > tal/fotos/w5/auftraege/w5_r3_start.json
import json, sys

BASIS = 'https://drpeterkalmar.github.io/spiele-probe/wiese-talspiel/?welt=tal&q=handy&nosw&bild&tonlos&auto=0'  # auto=0: Mac-Läufe ohne Automatik (Lauf 6: Bremse 30 Bilder/s + Last senkte die Pixeldichte)
FERTIG = "window.__talKern&&__talKern.fertig===true&&window.__app&&__app.frames>2"
# kompakte Zeiten (Kürzel: b=bereitMs, n=seit Navigation, bw=Boden warten, bo=Boden/Feld, ba=Bau, hw=Himmel warten,
# sh=Shader, vw=Vorwärmen, hi=Himmel gesamt, wk=Boden-Worker, c=Zwischenspeicher, l=Laden ms, r=Rechnen ms, t=Threads)
ZEITEN = ("(()=>{const K=__talKern,t=K.timings,w=t.w5||{},c=w.cache||{};const g=__app.renderer.r.getContext();return JSON.stringify({"
          "b:t.bereitMs,n:t.bereitSeitNavigation,bw:t.bodenWarten,bo:t.boden,ba:t.bau,hw:t.himmelWarten,sh:t.shader,vw:t.vorwaermen,hi:t.himmelMs,wk:t.bodenWorkerMs,"
          "c:Object.values(c).map(x=>x[0]).join(''),l:w.ladeMs,r:w.rechneMs,t:w.teile,s:w.stuecke?[w.stuecke.haupt,w.stuecke.threads,Math.round(w.stuecke.hauptMs)]:null,v:w.vorabMs,vb:t.w5vorwaermBilder,hc:navigator.hardwareConcurrency,"
          "tq:!!g.getExtension('EXT_disjoint_timer_query_webgl2'),f:(window.__errors||[]).length+K.fehler.length,st:K.stufe})})()")

def start(w5):
    q = BASIS + ('' if w5 == '1' else '&w5=0')
    return {
        'id': f'w5-start{w5}', 'url': q, 'bedingung': FERTIG, 'warte_s': 70, 'abstand_ms': 200,
        'breite': 844, 'hoehe': 390, 'dpr': 1.5, 'handy': True, 'qualitaet': 0.7, 'quelle': 'canvas',
        'schritte': [
            {'name': 'erst', 'vor': ZEITEN, 'bedingung': "__talKern.w5gemerkt===true||!__talKern.W5.an", 'warte_s': 15},
            {'name': 'zweit_bau', 'vor': "(sessionStorage.w5erst=" + ZEITEN + ",window.__alt=1,setTimeout(()=>location.reload(),30),1)",
             'bedingung': "!window.__alt&&" + FERTIG, 'warte_s': 60},
            {'name': 'zweit', 'vor': ZEITEN},
        ],
        'info': "({erst:sessionStorage.w5erst||null,zweit:" + ZEITEN + ",gemerkt:__talKern.timings.w5&&__talKern.timings.w5.gemerkt||null})",
    }

HELFER = r"""(window.W5h={log:[],
stopp(){__game.freeze(true);__app.darst.bereit=false;return true},
bilder(n){const f0=__app.frames;return new Promise(r=>{const c=()=>(__app.frames>=f0+n?r():setTimeout(c,20));c()})},
async gpu(n){__talKern.w5gpu(true);await W5h.bilder(4);__talKern.gpu.werte.length=0;await W5h.bilder(n);const w=__talKern.gpu.werte.slice().sort((a,b)=>a-b);__talKern.w5gpu(false);return w.length?+w[w.length>>1].toFixed(2):null},
async messe(tag,gpu){const K=__talKern,T=await import('./js/world/terrain.js'),p=__app.player.pos,s=K.U3.uTalSchatten.value[0];
const o={tag,c:K.proBild.calls,t:K.proBild.tris,b:K.baumStat.gezeichnet,hh:+(p.y-T.height(p.x,p.z)).toFixed(2),sr:+s.z.toFixed(2),sd:+s.w.toFixed(3),sicht:K.baumStat.an,sch:K.W5.schattenAn};
if(gpu)o.g=await W5h.gpu(24);W5h.log.push(o);return JSON.stringify(o)},
async tief(h){const pl=__app.player,T=await import('./js/world/terrain.js'),c=__app.camera,d=c.getWorldDirection(c.position.clone());
__game.freeze(false);const v=pl.pos.clone();v.y=T.height(v.x,v.z)+h;pl.reset(v,Math.atan2(d.x,d.z));const t0=__app.t;
await new Promise(r=>{const k=()=>(__app.t>t0+1.0?r():setTimeout(k,20));k()});W5h.stopp();await W5h.bilder(3);return 1}},1)"""

def sicht():
    q = BASIS
    start = "__game.state().level==='1-1'&&__game.state().game==='play'&&(window.__ts=window.__ts||__app.t)&&__app.t>window.__ts+1.5&&W5h.stopp()"
    return {
        'id': 'w5-sicht', 'url': q, 'bedingung': FERTIG, 'warte_s': 70, 'abstand_ms': 400,
        'breite': 844, 'hoehe': 390, 'dpr': 1.5, 'handy': True, 'qualitaet': 0.9, 'quelle': 'canvas',
        'schritte': [
            {'name': 'wiese_sicht_an', 'vor': "(document.head.insertAdjacentHTML('beforeend','<style>#hint,#toast,.mtoast{display:none!important}</style>')," + HELFER[1:-1] + ",__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile()),__game.start('1-1','leicht')," + ZEITEN + ")",
             'bedingung': start, 'warte_s': 20},
            {'name': 'wiese_sicht_aus', 'vor': "(async()=>{const a=await W5h.messe('sicht_an',1);__talKern.w5sicht(false);await W5h.bilder(3);return a})()"},
            {'name': 'schatten_w3_start', 'vor': "(async()=>{const a=await W5h.messe('sicht_aus',1);__talKern.w5sicht(true);__talKern.w5schatten(false);await W5h.bilder(3);return a})()"},
            {'name': 'schatten_w5_start', 'vor': "(async()=>{const a=await W5h.messe('schatten_w3_start',0);__talKern.w5schatten(true);await W5h.bilder(3);return a})()"},
            {'name': 'schatten_w5_tief', 'vor': "(async()=>{const a=await W5h.messe('schatten_w5_start',0);await W5h.tief(0.8);__talKern.w5schatten(true);await W5h.bilder(3);return a})()"},
            {'name': 'schatten_w3_tief', 'vor': "(async()=>{const a=await W5h.messe('schatten_w5_tief',0);__talKern.w5schatten(false);await W5h.bilder(3);return a})()"},
        ],
        'info': "(async()=>{await W5h.messe('schatten_w3_tief',0);return {log:W5h.log,erst:" + ZEITEN + "}})()",
    }

def pruefe_laengen(a):
    """gpu_foto.py verwirft vor/bedingung/info über 2000 Zeichen STILL (js_text) – Lauf 8 ging daran verloren"""
    for s in a['schritte']:
        for k in ('vor', 'bedingung'):
            assert len(s.get(k) or '') <= 2000, (s['name'], k, len(s[k]))
    assert len(a.get('info') or '') <= 2000 and len(a['url']) <= 600
    return a

KURZZEIT = "JSON.stringify((t=>({b:t.bereitMs,bw:t.bodenWarten,ba:t.bau,sh:t.shader,r:t.w5&&t.w5.rechneMs,t:t.w5&&t.w5.teile,st:__talKern.stufe}))(__talKern.timings))"

def schatten():
    """kurz (Speicherdruck am Mac): Schatten W5/W3 im Startblick, dann Bäume außerhalb des Bildes aus; GPU-Zeit je Zustand"""
    a = sicht()
    a['id'] = 'w5-schatten'
    st = a['schritte']
    a['schritte'] = [
        dict(st[0], name='w5_start', vor=st[0]['vor'].replace("," + ZEITEN + ")", ",1)")),  # Sichtprüfung an, Schatten W5
        {'name': 'schatten_w3_start', 'vor': "(async()=>{const a=await W5h.messe('w5_start',1);__talKern.w5schatten(false);await W5h.bilder(3);return a+'|'+" + KURZZEIT + "})()"},
        {'name': 'sicht_aus_w5', 'vor': "(async()=>{const a=await W5h.messe('schatten_w3_start',0);__talKern.w5schatten(true);__talKern.w5sicht(false);await W5h.bilder(3);return a})()"},
        {'name': 'schatten_w5_tief', 'vor': "(async()=>{const a=await W5h.messe('sicht_aus_w5',1);__talKern.w5sicht(true);await W5h.tief(0.8);__talKern.w5schatten(true);await W5h.bilder(3);return a})()"},
        {'name': 'schatten_w3_tief', 'vor': "(async()=>{const a=await W5h.messe('schatten_w5_tief',0);__talKern.w5schatten(false);await W5h.bilder(3);return a})()"},
    ]
    return a

if __name__ == '__main__':
    art = sys.argv[1] if len(sys.argv) > 1 else 'start'
    if art == 'start':
        print(json.dumps(pruefe_laengen(start(sys.argv[2] if len(sys.argv) > 2 else '1')), ensure_ascii=False, indent=1))
    elif art == 'schatten':
        print(json.dumps(pruefe_laengen(schatten()), ensure_ascii=False, indent=1))
    elif art == 'sicht':
        print(json.dumps(sicht(), ensure_ascii=False, indent=1))
