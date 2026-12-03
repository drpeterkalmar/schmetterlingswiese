#!/usr/bin/env python3
"""Tal-Probe auf dem Rechner mit Grafikkarte (rog): eigener HTTP-Server über dem Arbeitsbaum, Fotos, Bildraten,
Startzeit, Downloadgröße. Aufruf (im Arbeitsbaum): python tal/tools/probe.py jobs.json ausgabeordner [--runden 3]

jobs.json = [{"name", "url" (relativ zum Arbeitsbaum, z. B. "tal/index.html?q=hoch&foto=a"), "size":[w,h], "dpr":1,
              "mobile":false, "settle":ms, "fps":sek (0 = keine Messung), "runden":n (Seitenaufrufe, Median),
              "pre":"JS vor dem Foto", "wait":"JS-Bedingung", "timeout":s, "foto":true}]
Messregeln: vsync aus (--disable-gpu-vsync, --disable-frame-rate-limit), gl.finish() je Bild, je Messung n Aufrufe →
Median. Vor jedem Aufruf wird geprüft, ob ein anderer Headless-Chromium läuft (dann warten, höchstens 5 min).
"""
import functools, http.server, json, os, socketserver, statistics, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# rog (Windows, AMD-Radeon): echte Grafikkarte über ANGLE/D3D11, vsync aus. Anderswo (Server ohne Grafikkarte):
# SwiftShader – nur für Fehlersuche und Bildaufbau, NICHT für Bildraten.
BROWSER_ARGS = (['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] if os.name == 'nt' else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']) + ['--disable-gpu-vsync', '--disable-frame-rate-limit', '--mute-audio']

MEASURE = r"""async (sec)=>{
 const R=(window.__tal&&__tal.renderer)||(window.__app&&__app.renderer&&__app.renderer.r)||(window.__tg&&__tg.renderer);
 const c=R?R.getContext():null;
 if(window.__tal&&__tal.tz) __tal.tz.length=0;
 const t=[];let last=performance.now();const t0=last;const end=last+sec*1000;
 await new Promise(d=>{const f=()=>{c&&c.finish();const n=performance.now();t.push(n-last);last=n;n<end?requestAnimationFrame(f):d()};requestAnimationFrame(f)});
 const ges=last-t0;const s=t.slice().sort((a,b)=>a-b);const m=ges/t.length;
 const h=t.filter(x=>x>50);const hs=h.reduce((a,b)=>a+b,0);
 const r={fps:+(1000/m).toFixed(1),p50:+s[s.length>>1].toFixed(2),p90:+s[Math.floor(s.length*.9)].toFixed(2),p99:+s[Math.floor(s.length*.99)].toFixed(2),max:+s[s.length-1].toFixed(1),frames:t.length,
  haenger:h.length,haenger_ms:Math.round(hs),fps_ohne_haenger:+((t.length-h.length)/((ges-hs)/1000)).toFixed(1),puffer:c?[c.drawingBufferWidth,c.drawingBufferHeight]:null};
 if(window.__tal&&__tal.tz&&__tal.tz.length){const z=__tal.tz.slice().sort((a,b)=>a-b);r.tick_p50=+z[z.length>>1].toFixed(2);r.tick_max=+z[z.length-1].toFixed(1);}
 return r}"""
DOWNLOAD = r"""(()=>{const e=performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'));
 let tr=0,body=0;const big=[];for(const r of e){tr+=r.transferSize||0;body+=r.decodedBodySize||r.encodedBodySize||0;big.push([r.name.replace(location.origin,''),r.decodedBodySize||0])}
 big.sort((a,b)=>b[1]-a[1]);return {dateien:e.length,transferBytes:tr,bodyBytes:body,groesste:big.slice(0,8)}})()"""
RENDERER = r"""(()=>{try{const R=(window.__tal&&__tal.renderer)||(window.__app&&__app.renderer&&__app.renderer.r)||(window.__tg&&__tg.renderer);
 const g=R?R.getContext():document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');
 return (e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?')+(g.getExtension('KHR_parallel_shader_compile')?'':' [ohne KHR_parallel_shader_compile]')+(g.isContextLost()?' [VERLOREN]':'')}catch(x){return 'Fehler '+x}})()"""


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    request_queue_size = 128


