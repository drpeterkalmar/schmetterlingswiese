#!/usr/bin/env python3
# W5 (2) – Bäume außerhalb des Bildes: Zeichenaufrufe/Dreiecke je Bild und Pixeldifferenz im Testbrowser (SwiftShader).
# Je Welt: Mission X-1 (leicht) starten, 1,5 s Spielzeit, einfrieren; dann die Kamera in N Schritten einmal um die
# senkrechte Achse drehen und je Blick zeichnen: Sichtprüfung AUS (= Stand W4) und AN. Ergebnis je Blick: Aufrufe und
# Dreiecke aus/an, Pixeldifferenz an gegen aus (Anteil geänderter Bildpunkte, größte Abweichung), Kontrolle aus gegen aus
# (Bestimmtheit des Bildes, nur im Startblick). Dreiecke hängen nicht von der Grafikkarte ab; Fenster 844×390 wie am Mac.
# Fotos des Startblicks aus/an je Welt (PNG aus dem Zeichenpuffer, ?bild).
# Aufruf NUR über den Starter:
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 3000 /home/hermes/standby/skript-venv/bin/python tal/tools/w5_sicht.py wiese sonne teich kirsch abend
# Umgebung: BASE, Q (Standard &q=handy&skala=0.5&tonlos&bild), N (Blicke je Welt, Standard 12), LOG, FOTOS
import base64, json, os, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = os.environ.get('BASE', 'http://127.0.0.1:8792/')
QZ = os.environ.get('Q', '&q=handy&skala=0.5&tonlos&bild')
N = int(os.environ.get('N', 12))
LOG = os.environ.get('LOG', os.path.join(ROOT, 'tal/out/w5_sicht.log'))
FOTOS = os.environ.get('FOTOS', os.path.join(ROOT, 'tal/fotos/w5/sicht'))
W, H = int(os.environ.get('W', 844)), int(os.environ.get('H', 390))
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
MISSION = {'wiese': '1-1', 'sonne': '2-1', 'teich': '3-1', 'kirsch': '4-1', 'abend': '5-1'}
T0 = time.time()

def log(*a):
    s = time.strftime('%H:%M:%S') + f' +{time.time() - T0:6.0f}s ' + ' '.join(str(x) for x in a)
    with open(LOG, 'a') as f: f.write(s + '\n')
    print(s, flush=True)

HELFER = """window.W5t = {
  bilder(n) { const f0 = __app.frames; return new Promise((r) => { const c = () => (__app.frames >= f0 + n ? r() : setTimeout(c, 30)); c(); }); },
  lese() { const r = __app.renderer.r, gl = r.getContext(); r.setRenderTarget(null); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; },
  diff(a, b) { let n = 0, mx = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d) { n++; if (d > mx) mx = d; } } return { n, anteil: +(n / (a.length / 4)).toFixed(6), max: mx }; },
  async messe(sicht) { __talKern.w5sicht(sicht); await W5t.bilder(2); return { calls: __talKern.proBild.calls, tris: __talKern.proBild.tris, px: W5t.lese(), baum: __talKern.baumStat.gezeichnet }; },
  async start(lvl) {
    __app.progress.cur || (__app.progress.create('Testkind'), __app.setLookFromProfile());
    __game.freeze(false); window.__ts = 0;
    __game.start(lvl, 'leicht');
    await new Promise((r) => { const c = () => { const s = __game.state(); if (s.level === lvl && s.game === 'play') { window.__ts = window.__ts || __app.t; if (__app.t > window.__ts + 1.5) return r(); } setTimeout(c, 50); }; c(); });
    __game.freeze(true); __app.darst.bereit = false;
    await W5t.bilder(2);
    const T = await import('./js/world/terrain.js'), p = __app.player.pos, c = __app.camera, d = c.getWorldDirection(c.position.clone());
    return { hh: +(p.y - T.height(p.x, p.z)).toFixed(2), camHH: +(c.position.y - T.height(c.position.x, c.position.z)).toFixed(2), abstand: +c.position.distanceTo(p).toFixed(2), neigung: +(Math.asin(d.y) * 57.3).toFixed(1) };
  },
  async drehung(n, foto) {
    const cam = __app.camera, q0 = cam.quaternion.clone(), Q = q0.constructor, V = cam.position.constructor, Y = new V(0, 1, 0);
    const out = [], fotos = {};
    for (let k = 0; k < n; k++) {
      cam.quaternion.copy(q0).premultiply(new Q().setFromAxisAngle(Y, (k * 2 * Math.PI) / n)); cam.updateMatrixWorld();
      const a = await W5t.messe(false);
      if (k === 0 && foto) fotos.aus = __app.renderer.r.domElement.toDataURL('image/png');
      const kontrolle = k === 0 ? W5t.diff(a.px, (await W5t.messe(false)).px) : null;
      const b = await W5t.messe(true);
      if (k === 0 && foto) fotos.an = __app.renderer.r.domElement.toDataURL('image/png');
      out.push({ k, grad: Math.round((k * 360) / n), aus: [a.calls, a.tris], an: [b.calls, b.tris], baeume: b.baum, diff: W5t.diff(a.px, b.px), kontrolle });
    }
    cam.quaternion.copy(q0); cam.updateMatrixWorld();
    __talKern.w5sicht(true);
    return { out, fotos, alle: __talKern.baumStat.alle, horizont: __talKern.horizontStat && __talKern.horizontStat() };
  },
  async schattenPaar(tag) { // Schatten W5 gegen W3 im selben eingefrorenen Bild (Sichtprüfung an)
    const T = await import('./js/world/terrain.js'), p = __app.player.pos, s = __talKern.U3.uTalSchatten.value[0];
    __talKern.w5schatten(true); await W5t.bilder(2); const a = W5t.lese(), r5 = [+s.z.toFixed(2), +s.w.toFixed(3)];
    const f5 = __app.renderer.r.domElement.toDataURL('image/png');
    __talKern.w5schatten(false); await W5t.bilder(2); const b = W5t.lese(), r3 = [+s.z.toFixed(2), +s.w.toFixed(3)];
    const f3 = __app.renderer.r.domElement.toDataURL('image/png');
    __talKern.w5schatten(true); await W5t.bilder(1);
    return { tag, hh: +(p.y - T.height(p.x, p.z)).toFixed(2), w5: r5, w3: r3, diff: W5t.diff(a, b), fotos: { w5: f5, w3: f3 } };
  },
  async tief(h) {
    const pl = __app.player, T = await import('./js/world/terrain.js'), c = __app.camera, d = c.getWorldDirection(c.position.clone());
    __game.freeze(false); __app.darst.bereit = true; const v = pl.pos.clone(); v.y = T.height(v.x, v.z) + h; pl.reset(v, Math.atan2(d.x, d.z)); const t0 = __app.t;
    await new Promise((r) => { const k = () => (__app.t > t0 + 1.0 ? r() : setTimeout(k, 30)); k(); });
    __game.freeze(true); __app.darst.bereit = false; await W5t.bilder(2); return 1;
  },
};"""

