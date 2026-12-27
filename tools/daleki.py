"""Daleki plan całego miasta: mapa barw terenu, mapa do radaru, bryły budynków i korony lasów. Uruchamiany po world.py (używa rastrów kafli)."""
import sys, os, re, struct, gzip, json, math, numpy as np
from PIL import Image
sys.argv = [sys.argv[0], sys.argv[1], 'x']; HERE = os.path.dirname(os.path.abspath(__file__))
src = open(HERE + '/world.py', encoding='utf8').read(); src = src[:src.index('# ---------------------------------------------------------------- drogi')]; exec(compile(src.replace('__file__', repr(HERE + '/world.py')), 'world.py', 'exec'))
NI, NJ = I1 - I0 + 1, J1 - J0 + 1; ids = np.full((NJ * 512, NI * 512), 13, np.uint8)
for i in range(I0, I1 + 1):
    for j in range(J0, J1 + 1):
        f = f'/tmp/claude-0/ids/{i}_{j}.npy'
        if os.path.exists(f): ids[(j - J0) * 512:(j - J0 + 1) * 512, (i - I0) * 512:(i - I0 + 1) * 512] = np.load(f)
H, W = ids.shape
def shrink(pal, k): # uśrednienie barw bloku k×k
    lut = np.array([pal.get(i, pal[13]) for i in range(16)], np.float32); out = np.zeros((H // k, W // k, 3), np.uint8)
    for r in range(0, H // k, 256):
        b = lut[ids[r * k:(r + 256) * k, :W // k * k]]; n = b.shape[0] // k; out[r:r + n] = b[:n * k].reshape(n, k, W // k, k, 3).mean((1, 3))
    return out
ter = {0: (92, 92, 92), 1: (104, 103, 101), 2: (110, 109, 107), 3: (150, 148, 144), 4: (142, 138, 131), 5: (126, 88, 76), 6: (138, 136, 131), 7: (120, 112, 104), 8: (46, 62, 70), 9: (170, 152, 118), 10: (128, 82, 62), 11: (110, 94, 70), 12: (52, 68, 34), 13: (92, 106, 56), 14: (104, 84, 52), 15: (118, 110, 102)}
rad = {0: (252, 252, 253), 1: (240, 242, 245), 2: (236, 239, 243), 3: (240, 240, 238), 4: (241, 243, 246), 5: (232, 236, 240), 6: (241, 243, 244), 7: (238, 232, 220), 8: (157, 214, 240), 9: (226, 222, 210), 10: (190, 228, 200), 11: (232, 240, 228), 12: (184, 226, 196), 13: (225, 243, 228), 14: (208, 228, 200), 15: (222, 225, 231)} # jasna paleta map internetowych, zgodna z PALM w src/map.js
KR = 4; t = shrink(ter, KR).astype(np.float32) # 3,1 m na piksel
# pola uprawne: łagodna mozaika poza zabudową
from scipy.ndimage import gaussian_filter, zoom
hh, ww = t.shape[:2]; rng = np.random.default_rng(3)
blt = (ids[1::KR, 1::KR][:hh, :ww] == 15).astype(np.float32); dens = gaussian_filter(blt, 60); fld = np.clip(1 - dens * 60, 0, 1); yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32); a = .28; u = xx * math.cos(a) + yy * math.sin(a); v = -xx * math.sin(a) + yy * math.cos(a)
cell_ = (np.floor(u / 23).astype(int) * 7919 + np.floor(v / 150).astype(int) * 104729) % 997; pc = np.array([(118, 118, 62), (146, 132, 82), (84, 108, 50), (104, 116, 58), (134, 122, 78), (76, 98, 48)], np.float32)[cell_ % 6]
g = (ids[1::KR, 1::KR][:hh, :ww] == 13)[..., None] * fld[..., None] * .75; t = t * (1 - g) + pc * g; t *= .94 + .12 * gaussian_filter(rng.random((hh, ww)), 3)[..., None] * 1.0
Image.fromarray(np.clip(t, 0, 255).astype('u1')).save(OUT + 'daleki.webp', quality=80, method=6); Image.fromarray(shrink(rad, KR)).save(OUT + 'mapa.webp', quality=82, method=6)
# bryły budynków: x,z [1/3 m], długość, szerokość [0,1 m], kąt, wysokość [0,5 m], barwa, dach
rows = []
for r in bld:
    a = r['g'].area
    if a < 26: continue
    c = r['g'].centroid
    if not DOM.contains(c) or c.distance(Point(1622.6, 858.4)) < 3 or 'Dworzec kolejowy' in (nm(r) or ''): continue
    m = np.array(r['g'].minimum_rotated_rectangle.exterior.coords); e = m[1] - m[0]; f = m[2] - m[1]; L, B = np.linalg.norm(e), np.linalg.norm(f)
    if B > L: L, B, e = B, L, f
    k = min(1, (a / max(1, L * B)) ** .5); ctr = r['g'].minimum_rotated_rectangle.centroid; n = r['num_floors'] or 0
    old = 1560 < c.x < 2900 and 700 < c.y < 1720; h = r['height'] if r['height'] and r['height'] < 60 else n * 2.9 + .8 if n else (9.5 if old and a > 90 else 14.5 if a > 230 and L > 25 and B < 21 and (r['class'] in ('apartments', 'residential')) else 7 if a > 700 else 5.7 if a > 60 else 2.8); 
    if 'Kościół' in (nm(r) or ''): h = 16
    pit = h < 12 and a < 420; bar = int(c.x * 7 + c.y * 3) % 12; ko = code(c)
    if ko: # wysokość i dach z ręcznego przeglądu, żeby daleka bryła zgadzała się z bliską
        m_ = re.fullmatch(r'(.)(.?)(\d*)([_^]?)', ko); t_, d_, f_, s_ = m_.groups(); f_ = int(f_ or n or dict(b=5, m=4, o=3, k=2, h=2).get(t_, 1)); h = dict(k=3.35, b=2.8, m=2.9, o=3.3, r=4.6, i=3.4, g=2.7, z=2.3, h=2.85, c=13).get(t_, 3) * f_ + .5; h = max(h, 9 if r['g'].area > 2500 else 6.5 if r['g'].area > 700 else 0) if t_ == 'i' else h; pit = t_ in 'hz' and s_ != '_' or s_ == '^' or t_ == 'c'; bar = bar + 24 * (1 + KD.index(d_ or 's'))
    elif SRODEK(c) and a < 230: bar += 24 * (1 + (1, 2, 1, 0, 1, 2, 3, 1, 4, 0, 1, 2, 6)[int(c.x * 5 + c.y * 3) % 13])
    rows.append((round(ctr.x * 3), round(ctr.y * 3), round(L * k * 10), round(B * k * 10), int(((math.atan2(-e[1], e[0]) % math.pi) / math.pi) * 255), min(255, round(h * 2)), bar, int(pit)))
rows.sort(key=lambda q: (q[0] // 2400, q[1] // 2400)); A = np.array(rows)
blob = np.zeros(len(A), [('p', '<i2', 2), ('s', '<u2', 2), ('b', 'u1', 4)]); blob['p'] = A[:, :2]; blob['s'] = np.minimum(A[:, 2:4], 65535); blob['b'] = A[:, 4:8]
F = [] # korony drzew w lasach i większych zadrzewieniach co 16 m
DRZ = np.load(SRC + '/drzewa.npy'); DRZ = DRZ[DRZ[:, 2] > 6]; Hd, _, _ = np.histogram2d(DRZ[:, 1], DRZ[:, 0], bins=[Z0 + np.arange(0, H + 20, 20) * .78125, B0 + np.arange(0, W + 20, 20) * .78125])
for y in range(0, H, 20):
    for x in range(0, W, 20):
        if (ids[y:y + 20, x:x + 20] == 12).mean() > .55 or Hd[y // 20, x // 20] >= 3: F.append((round((B0 + (x + 10 + rng.uniform(-7, 7)) * .78125) * 3), round((Z0 + (y + 10 + rng.uniform(-7, 7)) * .78125) * 3)))
F = np.array(F, '<i2'); h = json.dumps(dict(b=len(A), f=len(F))).encode(); h += b' ' * (-len(h) % 4)
raw = struct.pack('<I', len(h)) + h + blob.tobytes() + F.tobytes(); open(OUT + 'daleki.bin.gz', 'wb').write(gzip.compress(raw, 9)); print('bryły', len(A), 'korony', len(F), 'KB', os.path.getsize(OUT + 'daleki.bin.gz') // 1024, os.path.getsize(OUT + 'daleki.webp') // 1024, os.path.getsize(OUT + 'mapa.webp') // 1024, t.shape)
