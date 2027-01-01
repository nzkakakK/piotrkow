"""Duża okolica dla lotów: ok. 102 x 77 km wokół miasta (Łask i Szczerców, Tomaszów, Tuszyn, tereny za Radomskiem), w jakości „dobrze z powietrza”.
Wejście: katalog z B04.npy, B03.npy, B02.npy (Sentinel-2, 15.06.2025, 10 m na piksel), dem.npy (Copernicus GLO-30 co 200 m) oraz segment, building, water .parquet (Overture).
Wynik: data/okol.webp (całość, 25 m na piksel), data/o/i_j.webp (3,1 m na piksel), data/o/i_j.bin.gz (bryły budynków), data/okol.bin.gz (wysokości co 200 m). Użycie: python3 tools/okolice.py <katalog> [TYLKO=i,j w środowisku]
Zmodyfikowane dane Copernicus Sentinel 2025; DEM: © DLR e.V. 2010-2014 i Airbus Defence and Space GmbH 2014-2018, udostępniony przez Unię Europejską i ESA."""
import sys, os, math, gzip, json, struct, numpy as np, multiprocessing as mp
from PIL import Image, ImageDraw; from scipy.ndimage import zoom, gaussian_filter, maximum_filter, minimum_filter, laplace, map_coordinates
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = sys.argv[1]; X0, Z0, NI, NJ, TS = -60000, -28000, 32, 24, 3200; MI = (-2800, -4000, 10400, 5200); N = 1024
LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
B = [np.load(f'{D}/{b}.npy', mmap_mode='r') for b in ('B04', 'B03', 'B02')]; KRZ = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
def barwa(a): c = a * np.array([2.75, 2.75, 2.25], np.float32); l = c @ np.array([.3, .6, .1], np.float32); c = np.maximum(l[..., None] + (c - l[..., None]) * 1.22, .004); return c / (1 + .55 * l[..., None])
srgb = lambda c: (np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055), 0, 1) * 255 + .5).astype(np.uint8)
ZY = dict(motorway=22, trunk=18, primary=9, secondary=8, tertiary=7, residential=5.5, living_street=5, unclassified=5, service=3.6, track=3)
def teren(i, j):
    g = 12; n = TS // 10; y, x = j * n - g, i * n - g; H, W = B[0].shape; a = np.stack([np.asarray(b[np.clip(np.arange(y, y + n + 2 * g), 0, H - 1)][:, np.clip(np.arange(x, x + n + 2 * g), 0, W - 1)], np.float32) for b in B], -1) / 10000
    a = np.stack([zoom(a[..., k], 3, order=3, mode='nearest', grid_mode=True) for k in range(3)], -1)
    for t in range(6): L = gaussian_filter(a.mean(-1), 1.5); e = np.sign(laplace(L))[..., None]; mx = np.stack([maximum_filter(a[..., k], footprint=KRZ) for k in range(3)], -1); mn = np.stack([minimum_filter(a[..., k], footprint=KRZ) for k in range(3)], -1); a = a + .3 * np.where(e < 0, mx - a, np.where(e > 0, mn - a, 0))
    a = np.maximum(gaussian_filter(a, (.7, .7, 0)), 0); q = g * 3 + (np.arange(N) + .5) * (n * 3 / N) - .5; Y, X = np.meshgrid(q, q, indexing='ij'); return np.stack([map_coordinates(a[..., k], [Y, X], order=1) for k in range(3)], -1)
def kafel(w):
    i, j, dr, wo, bu = w; x0, z0 = X0 + i * TS, Z0 + j * TS; im = Image.fromarray(srgb(barwa(teren(i, j)))); S = 2; k = N * S / TS; ma = Image.new('L', (N * S, N * S), 0); d = ImageDraw.Draw(ma); px = lambda q: [((x - x0) * k, (z - z0) * k) for x, z in q]
    for q in wo: d.polygon(px(q), fill=1)
    for t, c, q in dr: d.line(px(q), fill=c, width=max(2, round(t * k)), joint='curve')
    m = np.asarray(ma); a = np.asarray(im.resize((N * S, N * S), Image.BILINEAR)).copy()
    for c, f, al in ((1, (46, 72, 72), 1), (2, (128, 127, 126), .9), (3, (168, 152, 124), .45), (4, (128, 118, 108), .85)): z = m == c; a[z] = a[z] * (1 - al) + np.array(f) * al
    os.makedirs(K + '/data/o', exist_ok=True); Image.fromarray(a).resize((N, N), Image.LANCZOS).save(f'{K}/data/o/{i}_{j}.webp', quality=62, method=5); open(f'{K}/data/o/{i}_{j}.bin.gz', 'wb').write(gzip.compress(bu.tobytes(), 9)); return os.path.getsize(f'{K}/data/o/{i}_{j}.webp')
