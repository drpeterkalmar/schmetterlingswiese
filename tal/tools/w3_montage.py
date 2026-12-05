#!/usr/bin/env python3
"""W3: Montage zweier Fotos nebeneinander (links A, rechts B, ohne wertende Beschriftung) und Grobraster-Farbmessung.

  python3 tal/tools/w3_montage.py <a.jpg> <b.jpg> <aus.jpg> [x0,y0,x1,y1] [faktor]
  python3 tal/tools/w3_montage.py --raster <bild.jpg> x0,y0,x1,y1 [spalten zeilen]   -> mittlere Farbe je Feld + Wärme R−B
"""
import sys
from PIL import Image


def montage(a, b, aus, box=None, k=1.0):
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if box:
        A, B = A.crop(box), B.crop(box)
    if k != 1.0:
        A = A.resize((int(A.width * k), int(A.height * k)), Image.LANCZOS)
        B = B.resize((int(B.width * k), int(B.height * k)), Image.LANCZOS)
    M = Image.new('RGB', (A.width + B.width + 10, max(A.height, B.height)), (255, 255, 255))
    M.paste(A, (0, 0)); M.paste(B, (A.width + 10, 0))
    M.save(aus, quality=92)
    print(aus, M.size)


def raster(bild, box, nx=6, ny=4):
    im = Image.open(bild).convert('RGB').crop(box)
    w, h = im.size
    for j in range(ny):
        zeile = []
        for i in range(nx):
            f = im.crop((i * w // nx, j * h // ny, (i + 1) * w // nx, (j + 1) * h // ny))
            px = list(f.getdata()); n = len(px)
            r = sum(p[0] for p in px) / n; g = sum(p[1] for p in px) / n; b = sum(p[2] for p in px) / n
            zeile.append(f"{r:3.0f},{g:3.0f},{b:3.0f}({r - b:+4.0f})")
        print(' | '.join(zeile))


if __name__ == '__main__':
    if sys.argv[1] == '--raster':
        box = tuple(int(v) for v in sys.argv[3].split(','))
        nx, ny = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (6, 4)
        raster(sys.argv[2], box, nx, ny)
    else:
        box = tuple(int(v) for v in sys.argv[4].split(',')) if len(sys.argv) > 4 and sys.argv[4] != '-' else None
        k = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
        montage(sys.argv[1], sys.argv[2], sys.argv[3], box, k)
