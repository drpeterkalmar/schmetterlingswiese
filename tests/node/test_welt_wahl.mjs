// 4.0.0 (W6): Welt-Wahl im Kopf von index.html – führt GENAU den Skripttext zwischen WELTWAHL-ANFANG und WELTWAHL-ENDE
// mit nachgebildetem location/localStorage/document aus. Prüft die Rangfolge (Adresse > Rückfall-Merker dieser
// Build-Kennung > gemerkte Wahl > Standard Tal), die Geräteprüfung, den Absturz-Schutz und dass kein Ablauf in eine
// Neulade-Schleife führt (höchstens ein automatisches Neuladen je Ursache, auch ohne Speicher).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HTML = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const A = HTML.indexOf('// WELTWAHL-ANFANG'), E = HTML.indexOf('// WELTWAHL-ENDE');
const TEXT = HTML.slice(A, E);
const BUILD = /<meta name="wiese-build" content="([^"]*)">/.exec(HTML)[1];
const ALT_MAP = '<script type="importmap">{"imports":{"three":"./lib/three.module.min.js"}}</script>'; // Stand 3.3.0
const MIN = 60000;

function speicher(init = {}, kaputt = false) {
  const m = new Map(Object.entries(init));
  const nein = () => { throw new Error('SecurityError: kein Speicher'); };
  return {
    m, kaputt,
    getItem: (k) => (kaputt ? nein() : m.has(k) ? m.get(k) : null),
    setItem: (k, v) => (kaputt ? nein() : void m.set(k, String(v))),
    removeItem: (k) => (kaputt ? nein() : void m.delete(k)),
  };
}
function gl(art) {
  if (art === 'kein') return null;
  return { getExtension: (n) => (n === 'WEBGL_lose_context' ? { loseContext() {} } : n.startsWith('EXT_color_buffer') ? (art === 'ohneHalf' ? null : {}) : null) };
}
/** eine Seite laden: Skript ausführen, Ergebnis + Hilfen zurück */
function seite({ search = '', ls = speicher(), build = BUILD, gerät = 'gut', jetzt = 1e12, sichtbar = 'visible' } = {}) {
  const geschrieben = [], hörer = {};
  const doc = {
    visibilityState: sichtbar,
    querySelector: (s) => (s.includes('wiese-build') ? { getAttribute: () => build } : null),
    createElement: () => ({ getContext: (t) => (t === 'webgl2' ? gl(gerät) : null) }),
    write: (s) => geschrieben.push(s),
    addEventListener: (n, f) => { hörer['doc:' + n] = f; },
  };
  const loc = { search, pathname: '/schmetterlingswiese/index.html', hash: '', ersetzt: [], replace(u) { this.ersetzt.push(u); } };
  const win = { localStorage: ls, addEventListener: (n, f) => { hörer['win:' + n] = f; } };
  const uhr = { t: jetzt };
  const ctx = vm.createContext({ window: win, document: doc, location: loc, URLSearchParams, JSON, Array, Date: { now: () => uhr.t } });
  vm.runInContext(TEXT, ctx);
  assert.equal(geschrieben.length, 1, 'genau eine Import-Map');
  const imap = JSON.parse(geschrieben[0].replace('<script type="importmap">', '').replace('</script>', '')).imports;
  const verbergen = () => { doc.visibilityState = 'hidden'; hörer['doc:visibilitychange'] && hörer['doc:visibilitychange'](); };
  const zeigen = () => { doc.visibilityState = 'visible'; hörer['doc:visibilitychange'] && hörer['doc:visibilitychange'](); };
  const verlassen = () => { hörer['win:pagehide'] && hörer['win:pagehide'](); };
  return { w: win.__welt, imap, html: geschrieben[0], loc, ls, uhr, verbergen, zeigen, verlassen };
}
const istTal = (s) => s.imap['./js/world/world.js'] === './tal/src/spiel/world_tal.js' && Object.keys(s.imap).length === 5;
const rueck = (g, b = BUILD) => JSON.stringify({ b, g, t: 1 });
const startListe = (ls) => JSON.parse(ls.m.get('wiese_welt_start') || 'null');

test('Skripttext gefunden, Build-Kennung im <meta> vor dem Skript', () => {
  assert.ok(A > 0 && E > A && TEXT.includes('document.write'));
  assert.ok(HTML.indexOf('name="wiese-build"') < A);
  assert.match(BUILD, /^[0-9a-f]{10}$/);
});

