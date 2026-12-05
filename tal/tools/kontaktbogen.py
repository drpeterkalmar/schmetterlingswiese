# Kontaktbogen: mehrere Fotos beschriftet nebeneinander (für EINE Bildprüfung). Aufruf: kontaktbogen.py <ziel.jpg> <foto…>
import sys
from PIL import Image, ImageDraw
ziel, fotos = sys.argv[1], sys.argv[2:]
bilder = [Image.open(f).convert('RGB') for f in fotos]
w, h = max(b.width for b in bilder), max(b.height for b in bilder)
spalten = 2 if len(bilder) > 1 else 1
zeilen = (len(bilder) + spalten - 1) // spalten
bogen = Image.new('RGB', (spalten * w, zeilen * (h + 18)), 'white')
d = ImageDraw.Draw(bogen)
for i, (b, f) in enumerate(zip(bilder, fotos)):
    x, y = (i % spalten) * w, (i // spalten) * (h + 18)
    d.text((x + 4, y + 3), f'{i + 1}: ' + f.rsplit('/', 1)[-1], fill='black')
    bogen.paste(b, (x, y + 18))
bogen.save(ziel, quality=88)
print(ziel, bogen.size)