class Leise(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def fremder_headless():
    """Anzahl fremder Headless-Chromium-Prozesse (Windows): alle mit headless/ms-playwright in der Befehlszeile, die
    nicht von diesem Python-Prozess abstammen (eigene Playwright-Prozesse zählen nicht). 0 auf anderen Systemen."""
    if os.name != 'nt':
        return 0
    ps = "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine | ConvertTo-Json -Compress"
    try:
        procs = json.loads(subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True, timeout=60).stdout or '[]')
    except Exception:
        return 0
    kinder = {}
    for q in procs:
        kinder.setdefault(q.get('ParentProcessId'), []).append(q.get('ProcessId'))
    meine, offen = set(), [os.getpid()]
    while offen:
        x = offen.pop()
        for c in kinder.get(x, []):
            if c not in meine:
                meine.add(c)
                offen.append(c)
    n = 0
    for q in procs:
        name, cmd = (q.get('Name') or '').lower(), (q.get('CommandLine') or '')
        if ('chrom' in name or 'headless' in name) and ('headless' in cmd or 'ms-playwright' in cmd) and q.get('ProcessId') not in meine:
            n += 1
    return n


def warte_frei(eigene=0):
    t0 = time.time()
    while time.time() - t0 < 300:
        n = fremder_headless()
        if n <= 0:
            return round(time.time() - t0)
        print(json.dumps({'warte': 'fremder Headless-Chromium', 'n': n}), flush=True)
        time.sleep(15)
    return -1


