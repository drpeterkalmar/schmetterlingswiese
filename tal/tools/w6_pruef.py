#!/usr/bin/env python3
# W6 (4.0.0) Prüfungen im Testbrowser (SwiftShader, kleines Fenster): Rückfälle, Service-Worker/offline, Umstieg von
# 3.3.0, Startbild. Eigener Server im selben Prozess (127.0.0.1, gilt als sicherer Ursprung für Service-Worker), dessen
# Wurzel zur Laufzeit zwischen dem Stand von main (3.3.0) und dem Arbeitsbaum wechseln kann.
# Schritte (einzeln aufrufbar):
#   rueckfall   (2a) talfehler=webgl · (2b) talfehler=bau samt Knopf „nochmal versuchen“ · shader · haengt · Modul fehlt
#               · (2c) dreimal Neuladen im Bau → kein Rückfall · (2d)
#   absturz     (2c) zweimal abgestürzt (chrome://crash beendet den Renderer) → dritter Start alte Wiese
#   frisch      (3a) frische Installation, Tal bis „bereit“, zweiter Aufruf OFFLINE bis „bereit“ · (3d) ?welt=alt offline
#               · (3c) Nur-Fliegen-Seite tal/index.html unter dem neuen Service-Worker
#   umstieg     (3b) Stand von main (ALT, Standard ../w6-main33) mit Service-Worker und Profil + geschaffter Mission, dann
#               liefert derselbe Ursprung den Arbeitsbaum: Abrufe je Dokument (CDP loaderId) mit Fassung (Prüfsumme)
#   layout      (4) Startbild alte Wiese/Tal in 740×360, 915×412, 390×800: Rechtecke aller Teile, Einstellungen im Tal
# Aufruf NUR über browser_lauf.sh (Sperre, Speicher-Käfig):
#   ~/.hermes/profiles/fable/rogwait/browser_lauf.sh 3000 /home/hermes/standby/skript-venv/bin/python tal/tools/w6_pruef.py frisch
# Umgebung: PORT (8793), ALT (Ordner mit dem Stand von main), LOG, Q (Hebel fürs Tal im Testbrowser)
import base64, functools, hashlib, http.server, json, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ALT = os.environ.get('ALT', os.path.join(os.path.dirname(ROOT), 'w6-main33'))
PORT = int(os.environ.get('PORT', 8793))
BASE = f'http://127.0.0.1:{PORT}/'
LOG = os.environ.get('LOG', os.path.join(ROOT, 'tal/out/w6_pruef.log'))
QZ = os.environ.get('Q', 'q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0')
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
ERG = {'schritte': []}
T0 = time.time()
os.makedirs(os.path.dirname(LOG), exist_ok=True)

def log(*a):
    s = time.strftime('%H:%M:%S') + f' +{time.time() - T0:6.0f}s ' + ' '.join(str(x) for x in a)
    with open(LOG, 'a') as f: f.write(s + '\n')
    print(s, flush=True)

def schritt(name, ok, **d):
    ERG['schritte'].append({'schritt': name, 'ok': bool(ok), **d})
    log('SCHRITT', name, 'OK' if ok else 'FEHLER', json.dumps(d, ensure_ascii=False)[:1500])

# ---- Server mit umschaltbarer Wurzel, jede Anfrage protokolliert -------------------------------------------------
class Srv:
    wurzel = ROOT; name = 'neu'; anfragen = []
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript',
                      '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.css': 'text/css'}
    def translate_path(self, path):
        rel = path.split('?', 1)[0].split('#', 1)[0]
        return os.path.join(Srv.wurzel, *[p for p in rel.split('/') if p and p != '..'])
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600')  # wie GitHub Pages
        super().end_headers()
    def do_GET(self):
        Srv.anfragen.append((round(time.time() - T0, 1), Srv.name, self.path))
        super().do_GET()
class TS(http.server.ThreadingHTTPServer):
    request_queue_size = 128; daemon_threads = True; allow_reuse_address = True

