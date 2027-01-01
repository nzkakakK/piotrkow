"""Teren wokół miasta i barwy pól: zdjęcie Sentinel-2 oraz drogi, lasy, wody i budynki z Overture -> tools/satelita.webp, tools/okolica.json.gz, data/okolica.webp, dopisane bryły w data/daleki.bin.gz.
Użycie: python3 tools/okolica.py <katalog z segment, building, land, land_use, water .parquet>. Wymaga rasterio, scipy, pyarrow, shapely. Zdjęcie: zmodyfikowane dane Copernicus Sentinel 2025."""
import sys, os, math, json, gzip, struct, numpy as np, rasterio, pyarrow.parquet as pq, shapely
from rasterio.warp import transform; from scipy.ndimage import map_coordinates; from PIL import Image
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = sys.argv[1]; LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
M = json.load(gzip.open(K + '/data/miasto.json.gz')); X0, Z0, X1, Z1 = M['bounds']; KAF = lambda x, z: os.path.exists(f'{K}/data/c/{math.floor(x / 400)}_{math.floor(z / 400)}.bin')
P = '/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/34/U/'
def sat(x0, z0, x1, z1, r, kafle, ov=1):
    W, H = int((x1 - x0) / r), int((z1 - z0) / r); xs, zs = np.meshgrid(x0 + (np.arange(W) + .5) * r, z0 + (np.arange(H) + .5) * r); O = np.zeros((H, W, 3), np.float32)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_PROXY=os.environ.get('HTTPS_PROXY', '')):
        for t in kafle:
            try:
                for b, n in enumerate(('B04', 'B03', 'B02')):
                    s = rasterio.open(P + t + '/' + n + '.tif'); ex, ey = transform('EPSG:4326', s.crs, (LON0 + xs / KX).ravel().tolist(), (LAT0 - zs / KY).ravel().tolist()); c, q = ~s.transform * (np.array(ex), np.array(ey)); a0, b0 = max(0, int(c.min()) - 8), max(0, int(q.min()) - 8); a1, b1 = min(s.width, int(c.max()) + 9), min(s.height, int(q.max()) + 9)
                    if a1 - a0 < 20 or b1 - b0 < 20: break
                    w = rasterio.windows.Window(a0, b0, a1 - a0, b1 - b0); a = s.read(1, window=w, out_shape=((b1 - b0) // ov, (a1 - a0) // ov)).astype(np.float32); v = map_coordinates(a, [(q - b0) / ov - .5, (c - a0) / ov - .5], order=3 if ov == 1 else 1, mode='constant', cval=0).reshape(H, W); m = (O[..., b] <= 0) & (v > 0); O[..., b][m] = v[m]
                print(t, 'puste', float((O[..., 0] <= 0).mean()), flush=True)
            except Exception as e: print('brak', t, str(e)[:90], flush=True)
    return O / 10000
# zapis pierwiastkowy: 8 bitów wystarcza na ciemne lasy
zap = lambda a, f, q: Image.fromarray((np.sqrt(np.clip(a / .4, 0, 1)) * 255 + .5).astype(np.uint8)).save(f, quality=q, method=6)
s = sat(X0, Z0, X1, Z1, 5, ['DC/2025/6/S2C_34UDC_20250615_0_L2A']); zap(s, K + '/tools/satelita.webp', 92)
def geo(n): t = pq.read_table(f'{D}/{n}.parquet'); g = shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)); g = shapely.transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY])); return t.to_pylist(), g
SZ = dict(motorway=11, trunk=10, primary=8, secondary=7.5, tertiary=6.5, residential=5.5, living_street=5, unclassified=5, service=3.5, track=3, path=1.6, footway=1.6, cycleway=2.2, bridleway=2, steps=1.5); ramka = shapely.box(X0, Z0, X1, Z1); R2 = lambda c: [[round(float(x), 1), round(float(z), 1)] for x, z in c]; dr = []; las = []; wod = []
for r, g in zip(*geo('segment')):
    if not g.intersects(ramka): continue
    g = g.intersection(ramka); w = 4.5 if r['subtype'] == 'rail' else SZ.get(r['class'])
    if not w: continue
    k = 7 if r['subtype'] == 'rail' or r['class'] in ('track', 'path', 'bridleway') else 0
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type == 'LineString' and not all(KAF(x, z) for x, z in q.coords): dr.append([k, w, R2(q.coords)])
for n in ('land', 'land_use', 'water'):
    for r, g in zip(*geo(n)):
        g = shapely.make_valid(g).intersection(ramka)
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'Polygon' or q.area < 60: continue
            if n == 'water': wod.append(R2(q.exterior.coords))
            elif r['class'] in ('forest', 'wood') or r['subtype'] == 'forest': las.append(R2(q.exterior.coords))
