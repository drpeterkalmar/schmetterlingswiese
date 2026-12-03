#!/usr/bin/env python3
"""Tal-Probe auf dem Rechner mit Grafikkarte (rog): eigener HTTP-Server über dem Arbeitsbaum, Fotos, Bildraten,
Startzeit, Downloadgröße, Hänger-Diagnose. Aufruf (im Arbeitsbaum): python tal/tools/probe.py jobs.json ausgabeordner

jobs.json = [{"name", "url" (relativ zum Arbeitsbaum, z. B. "tal/index.html?q=hoch&foto=a"), "size":[w,h], "dpr":1,
              "mobile":false, "settle":ms, "fps":sek (Messfenster, 0 = keine Messung), "messungen":n (Fenster je
              Seitenaufbau, Median), "fenster":[[name, js], ...] (statt messungen: je Fenster vorher js ausführen,
              z. B. A/B-Wechsel eines Hebels zur Laufzeit), "start_fenster":true (ein Fenster direkt nach dem Laden),
              "runden":n (Seitenaufbauten), "pre":"JS vor dem Foto", "wait":"JS-Bedingung", "timeout":s,
              "foto":true, "touch":[[x, y, ms], ...] (CDP-Touch, danach "post"), "post":"JS-Ausdruck"}]

Schonregeln für den rog (nach dem Ausfall am 03.12. 17:37): ein Messfenster mit vsync aus dauert höchstens 3 s
(0,4 s Anlauf + höchstens 2,6 s Messung); zwischen den Fenstern steht die Zeichenschleife still (Tal: __tal.stop(),
andere Seiten: CDP Page.setWebLifecycleState frozen) und der Rechner hat `pause` s Ruhe. Mehrere Fenster je
Seitenaufbau statt vieler Seitenaufbauten; je Seitenaufbau ein frischer Browser.
Messregeln: vsync aus (--disable-gpu-vsync, --disable-frame-rate-limit), gl.finish() je Bild.
"""
import functools, http.server, json, os, socketserver, statistics, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# rog (Windows, AMD-Radeon): echte Grafikkarte über ANGLE/D3D11, vsync aus. Anderswo (Server ohne Grafikkarte):
# SwiftShader – nur für Fehlersuche und Bildaufbau, NICHT für Bildraten.
BROWSER_BASIS = (['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] if os.name == 'nt' else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']) + ['--mute-audio', '--enable-precise-memory-info']
# vsync aus NUR für Jobs mit Messfenstern (fps > 0). Fotos, Startzeiten und Backen laufen mit vsync (60 Hz): der rog ist am
# 03.12. um 20:37 hart ausgefallen (Kernel-Power 41), als ein Handy-Job ohne Synchronisierung mit vsync aus lief; davor
# Kontextverluste in den Stufen ohne Kantenglättung.
VSYNC_AUS = ['--disable-gpu-vsync', '--disable-frame-rate-limit']
BROWSER_ARGS = BROWSER_BASIS + VSYNC_AUS
VERLOREN = "(()=>{try{const R=(window.__tal&&__tal.renderer)||(window.__app&&__app.renderer&&__app.renderer.r);return !!(R&&R.getContext().isContextLost())}catch(e){return false}})()"
FENSTER_MAX = 2.6  # s Messung (+ 0,4 s Anlauf) = höchstens 3 s am Stück