test('Rangfolge: ohne alles Standard Tal; Tal-Umleitungen wie W2', () => {
  const s = seite();
  assert.equal(s.w.welt, 'tal'); assert.equal(s.w.grund, 'standard'); assert.ok(istTal(s));
  assert.deepEqual(s.imap, { three: './lib/three.module.min.js', './js/world/terrain.js': './tal/src/spiel/terrain_tal.js',
    './js/world/world.js': './tal/src/spiel/world_tal.js', './js/engine/renderer.js': './tal/src/spiel/renderer_tal.js',
    './tal/ref/painted-valley/src/lib/frame.js': './tal/src/pv/frame.js' });
  assert.equal(s.loc.ersetzt.length, 0);
});

test('Rangfolge: ?welt=alt = Import-Map genau wie 3.3.0, schlägt gemerkte Wahl', () => {
  const s = seite({ search: '?welt=alt&nosw', ls: speicher({ wiese_welt: 'tal' }) });
  assert.equal(s.w.welt, 'alt'); assert.equal(s.w.grund, 'adresse'); assert.equal(s.html, ALT_MAP);
});

test('Rangfolge: Adresse > Rückfall-Merker > gemerkte Wahl > Standard', () => {
  const merkerJetzt = rueck('bau');
  assert.equal(seite({ search: '?welt=tal', ls: speicher({ wiese_welt_rueck: merkerJetzt, wiese_welt: 'alt' }) }).w.grund, 'adresse');
  const r = seite({ ls: speicher({ wiese_welt_rueck: merkerJetzt, wiese_welt: 'tal' }) });
  assert.equal(r.w.welt, 'alt'); assert.equal(r.w.grund, 'rueckfall:bau'); assert.equal(r.w.nachRueckfall, true); assert.equal(r.html, ALT_MAP);
  const w = seite({ ls: speicher({ wiese_welt: 'alt' }) });
  assert.equal(w.w.welt, 'alt'); assert.equal(w.w.grund, 'wahl'); assert.equal(w.w.nachRueckfall, false);
  assert.equal(seite({ ls: speicher({ wiese_welt: 'tal' }) }).w.grund, 'wahl');
  assert.equal(seite({ ls: speicher({ wiese_welt: 'quatsch' }) }).w.grund, 'standard');
  assert.equal(seite({ search: '?welt=quatsch' }).w.grund, 'standard');
});

test('(2d) Rückfall-Merker einer anderen Build-Kennung zählt nicht: neue Kennung versucht das Tal wieder', () => {
  const ls = speicher({ wiese_welt_rueck: rueck('bau', 'aaaaaaaaaa') });
  const s = seite({ ls });
  assert.equal(s.w.welt, 'tal'); assert.equal(s.w.grund, 'standard');
  s.w.bereit();
  assert.equal(ls.m.has('wiese_welt_rueck'), false, 'bereit räumt den alten Merker weg');
  assert.equal(seite({ ls: speicher({ wiese_welt_rueck: rueck('bau', 'aaaaaaaaaa'), wiese_welt: 'alt' }) }).w.grund, 'wahl');
});

test('(2a) ohne WebGL2 / ohne Half-Float-Ziele / talfehler=webgl: sofort alte Wiese, kein Neuladen, kein Knopf', () => {
  for (const [o, name] of [[{ gerät: 'kein' }, 'kein WebGL2'], [{ gerät: 'ohneHalf' }, 'ohne Half-Float'], [{ search: '?talfehler=webgl' }, 'Test-Hebel'],
    [{ gerät: 'kein', search: '?welt=tal' }, 'auch mit ?welt=tal'], [{ gerät: 'kein', ls: speicher({ wiese_welt: 'tal' }) }, 'auch mit Wahl tal']]) {
    const s = seite(o);
    assert.equal(s.w.welt, 'alt', name); assert.equal(s.w.grund, 'geraet', name); assert.equal(s.w.kannTal, false, name);
    assert.equal(s.html, ALT_MAP, name); assert.equal(s.loc.ersetzt.length, 0, name);
    assert.equal(s.ls.m.has('wiese_welt_start'), false, name);
  }
  const alt = seite({ gerät: 'kein', ls: speicher({ wiese_welt: 'alt' }) });
  assert.equal(alt.w.grund, 'wahl'); assert.equal(alt.w.kannTal, false, 'alte Wiese weiß, dass das Tal nicht geht (kein Knopf)');
});

