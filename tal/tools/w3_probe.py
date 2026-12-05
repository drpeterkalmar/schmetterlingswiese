#!/usr/bin/env python3
# W3 Nachweis im Testbrowser (SwiftShader, nur ABLAUF + grobe Bildwirkung, nicht das Aussehen): dieselbe Szene wie der
# Mac-Auftrag (tal/tools/w3_auftrag.py, Motiv wiese_ziel), eingefroren, Canvas-Fotos mit W3 an und aus in DERSELBEN
# Sitzung, dazu Zahlen: geänderte Pixel (gesamt, unter der Figur), Klassen der Materialien, Schatten-Uniforms, Fehler.
# Aufruf NUR über den Starter (Speicher-Käfig, Sperre):
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 900 /home/hermes/standby/skript-venv/bin/python tal/tools/w3_probe.py
# Umgebung: BASE (http://127.0.0.1:8792/), Q (Zusatz), OUT (Ordner), MISSION (1-2), LOG
import base64, io, json, os, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tal/tools'))
import w3_auftrag as A  # dieselben JS-Stücke wie am Mac

BASE = os.environ.get('BASE', 'http://127.0.0.1:8792/')
QZ = os.environ.get('Q', '&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0')
OUT = os.environ.get('OUT', os.path.join(ROOT, 'tal/fotos/w3/probe'))
LOG = os.environ.get('LOG', os.path.join(ROOT, 'tal/out/w3_probe.log'))
W, H = 640, 300
T0 = time.time()
os.makedirs(OUT, exist_ok=True)

def log(*a):
    s = time.strftime('%H:%M:%S') + f' +{time.time() - T0:5.0f}s ' + ' '.join(str(x) for x in a)
    with open(LOG, 'a') as f: f.write(s + '\n')
    print(s, flush=True)

def png(pg, name):
    d = pg.evaluate("document.getElementById('c').toDataURL('image/png')")
    b = base64.b64decode(d.split(',', 1)[1])
    p = os.path.join(OUT, name + '.png')
    open(p, 'wb').write(b)
    return p

def warte(pg, js, sek, takt=2):
    ende = time.time() + sek
    while time.time() < ende:
        try:
            if pg.evaluate(js): return True
        except Exception as e:
            log('warte-fehler', str(e)[:200])
        time.sleep(takt)
    return False

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1).new_page()
    fehler = []
    pg.on('pageerror', lambda e: fehler.append('PAGEERROR ' + str(e)[:300]))
    pg.on('console', lambda m: fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    url = BASE + 'index.html?welt=tal&nosw&bild' + QZ
    log('lade', url)
    pg.goto(url, wait_until='commit')
    ok = warte(pg, "window.__talKern && __talKern.fertig === true && window.__game && window.__app && __app.frames > 2", 400, 3)
    log('bereit', ok, 'fehler', len(fehler))
    pg.evaluate(A.HELFER)
    ok = warte(pg, A.ziel_bed('1-2', 16, 2.6), 120, 1)
    log('szene', ok, pg.evaluate("JSON.stringify(window.__w3a)"))
    time.sleep(1.5)
    erg = {'fehler': fehler}
    erg['an'] = png(pg, 'wiese_an')
    erg['info_an'] = pg.evaluate("""(()=>{const K=__talKern,u=K.W3;const kl={};__app.scene.traverse(o=>{for(const m of [].concat(o.material||[])){if(!m)continue;const k=m.userData.talKlasse||m.userData.talAlpha||'-';kl[k]=(kl[k]||0)+1}});
      const s=[];for(const m of [].concat(__app.scene.children)){} return {w3:K.w3an,klassen:kl,timings:K.timings.w3Materialien,
      figur:W3.proj(__app.player.pos),ziel:(()=>{const t=__app.game.guideTarget();return t?W3.proj(t):null})(),
      inkW:K.frame.inkW,inkK:K.frame.inkK}})()""")
    pg.evaluate("__talKern.w3(false)")
    time.sleep(2.0)
    erg['aus'] = png(pg, 'wiese_aus')
    pg.evaluate("__talKern.w3(true)")
    time.sleep(2.0)
    erg['an2'] = png(pg, 'wiese_an2')
    # Schatten-Uniforms nach einem Bild mit Bewegung (eingefroren ruft das Spiel world.update nicht auf)
    erg['schatten'] = pg.evaluate("""(()=>{__app.world.update(0,__app.camera,__app.player.pos);const W=__talKern.W3;return {an:W.an}})()""")
    pg.evaluate("(__game.freeze(false), __app.toShowcase('wardrobe'), __game.show('wardrobe'), 1)")
    t1 = pg.evaluate("__app.t")
    warte(pg, f"__app.ui.current==='wardrobe' && __app.t > {t1} + 1.5", 90, 1)
    pg.evaluate("__game.freeze(true)"); time.sleep(1.0)
    erg['werk_an'] = png(pg, 'werkstatt_an')
    erg['werk_figur_an'] = pg.evaluate("W3.proj(__app.player.pos)")
    pg.evaluate("(__game.freeze(false), __talKern.w3(false), 1)"); t1 = pg.evaluate("__app.t")
    warte(pg, f"__app.t > {t1} + 0.4", 60, 1); pg.evaluate("__game.freeze(true)"); time.sleep(1.0)
    erg['werk_aus'] = png(pg, 'werkstatt_aus')
    erg['werk_figur_aus'] = pg.evaluate("W3.proj(__app.player.pos)")
    pg.evaluate("__talKern.w3(true)")
    log('fertig', json.dumps(erg, ensure_ascii=False)[:1500])
    json.dump(erg, open(os.path.join(OUT, 'probe.json'), 'w'), ensure_ascii=False, indent=1)
    b.close()

# Auswertung: Unterschied an/aus, an/an2 (Rauschen), Bereich der Änderung
from PIL import Image, ImageChops
import numpy as np
a = np.asarray(Image.open(erg['an']).convert('RGB')).astype(int)
z = np.asarray(Image.open(erg['aus']).convert('RGB')).astype(int)
a2 = np.asarray(Image.open(erg['an2']).convert('RGB')).astype(int)
def diff(x, y, tag):
    d = np.abs(x - y).sum(axis=2)
    m = d > 24
    ys, xs = np.nonzero(m)
    box = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None
    log(tag, 'geändert', int(m.sum()), 'von', m.size, 'Bereich', box, 'mittlere Helligkeit', round(x.mean(), 1), round(y.mean(), 1))
diff(a, z, 'an-aus')
diff(a, a2, 'an-an2 (Rauschen)')
