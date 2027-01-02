"""Difumina el borde de las sombras de las fotos, para que no se vea el recorte, y saca las miniaturas.
Uso: python3 5-retoca.py CARPETA_DE_ORIGEN CARPETA_DE_FOTOS
"""
import sys, glob, os
import numpy as np
from PIL import Image
o, d = sys.argv[1:3]; os.makedirs(d, exist_ok=True); n = 0
for f in sorted(glob.glob(o + '/*.webp')):
    a = np.array(Image.open(f).convert('RGBA')).astype(float); h, w = a.shape[:2]; A = a[..., 3]
    x, y = np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * .2), np.minimum(np.arange(h), np.arange(h)[::-1]) / (h * .2)
    e = np.minimum(1, x)[None] * np.minimum(1, y)[:, None]; e = e * e * (3 - 2 * e)
    sombra = (A < 250) & (a[..., :3].max(2) < 60)        # lo semitransparente y oscuro es sombra; la pieza es opaca
    a[..., 3] = np.where(sombra, A * e, A); im = Image.fromarray(a.round().astype(np.uint8)); b = os.path.basename(f); q = b[:-5]
    im.save(f'{d}/{b}', quality=82, method=6); n += 1
    if '-' not in q: m = im.crop(Image.fromarray(np.where(sombra, 0, A).astype(np.uint8)).getbbox()); m.thumbnail((260, 128)); m.save(f'{d}/mini-{q}.webp', quality=84)
print(n, 'fotos')