test('(2c) Absturz-Schutz: zwei unvollendete Vorgänger binnen 15 min → alte Wiese für diese Build-Kennung', () => {
  const ls = speicher();
  const a = seite({ ls, jetzt: 1e12 }); // stürzt ab: keine Ereignisse
  assert.equal(a.w.welt, 'tal'); assert.deepEqual(startListe(ls).t, [1e12]);
  const b = seite({ ls, jetzt: 1e12 + 2 * MIN }); // stürzt wieder ab
  assert.equal(b.w.welt, 'tal'); assert.equal(startListe(ls).t.length, 2);
  const c = seite({ ls, jetzt: 1e12 + 4 * MIN });
  assert.equal(c.w.welt, 'alt'); assert.equal(c.w.grund, 'rueckfall:absturz'); assert.equal(c.w.nachRueckfall, true);
  assert.equal(c.loc.ersetzt.length, 0, 'kein Neuladen nötig'); assert.equal(ls.m.has('wiese_welt_start'), false);
  assert.equal(JSON.parse(ls.m.get('wiese_welt_rueck')).g, 'absturz');
  assert.equal(seite({ ls, jetzt: 1e12 + 60 * MIN }).w.welt, 'alt', 'bleibt für diese Kennung');
  const neu = seite({ ls, jetzt: 1e12 + 61 * MIN, build: 'bbbbbbbbbb' });
  assert.equal(neu.w.welt, 'tal', '(2d) neue Kennung versucht wieder');
});

test('(2c) Zeitfenster: ein Absturz vor über 15 min zählt nicht; fremde Kennung zählt nicht', () => {
  const ls = speicher();
  seite({ ls, jetzt: 1e12 });
  seite({ ls, jetzt: 1e12 + 16 * MIN });
  assert.equal(seite({ ls, jetzt: 1e12 + 17 * MIN }).w.welt, 'tal');
  const ls2 = speicher({ wiese_welt_start: JSON.stringify({ b: 'cccccccccc', t: [1e12, 1e12 + 1] }) });
  assert.equal(seite({ ls: ls2, jetzt: 1e12 + 2 }).w.welt, 'tal');
});

test('(2c) Kind lädt neu oder schließt während des Ladens (beliebig oft): nie Rückfall', () => {
  const ls = speicher();
  for (let i = 0; i < 8; i++) {
    const s = seite({ ls, jetzt: 1e12 + i * 1000 });
    assert.equal(s.w.welt, 'tal', 'Start ' + i);
    if (i % 2) s.verlassen(); else { s.verbergen(); } // Neuladen/Schließen = pagehide; App wechseln/Bildschirm aus = hidden
  }
  assert.equal(ls.m.has('wiese_welt_rueck'), false);
  // verborgen, dann wieder sichtbar und dort abgestürzt: zählt wieder
  const s = seite({ ls, jetzt: 1e12 + 20000 }); s.verbergen(); s.zeigen();
  assert.equal(startListe(ls).t.length, 1);
});

test('(2c) im Hintergrund geöffnet zählt erst, wenn die Seite sichtbar wird', () => {
  const ls = speicher();
  const s = seite({ ls, sichtbar: 'hidden' });
  assert.equal(s.w.welt, 'tal'); assert.equal(ls.m.has('wiese_welt_start'), false);
  s.zeigen(); assert.equal(startListe(ls).t.length, 1);
});

test('(2c) bereit löscht die unvollendeten Starts', () => {
  const ls = speicher();
  seite({ ls, jetzt: 1e12 });
  const s = seite({ ls, jetzt: 1e12 + MIN });
  s.w.bereit();
  assert.equal(ls.m.has('wiese_welt_start'), false);
  s.verlassen();
  assert.equal(ls.m.has('wiese_welt_start'), false, 'nach bereit schreibt pagehide nichts mehr');
  assert.equal(seite({ ls, jetzt: 1e12 + 2 * MIN }).w.welt, 'tal');
});

