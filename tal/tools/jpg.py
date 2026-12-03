#!/usr/bin/env python3
"""PNG-Fotos als JPG ≤ 300 KB ablegen (zum Einchecken). Aufruf: python3 tal/tools/jpg.py ziel.jpg quelle.png [max_kb] [breite]
Mehrere Quellen nebeneinander: python3 tal/tools/jpg.py ziel.jpg a.png b.png --neben  (gleiche Höhe, 8 px Abstand)"""
import io, sys
from PIL import Image

args = [a for a in sys.argv[1:] if not a.startswith('--')]
ziel, quellen = args[0], [a for a in args[1:] if a.lower().endswith('.png')]
zahlen = [a for a in args[1:] if not a.lower().endswith('.png')]
max_kb = int(zahlen[0]) if zahlen else 300
breite = int(zahlen[1]) if len(zahlen) > 1 else None
bilder = [Image.open(q).convert('RGB') for q in quellen]
if '--neben' in sys.argv and len(bilder) > 1:
    h = min(b.height for b in bilder)
    bilder = [b.resize((round(b.width * h / b.height), h), Image.Resampling.LANCZOS) for b in bilder]
    gesamt = Image.new('RGB', (sum(b.width for b in bilder) + 8 * (len(bilder) - 1), h), (255, 255, 255))
    x = 0
    for b in bilder:
        gesamt.paste(b, (x, 0)); x += b.width + 8
    bild = gesamt
else:
    bild = bilder[0]
if breite and bild.width > breite:
    bild = bild.resize((breite, round(bild.height * breite / bild.width)), Image.Resampling.LANCZOS)
q = 90
for q in range(90, 30, -4):
    buf = io.BytesIO()
    bild.save(buf, 'JPEG', quality=q, optimize=True, progressive=True)
    if buf.tell() <= max_kb * 1024:
        break
else:
    bild = bild.resize((bild.width * 3 // 4, bild.height * 3 // 4), Image.Resampling.LANCZOS)
    buf = io.BytesIO(); bild.save(buf, 'JPEG', quality=70, optimize=True, progressive=True)
open(ziel, 'wb').write(buf.getvalue())
print(ziel, bild.size, 'q', q, round(buf.tell() / 1024), 'KB')
