# 4.0.0: Ohne Schalter startet das Spiel im gemalten Tal (index.html, Welt-Wahl). Die Browser-Tests unter tests/ prüfen
# weiter die alte Wiese (das Spiel bis 3.3.0): jede Spiel-Adresse (…index.html…) ohne welt-Schalter bekommt welt=alt.
# Eingehängt in util.py und perf_gate.py – alle anderen Browser-Tests importieren eins von beiden –, damit kein Test
# einzeln umgeschrieben werden muss. TESTWELT=tal lässt die Adressen unverändert (dann startet das Tal).
import os, re
from playwright.sync_api import Page

TESTWELT = os.environ.get('TESTWELT', 'alt')

def mit_welt(url):
    if TESTWELT != 'alt' or 'index.html' not in url or re.search(r'[?&]welt=', url): return url
    teil = url.split('#', 1)
    teil[0] += ('&' if '?' in teil[0] else '?') + 'welt=alt'
    return '#'.join(teil)

if not getattr(Page.goto, '_testwelt', False):
    _goto = Page.goto
    def goto(self, url, *a, **k): return _goto(self, mit_welt(url), *a, **k)
    goto._testwelt = True
    Page.goto = goto