test('(2c) ?welt=tal erzwingt: keine Absturz-Zählung, kein Rückfall aus Merkern', () => {
  const ls = speicher({ wiese_welt_start: JSON.stringify({ b: BUILD, t: [1e12, 1e12 + 1] }) });
  const s = seite({ ls, search: '?welt=tal', jetzt: 1e12 + 2 });
  assert.equal(s.w.welt, 'tal'); assert.deepEqual(startListe(ls).t, [1e12, 1e12 + 1]);
});

test('(2b) rückfall: Merker für diese Kennung, genau EIN Neuladen in die alte Wiese, danach keines mehr', () => {
  const ls = speicher();
  const s = seite({ ls, search: '?talfehler=bau&q=handy' });
  assert.equal(s.w.rueckfall('bau'), true);
  assert.equal(s.w.rueckfall('shader'), false, 'zweiter Aufruf auf derselben Seite: nichts');
  assert.deepEqual(s.loc.ersetzt, ['/schmetterlingswiese/index.html?talfehler=bau&q=handy&welt=alt&rueck=bau']);
  assert.deepEqual(JSON.parse(ls.m.get('wiese_welt_rueck')).g, 'bau');
  assert.equal(ls.m.has('wiese_welt_start'), false);
  const n = seite({ ls, search: '?talfehler=bau&q=handy&welt=alt&rueck=bau' });
  assert.equal(n.w.welt, 'alt'); assert.equal(n.w.nachRueckfall, true);
  assert.equal(n.w.rueckfall('bau'), false, 'aus der alten Wiese nie automatisch neu laden');
  assert.equal(n.loc.ersetzt.length, 0);
  const spaeter = seite({ ls }); // nächster App-Start ohne Adresse: Merker greift ohne Neuladen
  assert.equal(spaeter.w.welt, 'alt'); assert.equal(spaeter.w.grund, 'rueckfall:bau'); assert.equal(spaeter.loc.ersetzt.length, 0);
});

test('Keine Neulade-Schleife: Tal scheitert IMMER, mit und ohne Speicher, je App-Start höchstens ein Neuladen', () => {
  for (const kaputt of [false, true]) {
    const ls = speicher({}, kaputt);
    for (let start = 0; start < 5; start++) {
      let url = '', neuladen = 0;
      for (let schritt = 0; schritt < 6; schritt++) {
        const s = seite({ ls, search: url, jetzt: 1e12 + start * MIN + schritt });
        if (s.w.welt === 'tal') s.w.rueckfall('bau'); // simuliert: Bau scheitert jedes Mal
        if (!s.loc.ersetzt.length) break;
        neuladen++; url = s.loc.ersetzt[0].replace('/schmetterlingswiese/index.html', '');
      }
      assert.ok(neuladen <= 1, `Speicher ${kaputt ? 'kaputt' : 'ok'}, Start ${start}: ${neuladen} Neuladen`);
      if (!kaputt) assert.equal(neuladen, start === 0 ? 1 : 0, 'mit Speicher nur beim ersten Mal');
    }
  }
});

test('waehle: Wahl merken + neu laden; Tal nach Rückfall = neuer Versuch; ohne Speicher über die Adresse', () => {
  const ls = speicher({ wiese_welt_rueck: rueck('bau'), wiese_welt_start: JSON.stringify({ b: BUILD, t: [1] }) });
  const a = seite({ ls, search: '?welt=alt&rueck=bau&nosw' });
  a.w.waehle('tal');
  assert.deepEqual(a.loc.ersetzt, ['/schmetterlingswiese/index.html?nosw']);
  assert.equal(ls.m.get('wiese_welt'), 'tal'); assert.equal(ls.m.has('wiese_welt_rueck'), false); assert.equal(ls.m.has('wiese_welt_start'), false);
  assert.equal(seite({ ls, search: '?nosw' }).w.welt, 'tal');
  const t = seite({ ls }); t.w.waehle('alt');
  assert.deepEqual(t.loc.ersetzt, ['/schmetterlingswiese/index.html']);
  assert.equal(seite({ ls }).w.welt, 'alt');
  const ohne = seite({ ls: speicher({}, true) });
  assert.equal(ohne.w.welt, 'tal', 'ohne Speicher: Standard');
  ohne.w.waehle('alt');
  assert.deepEqual(ohne.loc.ersetzt, ['/schmetterlingswiese/index.html?welt=alt']);
});
