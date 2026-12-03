#!/usr/bin/env python3
"""Fotos und Bildraten fremder WebGL-Seiten auf einem Rechner mit Grafikkarte (rog). Aufruf: python shot_url.py jobs.json outdir
jobs.json = [{"name","url","size":[w,h],"dpr":1,"mobile":false,"wait":"JS-Bedingung","pre":"JS vor dem Foto","settle":ms,"fps":sek,"timeout":s}]"""
import json, os, sys, time
from playwright.sync_api import sync_playwright

MEASURE = r"""async (sec)=>{
 const c=(window.__tg&&__tg.renderer)?__tg.renderer.getContext():(()=>{const cv=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];return cv&&(cv.getContext('webgl2')||cv.getContext('webgl'))})();
 const t=[];let last=performance.now();const end=last+sec*1000;
 await new Promise(d=>{const f=()=>{c&&c.finish();const n=performance.now();t.push(n-last);last=n;n<end?requestAnimationFrame(f):d()};requestAnimationFrame(f)});
 t.sort((a,b)=>a-b);const m=t.reduce((a,b)=>a+b,0)/t.length;
 return {fps:+(1000/m).toFixed(1),p50:+t[t.length>>1].toFixed(1),p99:+t[Math.floor(t.length*.99)].toFixed(1),frames:t.length,puffer:c?[c.drawingBufferWidth,c.drawingBufferHeight]:null}}"""
RENDERER = r"""(()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'}catch(x){return 'Fehler '+x}})()"""

jobs = json.load(open(sys.argv[1], encoding='utf-8'))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
res = []
with sync_playwright() as p:
    for j in jobs:
        # je Seite ein frischer Browser (ein gemeinsamer GPU-Prozess sammelt sonst den Grafikspeicher aller Seiten an)
        # vsync aus nur für Bildraten-Messungen (Schutz des rog nach dem Ausfall am 03.12. 20:37)
        br = p.chromium.launch(headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] + (['--disable-gpu-vsync', '--disable-frame-rate-limit'] if j.get('fps') else []))
        r = {'name': j['name'], 'url': j['url'], 'console': []}
        t0 = time.time()
        try:
            w, h = j.get('size', [1280, 720])
            cx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=j.get('dpr', 1), has_touch=bool(j.get('mobile')), is_mobile=bool(j.get('mobile')))
            pg = cx.new_page()
            alle = j.get('konsole') == 'alle'
            pg.on('console', lambda m, r=r, alle=alle: r['console'].append((m.type + ': ' if alle else '') + m.text[:300]) if (alle or m.type == 'error') and len(r['console']) < (40 if alle else 8) else None)
            pg.on('pageerror', lambda e, r=r: r['console'].append('pageerror ' + str(e)[:200]) if len(r['console']) < 8 else None)
            pg.goto(j['url'], wait_until='domcontentloaded', timeout=90000)
            try:
                pg.wait_for_function(j.get('wait', 'document.readyState==="complete"'), timeout=j.get('timeout', 150) * 1000, polling=500)
                r['wait'] = 'ok'
            except Exception as e:
                r['wait'] = 'TIMEOUT'
            r['bereit_s'] = round(time.time() - t0, 1)
            if not res:
                r['renderer'] = pg.evaluate(RENDERER)
            if j.get('pre'):
                try:
                    r['pre'] = pg.evaluate('(async()=>{' + j['pre'] + '})()')
                except Exception as e:
                    r['pre'] = 'FEHLER ' + str(e)[:200]
            pg.wait_for_timeout(j.get('settle', 1500))
            f = os.path.join(out, j['name'] + '.png')
            pg.screenshot(path=f)
            r['foto'] = f
            if j.get('nach_foto'):
                try:
                    r['nach_foto'] = pg.evaluate('(async()=>{' + j['nach_foto'] + '})()')
                except Exception as e:
                    r['nach_foto'] = 'FEHLER ' + str(e)[:200]
            if j.get('fps'):
                r['fps'] = pg.evaluate(MEASURE, min(2.6, j['fps']))  # Schonregel rog: höchstens 3 s vsync aus am Stück
            if j.get('post'):
                r['post'] = pg.evaluate('(()=>{try{return ' + j['post'] + '}catch(x){return "Fehler "+x}})()')
            cx.close()
        except Exception as e:
            r['fehler'] = str(e)[:300]
        try:
            br.close()
        except Exception:
            pass
        r['t'] = round(time.time() - t0, 1)
        res.append(r)
        print(json.dumps(r, ensure_ascii=True), flush=True)
json.dump(res, open(os.path.join(out, 'bericht.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