# Ein Messfenster: Anlauf (verworfen), dann je Bild gl.finish() und Zeitstempel. Für jeden Hänger (> 50 ms) wird
# festgehalten, wo die Zeit blieb: tick = Rechenzeit der Spielschleife (Haupt-Thread), finish = Warten auf die
# Grafikkarte, rest = außerhalb von beidem (Browser/Compositor/GPU-Prozess vor dem Bild, Speicherbereinigung zwischen
# Aufgaben); neue_programme = in diesem Bild neu übersetzte Shader; heap_mb = Änderung des JS-Speichers.
MEASURE = r"""async ([sec, warm])=>{
 const T=window.__tal, R=(T&&T.renderer)||(window.__app&&__app.renderer&&__app.renderer.r)||(window.__tg&&__tg.renderer);
 const c=R?R.getContext():null;
 const prog=()=>R&&R.info&&R.info.programs?R.info.programs.length:-1;
 const heap=()=>performance.memory?performance.memory.usedJSHeapSize/1048576:0;
 const lt=[];let po=null;try{po=new PerformanceObserver(l=>{for(const e of l.getEntries())lt.push([e.startTime,e.duration])});po.observe({type:'longtask'})}catch(e){}
 await new Promise(d=>{const e=performance.now()+warm*1000;const f=()=>{c&&c.finish();performance.now()<e?requestAnimationFrame(f):d()};requestAnimationFrame(f)});
 if(T&&T.tz) T.tz.length=0;
 const t=[],H=[];let last=performance.now();const t0=last;const end=last+sec*1000;let p0=prog(),pa=p0,h0=heap(),ha=h0,nz=0;
 await new Promise(d=>{const f=()=>{const a=performance.now();c&&c.finish();const n=performance.now();const dt=n-last;t.push(dt);
   let tick=null;if(T&&T.tz){if(T.tz.length>nz)tick=T.tz[T.tz.length-1];nz=T.tz.length}
   const p1=prog(),h1=heap();
   if(dt>50&&H.length<12){const fin=n-a;H.push({bei_ms:Math.round(last-t0),ms:Math.round(dt),tick:tick==null?null:+tick.toFixed(1),finish:+fin.toFixed(1),rest:Math.round(dt-fin-(tick||0)),neue_programme:p1-p0,heap_mb:+(h1-h0).toFixed(1)})}
   p0=p1;h0=h1;last=n;n<end?requestAnimationFrame(f):d()};requestAnimationFrame(f)});
 if(po)po.disconnect();
 const ges=last-t0;const s=t.slice().sort((a,b)=>a-b);const m=ges/t.length;
 const h=t.filter(x=>x>50);const hs=h.reduce((a,b)=>a+b,0);
 const r={fps:+(1000/m).toFixed(1),p50:+s[s.length>>1].toFixed(2),p90:+s[Math.floor(s.length*.9)].toFixed(2),p99:+s[Math.floor(s.length*.99)].toFixed(2),max:+s[s.length-1].toFixed(1),frames:t.length,sek:+(ges/1000).toFixed(2),
  haenger:h.length,haenger_ms:Math.round(hs),fps_ohne_haenger:+((t.length-h.length)/Math.max(1e-3,(ges-hs)/1000)).toFixed(1),puffer:c?[c.drawingBufferWidth,c.drawingBufferHeight]:null,
  haenger_liste:H,programme_neu:prog()-pa,heap_mb:+(heap()-ha).toFixed(1),programme:prog(),
  longtasks:lt.filter(x=>x[0]+x[1]>=t0&&x[0]<=last).map(x=>[Math.round(x[0]-t0),Math.round(x[1])]).slice(0,12)};
 if(T&&T.tz&&T.tz.length){const z=T.tz.slice().sort((a,b)=>a-b);r.tick_p50=+z[z.length>>1].toFixed(2);r.tick_p99=+z[Math.floor(z.length*.99)].toFixed(2);r.tick_max=+z[z.length-1].toFixed(1);}
 if(T&&T.info){const i=T.info();r.calls=i.calls;r.tris=i.tris;}
 if(window.__passZeit){r.pass_lang=__passZeit.filter(x=>x[0]>=t0-1&&x[0]<=last).map(x=>[Math.round(x[0]-t0),x[1],x[2]]).slice(0,16);}
 return r}"""
DOWNLOAD = r"""(()=>{const e=performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'));
 let tr=0,body=0;const big=[];for(const r of e){tr+=r.transferSize||0;body+=r.decodedBodySize||r.encodedBodySize||0;big.push([r.name.replace(location.origin,''),r.decodedBodySize||0])}
 big.sort((a,b)=>b[1]-a[1]);return {dateien:e.length,transferBytes:tr,bodyBytes:body,groesste:big.slice(0,8)}})()"""
RENDERER = r"""(()=>{try{const R=(window.__tal&&__tal.renderer)||(window.__app&&__app.renderer&&__app.renderer.r)||(window.__tg&&__tg.renderer);
 const g=R?R.getContext():document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');
 return (e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?')+(g.getExtension('KHR_parallel_shader_compile')?'':' [ohne KHR_parallel_shader_compile]')+(g.isContextLost()?' [VERLOREN]':'')}catch(x){return 'Fehler '+x}})()"""
BILDER = "(window.__tal&&__tal.tz?__tal.tz.length:0)+(window.__app&&__app.frames||0)"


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


PARKEN = """(()=>{window.__rafOrig=window.__rafOrig||window.requestAnimationFrame.bind(window);window.__parkiert=[];
 window.requestAnimationFrame=(cb)=>{window.__parkiert.push(cb);return 0}})()"""
