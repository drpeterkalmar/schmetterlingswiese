#!/usr/bin/env python3
# W2 Rauchtest: das echte Spiel im Tal im Testbrowser (SwiftShader, kleines Fenster, Stufe handy).
# Seit W6 (4.0.0) ist das Tal der Standard: geprüft wird die Seite OHNE welt-Schalter (nur Test-Hebel wie nosw, bild, q=…).
# Schritte einzeln aufrufbar und in einem Seitenaufbau kombinierbar (das Tal baut nur einmal):
#   titel            Seite ohne Schalter laden: Welt-Wahl = Tal (Standard); Stand seit W5: Menüs im Bau bedienbar (Tipp
#                    auf den Titel öffnet das Profil, zurück zum Titel), Ladebalken läuft ohne Rücksprung bis „bereit“;
#                    Foto, Fehler prüfen. Mit w5menue=0 in Q gilt die alte Startsperre (Tipp im Bau tut nichts).
#   profil           Profil über den Titel anlegen (Tipp auf den Titel, Name, Anlegen) → Weltkarte
#   welt:<id>        je Welt eine Mission (wiese über die Weltkarte, sonst __game.start) lösen: Start, HUD, Ziel,
#                    __game.step() bis gewonnen, Ergebnis-Karte, zurück zur Weltkarte; Fotos aus dem Canvas
#   welten           = welt:wiese welt:sonne welt:teich welt:kirsch welt:abend
#   werkstatt        Werkstatt öffnen (Vorschau der Figur), Foto
#   spur             Regenbogen-Schweif im Menü und im Flug (Autopilot), Partikel/Blumen der Welt, Fotos
#   ohne             eigener Seitenaufbau der ALTEN WIESE mit ?welt=alt: kein Tal-Modul, eine Mission lösen (Spiel wie 3.3.0)
# Aufruf – REGEL (Peter 05.12.2026: „Nur abkacken sollte der Server nicht dabei“; 7,7 GB RAM, kein Auslagerungsspeicher):
# jeden Browser-Lauf NUR über browser_lauf.sh starten (Sperre, Speicherprüfung ≥ 1500 MB frei, Speicher-Käfig 1800 MB,
# nice 19, Zeitlimit stecken darin; NICHT zusätzlich flock auf dieselbe Sperre legen – das blockiert sich selbst):
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 3000 \
#     /home/hermes/standby/skript-venv/bin/python tal/tools/spiel_rauch.py titel profil welt:wiese
# Rückgaben: 75 = nicht gestartet (zu wenig Speicher frei/belegt → ohne Browser weiterarbeiten, später erneut),
# 137 = Speicher-Käfig überschritten (kleineres Fenster/Stufe handy/kleinere interne Auflösung, NICHT MAX_MB erhöhen),
# 124 = Zeitlimit.
# Umgebung: BASE (Standard http://127.0.0.1:8792/), Q (Zusatz-Schalter, Standard &q=handy&skala=0.5), LOG, W/H (Fenster)
import base64, json, os, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.environ.get('BASE', 'http://127.0.0.1:8792/')
# Standard-Hebel im Testbrowser: Stufe handy, halbe interne Auflösung, wenig Gras, Bäume des Tals aus (5,1 Mio. Dreiecke je
# Bild, sonst 2–3 s je Bild in SwiftShader); Q='' für das volle handy-Bild
QZ = os.environ.get('Q', '&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0')
LOG = os.environ.get('LOG', os.path.join(ROOT, 'tal/out/spiel_rauch.log'))
FOTOS = os.environ.get('FOTOS', os.path.join(ROOT, 'tal/fotos/w2'))
W, H = int(os.environ.get('W', 640)), int(os.environ.get('H', 300))
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
MISSION = {'wiese': '1-1', 'sonne': '2-1', 'teich': '3-1', 'kirsch': '4-1', 'abend': '5-1'}
ERG = {'schritte': [], 'fotos': []}
T0 = time.time()

def log(*a):
    s = time.strftime('%H:%M:%S') + f' +{time.time() - T0:6.0f}s ' + ' '.join(str(x) for x in a)
    with open(LOG, 'a') as f: f.write(s + '\n')
    print(s, flush=True)

