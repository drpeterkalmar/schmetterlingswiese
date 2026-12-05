#!/usr/bin/env python3
# W4 Weltwechsel-Kosten im Testbrowser (SwiftShader, nur ABLAUF/Zustand): je Welt Mission X-1 einmal mit W4 aus (= Stand W3)
# und einmal mit W4 an starten, die Welt jeweils neu bauen lassen (__app.world.def = null) und __talKern.weltBau (letzter
# Eintrag) sowie bauZahl und Seitenfehler protokollieren. Absolute Zeiten gelten nur für SwiftShader; verglichen wird
# vorher/nachher in derselben Sitzung. Aufruf NUR über browser_lauf.sh (Speicher-Käfig):
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 1500 /home/hermes/standby/skript-venv/bin/python tal/tools/w4_weltbau.py
import json, time
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8792/index.html?welt=tal&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0&tonlos&nosw'
WELTEN = (('wiese', '1-1'), ('sonne', '2-1'), ('teich', '3-1'), ('kirsch', '4-1'), ('abend', '5-1'))
T0 = time.time()
def log(*a): print(f'+{time.time() - T0:5.0f}s', *a, flush=True)

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    p = b.new_context(viewport={'width': 480, 'height': 240}, device_scale_factor=1).new_page()
    fehler = []
    p.on('pageerror', lambda e: (fehler.append(str(e)[:200]), log('Seitenfehler', str(e)[:200])))
    p.goto(BASE)
    for i in range(120):
        time.sleep(3)
        try:
            if p.evaluate("!!(window.__talKern && __talKern.fertig && window.__game && window.__app)"): break
        except Exception as e: log('warte', str(e)[:80])
    log('Tal bereit', p.evaluate("JSON.stringify({bauZahl: __talKern.bauZahl, weltBau: __talKern.weltBau})")[:300])
    p.evaluate("(__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile()), 1)")
    erg = []
    for welt, mission in WELTEN:
        for an in (False, True):
            p.evaluate(f"(__game.show && __game.show('map'), __talKern.w4({'true' if an else 'false'}), __app.world.def = null, __game.start('{mission}','leicht'), 1)")
            t1 = time.time()
            while time.time() - t1 < 180:
                time.sleep(2)
                st = p.evaluate("JSON.stringify(__game.state())")
                if '"game":"play"' in st.replace(' ', ''): break
            time.sleep(2)
            r = json.loads(p.evaluate("JSON.stringify({bau: __talKern.weltBau.slice(-1)[0], bauZahl: __talKern.bauZahl, welt: __talKern.welt, w4: __talKern.w4an, kern: __talKern.fehler.slice(0, 2)})"))
            r['soll'] = welt; r['an'] = an
            erg.append(r)
            log('Weltwechsel', json.dumps(r)[:400])
    log('ERGEBNIS', json.dumps({'erg': erg, 'seitenfehler': fehler[:5]}))
    b.close()