WEITER = """(()=>{if(!window.__rafOrig)return;window.requestAnimationFrame=window.__rafOrig;const p=window.__parkiert||[];window.__parkiert=[];
 for(const cb of p)window.__rafOrig(cb)})()"""


class Schleife:
    """Zeichenschleife anhalten/fortsetzen: Tal über __tal.stop/start, andere Seiten (Wiese) durch Parken ihres
    nächsten requestAnimationFrame (CDP Page.setWebLifecycleState 'frozen' hielt die Wiese im ersten Lauf nicht an:
    ~500 Bilder je 1,5-s-Pause)."""

    def __init__(self, pg, cx):
        self.pg, self.tal = pg, pg.evaluate('!!(window.__tal && __tal.start)')

    def stop(self):
        self.pg.evaluate('__tal.stop()' if self.tal else PARKEN)

    def weiter(self):
        self.pg.evaluate('__tal.start()' if self.tal else WEITER)


def fenster(pg, sch, sek, js=None):
    sch.weiter()
    if js:
        pg.evaluate('(()=>{' + js + '})()')
    try:
        m = pg.evaluate(MEASURE, [min(sek, FENSTER_MAX), 0.4])
    finally:
        sch.stop()
    return m


def zusammen(ms):
    """Median über Messfenster (Bilder/s, p50, p99, ...)."""
    out = {}
    for k in ('fps', 'p50', 'p90', 'p99', 'max', 'fps_ohne_haenger', 'tick_p50', 'tick_p99', 'calls', 'tris'):
        v = [m[k] for m in ms if isinstance(m.get(k), (int, float))]
        out[k] = statistics.median(v) if v else None
    out['haenger'] = sum(m.get('haenger', 0) for m in ms)
    out['frames'] = sum(m.get('frames', 0) for m in ms)
    out['puffer'] = next((m.get('puffer') for m in ms if m.get('puffer')), None)
    out['fps_alle'] = [m.get('fps') for m in ms]
    return out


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
    os.makedirs(out, exist_ok=True)
    srv = Server(('127.0.0.1', 0), functools.partial(Leise, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d/' % port
    res = []
    t_lauf = time.time()
    print(json.dumps({'vorab_gewartet_s': warte_frei()}), flush=True)
    stopp = False
    with sync_playwright() as p:
        for j in jobs:
            if stopp:
                print(json.dumps({'abbruch': 'Kontextverlust im vorigen Job, Lauf beendet', 'uebersprungen': j['name']}), flush=True)
                continue
            runden = j.get('runden', 1)
            r = {'name': j['name'], 'url': j['url'], 'size': j.get('size', [1280, 720]), 'dpr': j.get('dpr', 1), 'mobile': bool(j.get('mobile')), 'runden': []}
            for k in range(runden):
                rr = {'console': []}
                rr['gewartet_s'] = warte_frei()
                # je Aufruf ein frischer Browser: sonst sammelt der eine GPU-Prozess den Grafikspeicher aller Seiten an
                # (erster Lauf: Kontextverlust und Rückfall auf Software-Zeichnen nach dem dritten Aufruf).
                # "profil": dauerhaftes Browser-Profil (Runde 1 = Erststart mit leerem Shader-Cache, ab Runde 2 =
                # Wiederkehr mit dem Shader-Cache auf der Platte, wie beim zweiten Öffnen am Handy)
                w, h = r['size']
                opts = dict(viewport={'width': w, 'height': h}, device_scale_factor=r['dpr'], has_touch=r['mobile'], is_mobile=r['mobile'])
                args = BROWSER_ARGS if j.get('fps', 0) else BROWSER_BASIS
                if j.get('profil'):
                    import shutil
                    pdir = os.path.join(out, 'profil_' + j['profil'])
                    if k == 0:
                        shutil.rmtree(pdir, ignore_errors=True)
                    br = p.chromium.launch_persistent_context(pdir, headless=True, args=args, **opts)
                else:
                    br = p.chromium.launch(headless=True, args=args)
                t0 = time.time()
                try:
                    cx = br if j.get('profil') else br.new_context(**opts)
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
                    sch = Schleife(pg, cx)
                    if j.get('pre'):
                        try:
                            rr['pre'] = pg.evaluate('(async()=>{' + j['pre'] + '})()')
                        except Exception as e:
                            rr['pre'] = 'FEHLER ' + str(e)[:200]
                    sek = j.get('fps', 0)
                    if sek and j.get('start_fenster', True):
                        rr['start'] = fenster(pg, sch, sek)  # direkt nach dem Laden: Hänger beim Anlauf
                        if pg.evaluate(VERLOREN):
                            raise RuntimeError('Kontextverlust im Startfenster')
                        sch.weiter()
                        pg.wait_for_timeout(300)
                    else:
                        pg.wait_for_timeout(j.get('settle', 1200))
                    if j.get('foto', True) and k == 0:
                        f = os.path.join(out, j['name'] + '.png')
                        pg.screenshot(path=f)
                        rr['foto'] = f
                    if j.get('touch'):
                        cdp = cx.new_cdp_session(pg)
                        zust = "window.__tal ? {yaw:+__tal.player.yaw.toFixed(3), y:+__tal.player.pos.y.toFixed(2), x:+__tal.player.pos.x.toFixed(2), z:+__tal.player.pos.z.toFixed(2)} : null"
                        rr['touch'] = [{'vor': pg.evaluate(zust)}]
                        for x, y, ms in j['touch']:
                            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                            pg.wait_for_timeout(ms)
                            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                            rr['touch'].append({'xy': [x, y], 'ms': ms, 'nach': pg.evaluate(zust)})
                    sch.stop()
                    if sek:
                        liste = j.get('fenster') or [['m%d' % (i + 1), None] for i in range(j.get('messungen', 3))]
                        rr['messungen'] = []
                        for nm, js in liste:
                            b0 = pg.evaluate(BILDER)
                            pg.wait_for_timeout(int(j.get('pause', 1.5) * 1000))
                            ruhe = pg.evaluate(BILDER) - b0  # Bilder während der Pause (0 = Schleife stand still)
                            m = fenster(pg, sch, sek, js)
                            m['name'], m['bilder_in_pause'] = nm, ruhe
                            rr['messungen'].append(m)
                            if pg.evaluate(VERLOREN):
                                raise RuntimeError('Kontextverlust nach Fenster ' + nm)
                            print(json.dumps({'job': j['name'], 'fenster': nm, 'fps': m.get('fps'), 'p50': m.get('p50'), 'p99': m.get('p99'), 'haenger': m.get('haenger'), 'calls': m.get('calls'), 'ruhe': ruhe}, ensure_ascii=True), flush=True)
                        rr['fps'] = zusammen([m for m in rr['messungen'] if not j.get('fenster')] or rr['messungen'])
                    rr['info'] = pg.evaluate('window.__tal ? __tal.info() : null')
                    if k == 0:
                        rr['download'] = pg.evaluate(DOWNLOAD)
                    if j.get('post'):
                        rr['post'] = pg.evaluate('(()=>{try{return ' + j['post'] + '}catch(x){return "Fehler "+x}})()')
                    if not j.get('profil'):
                        cx.close()
                except Exception as e:
                    rr['fehler'] = str(e)[:300]
                try:
                    br.close()
                except Exception:
                    pass
                rr['t'] = round(time.time() - t0, 1)
                r['runden'].append(rr)
                if 'Kontextverlust' in str(rr.get('fehler')) or any('CONTEXT_LOST' in c for c in rr['console']):
                    stopp = True  # Schutz des rog: nach einem Kontextverlust keine weiteren Seiten in diesem Lauf
                st = rr.get('start') or {}
                print(json.dumps({'name': j['name'], 'runde': k, 'wait': rr.get('wait'), 'bereit_s': rr.get('bereit_s'), 'bereitMs': (rr.get('timings') or {}).get('bereitMs'), 'gpu': (rr.get('gpu') or '')[:60],
                                  'fps': {x: (rr.get('fps') or {}).get(x) for x in ('fps', 'p50', 'p99', 'haenger', 'calls')}, 'start': {x: st.get(x) for x in ('fps', 'haenger', 'max')},
                                  'errors': rr.get('errors'), 'console': rr.get('console')[:3], 'fehler': rr.get('fehler'), 't': rr['t']}, ensure_ascii=True), flush=True)
            res.append(r)
            json.dump(res, open(os.path.join(out, 'bericht.json' if '--teil' not in sys.argv else 'bericht_teil%s.json' % sys.argv[sys.argv.index('--teil') + 1].replace('/', 'von')), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    srv.shutdown()
    print(json.dumps({'lauf_s': round(time.time() - t_lauf)}), flush=True)


if __name__ == '__main__':
    main()