class Seite:
    def __init__(self, pw, q):
        self.b = pw.chromium.launch(args=ARGS)
        self.ctx = self.b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        self.pg = self.ctx.new_page()
        self.pg.set_default_timeout(120000)
        self.fehler = []
        self.pg.on('pageerror', lambda e: self.fehler.append('PAGEERROR ' + str(e)[:300]))
        self.pg.on('console', lambda m: self.fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        self.url = BASE + 'index.html' + q
        log('lade', self.url)
        self.pg.goto(self.url, wait_until='commit')
    def ev(self, js):
        return self.pg.evaluate(js)
    def warte(self, js, sek, takt=3, was=''):
        ende = time.time() + sek
        while time.time() < ende:
            try:
                if self.ev(js): return True
            except Exception as e:
                log('  (Abfrage)', str(e)[:120])
            time.sleep(takt)
        log('  ZEITLIMIT', was or js[:80])
        return False
    def zustand(self):
        return self.ev("""(() => { const g = window.__game; if (!g) return { geladen: false };
          const s = g.state(), i = g.info(), t = i.tal || {};
          return { screen: s.screen, mode: s.mode, game: s.game, level: s.level, tasks: s.tasks.map(x => x.cur + '/' + x.max).join(' '),
            fps: i.fps, calls: i.calls, tris: i.tris, tal: t.fertig === undefined ? null : { fertig: t.fertig, k: +(t.fortschritt || 0).toFixed(2), text: t.text, welt: t.welt, stunde: t.stunde },
            fehler: (window.__errors || []).length }; })()""")
    def foto(self, name):
        os.makedirs(FOTOS, exist_ok=True)
        d = self.ev("document.getElementById('c').toDataURL('image/jpeg', 0.85)")
        p = os.path.join(FOTOS, name + '.jpg')
        with open(p, 'wb') as f: f.write(base64.b64decode(d.split(',', 1)[1]))
        ERG['fotos'].append(p)
        log('  Foto', p, f'{os.path.getsize(p)} B')
        return p
    def fehler_alle(self):
        return self.fehler + ['WINDOW ' + str(e)[:300] for e in (self.ev('window.__errors || []') or [])]
    def klick(self, sel):
        return self.ev(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); if (!e) return false; e.click(); return true; }})()")

def schritt(name, ok, **daten):
    ERG['schritte'].append({'schritt': name, 'ok': bool(ok), **daten})
    log('SCHRITT', name, 'OK' if ok else 'FEHLER', json.dumps(daten, ensure_ascii=False)[:600])

def titel(s):
    t = time.time()
    ok = s.warte('!!(window.__game && window.__app && window.__app.frames > 2)', 600, was='Spiel geladen')
    log('  Spiel-Schleife läuft nach', round(time.time() - t), 's', s.zustand() if ok else '')
    welt = s.ev("window.__welt ? { welt: __welt.welt, grund: __welt.grund, build: __welt.build } : null")
    log('  Welt-Wahl', json.dumps(welt, ensure_ascii=False))
    sperre = 'w5menue=0' in QZ
    menue, balken, rueck = None, [], []
    while time.time() - t < 1800:
        z = s.zustand()
        log('  Titel', json.dumps(z, ensure_ascii=False))
        if z.get('screen') == 'title':
            w = s.ev("(() => { const b = document.querySelector('.loadbar > div'); return b ? parseFloat(b.style.width) : null; })()")
            if w is not None:
                if balken and w < balken[-1] - 0.5: rueck.append((balken[-1], w))
                balken.append(w)
        # seit W5: Menüs im Bau bedienbar – ein Tipp auf den Titel öffnet das Profil (mit w5menue=0: Startsperre)
        if menue is None and z.get('tal') and not z['tal']['fertig'] and z.get('screen') == 'title' and len(balken) >= 2:
            s.klick('#title'); time.sleep(2)
            scr = s.ev('__app.ui.current')
            menue = (scr == 'title') if sperre else (scr in ('newprofile', 'profiles', 'map'))
            log('  Tipp im Bau: Bildschirm =', scr, '→', 'bedienbar' if scr != 'title' else 'gesperrt')
            s.ev("__game.show('title')"); time.sleep(1)
        if z.get('tal') and z['tal']['fertig']: break
        if z.get('tal') is None and z.get('geladen') is not False: break  # alte Wiese
        time.sleep(3)
    tm = s.ev('window.__talKern ? window.__talKern.timings : null')
    z = s.zustand()
    lade = s.ev("(() => { const b = document.querySelector('.loadbar > div'), t = document.querySelector('.loadtxt'); return { balken: b && b.style.width, text: t && t.textContent, sichtbar: t ? getComputedStyle(t).opacity : null }; })()")
    time.sleep(4)
    p = s.foto('w2_titel')
    f = s.fehler_alle()
    ok = (z.get('screen') == 'title' and z.get('tal', {}) and z['tal']['fertig'] and welt and welt['welt'] == 'tal' and welt['grund'] == 'standard'
          and menue is not False and not rueck and not f)
    schritt('titel', ok, sekunden=round(time.time() - t), welt=welt, menue_im_bau=menue, balken_werte=len(balken), balken_rueckspruenge=rueck,
            balken_erst_letzt=[balken[0], balken[-1]] if balken else None, timings=tm, zustand=z, ladebalken=lade, fehler=f[:8], foto=p)