def server_an():
    s = TS(('127.0.0.1', PORT), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

# ---- Seite mit Netz-Protokoll (CDP) --------------------------------------------------------------------------------
class Seite:
    def __init__(self, b, w=640, h=300, netz=False):
        self.ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
        self.pg = self.ctx.new_page()
        self.pg.set_default_timeout(120000)
        self.fehler, self.navs, self.req, self.netz = [], [], {}, None
        self.pg.on('pageerror', lambda e: self.fehler.append('PAGEERROR ' + str(e)[:300]))
        self.pg.on('console', lambda m: self.fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        self.pg.on('framenavigated', lambda f: self.navs.append((round(time.time() - T0, 1), f.url)) if f == self.pg.main_frame else None)
        if netz: self.netz_an()
    def netz_an(self):
        c = self.netz = self.ctx.new_cdp_session(self.pg)
        c.send('Network.enable', {'maxTotalBufferSize': 200_000_000, 'maxResourceBufferSize': 30_000_000})
        def rw(e): self.req[e['requestId']] = {'url': e['request']['url'], 'loader': e.get('loaderId'), 'typ': e.get('type'), 't': round(time.time() - T0, 1)}
        def rr(e):
            r = self.req.setdefault(e['requestId'], {}); r['status'] = e['response'].get('status'); r['sw'] = e['response'].get('fromServiceWorker'); r['typ'] = e.get('type', r.get('typ'))
        def lf(e): self.req.setdefault(e['requestId'], {})['fehler'] = e.get('errorText') + (' (abgebrochen)' if e.get('canceled') else '')
        def ok(e): self.req.setdefault(e['requestId'], {})['fertig'] = True
        c.on('Network.requestWillBeSent', rw); c.on('Network.responseReceived', rr); c.on('Network.loadingFailed', lf); c.on('Network.loadingFinished', ok)
    def koerper(self):
        """Inhalte fertiger Antworten holen (für die Fassung), solange Chrome sie noch hält"""
        for rid, r in list(self.req.items()):
            if r.get('fertig') and 'sha' not in r and self.netz:
                try:
                    b = self.netz.send('Network.getResponseBody', {'requestId': rid})
                    raw = base64.b64decode(b['body']) if b.get('base64Encoded') else b['body'].encode('utf-8')
                    r['sha'] = hashlib.sha256(raw).hexdigest()
                except Exception as e: r['sha'] = None
    def ev(self, js):
        return self.pg.evaluate(js)
    def warte(self, js, sek, takt=3, was='', zeig=None):
        ende = time.time() + sek; n = 0
        while time.time() < ende:
            try:
                if self.ev(js): return True
            except Exception as e: log('  (Abfrage)', str(e)[:120])
            if zeig and n % 10 == 0:
                try: log('  …', was, json.dumps(self.ev(zeig), ensure_ascii=False)[:300])
                except Exception: pass
            n += 1
            if self.netz: self.koerper()
            time.sleep(takt)
        log('  ZEITLIMIT', was or js[:80])
        return False
    def fehler_alle(self):
        try: w = self.ev('window.__errors || []') or []
        except Exception: w = []
        return self.fehler + ['WINDOW ' + str(e)[:300] for e in w]
    def zu(self):
        try: self.ctx.close()
        except Exception: pass

ZUSTAND = """(() => { const w = window.__welt || null, k = window.__talKern || null, a = window.__app;
  return { url: location.search, welt: w && w.welt, grund: w && w.grund, rueck: w && w.rueck, nachRueckfall: w && w.nachRueckfall,
    kannTal: w && w.kannTal, build: w && w.build, app: !!a, frames: a ? a.frames : 0, screen: a && a.ui ? a.ui.current : null,
    tal: k ? { fertig: k.fertig, text: k.text, k: +(k.fortschritt || 0).toFixed(2), fehler: k.fehler.slice(-3) } : null,
    knopf: (document.querySelector('.talgo') || {}).textContent || null, version: window.__game ? window.__game.version : null,
    ls: { welt: localStorage.getItem('wiese_welt'), rueck: localStorage.getItem('wiese_welt_rueck'), start: localStorage.getItem('wiese_welt_start') },
    sw: navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null }; })()"""
BEREIT = '!!(window.__talKern && window.__talKern.fertig)'
SPIEL = '!!(window.__app && window.__app.frames > 3)'

# ---- (2) Rückfälle --------------------------------------------------------------------------------------------------
def rueckfall(b):
    # (2a) Gerät kann das Tal nicht: sofort alte Wiese, kein Neuladen, kein Knopf
    s = Seite(b)
    s.pg.goto(BASE + 'index.html?nosw&talfehler=webgl', wait_until='commit')
    ok = s.warte(SPIEL, 300, was='alte Wiese')
    z = s.ev(ZUSTAND); f = s.fehler_alle()
    schritt('2a talfehler=webgl', ok and z['welt'] == 'alt' and z['grund'] == 'geraet' and not z['knopf'] and len(s.navs) == 1 and not z['tal'] and not f, zustand=z, navs=s.navs, fehler=f[:5])
    s.zu()
    # (2b) Bau scheitert: genau ein Neuladen in die alte Wiese, Knopf „nochmal versuchen“, der Versuch scheitert wieder → wieder genau eines
    s = Seite(b)
    s.pg.goto(BASE + 'index.html?nosw&talfehler=bau&' + QZ, wait_until='commit')
    ok = s.warte(f"location.search.includes('rueck=bau') && {SPIEL}", 400, was='Rückfall bau', zeig=ZUSTAND)
    time.sleep(3)
    z = s.ev(ZUSTAND); f = [x for x in s.fehler_alle() if 'talfehler=bau' not in x]
    schritt('2b talfehler=bau', ok and z['welt'] == 'alt' and z['nachRueckfall'] and 'nochmal' in (z['knopf'] or '') and len(s.navs) == 2 and json.loads(z['ls']['rueck'] or '{}').get('g') == 'bau',
            zustand=z, navs=s.navs, fehler=f[:5])
    n0 = len(s.navs)
    s.ev("document.querySelector('.talgo').click()")
    t = time.time()
    while time.time() - t < 400 and len(s.navs) < n0 + 2: s.pg.wait_for_timeout(2000)  # Ereignisse kommen nur während Playwright-Aufrufen
    ok2 = s.warte(f"location.search.includes('rueck=bau') && {SPIEL}", 300, was='neuer Versuch scheitert', zeig=ZUSTAND)
    time.sleep(8)  # schauen, ob noch etwas neu lädt
    z2 = s.ev(ZUSTAND)
    schritt('2b Knopf = neuer Versuch, scheitert wieder, genau ein Neuladen, keine Schleife', ok2 and z2['welt'] == 'alt' and len(s.navs) - n0 == 2, zustand=z2, navs=s.navs[n0:])
    # (2d) neue Build-Kennung: Merker einer anderen Kennung zählt nicht
    s.ev("localStorage.setItem('wiese_welt_rueck', JSON.stringify({ b: 'aaaaaaaaaa', g: 'bau', t: 1 }))")
    s.pg.goto(BASE + 'index.html?nosw&' + QZ, wait_until='commit')
    s.warte('!!window.__welt', 60)
    z3 = s.ev(ZUSTAND)
    schritt('2d Merker anderer Build-Kennung → Tal wird versucht', z3['welt'] == 'tal' and z3['grund'] in ('standard', 'wahl'), zustand=z3)  # nach dem Knopf ist die Wahl „tal“ gemerkt
    s.zu()
    # (2b) Shader-Fehler, hängender Bau, fehlendes Modul
    for name, url, route in [('shader', 'talfehler=shader', None), ('haengt', 'talfehler=haengt', None), ('laden', '', '**/tal_w4.js')]:
        s = Seite(b)
        if route: s.pg.route(route, lambda r: r.abort())
        s.pg.goto(BASE + 'index.html?nosw&' + (url + '&' if url else '') + QZ, wait_until='commit')
        ok = s.warte(f"location.search.includes('rueck={name}') && {SPIEL}", 600, was='Rückfall ' + name, zeig=ZUSTAND)
        time.sleep(3)
        z = s.ev(ZUSTAND)
        schritt('2b ' + name, ok and z['welt'] == 'alt' and len(s.navs) == 2 and 'nochmal' in (z['knopf'] or ''), zustand=z, navs=s.navs)
        s.zu()
    # (2c) dreimal im Bau neu geladen → kein Rückfall
    s = Seite(b)
    s.pg.goto(BASE + 'index.html?nosw&' + QZ, wait_until='commit')
    for i in range(3):
        s.warte('!!(window.__welt && window.__app)', 120); time.sleep(4)
        s.pg.reload(wait_until='commit')
    s.warte('!!(window.__welt && window.__app)', 120)
    z = s.ev(ZUSTAND)
    schritt('2c dreimal Neuladen im Bau → kein Rückfall', z['welt'] == 'tal' and z['grund'] == 'standard' and len(json.loads(z['ls']['start'] or '{"t":[]}')['t']) == 1, zustand=z)
    s.zu()

def absturz(b):
    # (2c) zweimal abgestürzt → dritter Start alte Wiese. Absturz = Renderer-Prozess der Seite hart beenden (SIGKILL, wie der
    # Speicher-Wächter des Handys): keine pagehide-/visibilitychange-Ereignisse. PID aus CDP SystemInfo (neue Renderer).
    # (chrome://crash brach im Testbrowser nur die Navigation ab, CDP Page.crash kehrte nicht zurück.)
    import signal
    s = Seite(b)
    bc = b.new_browser_cdp_session()
    renderer = lambda: {p['id'] for p in bc.send('SystemInfo.getProcessInfo')['processInfo'] if p.get('type') == 'renderer'}
    abgestuerzt = []
    for i in range(2):
        vorher = renderer()
        pg = s.ctx.new_page()
        pg.on('crash', lambda p, i=i: abgestuerzt.append(i + 1))
        pg.goto(BASE + 'index.html?nosw&' + QZ, wait_until='commit')
        t = time.time()
        while time.time() - t < 120 and not pg.evaluate('!!(window.__welt && window.__app)'): time.sleep(2)
        time.sleep(3)
        st = pg.evaluate("localStorage.getItem('wiese_welt_start')")
        neu = sorted(renderer() - vorher)
        for pid in neu:
            try: os.kill(pid, signal.SIGKILL)
            except Exception as e: log('  kill', pid, str(e)[:60])
        t = time.time()
        while time.time() - t < 20 and (i + 1) not in abgestuerzt: s.pg.wait_for_timeout(500)
        log('  Absturz', i + 1, 'Renderer', neu, 'Merker vorher', st, 'crash-Ereignis', (i + 1) in abgestuerzt)
    s.pg.goto(BASE + 'index.html?nosw&' + QZ, wait_until='commit')
    ok = s.warte(SPIEL, 300, was='dritter Start')
    z = s.ev(ZUSTAND)
    schritt('2c zweimal abgestürzt → alte Wiese', ok and abgestuerzt == [1, 2] and z['welt'] == 'alt' and z['grund'] == 'rueckfall:absturz' and 'nochmal' in (z['knopf'] or '') and len(s.navs) == 1,
            abgestuerzt=abgestuerzt, zustand=z)
    s.zu()

# ---- (3a/c/d) frische Installation, offline --------------------------------------------------------------------------
def frisch(b):
    s = Seite(b, netz=True)
    s.pg.goto(BASE + 'index.html?' + QZ, wait_until='commit')
    ok = s.warte(BEREIT + ' && !!navigator.serviceWorker.controller', 900, was='Tal bereit (online)', zeig=ZUSTAND)
    z = s.ev(ZUSTAND); tm = s.ev('__talKern.timings')
    s.koerper()
    online = sorted({r['url'].replace(BASE, '') for r in s.req.values() if r.get('url', '').startswith(BASE)})
    sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
    vorab = set(re.findall(r"^  '([^']+)'", sw, re.M))
    fehlt = [u for u in online if u.split('?')[0] not in vorab and u.split('?')[0] not in ('', 'sw.js')]
    ERG['abrufe_online'] = online
    schritt('3a erster Start online', ok and z['welt'] == 'tal' and z['grund'] == 'standard' and not s.fehler_alle(), zustand=z, bereitMs=tm.get('bereitMs'),
            abrufe=len(online), nicht_in_vorab=fehlt, fehler=s.fehler_alle()[:5])
    time.sleep(8)  # Zwischenspeicher des Tals (W5) schreibt 2 s nach „bereit“
    s.req.clear(); s.fehler.clear()
    s.ctx.set_offline(True)
    s.pg.reload(wait_until='commit')
    ok = s.warte(BEREIT, 900, was='Tal bereit (offline)', zeig=ZUSTAND)
    time.sleep(3); s.koerper()
    z = s.ev(ZUSTAND); tm = s.ev('__talKern.timings')
    fehl = [(r.get('url'), r.get('fehler')) for r in s.req.values() if r.get('fehler')]
    netz = [r.get('url') for r in s.req.values() if r.get('status') and not r.get('sw') and r.get('url', '').startswith('http')]
    schritt('3a zweiter Start OFFLINE bis bereit', ok and z['welt'] == 'tal' and not fehl and not s.fehler_alle(), zustand=z, bereitMs=tm.get('bereitMs'), abrufe=len(s.req),
            fehlgeschlagen=fehl[:10], nicht_vom_sw=netz[:10], fehler=s.fehler_alle()[:5])
    # (3d) alte Wiese offline
    s.req.clear(); s.fehler.clear()
    s.pg.goto(BASE + 'index.html?welt=alt', wait_until='commit')
    ok = s.warte(SPIEL, 300, was='alte Wiese offline')
    time.sleep(4); z = s.ev(ZUSTAND)
    fehl = [(r.get('url'), r.get('fehler')) for r in s.req.values() if r.get('fehler')]
    schritt('3d ?welt=alt offline', ok and z['welt'] == 'alt' and not z['tal'] and not fehl and not s.fehler_alle() and z['knopf'] == '🏞️ Zurück ins gemalte Tal', zustand=z, fehlgeschlagen=fehl[:10], fehler=s.fehler_alle()[:5])
    # (3c) Nur-Fliegen-Seite unter dem neuen Service-Worker
    s.ctx.set_offline(False); s.req.clear(); s.fehler.clear()
    s.pg.goto(BASE + 'tal/index.html', wait_until='domcontentloaded')
    time.sleep(6); s.koerper()
    t = s.ev("({ titel: document.title, spiel: !!window.__game, ui: !!document.getElementById('ui'), sw: !!navigator.serviceWorker.controller })")
    doc = [r for r in s.req.values() if r.get('typ') == 'Document']
    soll = re.search(r'<title>(.*?)</title>', open(os.path.join(ROOT, 'tal/index.html'), encoding='utf-8').read()).group(1)
    schritt('3c Nur-Fliegen-Seite eigene Seite', t['titel'] == soll and not t['spiel'] and doc and not doc[0].get('sw'), seite=t, dokument=doc[:1], soll=soll)
    s.pg.goto('about:blank')
    s.zu()

# ---- (3b) Umstieg von 3.3.0 ------------------------------------------------------------------------------------------
def fassungen():
    """Prüfsumme → 'alt'/'neu'/'beide' für alle Dateien beider Vorab-Listen"""
    m = {}
    for wurzel, name in ((ALT, 'alt'), (ROOT, 'neu')):
        sw = open(os.path.join(wurzel, 'sw.js'), encoding='utf-8').read()
        for f in set(re.findall(r"^  '([^']+)'", sw, re.M)) | {'index.html', 'sw.js'}:
            p = os.path.join(wurzel, f)
            if os.path.isfile(p):
                h = hashlib.sha256(open(p, 'rb').read()).hexdigest()
                m[h] = 'beide' if m.get(h) not in (None, name) else name
    return m

def umstieg(b):
    F = fassungen()
    Srv.wurzel, Srv.name = ALT, 'alt'
    s = Seite(b, netz=True)
    s.pg.goto(BASE + 'index.html', wait_until='commit')
    ok = s.warte(SPIEL + ' && !!navigator.serviceWorker.controller', 400, was='3.3.0 mit Service-Worker', zeig=ZUSTAND)
    v0 = s.ev('__game.version')
    s.ev("__app.progress.cur || (__app.progress.create('Testkind'), __app.setLookFromProfile())")
    s.ev("__game.start('1-1', 'leicht')")
    s.warte("__game.state().game === 'play'", 300, was='Mission 1-1')
    for i in range(150):
        st = s.ev("(() => { const g = __game.state().game; if (g === 'play') __game.step(); return g; })()")
        if st in ('won', 'failed'): break
        time.sleep(1.2)
    s.warte("__app.ui.current === 'result'", 600, takt=5, was='Ergebnis-Karte 3.3.0')
    s.ev("__game.show('map')"); s.ev("__app.toShowcase && __app.toShowcase()")
    stand0 = s.ev("({ profile: __app.progress.profiles.map(p => p.name), wiese: __app.progress.worldCount('wiese') })")
    s.pg.reload(wait_until='commit'); s.warte(SPIEL, 300)
    schritt('3b Ausgangslage 3.3.0', ok and v0 == '3.3.0' and stand0['wiese'] >= 1, version=v0, stand=stand0, sw=s.ev(ZUSTAND)['sw'])
    # jetzt liefert derselbe Ursprung den neuen Stand
    Srv.wurzel, Srv.name = ROOT, 'neu'
    s.koerper(); marke = set(s.req)
    n0 = len(s.navs)
    s.pg.reload(wait_until='commit')
    ok = s.warte("!!(window.__welt && window.__welt.welt === 'tal' && window.__talKern && window.__talKern.fertig)", 1200, was='4.0.0 im Tal bereit', zeig=ZUSTAND)
    time.sleep(3); s.koerper()
    z = s.ev(ZUSTAND)
    stand1 = s.ev("({ profile: __app.progress.profiles.map(p => p.name), wiese: __app.progress.worldCount('wiese') })")
    # Abrufe je Dokument (loaderId) mit Fassung
    docs = {}
    for rid, r in s.req.items():
        if rid in marke or not r.get('url', '').startswith(BASE): continue
        d = docs.setdefault(r.get('loader'), {'dok': None, 'module': {}, 'fehler': []})
        fa = F.get(r.get('sha'), '?') if r.get('sha') else '–'
        if r.get('typ') == 'Document': d['dok'] = (r['url'].replace(BASE, ''), fa, r.get('t'))
        elif r['url'].split('?')[0].endswith(('.js', '.css')): d['module'][fa] = d['module'].get(fa, 0) + 1
        if r.get('fehler'): d['fehler'].append((r['url'].replace(BASE, ''), r['fehler']))
    gemischt = [d for d in docs.values() if d['dok'] and ((d['dok'][1] == 'alt' and d['module'].get('neu')) or (d['dok'][1] == 'neu' and d['module'].get('alt')))]
    neuladen = len(s.navs) - n0
    ERG['umstieg_dokumente'] = list(docs.values()); ERG['umstieg_server'] = Srv.anfragen[-400:]
    schritt('3b Umstieg: 4.0.0 im Tal, Spielstand da, keine gemischten Fassungen', ok and z['version'] == '4.0.0' and neuladen <= 2 and not gemischt and stand1 == stand0,
            neuladen_gesamt=neuladen, navs=s.navs[n0:], zustand=z, stand=stand1, dokumente=list(docs.values()), gemischt=gemischt, fehler=s.fehler_alle()[:5])
    s.zu()

# ---- (4) Startbild ----------------------------------------------------------------------------------------------------
TEILE = """(() => { const sel = ['#title .logo', '#title .bfly', '#title .t1', '#title .t2', '#title .neu', '#title .tapgo', '#title .talgo', '#title .loadbar', '#title .loadtxt'];
  const r = {}; for (const s of sel) { const e = document.querySelector(s); if (!e) continue; const b = e.getBoundingClientRect(); const st = getComputedStyle(e);
    if (st.display === 'none' || b.width === 0) continue; r[s.replace('#title ', '')] = [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom), +st.opacity]; }
  const sc = document.querySelector('#title'); return { r, vw: innerWidth, vh: innerHeight, scroll: sc ? [sc.scrollHeight, sc.clientHeight] : null }; })()"""
def pruefe_teile(t):
    r, out = t['r'], []
    for k, (l, o, rr, u, op) in r.items():
        if l < 0 or o < 0 or rr > t['vw'] or u > t['vh']: out.append(f'{k} außerhalb {[l, o, rr, u]}')
    ks = [k for k in r if k != '.logo']  # .logo umfasst .bfly .t1 .t2 .neu
    for i, a in enumerate(ks):
        for c in ks[i + 1:]:
            A, C = r[a], r[c]
            if A[0] < C[2] and C[0] < A[2] and A[1] < C[3] and C[1] < A[3] and min(A[4], C[4]) > 0: out.append(f'{a} überlappt {c}')
    return out

def layout(b):
    for w, h in ((740, 360), (915, 412), (390, 800)):
        for name, q in (('tal', '?nosw&' + QZ), ('alt', '?nosw&welt=alt')):
            s = Seite(b, w, h)
            s.pg.goto(BASE + 'index.html' + q, wait_until='commit')
            s.warte("!!(window.__app && __app.ui.current === 'title' && document.querySelector('#title'))", 300)
            time.sleep(5)
            t = s.ev(TEILE); probleme = pruefe_teile(t)
            schritt(f'4 Startbild {name} {w}x{h}', not probleme and (('talgo' in t['r']) == (name == 'alt')), probleme=probleme, teile=t)
            if name == 'tal':
                s.ev("__app.progress.cur || (__app.progress.create('Testkind'), __app.setLookFromProfile())")
                s.ev("__game.show('map')"); time.sleep(1); s.ev("document.querySelector('[data-a=settings]').click()"); time.sleep(2)
                e = s.ev("""(() => { const out = {}; for (const b of document.querySelectorAll('[data-a=welt],[data-a=talbild]')) { const r = b.getBoundingClientRect();
                  out[b.dataset.a + ':' + b.dataset.v] = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), b.className]; }
                  const f = [...document.querySelectorAll('.card .small')].map(x => x.textContent); return { knoepfe: out, fuss: f }; })()""")
                schritt(f'4 Einstellungen tal {w}x{h}', 'welt:tal' in e['knoepfe'] and 'welt:alt' in e['knoepfe'] and 'sel' in e['knoepfe']['welt:tal'][4], einstellungen=e)
            s.zu()

def main(args):
    log('=== w6_pruef', ' '.join(args), 'Port', PORT, 'ALT', os.path.relpath(ALT, ROOT))
    srv = server_an()
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=ARGS)
        try:
            for a in args:
                try: {'rueckfall': rueckfall, 'absturz': absturz, 'frisch': frisch, 'umstieg': umstieg, 'layout': layout}[a](b)
                except Exception as e: schritt(a, False, ausnahme=str(e)[:500])
        finally:
            b.close()
    srv.shutdown()
    with open(LOG.replace('.log', '.json'), 'w') as f: json.dump(ERG, f, ensure_ascii=False, indent=1)
    log('=== fertig:', sum(1 for x in ERG['schritte'] if x['ok']), 'von', len(ERG['schritte']), 'Schritten OK')

if __name__ == '__main__':
    main(sys.argv[1:] or ['layout'])
