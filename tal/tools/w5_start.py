#!/usr/bin/env python3
# W5 – Start, Zwischenspeicher und Menüs im Testbrowser (SwiftShader; Zeiten nur relativ, vorher/nachher am selben Rechner).
# Schritte (einzeln aufrufbar):
#   cache   ein Browser-Kontext, vier Seitenaufbauten: (1) erster Start (Zwischenspeicher leer) → Daten neu, gemerkt?
#           Größe; (2) Neuladen → Treffer, Daten bitgleich (SHA-256 aller großen Texturen + Horizont); (3) Eintrag
#           verfälscht + alter Eintrag einer anderen Fassung → Start geht trotzdem, Teil neu gerechnet, alter Eintrag weg;
#           (4) w5=0 (Stand W4) zum Vergleich der Zeiten
#   ui      frischer Kontext: Titel → Profil → Karte → Mission „Los!“ WÄHREND des Baus, Hinweis, Start beim Fertigwerden;
#           Pause → Einstellungen → „🖼️ Bild“ → Voll → Neuladen zurück in die Einstellungen, Stufe mittel, eigener
#           Schlüssel; zurück auf „Schön & flüssig“
# Aufruf NUR über den Starter (Sperre, Speicher-Käfig, nice 19, Zeitlimit):
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 3000 /home/hermes/standby/skript-venv/bin/python tal/tools/w5_start.py cache
# Umgebung: BASE (Standard http://127.0.0.1:8792/), Q (Hebel), LOG, W/H
import json, os, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.environ.get('BASE', 'http://127.0.0.1:8792/')
QZ = os.environ.get('Q', '&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0&tonlos')
LOG = os.environ.get('LOG', os.path.join(ROOT, 'tal/out/w5_start.log'))
W, H = int(os.environ.get('W', 640)), int(os.environ.get('H', 300))
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
T0 = time.time()
ERG = {}

def log(*a):
    s = time.strftime('%H:%M:%S') + f' +{time.time() - T0:6.0f}s ' + ' '.join(str(x) for x in a)
    with open(LOG, 'a') as f: f.write(s + '\n')
    print(s, flush=True)

HASH_JS = """async () => {
  const K = __talKern, H = async (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); const d = new Uint8Array(await crypto.subtle.digest('SHA-256', b)); return Array.from(d.slice(0, 6), (x) => x.toString(16).padStart(2, '0')).join(''); };
  const out = {};
  for (const [k, v] of Object.entries(K.field.uniforms)) { const t = v && v.value; if (t && t.isDataTexture && t.image && t.image.data && t.image.data.length > 100000) out[k] = await H(t.image.data); }
  const hz = K.scene.children.find((o) => o.name === 'horizont');
  if (hz) { out.hzP = await H(hz.geometry.attributes.position.array); out.hzN = await H(hz.geometry.attributes.normal.array); out.hzF = await H(hz.material.uniforms.tFar.value.image.data); }
  return out;
}"""
ZEIT_JS = "(() => { const K = __talKern; const t = K.timings; return { bereitMs: t.bereitMs, seitNav: t.bereitSeitNavigation, bodenWarten: t.bodenWarten, boden: t.boden, bau: t.bau, himmelWarten: t.himmelWarten, shader: t.shader, vorwaermen: t.vorwaermen, himmelMs: t.himmelMs, bodenWorkerMs: t.bodenWorkerMs, w5: t.w5 || null, abschnitte: t.w5abschnitte || null, vorwaermBilder: t.w5vorwaermBilder || null, fortschritt: t.w5fortschritt || null, stufe: K.stufe, woher: K.stufeWoher, fehler: K.fehler.slice(0, 3) }; })()"