json.dump(dict(drogi=dr, lasy=las, wody=wod), gzip.open(K + '/tools/okolica.json.gz', 'wt'), separators=(',', ':')); print('drogi', len(dr), 'lasy', len(las), 'wody', len(wod), flush=True)
# budynki spoza kafli dołączają do dalekich brył (format jak w tools/daleki.py)
b = gzip.decompress(open(K + '/data/daleki.bin.gz', 'rb').read()); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); BT = np.dtype([('p', '<i2', 2), ('s', '<u2', 2), ('b', 'u1', 4)]); o = 4 + n; A = np.frombuffer(b, BT, h['b'], o); F = np.frombuffer(b, '<i2', h['f'] * 2, o + h['b'] * BT.itemsize).reshape(-1, 2)
A = A[[KAF(x / 3, z / 3) for x, z in A['p']]]; N = []; rng = np.random.default_rng(5)
for r, g in zip(*geo('building')):
    c = g.centroid
    if g.area < 26 or not ramka.contains(c) or KAF(c.x, c.y): continue
    q = g.minimum_rotated_rectangle; m = np.array(q.exterior.coords); e, f = m[1] - m[0], m[2] - m[1]; L, B = np.linalg.norm(e), np.linalg.norm(f)
    if B > L: L, B, e = B, L, f
    k = min(1, (g.area / max(1, L * B)) ** .5); H = r['height'] or (r['num_floors'] or 0) * 2.9 or (7 if g.area > 500 else 5.7 if g.area > 60 else 2.8); pit = H < 12 and g.area < 420; N.append(((round(q.centroid.x * 3), round(q.centroid.y * 3)), (round(L * k * 10), round(B * k * 10)), (int((math.atan2(-e[1], e[0]) % math.pi) / math.pi * 255), min(255, round(min(H, 60) * 2)), int(c.x * 7 + c.y * 3) % 12, int(pit))))
A = np.concatenate([A, np.array(N, BT)]); A = A[np.lexsort((A['p'][:, 1] // 2400, A['p'][:, 0] // 2400))]
T = shapely.STRtree([shapely.Polygon(q).buffer(0) for q in las]); nowe = []; xx, zz = np.meshgrid(np.arange(X0 + 8, X1, 16), np.arange(Z0 + 8, Z1, 16)); xx = xx.ravel() + rng.uniform(-6, 6, xx.size); zz = zz.ravel() + rng.uniform(-6, 6, zz.size); w = np.zeros(xx.size, bool); w[T.query(shapely.points(xx, zz), 'intersects')[0]] = 1; w &= np.array([not KAF(x, z) for x, z in zip(xx, zz)]); F = F[[KAF(x / 3, z / 3) for x, z in F]]; F = np.concatenate([F, np.stack([xx[w] * 3, zz[w] * 3], 1).round().astype('<i2')])
h = json.dumps(dict(b=len(A), f=len(F))).encode(); h += b' ' * (-len(h) % 4); open(K + '/data/daleki.bin.gz', 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + A.tobytes() + F.astype('<i2').tobytes(), 9)); print('bryły', len(A), 'w tym nowe', len(N), 'korony', len(F), 'nowe', int(w.sum()), flush=True)
# pierścień poza mapą, 20 m na piksel
d = sat(-14000, -14000, 18000, 14000, 20, [f'{t[0]}/2025/6/{t[1]}_34U{t[0]}_20250615_0_L2A' for t in (('DC', 'S2C'), ('DB', 'S2C'), ('CC', 'S2C'), ('CB', 'S2C'))], 2); zap(d, D + '/pierscien.webp', 90); print('pierścień bez danych', float((d[..., 0] <= 0).mean()))
