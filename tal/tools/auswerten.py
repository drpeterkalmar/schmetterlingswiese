#!/usr/bin/env python3
"""Fasst die Messberichte von probe.py zusammen (Markdown-Tabellen für TAL_BERICHT.md).
Aufruf: python3 tal/tools/auswerten.py <ordner mit bericht*.json> [...]"""
import glob, json, os, statistics, sys

zeilen = []
for ordner in sys.argv[1:]:
    for f in sorted(glob.glob(os.path.join(ordner, 'bericht*.json'))):
        for r in json.load(open(f, encoding='utf-8')):
            rs = r['runden']
            ok = [x for x in rs if x.get('fps')]
            def med(key, sub='fps'):
                v = [x[sub][key] for x in ok if x[sub].get(key) is not None]
                return statistics.median(v) if v else None
            bereit = [x['bereit_s'] for x in rs if x.get('wait') == 'ok']
            info = next((x.get('info') for x in rs if x.get('info')), None) or {}
            tim = next((x.get('timings') for x in rs if x.get('timings')), None) or {}
            dl = next((x.get('download') for x in rs if x.get('download')), None) or {}
            gpu = {x.get('gpu', '')[:40] for x in rs}
            puffer = next((x['fps'].get('puffer') for x in ok), None) or info.get('buffer')
            zeilen.append({
                'name': r['name'], 'format': '%dx%d@%s%s' % (r['size'][0], r['size'][1], r['dpr'], ' mobil' if r.get('mobile') else ''),
                'puffer': 'x'.join(map(str, puffer)) if puffer else '-',
                'fps': med('fps'), 'fps_alle': [x['fps']['fps'] for x in ok], 'ohne': med('fps_ohne_haenger'), 'p50': med('p50'), 'p99': med('p99'),
                'haenger': [x['fps'].get('haenger') for x in ok], 'tick': med('tick_p50'),
                'bereit': statistics.median(bereit) if bereit else None, 'bereit_alle': bereit,
                'calls': info.get('calls'), 'tris': info.get('tris'), 'gpu': '; '.join(sorted(gpu)),
                'bereitMs': tim.get('bereitMs'), 'himmelMs': tim.get('himmelMs'), 'bergeMs': tim.get('bergeMs'), 'bodenWorkerMs': tim.get('bodenWorkerMs'), 'shader': tim.get('shader'), 'workerFehler': tim.get('workerFehler'),
                'dl_mb': round(dl.get('bodyBytes', 0) / 1048576, 2) if dl else None, 'dateien': dl.get('dateien'),
                'fehler': [x.get('fehler') for x in rs if x.get('fehler')] + [e for x in rs for e in (x.get('errors') or [])],
            })

def z(v, fmt='{:.1f}'):
    return '–' if v is None else (fmt.format(v) if isinstance(v, (int, float)) else str(v))

print('| Job | Format | Puffer | Bilder/s (Median, Mittelwert) | Einzelwerte | ohne Hänger | p50 ms | p99 ms | Hänger >50 ms | Tick p50 ms | Draw-Calls | Dreiecke | bereit s |')
print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for r in zeilen:
    print('| %s | %s | %s | **%s** | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (
        r['name'], r['format'], r['puffer'], z(r['fps']), ' / '.join(z(x) for x in r['fps_alle']), z(r['ohne']), z(r['p50'], '{:.2f}'), z(r['p99'], '{:.2f}'),
        ','.join(str(x) for x in r['haenger']), z(r['tick'], '{:.2f}'), z(r['calls'], '{}'), z(r['tris'], '{:,}').replace(',', '.'), z(r['bereit'])))
print()
print('| Job | bereit ms (Seite) | Himmel ms | davon Berge ms | Boden-Worker ms | Shader ms | Download MB (roh) | Dateien | GPU | Fehler |')
print('|---|---|---|---|---|---|---|---|---|---|')
for r in zeilen:
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |' % (r['name'], z(r['bereitMs'], '{}'), z(r['himmelMs'], '{}'), z(r['bergeMs'], '{}'), z(r['bodenWorkerMs'], '{}'),
                                                       z(r['shader'], '{}'), z(r['dl_mb'], '{}'), z(r['dateien'], '{}'), r['gpu'], ('; '.join(map(str, r['fehler'])) or '')[:120] + (' WORKER: ' + r['workerFehler'] if r['workerFehler'] else '')))