def main(welten):
    log('==== w5_sicht', ' '.join(welten), 'Q=' + QZ, f'{W}x{H}', 'N=', N)
    os.makedirs(FOTOS, exist_ok=True)
    erg = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=ARGS)
        ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg = ctx.new_page()
        pg.set_default_timeout(900000)
        fehler = []
        pg.on('pageerror', lambda e: fehler.append('PAGEERROR ' + str(e)[:300]))
        pg.on('console', lambda m: fehler.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        url = BASE + 'index.html?welt=tal' + QZ
        log('lade', url)
        pg.goto(url, wait_until='commit')
        ende = time.time() + 900
        while time.time() < ende:
            try:
                if pg.evaluate("!!(window.__talKern && __talKern.fertig && window.__app && __app.frames > 2)"): break
            except Exception: pass
            time.sleep(3)
        log('bereit', pg.evaluate("JSON.stringify({ b: __talKern.timings.bereitMs, mesh: __talKern.timings.w5baumMeshes })"))
        pg.evaluate(HELFER)
        for w in welten:
            t = time.time()
            lage = pg.evaluate(f"W5t.start('{MISSION[w]}')")
            log(f'  {w}: Figur über Boden {lage}')
            r = pg.evaluate(f"W5t.drehung({N}, true)")
            for name, d in r['fotos'].items():
                with open(os.path.join(FOTOS, f'w5_sicht_{w}_start_{name}.png'), 'wb') as f: f.write(base64.b64decode(d.split(',', 1)[1]))
            o = r['out']
            tris_an = [x['an'][1] for x in o]; tris_aus = [x['aus'][1] for x in o]
            zus = {'start': o[0], 'alle_baeume': r['alle'], 'tris_aus': [min(tris_aus), max(tris_aus)], 'tris_an': [min(tris_an), max(tris_an)],
                   'calls_an': [min(x['an'][0] for x in o), max(x['an'][0] for x in o)], 'calls_aus': [min(x['aus'][0] for x in o), max(x['aus'][0] for x in o)],
                   'diff_max_anteil': max(x['diff']['anteil'] for x in o), 'diff_max': max(x['diff']['max'] for x in o), 'blicke': o}
            zus['lage'] = lage
            erg[w] = zus
            if w == 'wiese' or os.environ.get('SCHATTEN_ALLE'):
                for tag, h in (('start', None), ('tief', 0.8)):
                    if h is not None: pg.evaluate(f"W5t.tief({h})")
                    sp = pg.evaluate(f"W5t.schattenPaar('{tag}')")
                    for name, d in sp.pop('fotos').items():
                        with open(os.path.join(FOTOS, f'w5_schatten_{w}_{tag}_{name}.png'), 'wb') as f: f.write(base64.b64decode(d.split(',', 1)[1]))
                    zus['schatten_' + tag] = sp
                    log(f'  {w}: Schatten {tag}: {json.dumps(sp)}')
            log(f'  {w}: Start aus {o[0]["aus"]} an {o[0]["an"]} Bäume {o[0]["baeume"]}/{r["alle"]} Horizont {r.get("horizont")} diff {o[0]["diff"]} Kontrolle {o[0]["kontrolle"]}')
            log(f'  {w}: Drehung Dreiecke aus {zus["tris_aus"]} an {zus["tris_an"]}, Aufrufe an {zus["calls_an"]}, größte Differenz Anteil {zus["diff_max_anteil"]} max {zus["diff_max"]} ({time.time() - t:.0f} s)')
        erg['fehler'] = fehler[:8]
        log('Seitenfehler:', len(fehler), json.dumps(fehler[:5], ensure_ascii=False))
        b.close()
    with open(LOG.replace('.log', '.json'), 'w') as f: json.dump(erg, f, ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main(sys.argv[1:] or list(MISSION))