def profil(s):
    if s.ev('!!(__app.progress.cur)'):
        schritt('profil', True, hinweis='Profil vorhanden'); return
    s.klick('#title'); time.sleep(2)
    log('  nach Tipp:', s.ev('__app.ui.current'))
    s.ev("(() => { const i = document.querySelector('input.name'); if (i) { i.value = 'Testkind'; i.dispatchEvent(new Event('input', { bubbles: true })); } })()")
    s.klick('[data-a=create]'); time.sleep(2)
    scr = s.ev('__app.ui.current')
    schritt('profil', scr == 'map', screen=scr, profil=s.ev('__app.progress.cur && __app.progress.cur.name'))

def welt(s, wid):
    lv = MISSION[wid]
    t = time.time()
    s.ev("__game.freeze(false)")
    if wid == 'wiese' and s.ev('__app.ui.current') == 'map':
        s.klick(f'[data-a=level][data-v="{lv}"]'); time.sleep(2)
        s.klick('[data-a=go]')
        weg = 'Weltkarte'
    else:
        s.ev(f"__game.start('{lv}', 'leicht')")
        weg = '__game.start'
    s.warte("['play', 'countdown'].includes(__game.state().game)", 300, was='Mission läuft')
    s.warte("__game.state().game === 'play'", 300, was='play')
    z0 = s.zustand()
    hud = s.ev("(() => ({ aufgaben: document.querySelectorAll('#tasks > *').length, playing: document.body.classList.contains('playing'), timer: (document.getElementById('timer') || {}).textContent }))()")
    log('  Mission', lv, json.dumps(z0, ensure_ascii=False), json.dumps(hud, ensure_ascii=False))
    time.sleep(6)
    ort = s.ev("(() => { const t = __game.info().tal; return t ? { welt: t.welt, stunde: t.stunde, ort: t.ort } : null; })()")
    f1 = s.foto(f'w2_{wid}_flug')
    # erstes Ziel einsammeln, dann lösen
    n0 = s.ev("__game.state().tasks.reduce((a, t) => a + t.cur, 0)")
    s.ev('__game.step()'); time.sleep(3)
    n1 = s.ev("__game.state().tasks.reduce((a, t) => a + t.cur, 0)")
    log('  erstes Ziel: Fortschritt', n0, '→', n1)
    for i in range(160):
        st = s.ev("(() => { const g = __game.state().game; if (g === 'play') __game.step(); return g; })()")
        if st in ('won', 'failed'): break
        time.sleep(1.5)
        if i % 6 == 0: log('  lösen', json.dumps(s.zustand(), ensure_ascii=False))
    gew = s.ev('__game.state().game')
    log('  Ergebnis', gew, '– warte auf die Ergebnis-Karte (nach Sieger-Einlage)')
    s.warte("__app.ui.current === 'result'", 900, takt=5, was='Ergebnis-Karte')
    z1 = s.zustand()
    time.sleep(2)
    f2 = s.foto(f'w2_{wid}_ergebnis')
    karte = s.ev("(() => { const r = document.querySelector('#ui .card, #ui .screen'); return r ? r.innerText.slice(0, 160) : null; })()")
    zur = s.klick('[data-a=map]')
    s.warte("__app.ui.current === 'map' && __app.mode === 'showcase'", 120, was='zurück zur Weltkarte')
    z2 = s.zustand()
    f = s.fehler_alle()
    ok = gew == 'won' and z1.get('screen') == 'result' and z2.get('screen') == 'map' and n1 > n0 and not f
    schritt(f'welt:{wid}', ok, mission=lv, weg=weg, sekunden=round(time.time() - t), hud=hud, erstesZiel=[n0, n1], ergebnis=gew, karte=karte,
            zurueck=zur, zustand_flug=z0, ort=ort, fehler=f[:8], fotos=[f1, f2])

