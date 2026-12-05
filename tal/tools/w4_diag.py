#!/usr/bin/env python3
# W4 Diagnose im Testbrowser (SwiftShader, nur ABLAUF/Zustand, kein Aussehen): Glühwürmchen (Ambient) und Ziel-Lichthöfe in
# Mission 5-1 mit ?welt=tal. Aufruf NUR über browser_lauf.sh (Speicher-Käfig):
#   /home/hermes/.hermes/profiles/fable/rogwait/browser_lauf.sh 600 /home/hermes/standby/skript-venv/bin/python tal/tools/w4_diag.py [mission]
import json, sys, time
from playwright.sync_api import sync_playwright

BASE = 'http://127.0.0.1:8792/index.html?welt=tal&q=handy&skala=0.5&dichte=0.05&ringe=knapp&baeume=0&tonlos&nosw&bild'
MISSION = sys.argv[1] if len(sys.argv) > 1 else '5-1'
T0 = time.time()
def log(*a): print(f'+{time.time() - T0:5.0f}s', *a, flush=True)

DIAG = r"""(() => {
  const A = __app.world.ambient, m = A && A.mat, K = __talKern, g = __app.game;
  const r = { ambient: m ? { mode: m.uniforms.uMode.value, glueh: m.uniforms.uTalGlueh ? m.uniforms.uTalGlueh.value : 'kein Patch',
      vsPatch: m.vertexShader.includes('TAL W4'), fsPatch: m.fragmentShader.includes('TAL W4'), blending: m.blending, eqA: m.blendEquationAlpha,
      count: A.geo.drawRange.count, box: m.uniforms.uBox.value.toArray(), center: m.uniforms.uCenter.value.toArray().map(x => +x.toFixed(1)),
      px: m.uniforms.uPx.value, visible: A.points.visible, inSzene: !!A.points.parent && !!A.points.parent.parent, programm: !!(__app.renderer.r.properties.get(m).currentProgram) } : null,
    nacht: K.U4.uTalNacht.value, w4: K.w4an, welt: K.welt, fehler: (window.__errors || []).slice(0, 3).map(String), kern: K.fehler.slice(0, 2) };
  const ziele = [];
  if (g && g.tasks) for (const t of g.tasks) for (const k in t) {
    const v = t[k]; if (!v || typeof v !== 'object' || !v.glow) continue;
    const gm = v.glow.material, ic = v.glow.instanceColor;
    ziele.push({ aufgabe: t.cfg && t.cfg.type, pool: k, uColor: gm.uniforms.uColor && gm.uniforms.uColor.value.toArray().map(x => +x.toFixed(2)),
      instanzFarbe: ic ? Array.from(ic.array.slice(0, 3)).map(x => +x.toFixed(2)) : null, intens: gm.uniforms.uIntensity && gm.uniforms.uIntensity.value });
  }
  r.ziele = ziele;
  return JSON.stringify(r);
})()"""

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'])
    p = b.new_context(viewport={'width': 480, 'height': 240}, device_scale_factor=1).new_page()
    p.on('pageerror', lambda e: log('Seitenfehler', str(e)[:200]))
    p.goto(BASE)
    for i in range(120):
        time.sleep(3)
        try:
            if p.evaluate("!!(window.__talKern && __talKern.fertig && window.__game && window.__app)"): break
        except Exception as e: log('warte', str(e)[:80])
    log('Tal bereit', p.evaluate("JSON.stringify(__talKern.timings)")[:200])
    p.evaluate(f"(__app.progress.cur||(__app.progress.create('Testkind'),__app.setLookFromProfile()), __game.start('{MISSION}','leicht'), 1)")
    t1 = time.time()
    while time.time() - t1 < 120:
        time.sleep(3)
        st = p.evaluate("JSON.stringify(__game.state())")
        if '"game":"play"' in st.replace(' ', ''): break
    time.sleep(6)
    log('Diagnose', p.evaluate(DIAG))
    # Signalfarbe (Skill optik-runden): Glühwürmchen magenta, groß, viele, ohne Blinken – kommen sie im Bild an?
    import base64
    def foto(name):
        d = p.evaluate("(() => { const c = document.querySelector('canvas'); return c.toDataURL('image/png'); })()")
        open(f'tal/out/w4_diag_{name}.png', 'wb').write(base64.b64decode(d.split(',')[1]))
    p.evaluate("(__game.freeze(true), 1)")
    time.sleep(4); foto('normal')
    p.evaluate("(__talKern.w4fein({glueh: 5, gluehHell: 3, gluehZahl: 5}), __talKern.U4.uTalGluehA.value.setRGB(3, 0, 3), __talKern.U4.uTalGluehB.value.setRGB(3, 0, 3), 1)")
    time.sleep(6); foto('magenta')
    log('nach Signal', p.evaluate("JSON.stringify({glueh: __talKern.U4.uTalGlueh.value, k: __talKern.U4.uTalGluehK.value, a: __talKern.U4.uTalGluehA.value.toArray(), n: __app.world.ambient.geo.drawRange.count, frames: __app.frames})"))
    b.close()
