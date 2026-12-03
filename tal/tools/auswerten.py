#!/usr/bin/env python3
"""Fasst die Messberichte von probe.py zusammen (Markdown-Tabellen für TAL_BERICHT.md).
Aufruf: python3 tal/tools/auswerten.py <ordner mit bericht*.json> [...]  [--haenger] [--hebel] [--laden]
Tempo-Tabelle: je Job Median über die Messfenster eines Seitenaufbaus (probe.py: 3 Fenster à 2,6 s) und das
Startfenster direkt nach dem Laden getrennt; --hebel: A/B-Fenster (Name ≠ m1..), --haenger: jeder Hänger mit
Aufschlüsselung, --laden: Ladezeiten, Download, Konsole."""
import glob, json, os, statistics, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
jobs = []
for ordner in args:
    for f in sorted(glob.glob(os.path.join(ordner, 'bericht*.json'))):
        jobs += json.load(open(f, encoding='utf-8'))


def z(v, fmt='{:.1f}'):
    return '–' if v is None else (fmt.format(v) if isinstance(v, (int, float)) else str(v))


def med(v):
    v = [x for x in v if isinstance(x, (int, float))]
    return statistics.median(v) if v else None


def fmt_name(r):
    return '%d×%d@%s%s' % (r['size'][0], r['size'][1], r['dpr'], ' Touch' if r.get('mobile') else '')


def alle_fenster(rr):
    return ([dict(rr['start'], name='start')] if rr.get('start') else []) + (rr.get('messungen') or [])


print('| Job | Format | Puffer | Bilder/s (Median 3 Fenster) | Einzelwerte | p50 ms | p99 ms | Hänger >50 ms (Mess-/Startfenster) | Start: Bilder/s, max ms | Tick p50 ms | Draw-Calls | Dreiecke | bereit s (Seite) |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for r in jobs:
    for rr in r['runden']:
        ms = [m for m in rr.get('messungen') or [] if str(m.get('name', '')).startswith('m')]
        if not ms and not rr.get('start'):
            continue
        st = rr.get('start') or {}
        tim = rr.get('timings') or {}
        puf = next((m.get('puffer') for m in ms if m.get('puffer')), None) or (rr.get('info') or {}).get('buffer')
        print('| %s | %s | %s | **%s** | %s | %s | %s | %s / %s | %s, %s | %s | %s | %s | %s (%s) |' % (
            r['name'], fmt_name(r), 'x'.join(map(str, puf)) if puf else '–', z(med([m['fps'] for m in ms])), ' / '.join(z(m['fps']) for m in ms),
            z(med([m['p50'] for m in ms]), '{:.2f}'), z(med([m['p99'] for m in ms]), '{:.2f}'), sum(m.get('haenger', 0) for m in ms), st.get('haenger', '–'),
            z(st.get('fps')), z(st.get('max')), z(med([m.get('tick_p50') for m in ms]), '{:.2f}'), z(med([m.get('calls') for m in ms]), '{:.0f}'),
            z(med([m.get('tris') for m in ms]), '{:,.0f}').replace(',', '.'), z(rr.get('bereit_s')), z(tim.get('bereitMs') and tim['bereitMs'] / 1000)))

if '--hebel' in sys.argv:
    print()
    print('| Job | Fenster | Bilder/s (Median) | Einzelwerte | p50 ms | p99 ms | ms je Bild (Mittel) | Δ ms je Bild gegen basis | Draw-Calls | Hänger |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    for r in jobs:
        for rr in r['runden']:
            ms = rr.get('messungen') or []
            if not any(m.get('name') == 'basis' for m in ms):
                continue
            namen = []
            for m in ms:
                if m['name'] not in namen:
                    namen.append(m['name'])
            basis = 1000 / med([m['fps'] for m in ms if m['name'] == 'basis'])
            for n in namen:
                g = [m for m in ms if m['name'] == n]
                f = med([m['fps'] for m in g])
                print('| %s | %s | **%s** | %s | %s | %s | %.2f | %s | %s | %s |' % (r['name'], n, z(f), ' / '.join(z(m['fps']) for m in g), z(med([m['p50'] for m in g]), '{:.2f}'),
                                                                          z(med([m['p99'] for m in g]), '{:.2f}'), 1000 / f, '%+.2f' % (1000 / f - basis),
                                                                          z(med([m.get('calls') for m in g]), '{:.0f}'), sum(m.get('haenger', 0) for m in g)))

if '--haenger' in sys.argv:
    print()
    print('| Job | Fenster | bei ms | Dauer ms | Tick ms | finish ms | Rest ms | neue Shader | Heap Δ MB | Bilder in der Pause davor |')
    print('|---|---|---|---|---|---|---|---|---|---|')
    for r in jobs:
        for rr in r['runden']:
            for m in alle_fenster(rr):
                for h in m.get('haenger_liste') or []:
                    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (r['name'], m.get('name'), h['bei_ms'], h['ms'], z(h['tick']), z(h['finish']), h['rest'], h['neue_programme'], h['heap_mb'], m.get('bilder_in_pause', '–')))
    print()
    for r in jobs:
        for rr in r['runden']:
            lt = [(m.get('name'), m.get('longtasks')) for m in alle_fenster(rr) if m.get('longtasks')]
            pr = [(m.get('name'), m.get('programme_neu'), m.get('programme')) for m in alle_fenster(rr)]
            print('-', r['name'], 'Longtasks', lt, '| neue Shader je Fenster (neu, gesamt)', pr, '| Bilder in den Pausen', [m.get('bilder_in_pause') for m in rr.get('messungen') or []])

if '--laden' in sys.argv:
    print()
    print('| Job | bereit s (Browser) | bereitMs (Seite) | Himmel ms | davon Berge ms | Boden-Worker ms | Shader ms | Vorwärmen ms | Download MB (roh) | Dateien | GPU | Fehler/Konsole |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|')
    for r in jobs:
        for rr in r['runden']:
            t = rr.get('timings') or {}
            dl = rr.get('download') or {}
            fe = [rr.get('fehler')] if rr.get('fehler') else []
            fe += rr.get('errors') or []
            fe += [c for c in rr.get('console') or [] if 'X4122' not in c and 'X4000' not in c]
            print('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (r['name'], z(rr.get('bereit_s')), z(t.get('bereitMs'), '{}'), z(t.get('himmelMs'), '{}'), z(t.get('bergeMs'), '{}'),
                                                                     z(t.get('bodenWorkerMs'), '{}'), z(t.get('shader'), '{}'), z(t.get('vorwaermen'), '{}'),
                                                                     z(dl.get('bodyBytes') and round(dl['bodyBytes'] / 1048576, 2)), z(dl.get('dateien'), '{}'), (rr.get('gpu') or '')[:45],
                                                                     '; '.join(str(x)[:90] for x in fe)[:240]))