def werkstatt(s):
    s.klick('[data-a=wardrobe]') or s.ev("__app.toShowcase('wardrobe'); __game.show('wardrobe')")
    time.sleep(8)
    z = s.zustand()
    p = s.foto('w2_werkstatt')
    s.ev("__game.show('map')")
    f = s.fehler_alle()
    schritt('werkstatt', z.get('screen') == 'wardrobe' and not f, zustand=z, fehler=f[:8], foto=p)

def spur(s):
    # E4: Spur (Regenbogen-Schweif) im Menü-Schaukasten und im echten Flug (Autopilot), Partikel der Welt, Fotos
    s.ev("__app.updateLook({ trail: 'schweif' })")
    time.sleep(8)
    p1 = s.foto('w2_menue_spur')
    s.ev("__game.start('1-2', 'leicht')")
    s.warte("__game.state().game === 'play'", 300, was='play')
    s.ev('__game.autopilot(true)')
    time.sleep(15)
    z = s.zustand()
    p2 = s.foto('w2_flug_spur')
    teile = s.ev("""(() => { const w = __app.world, out = {}; out.ambient = !!(w.ambient && w.ambient.points.visible);
      out.blumen = w.flowers ? w.flowers.userData.pts.length : 0; out.spur = __app.player.critter && __app.player.critter.look ? __app.player.critter.look.trail : null;
      out.bursts = __app.bursts.points.geometry.drawRange ? __app.bursts.points.geometry.drawRange.count : null; return out; })()""")
    s.ev("__game.autopilot(false); __app.quit()")
    s.warte("__app.ui.current === 'map'", 120, was='Weltkarte')
    f = s.fehler_alle()
    schritt('spur', z.get('game') == 'play' and not f, zustand=z, teile=teile, fehler=f[:8], fotos=[p1, p2])

def ohne(pw):
    s = Seite(pw, '?nosw&welt=alt')  # seit W6: die alte Wiese (das Spiel bis 3.3.0) nur noch mit welt=alt
    try:
        t = time.time()
        ok = s.warte('!!(window.__game && window.__app && window.__app.frames > 2)', 600, was='Spiel geladen')
        tal = s.ev("!!window.__talKern || !!(__game.info().tal) || !(window.__welt && __welt.welt === 'alt')")
        s.ev("__app.progress.cur || (__app.progress.create('Testkind'), __app.setLookFromProfile())")
        s.ev("__game.start('1-1', 'leicht')")
        s.warte("__game.state().game === 'play'", 300, was='play')
        for i in range(120):
            if s.ev('__game.state().game') in ('won', 'failed'): break
            s.ev('__game.step()'); time.sleep(1.0)
        gew = s.ev('__game.state().game')
        s.warte("__app.ui.current === 'result'", 240, was='Ergebnis-Karte')
        z = s.zustand()
        f = s.fehler_alle()
        schritt('ohne', ok and not tal and gew == 'won' and z.get('screen') == 'result' and not f, sekunden=round(time.time() - t), talGeladen=tal, ergebnis=gew, zustand=z, fehler=f[:8])
    finally:
        s.b.close()

def main(args):
    if 'welten' in args:
        i = args.index('welten'); args[i:i + 1] = ['welt:' + w for w in MISSION]
    log('=== spiel_rauch', ' '.join(args), 'Fenster', W, 'x', H, 'Q', QZ)
    with sync_playwright() as pw:
        talschritte = [a for a in args if a != 'ohne']
        if talschritte:
            s = Seite(pw, '?nosw&bild' + QZ)  # seit W6 ohne welt-Schalter: das Tal ist der Standard
            try:
                if talschritte[0] != 'titel': talschritte.insert(0, 'titel')
                for a in talschritte:
                    try:
                        if a == 'titel': titel(s)
                        elif a == 'profil': profil(s)
                        elif a == 'werkstatt': werkstatt(s)
                        elif a == 'spur': spur(s)
                        elif a.startswith('welt:'): welt(s, a.split(':', 1)[1])
                    except Exception as e:
                        schritt(a, False, ausnahme=str(e)[:400])
                info = s.ev('__game.info()')
                ERG['info'] = info
                log('info', json.dumps(info, ensure_ascii=False)[:1500])
            finally:
                s.b.close()
        if 'ohne' in args:
            try: ohne(pw)
            except Exception as e: schritt('ohne', False, ausnahme=str(e)[:400])
    with open(LOG.replace('.log', '.json'), 'w') as f: json.dump(ERG, f, ensure_ascii=False, indent=1)
    log('=== fertig:', sum(1 for x in ERG['schritte'] if x['ok']), 'von', len(ERG['schritte']), 'Schritten OK')

if __name__ == '__main__':
    main(sys.argv[1:] or ['titel'])
