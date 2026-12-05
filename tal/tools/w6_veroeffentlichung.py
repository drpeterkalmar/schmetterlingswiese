#!/usr/bin/env python3
# W6 (7) Veröffentlichungs-Prüfung: Was läge nach dem Übernehmen von talspiel nach main NEU öffentlich auf GitHub Pages
# (Ordner, Dateizahl, Größe), und wo stehen private Spuren (Tailscale-Adressen 100.64–100.127, /home/, /Users/,
# Windows-Pfade, Tokens, Rechnernamen, Mail-Adressen, Angaben zu Personen)? Ändert nichts, schreibt nur einen Bericht.
# Aufruf: python3 tal/tools/w6_veroeffentlichung.py [basis=origin/main] [ziel=HEAD] > tal/out/w6_veroeffentlichung.txt
import collections, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASIS = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
ZIEL = sys.argv[2] if len(sys.argv) > 2 else 'HEAD'
git = lambda *a: subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True, check=True).stdout

MUSTER = [
    ('Tailscale-Adresse', re.compile(r'\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b')),
    ('Pfad /home/', re.compile(r'/home/[\w.-]+')),
    ('Pfad /Users/', re.compile(r'/Users/[\w.-]+')),
    ('Windows-Pfad', re.compile(r'\b[A-Za-z]:\\\\?[\w$ .-]+|\\\\Users\\\\|C:/Users/')),
    ('Token', re.compile(r'\b(?:ghp_|gho_|github_pat_|sk-[A-Za-z0-9]{8}|xox[abp]-|AKIA[0-9A-Z]{8}|AIza[0-9A-Za-z_-]{10})|-----BEGIN [A-Z ]*PRIVATE KEY')),
    ('Rechnername', re.compile(r'\b(?:rog\d*|rog17|hermes-standby|mac-?mini|macmini|tailscale|tailnet|\.ts\.net)\b', re.I)),
    ('Mail-Adresse', re.compile(r'\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b')),
    ('Person/Privates', re.compile(r'\b(?:Peter|Kalmar|Familie|Kinder|Sohn|Tochter|Ehefrau|Frau|Urlaub|Reise|abwesend|Abwesenheit|Termin|Geburtstag|Handy von|iPhone von)\b')),
]
TEXT = ('.js', '.mjs', '.py', '.md', '.html', '.css', '.json', '.txt', '.log', '.sh', '.ps1', '.webmanifest', '.svg', '.yml', '.yaml', '.toml', '.cfg', '.out')

def main():
    zeilen = [l.split('\t') for l in git('diff', '--name-status', '--no-renames', BASIS, ZIEL).splitlines() if l.strip()]
    neu = [(s, p) for s, p in zeilen if s in ('A', 'M')]
    weg = [p for s, p in zeilen if s == 'D']
    print(f'# Veröffentlichungs-Prüfung {BASIS}..{ZIEL} ({git("rev-parse", "--short", ZIEL).strip()})\n')
    print(f'Neu oder geändert: {len(neu)} Dateien (A {sum(1 for s, _ in neu if s == "A")}, M {sum(1 for s, _ in neu if s == "M")}), gelöscht: {len(weg)}\n')
    gruppen = collections.OrderedDict()
    for s, p in sorted(neu, key=lambda x: x[1]):
        teile = p.split('/')
        g = '/'.join(teile[:3]) if teile[0] == 'tal' and len(teile) > 3 else ('/'.join(teile[:2]) if len(teile) > 2 else (teile[0] if len(teile) > 1 else '(Wurzel)'))
        n, b = gruppen.get(g, (0, 0))
        gruppen[g] = (n + 1, b + len(git('show', f'{ZIEL}:{p}').encode('utf-8', 'surrogateescape')) if not p.endswith(('.jpg', '.png')) else b + int(git('cat-file', '-s', f'{ZIEL}:{p}')))
    print('| Ordner | Dateien | Größe |\n|---|---|---|')
    gesamt_n = gesamt_b = 0
    for g, (n, b) in gruppen.items():
        print(f'| {g} | {n} | {b / 1024:.1f} KB |'); gesamt_n += n; gesamt_b += b
    print(f'| **zusammen** | **{gesamt_n}** | **{gesamt_b / 1024 / 1024:.2f} MB** |\n')
    # Fundstellen: nur Zeilen, die gegenüber main neu sind (bei geänderten Dateien) bzw. ganze neue Dateien
    print('## Fundstellen (Datei:Zeile: Art: Ausschnitt)\n')
    zaehl = collections.Counter()
    for s, p in neu:
        if not p.endswith(TEXT):
            continue
        if s == 'A':
            inhalt = git('show', f'{ZIEL}:{p}').splitlines()
            kandidaten = list(enumerate(inhalt, 1))
        else:
            kandidaten = []
            for block in re.finditer(r'^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@.*?(?=^@@|\Z)', git('diff', '-U0', BASIS, ZIEL, '--', p), re.M | re.S):
                nr = int(block.group(1))
                for l in block.group(0).splitlines()[1:]:
                    if l.startswith('+'): kandidaten.append((nr, l[1:])); nr += 1
        for nr, l in kandidaten:
            for art, m in MUSTER:
                for t in m.finditer(l):
                    zaehl[art] += 1
                    a = max(0, t.start() - 50)
                    print(f'- `{p}:{nr}`: {art}: `{l[a:t.end() + 50].strip()[:160]}`')
    # Bilder: Metadaten (EXIF/GPS) in neuen JPG/PNG
    print('\n## Bilder mit Metadaten-Kennung (EXIF/GPS/XMP)\n')
    for s, p in neu:
        if p.endswith(('.jpg', '.jpeg', '.png')):
            roh = subprocess.run(['git', '-C', ROOT, 'show', f'{ZIEL}:{p}'], capture_output=True).stdout[:65536]
            treffer = [k for k in (b'Exif', b'GPS', b'xmp', b'XMP', b'iPhone', b'Android') if k in roh]
            if treffer: print(f'- `{p}`: {", ".join(t.decode() for t in treffer)}'); zaehl['Bild-Metadaten'] += 1
    print('\n## Zählung\n')
    for art, n in zaehl.most_common(): print(f'- {art}: {n}')
    # Baum-Prüfungen
    alle = git('ls-tree', '-r', '--name-only', ZIEL).splitlines()
    mit = [p for p in alle if p.endswith(TEXT) and '{{' in git('show', f'{ZIEL}:{p}')]
    print(f'\n## Baum\n\n- `.nojekyll` vorhanden: {".nojekyll" in alle}')
    print(f'- Dateien mit `{{{{` im Baum ({len(mit)}): ' + ', '.join(f'`{p}`' for p in mit[:40]))

main()
