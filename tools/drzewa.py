"""Położenia i wysokości drzew z otwartej mapy wysokości koron 1 m (Meta i World Resources Institute, CC BY 4.0).
Użycie: python3 tools/drzewa.py <katalog parquet> -> <katalog>/drzewa.npy (x, z, wysokość). Wymaga rasterio i scipy."""
import sys, os, math, numpy as np, rasterio
from rasterio.windows import from_bounds
from scipy.ndimage import label, gaussian_filter, distance_transform_edt
D, R = sys.argv[1], 6378137; mx = lambda l: math.radians(l) * R; my = lambda a: math.asinh(math.tan(math.radians(a))) * R
f = D + '/korony.npz'
if not os.path.exists(f):
    B = (mx(19.612), my(51.366), mx(19.8215), my(51.4585)); q = lambda x, y, z=9: ''.join(str(((x >> i) & 1) + 2 * ((y >> i) & 1)) for i in range(z - 1, -1, -1)); out = None
    for x in (283, 284):
        with rasterio.open(f'/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{q(x, 170)}.tif') as d:
            b = d.bounds; c = (max(B[0], b.left), B[1], min(B[2], b.right), B[3]); p = d.res[0]
            if out is None: out = np.zeros((int((B[3] - B[1]) / p) + 1, int((B[2] - B[0]) / p) + 1), np.uint8)
            a = d.read(1, window=from_bounds(*c, d.transform).round_offsets().round_lengths()); a[a > 60] = 0; k = round((c[0] - B[0]) / p); a = a[:out.shape[0], :out.shape[1] - k]; out[:a.shape[0], k:k + a.shape[1]] = a
    np.savez_compressed(f, h=out, x0=B[0], y0=B[3], p=p)
d = np.load(f); h = d['h']; x0, y0, p = (float(d[k]) for k in ('x0', 'y0', 'p')); rng = np.random.default_rng(5); m = p * math.cos(math.radians(51.41)) # metry na piksel w terenie
H, W = h.shape; out = []; hit = np.zeros((H, W), bool)
for lo, hi, g in ((3, 7, 4.8), (7, 13, 6.4), (13, 61, 8.4)): # im wyższe drzewa, tym rzadziej stoją
    s = g / m; r, c = np.mgrid[0:H / s, 0:W / s]; c = c + (r % 2) * .5; r = ((r + rng.uniform(.12, .88, r.shape)) * s).astype(int).ravel(); c = ((c + rng.uniform(.12, .88, c.shape)) * s).astype(int).ravel()
    ok = (r < H) & (c < W); r, c = r[ok], c[ok]; v = h[r, c]; ok = (v >= lo) & (v < hi); r, c = r[ok], c[ok]; out.append(np.c_[c, r, h[r, c]]); hit[r, c] = True
lb, n = label(h >= 3); has = np.zeros(n + 1, bool); has[lb[hit]] = True; ys, xs = np.nonzero(lb); l = lb[ys, xs]; cnt = np.bincount(l, minlength=n + 1); cy = np.bincount(l, ys, n + 1) / np.maximum(cnt, 1); cx = np.bincount(l, xs, n + 1) / np.maximum(cnt, 1)
top = np.zeros(n + 1); np.maximum.at(top, l, h[ys, xs]); k = (~has) & (cnt >= 5); k[0] = False; out.append(np.c_[cx[k], cy[k], top[k]]) # pojedyncze drzewa, które ominęła siatka
a = np.vstack(out); KX = 111320 * math.cos(math.radians(51.41733)); lon = np.degrees((x0 + (a[:, 0] + .5) * p) / R); lat = np.degrees(np.arctan(np.sinh((y0 - (a[:, 1] + .5) * p) / R)))
t = np.c_[(lon - 19.66259) * KX, -(lat - 51.41733) * 111250, a[:, 2]].astype(np.float32); np.save(D + '/drzewa.npy', t); print(len(t), 'drzew')
