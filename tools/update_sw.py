# Schreibt sw.js neu: Precache-Liste aller Spieldateien + Inhalts-Hash als Version (Cache-Busting).
# Nach jeder Änderung an Spieldateien ausführen: python3 tools/update_sw.py
# 4.0.0: dazu alle Dateien, die das Spiel im gemalten Tal lädt (Standard seit 4.0.0): die Module, die js/main.js über die
# Tal-Umleitungen der Import-Map in index.html (var TAL = {...}) erreicht, samt Arbeits-Thread, Stildatei und den Dateien,
# die per new URL(…, import.meta.url) geholt werden, plus TAL_EXTRA (Bodenbilder; ihre Namen stehen nur in ground.js des
# Spenders). Ermittelt aus den Importen und den Abrufen eines Starts im Testbrowser (tal/notes/W6_umstieg.md), nicht aus
# dem Ordnerinhalt: keine Fotos, Notizen, Werkzeuge, nicht die Nur-Fliegen-Seite tal/index.html und ihre eigenen Dateien.
# Die Build-Kennung steht auch in index.html (<meta name="wiese-build">, liest die Welt-Wahl); für den Hash zählt
# index.html ohne diesen Wert, sonst wäre das Skript nicht idempotent.
import hashlib, os, posixpath, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAL_EXTRA = ['tal/assets/textures/Ground048_Color.jpg', 'tal/assets/textures/Ground048_NormalGL.jpg',
             'tal/assets/textures/Ground103_Color.jpg', 'tal/assets/textures/Ground103_NormalGL.jpg']
META = re.compile(rb'(<meta name="wiese-build" content=")[^"]*(">)')

def lies(f):
    return open(os.path.join(ROOT, f), 'rb').read()

def tal_dateien():
    """Dateien unter tal/, die das Spiel im Tal lädt: Import-Graph ab js/main.js mit den Umleitungen der Import-Map."""
    html = lies('index.html').decode('utf-8')
    block = re.search(r'var TAL = \{(.*?)\};', html, re.S)
    if not block: sys.exit('index.html: var TAL = {...} nicht gefunden')
    umleitung = {k[2:]: v[2:] for k, v in re.findall(r"'(\./[^']+)':\s*'(\./[^']+)'", block.group(1))}
    muster = [re.compile(r'''\bfrom\s*['"]([^'"]+)['"]'''), re.compile(r'''\bimport\s*['"]([^'"]+)['"]'''),
              re.compile(r'''\bimport\(\s*['"]([^'"]+)['"]\s*\)'''),
              re.compile(r'''new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url\s*\)''')]
    worker = re.compile(r'''new Worker\(\s*new URL\(\s*['"]([^'"]+)['"]''')
    gesehen, offen, fehlt = set(), [('js/main.js', 'dok')], []
    while offen:
        f, art = offen.pop()
        if (f, art) in gesehen: continue
        gesehen.add((f, art))
        if not f.endswith(('.js', '.mjs')): continue
        text = lies(f).decode('utf-8')
        text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
        text = re.sub(r'(?m)^\s*//.*$', '', text)
        wk = set(worker.findall(text))
        for m in muster:
            for spez in m.findall(text):
                if not spez.startswith('.'): continue        # 'three' (lib/ ist ohnehin dabei)
                if spez.endswith('/'): continue              # Ordner (Bodenbilder: TAL_EXTRA)
                ziel = posixpath.normpath(posixpath.join(posixpath.dirname(f), spez))
                kind = 'worker' if (spez in wk or art == 'worker') else 'dok'
                if kind == 'dok' and ziel in umleitung: ziel = umleitung[ziel]  # Import-Map gilt nicht in Arbeits-Threads
                if not os.path.isfile(os.path.join(ROOT, ziel)): fehlt.append(f + ' → ' + spez); continue
                offen.append((ziel, kind))
    if fehlt: sys.exit('Import ohne Datei: ' + '; '.join(fehlt))
    tal = sorted({f for f, _ in gesehen if f.startswith('tal/')} | set(TAL_EXTRA))
    for f in tal:
        if not os.path.isfile(os.path.join(ROOT, f)): sys.exit('fehlt: ' + f)
    return tal

files = ['index.html', 'manifest.webmanifest', 'css/style.css']
for d in ['js', 'lib', 'icons']:
    for dp, dn, fn in os.walk(os.path.join(ROOT, d)):
        for f in sorted(fn):
            if f.endswith(('.js', '.png', '.css')) and not f.startswith('.'):
                files.append(os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, '/'))  # auch unter Windows „/“
files = sorted(set(files) | set(tal_dateien()))
h = hashlib.sha256()
for f in files:
    if f == 'js/build.js': continue  # enthält selbst die Version
    b = lies(f)
    if f == 'index.html': b = META.sub(rb'\1\2', b)  # Build-Kennung im <meta> zählt nicht
    h.update(f.encode()); h.update(b)
ver = h.hexdigest()[:10]
# UTF-8 und LF ausdrücklich (gleiches Ergebnis auf Mac und Windows)
tpl = open(os.path.join(ROOT, 'tools', 'sw.template.js'), encoding='utf-8').read()
out = tpl.replace('__VERSION__', ver).replace('__ASSETS__', ',\n  '.join("'" + f + "'" for f in files))
open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8', newline='\n').write(out)
# Version auch im Spiel anzeigen
mj = os.path.join(ROOT, 'js', 'build.js')
open(mj, 'w', encoding='utf-8', newline='\n').write(f"export const BUILD = '{ver}';\n")
# … und in index.html für die Welt-Wahl (Rückfall-Merker gelten je Build-Kennung)
html = lies('index.html')
if not META.search(html): sys.exit('index.html: <meta name="wiese-build"> fehlt')
neu = META.sub(rb'\g<1>' + ver.encode() + rb'\g<2>', html)
if neu != html: open(os.path.join(ROOT, 'index.html'), 'wb').write(neu)
print('sw.js Version', ver, len(files), 'Dateien, davon', sum(1 for f in files if f.startswith('tal/')), 'unter tal/')
