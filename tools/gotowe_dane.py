"""Wycina z pełnych danych Overture i mapy koron dane jednego regionu dla tools/world.py. Użycie: python3 tools/gotowe_dane.py <pełne> <wynik> i0,i1,j0,j1"""
import sys, os, math, numpy as np, pyarrow.parquet as pq, pyarrow.compute as pc, rasterio; from rasterio.windows import from_bounds; from scipy.ndimage import label, gaussian_filter, maximum_filter
S, O, R = sys.argv[1:4]; i0, i1, j0, j1 = map(int, R.split(',')); os.makedirs(O, exist_ok=True); LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250; M = 220
w, e, n, s = (i0 * 400 - M) / KX + LON0, ((i1 + 1) * 400 + M) / KX + LON0, LAT0 - (j0 * 400 - M) / KY, LAT0 - ((j1 + 1) * 400 + M) / KY
for t in ('water', 'land', 'land_use', 'infrastructure', 'segment', 'building', 'place'):
    f = pq.ParquetFile(f'{S}/{t}.parquet'); T = f.read(); b = T['bbox'].combine_chunks(); m = pc.and_(pc.and_(pc.less_equal(b.field('xmin'), e), pc.greater_equal(b.field('xmax'), w)), pc.and_(pc.less_equal(b.field('ymin'), n), pc.greater_equal(b.field('ymax'), s))); pq.write_table(T.filter(m), f'{O}/{t}.parquet')
# drzewa: wierzchołki koron na mapie wysokości 1 m (Meta i World Resources Institute, CC BY 4.0)
Q = 6378137; mx = lambda l: math.radians(l) * Q; my = lambda a: math.asinh(math.tan(math.radians(a))) * Q; qk = lambda x, y, z=9: ''.join(str(((x >> i) & 1) + 2 * ((y >> i) & 1)) for i in range(z - 1, -1, -1)); ob = 2 * math.pi * Q / 512; L = []
B = (mx(w), my(s), mx(e), my(n)); tx = lambda X: int((X + math.pi * Q) / ob); ty = lambda Y: int((math.pi * Q - Y) / ob)
for x in range(tx(B[0]), tx(B[2]) + 1):
    for y in range(ty(B[3]), ty(B[1]) + 1):
        with rasterio.open(f'/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{qk(x, y)}.tif') as d:
            b = d.bounds; c = (max(B[0], b.left), max(B[1], b.bottom), min(B[2], b.right), min(B[3], b.top)); W = from_bounds(*c, d.transform).round_offsets().round_lengths(); a = d.read(1, window=W).astype(np.float32); a[a > 60] = 0; p = d.res[0]
            g = gaussian_filter(a, 1.1); k = 2.6 + np.clip(a, 0, 30) * 0; top = (g == maximum_filter(g, 7)) & (a >= 3); r, q = np.nonzero(top); X = b.left + (W.col_off + q + .5) * p; Y = b.top - (W.row_off + r + .5) * p
            lo = np.degrees(X / Q); la = np.degrees(np.arctan(np.sinh(Y / Q))); L.append(np.column_stack([(lo - LON0) * KX, -(la - LAT0) * KY, a[r, q]]))
D = np.concatenate(L); np.save(O + '/drzewa.npy', D.astype(np.float32)); print('drzewa', len(D))