def main():
    jobs = json.load(open(sys.argv[1], encoding='utf-8'))
    out = sys.argv[2]
    if '--teil' in sys.argv:  # z. B. --teil 1/2: erste Hälfte der Jobs (kurze SSH-Läufe)
        i, n = map(int, sys.argv[sys.argv.index('--teil') + 1].split('/'))
        k = -(-len(jobs) // n)
        jobs = jobs[(i - 1) * k:i * k]
    if '--nur' in sys.argv:
        nur = set(sys.argv[sys.argv.index('--nur') + 1].split(','))
        jobs = [j for j in jobs if j['name'] in nur]
    runden_default = int(sys.argv[sys.argv.index('--runden') + 1]) if '--runden' in sys.argv else 1
    os.makedirs(out, exist_ok=True)
    srv = Server(('127.0.0.1', 0), functools.partial(Leise, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d/' % port
    res = []
    print(json.dumps({'vorab_gewartet_s': warte_frei()}), flush=True)
    with sync_playwright() as p:
        eigene = 0
        for j in jobs:
            runden = j.get('runden', runden_default)
            r = {'name': j['name'], 'url': j['url'], 'size': j.get('size', [1280, 720]), 'dpr': j.get('dpr', 1), 'mobile': bool(j.get('mobile')), 'runden': []}
            for k in range(runden):
                rr = {'console': []}
                rr['gewartet_s'] = warte_frei(eigene)
                # je Aufruf ein frischer Browser: sonst sammelt der eine GPU-Prozess den Grafikspeicher aller Seiten an
                # (erster Lauf: Kontextverlust und Rückfall auf Software-Zeichnen nach dem dritten Aufruf)
                br = p.chromium.launch(headless=True, args=BROWSER_ARGS)
                t0 = time.time()
                try:
                    w, h = r['size']
                    cx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=r['dpr'], has_touch=r['mobile'], is_mobile=r['mobile'])
                    pg = cx.new_page()
                    pg.on('console', lambda m, rr=rr: rr['console'].append(m.type + ': ' + m.text[:240]) if m.type in ('error', 'warning') and len(rr['console']) < 12 else None)
                    pg.on('pageerror', lambda e, rr=rr: rr['console'].append('pageerror ' + str(e)[:240]) if len(rr['console']) < 12 else None)
                    pg.goto(base + j['url'], wait_until='domcontentloaded', timeout=90000)
                    try:
                        pg.wait_for_function(j.get('wait', '(window.__tal && __tal.ready) || (window.__errors && __errors.length > 0)'), timeout=j.get('timeout', 120) * 1000, polling=200)
                        rr['wait'] = 'ok'
                    except Exception:
                        rr['wait'] = 'TIMEOUT'
                    rr['bereit_s'] = round(time.time() - t0, 2)
                    rr['errors'] = pg.evaluate('window.__errors || []')
                    rr['gpu'] = pg.evaluate(RENDERER)
                    rr['timings'] = pg.evaluate('window.__tal ? __tal.timings : (window.__tg ? __tg.timings : null)')
                    if j.get('pre'):
                        try:
                            rr['pre'] = pg.evaluate('(async()=>{' + j['pre'] + '})()')
                        except Exception as e:
                            rr['pre'] = 'FEHLER ' + str(e)[:200]
                    pg.wait_for_timeout(j.get('settle', 1500))
                    if j.get('canvas_foto') and k == 0:
                        # ohne Grafikkarte (SwiftShader): Bildschirm-Abgriff wartet ewig auf ein Bild, deshalb die
                        # Zeichenfläche direkt auslesen (Seite mit ?bild = preserveDrawingBuffer)
                        import base64
                        url = pg.evaluate("(async()=>{__tal.stop(); __tal.einBild(); await new Promise(r=>setTimeout(r,50)); return document.getElementById('view').toDataURL('image/png');})()")
                        f = os.path.join(out, j['name'] + '.png')
                        open(f, 'wb').write(base64.b64decode(url.split(',', 1)[1]))
                        rr['foto'] = f
                    elif j.get('foto', True) and k == 0:
                        f = os.path.join(out, j['name'] + '.png')
                        pg.screenshot(path=f)
                        rr['foto'] = f
                    if j.get('fps', 0):
                        pg.evaluate(MEASURE, 1.5)
                        rr['fps'] = pg.evaluate(MEASURE, j['fps'])
                    rr['info'] = pg.evaluate('window.__tal ? __tal.info() : null')
                    if k == 0:
                        rr['download'] = pg.evaluate(DOWNLOAD)
                    if j.get('post'):
                        rr['post'] = pg.evaluate('(()=>{try{return ' + j['post'] + '}catch(x){return "Fehler "+x}})()')
                    cx.close()
                except Exception as e:
                    rr['fehler'] = str(e)[:300]
                try:
                    br.close()
                except Exception:
                    pass
                rr['t'] = round(time.time() - t0, 1)
                r['runden'].append(rr)
                print(json.dumps({'name': j['name'], 'runde': k, 'wait': rr.get('wait'), 'bereit_s': rr.get('bereit_s'), 'gpu': (rr.get('gpu') or '')[:60], 'fps': rr.get('fps'), 'errors': rr.get('errors'), 'console': rr.get('console')[:3], 'fehler': rr.get('fehler')}, ensure_ascii=True), flush=True)
            fl = [x['fps']['fps'] for x in r['runden'] if x.get('fps')]
            p50 = [x['fps']['p50'] for x in r['runden'] if x.get('fps')]
            bt = [x['bereit_s'] for x in r['runden'] if x.get('wait') == 'ok']
            fo = [x['fps']['fps_ohne_haenger'] for x in r['runden'] if x.get('fps')]
            r['median'] = {'fps_ohne_haenger': statistics.median(fo) if fo else None, 'fps': statistics.median(fl) if fl else None, 'p50_ms': statistics.median(p50) if p50 else None, 'bereit_s': statistics.median(bt) if bt else None, 'fps_alle': fl, 'bereit_alle': bt}
            print(json.dumps({'name': j['name'], 'median': r['median']}, ensure_ascii=True), flush=True)
            res.append(r)
    srv.shutdown()
    name = 'bericht.json' if '--teil' not in sys.argv else 'bericht_teil%s.json' % sys.argv[sys.argv.index('--teil') + 1].replace('/', 'von')
    json.dump(res, open(os.path.join(out, name), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
