#!/usr/bin/env python3
# W3: kurzer Ablauf-Test im Testbrowser (SwiftShader) für den Test-Hebel ?tonlos und die W3-Shader: Tal bereit, Klänge
# bereit, Fehler, Mission 1-2 starten, 1 s spielen. Nur über browser_lauf.sh starten.
import json, os, time
from playwright.sync_api import sync_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8792/')
Q = '&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0&tonlos'
T0 = time.time()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    pg = b.new_context(viewport={'width': 640, 'height': 300}).new_page()
    fehler = []
    pg.on('pageerror', lambda e: fehler.append('PAGEERROR ' + str(e)[:300]))
    pg.on('console', lambda m: fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    pg.goto(BASE + 'index.html?welt=tal&nosw&bild' + Q, wait_until='commit')
    for i in range(140):
        time.sleep(3)
        try:
            z = pg.evaluate("({tal: !!(window.__talKern && __talKern.fertig), ton: !!(window.__app && __app.audio && __app.audio.ready), renderMs: window.__app && __app.audio && __app.audio.renderMs})")
        except Exception as e:
            z = {'err': str(e)[:100]}
        if z.get('tal') and z.get('ton'): break
    print(round(time.time() - T0), 's', json.dumps(z))
    pg.evaluate("(__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile()),__game.start('1-2','leicht'),1)")
    t = time.time()
    while time.time() - t < 90:
        if pg.evaluate("__game.state().game==='play' && __app.t > 1"): break
        time.sleep(2)
    time.sleep(4)
    print('zustand', json.dumps(pg.evaluate("({s: __game.state().game, l: __game.state().level, w3: __talKern.w3an, glows: __talKern.W3 ? 1 : 0, html: document.documentElement.className, css: !!document.getElementById('zielanzeige-tal')})")))
    print('fehler', len(fehler), fehler[:6])
    b.close()
