"""Ukształtowanie terenu: siatka wysokości co 40 m z otwartego modelu Copernicus DEM GLO-30 (© DLR e.V. 2010-2014 i Airbus Defence and Space GmbH 2014-2018,
udostępniony w programie Copernicus przez Unię Europejską i ESA). Model obejmuje korony drzew i dachy, więc odejmujemy mapę wysokości koron (Meta/WRI) i wygładzamy zabudowę.
Użycie: python3 tools/relief.py <katalog parquet> <dem.tif> -> data/teren.bin.gz (nagłówek JSON + int16 w centymetrach, poziom odniesienia 205 m n.p.m.)"""
import sys, os, math, json, gzip, struct, numpy as np, rasterio
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
from scipy.sparse import diags, kron, identity, csr_matrix
from scipy.sparse.linalg import cg, LinearOperator
from shapely import wkb, STRtree
from shapely.geometry import box, Point, Polygon
SRC, DEM = sys.argv[1], sys.argv[2]; HERE = os.path.dirname(os.path.abspath(__file__)); BASE = 205; B = (-2800, -4000, 10400, 5200); NG = 40; G = 20; KX = 111320 * math.cos(math.radians(51.41733))
M = 400; X = np.arange(B[0] - M, B[2] + M + 1, G); Z = np.arange(B[1] - M, B[3] + M + 1, G); gx, gz = np.meshgrid(X, Z); lon = 19.66259 + gx / KX; lat = 51.41733 - gz / 111250
with rasterio.open(DEM) as d: a = d.read(1); c, r = ~d.transform * (lon, lat)
h = map_coordinates(a, [r - .5, c - .5], order=1)
# średnia wysokość koron i udział zabudowy w oczku
k = np.load(SRC + '/korony.npz'); H = k['h']; x0, y0, p = (float(k[q]) for q in ('x0', 'y0', 'p')); R = 6378137; f = 16; n0, n1 = (H.shape[0] // f, H.shape[1] // f)
Hm = H[:n0 * f, :n1 * f].reshape(n0, f, n1, f).mean((1, 3), dtype=np.float32); px = (np.radians(lon) * R - x0) / p / f - .5; py = (y0 - np.arcsinh(np.tan(np.radians(lat))) * R) / p / f - .5; C = gaussian_filter(map_coordinates(Hm, [py, px], order=1, mode='nearest'), .8)
bu = np.zeros_like(h)
for i in range(-7, 26):
    for j in range(-10, 13):
        q = f'/tmp/claude-0/ids/{i}_{j}.npy'
        if not os.path.exists(q): continue
        b = (np.load(q)[:500, :500] == 15).astype(np.float32); b = zoom(b, 512 / 500 * 20 / 512, order=1) if b.shape != (512, 512) else b; b = b[:20, :20]
        o, l = int((j * 400 - Z[0]) / G), int((i * 400 - X[0]) / G); bu[o:o + b.shape[0], l:l + b.shape[1]] = b
bu = gaussian_filter(bu, 1); print('korony śr.', C.mean(), 'zabudowa', bu.mean())
ny, nx = h.shape; D = lambda n: diags([1, -2, 1], [0, 1, 2], shape=(n - 2, n)); Dx = kron(identity(ny), D(nx)); Dz = kron(D(ny), identity(nx)); Dxz = kron(diags([-1, 1], [0, 1], shape=(ny - 1, ny)), diags([-1, 1], [0, 1], shape=(nx - 1, nx))); S = (Dx.T @ Dx + Dz.T @ Dz + 2 * Dxz.T @ Dxz).tocsr()
def solve(b, w, lam, x): A = diags(w.ravel()) + lam * S; Mi = diags(1 / A.diagonal()); s, _ = cg(A, (w * b).ravel(), x0=x.ravel(), rtol=1e-6, maxiter=1500, M=Mi); return s.reshape(h.shape)
hp = lambda q: q - gaussian_filter(q, 6); best = None
al = float((hp(h) * hp(C)).sum() / (hp(C) ** 2).sum()); print('współczynnik koron', round(al, 3)) # jaka część korony siedzi w modelu
b = h - al * C; w = 1 / (1 + (C / 1.5) ** 2) / (1 + (bu / .08) ** 2) + .004; f1 = solve(b, w, 3, gaussian_filter(b, 5))
for _ in range(3): e = b - f1; w2 = w / (1 + (np.clip(e, 0, None) / .8) ** 2 + (np.clip(-e, 0, None) / 2.5) ** 2); f1 = solve(b, w2, 3, f1) # dachy i korony wystają w górę
F = map_coordinates(f1, [((np.mgrid[B[1]:B[3] + 1:NG, B[0]:B[2] + 1:NG][0]) - Z[0]) / G, ((np.mgrid[B[1]:B[3] + 1:NG, B[0]:B[2] + 1:NG][1]) - X[0]) / G], order=1); NZ, NX = F.shape
# stałe poziomy: zbiorniki wodne i miejsca z wnętrzami; reszta siatki dopasowuje się łagodnie
import pyarrow.parquet as pq
sys.argv = [sys.argv[0], SRC, 'x']; src = open(HERE + '/world.py', encoding='utf8').read(); src = src[:src.index('# ---------------------------------------------------------------- drogi')]; ns = {}; exec(compile(src.replace('__file__', repr(HERE + '/world.py')), 'w', 'exec'), ns)
fix = np.full(F.shape, np.nan); info = []
def pad(g, y=None, q=30):
    cells = [(j, i) for j in range(max(0, int((g.bounds[1] - B[1]) // NG)), min(NZ - 2, int((g.bounds[3] - B[1]) // NG)) + 1) for i in range(max(0, int((g.bounds[0] - B[0]) // NG)), min(NX - 2, int((g.bounds[2] - B[0]) // NG)) + 1) if g.intersects(box(B[0] + i * NG, B[1] + j * NG, B[0] + i * NG + NG, B[1] + j * NG + NG))]
    if not cells: return
    no = sorted({(j + a, i + b) for j, i in cells for a in (0, 1) for b in (0, 1)}); v = [F[t] for t in no]; y = np.percentile(v, q) if y is None else y
    for t in no: fix[t] = y if np.isnan(fix[t]) else min(y, fix[t])
    return y
ws = sorted([r['g'] for r in ns['water'] if r['g'].geom_type.endswith('Polygon') and r['g'].area > 6000 and r['g'].area / r['g'].length > 9], key=lambda g: g.area)
for g in ws: y = pad(g, q=25 if g.area < 5e4 else 12); info.append((round(g.centroid.x), round(g.centroid.y), round(g.area), y and round(float(y), 1)))
print('zbiorniki', info[-12:])
for n, x, z, x2, z2 in (('focus', 190, 530, 490, 850), ('dworzec', 1500, 700, 1650, 880), ('mcd', 870, 845, 940, 915), ('rynek', 2300, 980, 2390, 1050), ('bugaj', 4425, 885, 4460, 930)):
    if n == 'bugaj': continue
    print(n, pad(box(x, z, x2, z2), q=50))
W = np.where(np.isnan(fix), .05, 1e4); b = np.where(np.isnan(fix), F, fix); ny, nx = F.shape; h = F
Dx = kron(identity(ny), D(nx)); Dz = kron(D(ny), identity(nx)); Dxz = kron(diags([-1, 1], [0, 1], shape=(ny - 1, ny)), diags([-1, 1], [0, 1], shape=(nx - 1, nx))); S = (Dx.T @ Dx + Dz.T @ Dz + 2 * Dxz.T @ Dxz).tocsr(); F = solve(b, W, .12, F); F = np.where(np.isnan(fix), F, fix)
gz_, gx_ = np.gradient(F, NG); sl = np.hypot(gx_, gz_); print('spadki % (50, 80, 95, 99, max)', [round(float(np.percentile(sl, q)) * 100, 1) for q in (50, 80, 95, 99, 100)], 'wysokości', F.min(), F.max())
q = np.round((F - BASE) * 100).astype('<i2'); dd = q.copy(); dd[:, 1:] = q[:, 1:] - q[:, :-1]; hd = json.dumps(dict(x=B[0], z=B[1], g=NG, nx=NX, nz=NZ, base=BASE)).encode(); hd += b' ' * (-len(hd) % 4)
open(HERE + '/../data/teren.bin.gz', 'wb').write(gzip.compress(struct.pack('<I', len(hd)) + hd + dd.tobytes(), 9)); print('KB', os.path.getsize(HERE + '/../data/teren.bin.gz') // 1024, F.shape); np.save('/tmp/claude-0/s/718273878068/scratchpad/nmt/F.npy', F)
