#!/usr/bin/env python3
"""Backt den Himmel der Tal-Probe auf dem rog: Berge (3 Datenbilder, stundenunabhängig) und Wolken (5 Würfelseiten,
für eine Stunde belichtet) einmal rechnen lassen und als gzip-Rohdaten nach tal/assets/himmel/<name>/ schreiben.
Aufruf im Arbeitsbaum: python tal/tools/backen.py <name> "<url-parameter>"
Beispiel: python tal/tools/backen.py handy_1530 "q=handy&stunde=15.5&wolken=512&berge=4096"
"""
import base64, functools, json, os, sys, threading, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(__file__))
from probe import ROOT, Server, Leise, warte_frei  # noqa: E402

name, params = sys.argv[1], sys.argv[2]
ziel = os.path.join(ROOT, 'tal', 'assets', 'himmel', name)
os.makedirs(ziel, exist_ok=True)
srv = Server(('127.0.0.1', 0), functools.partial(Leise, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/tal/index.html?backen=1&%s' % (srv.server_address[1], params)
print(json.dumps({'gewartet_s': warte_frei()}), flush=True)
with sync_playwright() as p:
    br = p.chromium.launch(headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'])
    pg = br.new_page(viewport={'width': 1280, 'height': 720})
    fehler = []
    pg.on('pageerror', lambda e: fehler.append(str(e)[:200]))
    t0 = time.time()
    pg.goto(url, wait_until='domcontentloaded')
    pg.wait_for_function('window.__tal && __tal.ready', timeout=180000, polling=250)
    erg = pg.evaluate('__tal.backen()')
    br.close()
srv.shutdown()
summe = 0
for datei, b64 in erg['dateien'].items():
    roh = base64.b64decode(b64)
    open(os.path.join(ziel, datei), 'wb').write(roh)
    summe += len(roh)
erg['meta']['bytes_gz'] = summe
json.dump(erg['meta'], open(os.path.join(ziel, 'meta.json'), 'w', encoding='utf-8'), indent=1)
print(json.dumps({'name': name, 'dateien': sorted(erg['dateien']), 'bytes_gz': summe, 'meta': erg['meta'], 'fehler': fehler, 't': round(time.time() - t0, 1)}, ensure_ascii=True))
