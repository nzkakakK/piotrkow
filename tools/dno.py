"""Dno zbiorników: głębokość i rodzaj dna w węzłach siatki 3,125 m, na podstawie rastra nawierzchni z world.py.
Użycie: python3 tools/dno.py <katalog z i_j.npy>  ->  data/dno.bin.gz
Rzędne dna nie są pomiarem batymetrycznym: głębokość rośnie z odległością od brzegu, z łagodnym piaszczystym zejściem przy plaży, dawnym korytem i dołami."""
import sys, os, glob, json, gzip, struct
import numpy as np
from scipy import ndimage as nd
S = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); N = 256; K = 400 / N # piksel roboczy 1,5625 m
F = {tuple(map(int, os.path.basename(f)[:-4].split('_'))): f for f in glob.glob(S + '/*_*.npy')}; I = [k[0] for k in F]; J = [k[1] for k in F]; i0, j0, i1, j1 = min(I), min(J), max(I) + 1, max(J) + 1
W = np.zeros(((j1 - j0) * N, (i1 - i0) * N), bool)
for (i, j), f in F.items():
    a = np.load(f); q = a.shape[0] // N; b = (a == 8).reshape(N, q, N, q).mean((1, 3)) >= .5; W[(j - j0) * N:(j - j0 + 1) * N, (i - i0) * N:(i - i0 + 1) * N] = b
L, n = nd.label(W); D = np.full(W.shape, -9, 'f4'); T = np.zeros(W.shape, 'u1'); rn = np.random.default_rng(7); lakes = []
def szum(sh, s): g = nd.gaussian_filter(rn.standard_normal((sh[0] // 4 + 3, sh[1] // 4 + 3)), s / 4 / K); g /= g.std() + 1e-9; return nd.zoom(g, 4, order=1)[:sh[0], :sh[1]]
for l, s in enumerate(nd.find_objects(L), 1):
    if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) * K * K < 2200: continue
    s = tuple(slice(max(0, q.start - 6), min(m, q.stop + 6)) for q, m in zip(s, W.shape)); m = L[s] == l; ar = m.sum() * K * K; d = nd.distance_transform_edt(m) * K; R = float(d.max())
    if ar < 2200 or R < 9: continue
    out = nd.distance_transform_edt(~m) * K; X = (s[1].start + np.arange(m.shape[1]) + .5) * K + i0 * 400; Z = (s[0].start + np.arange(m.shape[0]) + .5) * K + j0 * 400; X, Z = np.meshgrid(X, Z); mx = min(4.8, 1.3 + R * .045)
    pl = np.exp(-(((X - 4464) / 34) ** 2 + ((Z - 938) / 46) ** 2)) # plaża na Bugaju: piasek i łagodne zejście
    a, b, c = szum(m.shape, 26), szum(m.shape, 9), szum(m.shape, 60); sl = .34 + .1 * a.clip(-1.5, 1.5); sl = sl * (1 - pl) + .13 * pl; dep = mx * (1 - np.exp(-d * sl / mx))
    dep *= 1 + (.16 * a + .06 * b) * (1 - pl); dep += np.exp(-(c / .13) ** 2) * .9 * np.clip(d / 18 - .4, 0, 1) * (R > 40) # dawne koryto
    dep = np.where(m, np.maximum(dep, .02 + d * .05), -np.minimum(.12, out * .05)); sand = np.clip(1.15 - dep * .55 + .35 * b, 0, 1) * (.45 + .55 * (a > -.2)); sand = np.maximum(sand, pl * 1.3).clip(0, 1); weed = np.clip(.5 + .75 * szum(m.shape, 14) - pl * 3, 0, 1) * np.clip((dep - .45) * 2, 0, 1) * np.clip(1.6 - dep * .3, 0, 1)
    k = m | (out < 9); D[s] = np.where(k & (dep > D[s]), dep, D[s]); T[s] = np.where(k, (sand * 15).round().astype('u1') << 4 | (weed * 15).round().astype('u1'), T[s]); lakes.append([round(float(X[m].mean())), round(float(Z[m].mean())), round(ar), round(R, 1), round(float(dep.max()), 2)])
# węzły co 2 piksele, wspólne dla sąsiednich kafli
Dn = nd.uniform_filter(np.where(D < -5, -.12, D), 2)[::2, ::2]; Tn = T[::2, ::2]; Mn = nd.maximum_filter(D > 0, 3)[::2, ::2]; M = N // 2; Dn = np.pad(Dn, ((0, 1), (0, 1)), 'edge'); Tn = np.pad(Tn, ((0, 1), (0, 1)), 'edge'); Mn = np.pad(Mn, ((0, 1), (0, 1)), 'edge'); hd = []; bl = b''
for i, j in sorted(F):
    s = (slice((j - j0) * M, (j - j0 + 1) * M + 1), slice((i - i0) * M, (i - i0 + 1) * M + 1))
    if not Mn[s].any(): continue
    q = np.where(nd.maximum_filter(Mn[s], 5), (Dn[s] / .02).round() + 10, 0).clip(0, 255).astype('u1'); hd.append([i, j]); bl += q.tobytes() + Tn[s].tobytes()
h = json.dumps({'n': M + 1, 'q': .02, 'o': 10, 'k': hd, 'lakes': sorted(lakes, key=lambda q: -q[2])}, separators=(',', ':')).encode(); h += b' ' * (-(len(h)) % 4); open(H + '/../data/dno.bin.gz', 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + bl, 9, mtime=0)); print(len(hd), 'kafli', os.path.getsize(H + '/../data/dno.bin.gz') // 1024, 'KB'); [print(q) for q in sorted(lakes, key=lambda q: -q[2])]
