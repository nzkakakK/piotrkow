"""Dokłada warstwy 16..20 (piasek plażowy, muszelki, śnieg świeży, wydeptany i z prześwitami) do assets/mat_d.webp i mat_n.webp.
Użycie: python3 tools/materialy/dodaj.py <katalog z plikami Poly Haven 1k: nazwa_d.jpg, nazwa_n.jpg (nor_gl), nazwa_r.jpg>"""
import sys, numpy as np
from PIL import Image
L = ['dense_sand', 'coast_sand_04', 'snow_02', 'snow_01', 'snow_03']; O = 'assets/'; N = 512
o = lambda f: Image.open(f'{sys.argv[1]}/{f}.jpg')
for k in 'dn':
    im = Image.open(f'{O}mat_{k}.webp').convert('RGB').crop((0, 0, N, N * 16)); out = Image.new('RGB', (N, N * (16 + len(L)))); out.paste(im, (0, 0))
    for i, a in enumerate(L):
        q = o(a + '_' + k).convert('RGB').resize((N, N), Image.LANCZOS)
        if k == 'n': r = o(a + '_r').convert('L').resize((N, N), Image.LANCZOS); q = Image.merge('RGB', (*q.split()[:2], r))
        else: v = (np.asarray(q) / 255.) ** 2.2; print(16 + i, a, 'średnia', v.mean((0, 1)).round(3))
        out.paste(q, (0, N * (16 + i)))
    out.save(f'{O}mat_{k}.webp', quality=86, method=6)