if __name__ == '__main__':
    import pyarrow.parquet as pq, shapely
    def geo(n, f=None): t = pq.read_table(f'{D}/{n}.parquet'); g = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); return t, shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY]))
    tu = [tuple(map(int, t.split(','))) for t in os.environ['TYLKO'].split()] if os.environ.get('TYLKO') else [(i, j) for i in range(NI) for j in range(NJ) if not (X0 + i * TS >= MI[0] and X0 + (i + 1) * TS <= MI[2] and Z0 + j * TS >= MI[1] and Z0 + (j + 1) * TS <= MI[3])]; W = {t: [[], [], []] for t in tu}
    def roz(g, co):  # wpisuje obiekt do wszystkich kafli, których dotyka
        b = shapely.bounds(g)
        for n in range(len(g)):
            if not np.isfinite(b[n]).all(): continue
            for i in range(int((b[n][0] - X0 - 20) // TS), int((b[n][2] - X0 + 20) // TS) + 1):
                for j in range(int((b[n][1] - Z0 - 20) // TS), int((b[n][3] - Z0 + 20) // TS) + 1):
                    if (i, j) in W: co(W[i, j], n)
    t, g = geo('segment'); kl = t['class'].to_pylist(); su = t['subtype'].to_pylist(); g = shapely.simplify(g, 1); sz = [7 if s == 'rail' else ZY.get(c) for s, c in zip(su, kl)]; ok = np.array([s is not None for s in sz]); ix = np.flatnonzero(ok); g = g[ix]; L = [(sz[n], 4 if su[n] == 'rail' else 3 if kl[n] == 'track' else 2, shapely.get_coordinates(g[k])) for k, n in enumerate(ix)]; roz(g, lambda w, n: w[0].append(L[n])); print('drogi', len(L), flush=True)
    t, g = geo('water'); g = shapely.make_valid(g); p = [q for h in g for q in getattr(h, 'geoms', [h]) if q.geom_type == 'Polygon' and q.area > 900]; C = [shapely.get_coordinates(shapely.get_exterior_ring(shapely.simplify(q, 2))) for q in p]; roz(np.array(p), lambda w, n: w[1].append(C[n])); print('wody', len(p), flush=True)
    t, g = geo('building'); ar = shapely.area(g); ce = shapely.get_coordinates(shapely.centroid(g)); po = (ar >= 36) & ~((ce[:, 0] > MI[0]) & (ce[:, 0] < MI[2]) & (ce[:, 1] > MI[1]) & (ce[:, 1] < MI[3])); ix = np.flatnonzero(po); r = shapely.oriented_envelope(g[ix]); ok = shapely.get_num_coordinates(r) == 5; ix, r = ix[ok], r[ok]; c = shapely.get_coordinates(r).reshape(-1, 5, 2); e, f = c[:, 1] - c[:, 0], c[:, 2] - c[:, 1]; A, Bb = np.hypot(*e.T), np.hypot(*f.T); w = Bb > A; A, Bb = np.where(w, Bb, A), np.where(w, A, Bb); e = np.where(w[:, None], f, e); k = np.minimum(1, np.sqrt(ar[ix] / np.maximum(1, A * Bb)))
    h = np.array([a if a else 0 for a in t['height'].to_pylist()], float)[ix]; pi = np.array([a if a else 0 for a in t['num_floors'].to_pylist()], float)[ix]; h = np.where(h > 0, h, np.where(pi > 0, pi * 2.9, np.where(ar[ix] > 500, 7, np.where(ar[ix] > 60, 5.7, 3)))); T = np.dtype([('x', '<u2'), ('z', '<u2'), ('a', 'u1'), ('b', 'u1'), ('h', 'u1'), ('k', 'u1'), ('t', 'u1'), ('p', 'u1')]); O = np.zeros(len(ix), T); q = ce[ix]; I, J = np.floor((q[:, 0] - X0) / TS).astype(int), np.floor((q[:, 1] - Z0) / TS).astype(int)
    O['x'] = np.clip((q[:, 0] - X0 - I * TS) * 10, 0, 65535); O['z'] = np.clip((q[:, 1] - Z0 - J * TS) * 10, 0, 65535); O['a'] = np.clip(A * k, 1, 255); O['b'] = np.clip(Bb * k, 1, 255); O['h'] = np.clip(h * 2, 4, 255); O['k'] = (np.arctan2(-e[:, 1], e[:, 0]) % math.pi / math.pi * 255).astype(int); O['t'] = (q[:, 0] * 7 + q[:, 1] * 3).astype(int) % 12; O['p'] = (h < 12) & (ar[ix] < 420); s = np.argsort(-ar[ix], kind='stable'); O, I, J = O[s], I[s], J[s]; print('budynki', len(O), flush=True)
    key = I * 1000 + J; u = np.argsort(key, kind='stable'); ks = key[u]; bud = {t: O[u[np.searchsorted(ks, t[0] * 1000 + t[1]):np.searchsorted(ks, t[0] * 1000 + t[1], 'right')]][:3500] for t in tu}
    with mp.Pool(4) as P: s = [a for a in P.imap_unordered(kafel, [(*t, *W[t][:2], bud[t]) for t in tu], chunksize=4)]
    print('kafle', len(s), 'MB', round(sum(s) / 1e6, 1), flush=True)
    if not os.environ.get('TYLKO'):
        f = 2; H, Wd = NJ * TS // 10, NI * TS // 10; im = np.stack([np.asarray(b[:H, :Wd], np.float32) for b in B], -1) / 10000; im = Image.fromarray(srgb(barwa(im))).resize((4096, 3072), Image.LANCZOS); im.save(K + '/data/okol.webp', quality=78, method=6)
        h = np.load(D + '/dem.npy'); las = np.asarray(Image.fromarray((B[0][:H, :Wd] < 420).astype(np.uint8) * 255).resize((NI * 16, NJ * 16), Image.BOX), np.float32) / 255; h = h[:NJ * 16, :NI * 16] - las * 11; h = gaussian_filter(h, .8); h = map_coordinates(h, np.mgrid[0:NJ * 16 + 1, 0:NI * 16 + 1] - .5, order=1, mode='nearest') - 205
        q = (h * 10).round().astype('<i2'); hd = json.dumps(dict(nx=NI * 16 + 1, nz=NJ * 16 + 1, x=X0, z=Z0, g=200)).encode(); hd += b' ' * (-len(hd) % 4); open(K + '/data/okol.bin.gz', 'wb').write(gzip.compress(struct.pack('<I', len(hd)) + hd + q.tobytes(), 9)); print('wysokości', h.min(), h.max())
