"""Wysokości okolicy co 80 m -> data/okol.bin.gz (nagłówek JSON + int16 w decymetrach, poziom odniesienia 205 m n.p.m.).
Źródło: Copernicus DEM GLO-30 (ok. 30 m; obejmuje korony drzew i dachy), las z Sentinel-2 (B04), domy z Overture. Od modelu odejmujemy las,
a las i gęsta zabudowa dostają małą wagę przy wygładzaniu. Oczko 80 m jest wielokrotnością siatki miasta (40 m), więc kafle pocięte co 40 m leżą dokładnie na terenie.
Użycie: python3 tools/teren_okolicy.py <katalog z B04.npy> <katalog z 018.tif 019.tif 020.tif> <building.parquet> [plik wynikowy]"""
import sys, os, math, json, gzip, struct, numpy as np, rasterio, pyarrow.parquet as pq
from scipy.ndimage import map_coordinates, gaussian_filter as gf
S2, DEM, BLD = sys.argv[1:4]; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = sys.argv[4] if len(sys.argv) > 4 else K + '/data/okol.bin.gz'
X0, Z0, W, H, G, M = -60000, -28000, 102400, 76800, 20, 40; LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
x = X0 + np.arange(W // G + 1) * G; z = Z0 + np.arange(H // G + 1) * G; lon = LON0 + x / KX; lat = LAT0 - z / KY; h = np.zeros((len(z), len(x)), np.float32)
A = []
for e in ('018', '019', '020'):
    with rasterio.open(f'{DEM}/{e}.tif') as d: A.append(d.read(1)); T0 = d.transform if e == '018' else T0
A = np.concatenate(A, 1); c, r = (lon - T0.c) / T0.a - .5, (lat - T0.f) / T0.e - .5
for i in range(0, len(z), 400): h[i:i + 400] = map_coordinates(A, np.meshgrid(r[i:i + 400], c, indexing='ij'), order=1)
B = np.load(S2 + '/B04.npy', mmap_mode='r'); B = B if B.ndim == 2 else B[0]
# 10 m na piksel, pierwszy piksel w rogu obszaru
b = np.asarray(B[:H // 10, :W // 10]).astype(np.float32); b = b.reshape(b.shape[0] // 2, 2, b.shape[1] // 2, 2).mean((1, 3)); b = np.pad(b, ((0, 1), (0, 1)), 'edge'); las = gf(1 / (1 + np.exp(np.clip((b - 330) / 18, -50, 50))), .8)
t = pq.read_table(BLD, columns=['bbox']).to_pydict()['bbox']; bx = np.array([((q['xmin'] + q['xmax']) / 2, (q['ymin'] + q['ymax']) / 2, (q['xmax'] - q['xmin']) * KX * (q['ymax'] - q['ymin']) * KY * .7) for q in t])
bi = np.round(((bx[:, 0] - LON0) * KX - X0) / G).astype(int); bj = np.round(((LAT0 - bx[:, 1]) * KY - Z0) / G).astype(int); ok = (bi >= 0) & (bi < len(x)) & (bj >= 0) & (bj < len(z)); bu = np.zeros_like(h); np.add.at(bu, (bj[ok], bi[ok]), np.minimum(bx[ok, 2], 3000) / G / G); bu = gf(np.minimum(bu, 2), 1.5)
# parametry (próg 330, 10 m, wygładzanie 80 m) dobrane tak, żeby wynik najlepiej zgadzał się z dokładną siatką miasta
g = h - 10 * las; w = (1 - .85 * np.clip(las, 0, 1)) / (1 + (bu / .15) ** 2) + .03; f = gf(g * w, 4) / gf(w, 4)
e = g - f; w = w / (1 + (np.clip(e, 0, None) / .8) ** 2 + (np.clip(-e, 0, None) / 2.5) ** 2); f = gf(g * w, 4) / gf(w, 4)
n = 80 // G; v = f[::n, ::n] - 205; print('wysokości', v.min(), v.max(), v.shape)
# porównanie z dokładną siatką miasta
q = gzip.open(K + '/data/teren.bin.gz').read(); k = struct.unpack('<I', q[:4])[0]; hd = json.loads(q[4:4 + k]); m = np.cumsum(np.frombuffer(q[4 + k:4 + k + hd['nx'] * hd['nz'] * 2], '<i2').reshape(hd['nz'], hd['nx']).astype(np.int64), 1); m = ((m + 32768) % 65536 - 32768) / 100
i, j = (hd['x'] - X0) // G, (hd['z'] - Z0) // G; d = f[j:j + hd['nz'] * 2:2, i:i + hd['nx'] * 2:2] - 205 - m; print('wobec miasta: średnia', d.mean().round(2), 'odchylenie', d.std().round(2), 'największe', np.abs(d).max().round(1))
if os.path.exists(OUT + '.stary') or OUT.endswith('okol.bin.gz'):
    q = gzip.open(K + '/data/okol.bin.gz').read(); k = struct.unpack('<I', q[:4])[0]; o = json.loads(q[4:4 + k]); O = np.frombuffer(q[4 + k:4 + k + o['nx'] * o['nz'] * 2], '<i2').reshape(o['nz'], o['nx']) / 10; yy, xx = np.mgrid[0:hd['nz'], 0:hd['nx']]; s = map_coordinates(O, [(yy * 40 + hd['z'] - Z0) / o['g'], (xx * 40 + hd['x'] - X0) / o['g']], order=1) - m; print('poprzednia siatka wobec miasta:', s.mean().round(2), s.std().round(2), np.abs(s).max().round(1))
hd = json.dumps(dict(nx=v.shape[1], nz=v.shape[0], x=X0, z=Z0, g=80)).encode(); hd += b' ' * (-len(hd) % 4); D = gzip.compress(struct.pack('<I', len(hd)) + hd + (v * 10).round().astype('<i2').tobytes(), 9); open(OUT, 'wb').write(D); print('KB', len(D) // 1024)