class Seite:
    def __init__(self, pw):
        self.b = pw.chromium.launch(args=ARGS)
        self.ctx = self.b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        self.pg = self.ctx.new_page()
        self.pg.set_default_timeout(180000)
        self.fehler = []
        self.pg.on('pageerror', lambda e: self.fehler.append('PAGEERROR ' + str(e)[:300]))
        self.pg.on('console', lambda m: self.fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    def lade(self, q):
        url = BASE + 'index.html?welt=tal' + q
        log('lade', url)
        self.pg.goto(url, wait_until='commit')
    def ev(self, js, arg=None):
        return self.pg.evaluate(js) if arg is None else self.pg.evaluate(js, arg)
    def warte(self, js, sek, takt=3, was=''):
        ende = time.time() + sek
        n = 0
        while time.time() < ende:
            try:
                if self.ev(js): return True
            except Exception as e:
                if n % 10 == 0: log('  (warte', was, str(e)[:120] + ')')
            n += 1
            time.sleep(takt)
        log('  ZEITÜBERSCHREITUNG', was)
        return False
    def zu(self):
        try: self.b.close()
        except Exception: pass

def fertig(s, was):
    t = time.time()
    ok = s.warte("!!(window.__talKern && __talKern.fertig && window.__app && __app.frames > 2)", 900, 3, was)
    log(f'  {was}: fertig={ok} nach {time.time() - t:.0f} s')
    return ok

def cache(pw):
    s = Seite(pw)
    try:
        s.lade(QZ)
        ok1 = fertig(s, 'Start 1 (leer)')
        z1 = s.ev(ZEIT_JS); log('  Zeiten 1', json.dumps(z1, ensure_ascii=False))
        g = s.warte("__talKern.w5gemerkt === true", 120, 2, 'gemerkt')
        h1 = s.ev(HASH_JS)
        gr = s.ev("__talKern.w5groesse()")
        log('  gemerkt', g, json.dumps((__import__('json').loads(json.dumps(s.ev('__talKern.timings.w5.gemerkt || null'))))), 'Größe', json.dumps(gr))
        s.pg.reload(wait_until='commit')
        ok2 = fertig(s, 'Start 2 (Neuladen)')
        z2 = s.ev(ZEIT_JS); log('  Zeiten 2', json.dumps(z2, ensure_ascii=False))
        h2 = s.ev(HASH_JS)
        gleich = h1 == h2
        log('  Daten bitgleich (SHA-256 je Textur):', gleich, json.dumps(h1), '' if gleich else json.dumps(h2))
        # (3) verfälschen + alter Eintrag
        k = s.ev("""async () => { const d = await new Promise((ok, no) => { const r = indexedDB.open('schmetterlingswiese_tal', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
          const t = d.transaction('w5', 'readwrite'), st = t.objectStore('w5');
          const keys = await new Promise((ok) => { const r = st.getAllKeys(); r.onsuccess = () => ok(r.result); });
          const k = keys.find((x) => String(x).startsWith('boden|'));
          const e = await new Promise((ok) => { const r = st.get(k); r.onsuccess = () => ok(r.result); });
          const b = new Uint8Array(e.arrays.heights.buf); for (let i = 0; i < 64; i++) b[(b.length >> 1) + i] ^= 0x5a; e.arrays.heights.buf = b.buffer; st.put(e, k);
          st.put({ arrays: {}, meta: {} }, 'boden|0000altefassung|1280x1280');
          await new Promise((ok) => { t.oncomplete = ok; }); d.close(); return k; }""")
        log('  verfälscht:', k, '+ alter Eintrag boden|0000altefassung|…')
        s.pg.reload(wait_until='commit')
        ok3 = fertig(s, 'Start 3 (kaputter Eintrag)')
        z3 = s.ev(ZEIT_JS); log('  Zeiten 3', json.dumps(z3, ensure_ascii=False))
        h3 = s.ev(HASH_JS)
        g3 = s.warte("__talKern.w5gemerkt === true", 120, 2, 'gemerkt 3')
        keys3 = s.ev("__talKern.w5groesse().then((g) => Object.keys(g.eintraege))")
        log('  nach Start 3: Daten wie Start 1:', h3 == h1, '| neu gemerkt:', g3, '| Einträge:', json.dumps(keys3))
        # (4) Stand W4
        s.lade(QZ + '&w5=0')
        ok4 = fertig(s, 'Start 4 (w5=0)')
        z4 = s.ev(ZEIT_JS); log('  Zeiten 4 (w5=0)', json.dumps(z4, ensure_ascii=False))
        h4 = s.ev(HASH_JS)
        log('  w5=0: Daten wie W5:', h4 == h1)
        ERG['cache'] = dict(ok=[ok1, ok2, ok3, ok4], gleich=gleich, kaputtOk=(h3 == h1 and z3['w5']['cache'].get('boden') == 'kaputt'), altWeg=not any('0000altefassung' in k for k in keys3), w4gleich=(h4 == h1), zeiten=[z1, z2, z3, z4], groesse=gr, fehler=s.fehler[:8])
        log('  Seitenfehler:', len(s.fehler), json.dumps(s.fehler[:6], ensure_ascii=False))
    finally:
        s.zu()

def ui(pw):
    s = Seite(pw)
    try:
        s.lade(QZ)
        s.warte("!!(window.__app && __app.ui && __app.ui.current === 'title')", 120, 1, 'Titel')
        z = s.ev("({ fertig: __talKern.fertig, txt: (document.querySelector('.loadtxt') || {}).textContent || '', f: __talKern.fortschritt })")
        log('  Titel im Bau:', json.dumps(z, ensure_ascii=False))
        s.ev("document.querySelector('[data-a=start]').click()")
        time.sleep(1)
        z = s.ev("({ screen: __app.ui.current, fertig: __talKern.fertig })"); log('  nach Tipp auf Titel:', z)
        ok_titel = z['screen'] in ('newprofile', 'profiles', 'map') and not z['fertig']
        s.ev("(() => { const i = document.querySelector('input.name'); if (i) i.value = 'Testkind'; const b = document.querySelector('[data-a=create]'); b && b.click(); })()")
        time.sleep(1)
        z = s.ev("({ screen: __app.ui.current, fertig: __talKern.fertig, hinweis: (document.getElementById('talWarte') || {}).textContent || null, sicht: document.getElementById('talWarte') ? getComputedStyle(document.getElementById('talWarte')).display : null })")
        log('  Karte im Bau:', json.dumps(z, ensure_ascii=False))
        ok_karte = z['screen'] == 'map' and not z['fertig'] and bool(z['hinweis']) and z['sicht'] != 'none'
        s.ev("document.querySelector('[data-a=level][data-v=\"1-1\"]').click()")
        time.sleep(1)
        s.ev("document.querySelector('[data-a=go]').click()")
        time.sleep(1.5)
        z = s.ev("({ screen: __app.ui.current, game: __app.game.state, fertig: __talKern.fertig, hinweis: (document.getElementById('talWarte') || {}).textContent || null })")
        log('  „Los!“ im Bau:', json.dumps(z, ensure_ascii=False))
        ok_warten = z['screen'] == 'levelcard' and z['game'] == 'idle' and not z['fertig'] and 'Gleich' in (z['hinweis'] or '')
        fertig(s, 'Bau')
        ok_start = s.warte("__app.game.state === 'play' || __app.game.state === 'countdown'", 120, 2, 'Mission startet von selbst')
        z = s.ev("({ game: __app.game.state, level: __app.game.level && __app.game.level.id, hinweis: document.getElementById('talWarte') ? getComputedStyle(document.getElementById('talWarte')).display : null })")
        log('  nach dem Bau:', json.dumps(z))
        s.ev("document.getElementById('bPause').click()")
        time.sleep(1.5)
        s.ev("document.querySelector('[data-a=settings]').click()")
        time.sleep(1.5)
        z = s.ev("({ screen: __app.ui.current, knoepfe: Array.from(document.querySelectorAll('[data-a=talbild]')).map((b) => [b.dataset.v, b.textContent, b.classList.contains('sel')]), zeile: (document.querySelector('[data-a=talbild]') || {}).parentElement ? document.querySelector('[data-a=talbild]').parentElement.parentElement.textContent : null })")
        log('  Einstellungen:', json.dumps(z, ensure_ascii=False))
        ok_eintrag = z['screen'] == 'settings' and len(z['knoepfe']) == 2 and z['knoepfe'][0][2]
        s.ev("document.querySelector('[data-a=talbild][data-v=mittel]').click()")
        time.sleep(4)
        s.warte("!!(window.__app && __app.ui && __talKern && __talKern.stufe)", 120, 1, 'neu geladen')
        time.sleep(1)
        z = s.ev("({ screen: __app.ui.current, stufe: __talKern.stufe, woher: __talKern.stufeWoher, q: location.search, bild: localStorage.getItem('wiese_tal_bild'), alt: localStorage.getItem('tal_stufe'), zurueck: __talKern.w5zurueck || null, sel: Array.from(document.querySelectorAll('[data-a=talbild]')).filter((b) => b.classList.contains('sel')).map((b) => b.dataset.v) })")
        log('  nach „Voll“:', json.dumps(z, ensure_ascii=False))
        ok_voll = z['screen'] == 'settings' and z['stufe'] == 'mittel' and z['bild'] == 'mittel' and z['alt'] is None and 'q=mittel' in z['q']
        fertig(s, 'Bau mittel')
        z2 = s.ev(ZEIT_JS); log('  Zeiten (mittel, nach Wechsel):', json.dumps(z2, ensure_ascii=False))
        s.ev("document.querySelector('[data-a=talbild][data-v=handy]').click()")
        time.sleep(4)
        s.warte("!!(window.__app && __app.ui && __talKern && __talKern.stufe)", 120, 1, 'neu geladen 2')
        time.sleep(1)
        z = s.ev("({ screen: __app.ui.current, stufe: __talKern.stufe, q: location.search, bild: localStorage.getItem('wiese_tal_bild') })")
        log('  nach „Schön & flüssig“:', json.dumps(z, ensure_ascii=False))
        ok_zurueck = z['screen'] == 'settings' and z['stufe'] == 'handy' and z['bild'] == 'handy'
        s.ev("document.querySelector('[data-a=setback]').click()")
        time.sleep(1)
        z = s.ev("({ screen: __app.ui.current })"); log('  Fertig ✓ →', z)
        ERG['ui'] = dict(titel=ok_titel, karte=ok_karte, warten=ok_warten, start=ok_start, eintrag=ok_eintrag, voll=ok_voll, zurueck=ok_zurueck, karteDanach=z['screen'] == 'map', fehler=s.fehler[:8])
        log('  Seitenfehler:', len(s.fehler), json.dumps(s.fehler[:6], ensure_ascii=False))
    finally:
        s.zu()

def main(args):
    log('==== w5_start', ' '.join(args), 'Q=' + QZ)
    with sync_playwright() as pw:
        for a in args:
            try:
                {'cache': cache, 'ui': ui}[a](pw)
            except Exception as e:
                log('  FEHLER in', a, str(e)[:400])
                ERG[a] = {'fehler': str(e)[:400]}
    log('ERGEBNIS', json.dumps(ERG, ensure_ascii=False)[:3000])
    with open(LOG.replace('.log', '.json'), 'w') as f: json.dump(ERG, f, ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main(sys.argv[1:] or ['cache'])
