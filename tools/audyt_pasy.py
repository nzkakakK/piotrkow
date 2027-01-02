"""Przejezdność każdego pasa każdej drogi na gotowych kaflach: domy, płoty, latarnie, drzewa i nawierzchnia co 4 m.
Użycie: python3 tools/audyt_pasy.py <sieć.json z tools/audyt.sh> <katalog kafli okolicy> <wynik.json> [procesy]"""
import sys, os, json, gzip, struct, math, numpy as np, shapely, multiprocessing as mp; from collections import defaultdict, Counter
SI, KA, WY = sys.argv[1:4]; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); E = json.load(open(SI)); PT = defaultdict(list); KR = 4.
for i, a, b, p, w, ow, cl, rb, y, ok, nm, gr in E:
    q = np.array(p); d = np.diff(q, axis=0); l = np.hypot(d[:, 0], d[:, 1]); s = np.r_[0, np.cumsum(l)]; L = s[-1]
    if L < 1: continue
    t = np.arange(min(2, L / 2), L, KR); k = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(l) - 1); f = (t - s[k]) / np.maximum(l[k], 1e-6); X = q[k] + d[k] * f[:, None]; n = np.column_stack([-d[k, 1], d[k, 0]]) / np.maximum(l[k], 1e-6)[:, None]
    h = np.interp(t, s, y) if y else np.zeros(len(t)); pasy = ([-w / 4, w / 4] if w >= 4.4 else [0]) if not ow else [0] if w < 6.4 else [-w / 4, w / 4]
    for o in pasy:
        Q = X + n * o
        for ci in set(map(tuple, np.floor(Q / 400).astype(int).tolist())):
            m = (np.floor(Q / 400).astype(int) == ci).all(1); PT[ci].append(np.column_stack([Q[m], h[m], np.full(m.sum(), i), np.full(m.sum(), cl)]))
print('kafli z drogami', len(PT), 'punktów', sum(len(a) for l in PT.values() for a in l), flush=True)
def kafel(c):
    i, j = c; mia = os.path.exists(f'{K}/data/c/{i}_{j}.bin'); f = f'{K}/data/c/{i}_{j}.bin' if mia else f'{KA}/{(i + 150) // 8}_{(j + 70) // 8}/{i}_{j}.bin'
    if not os.path.exists(f): return c, None, []
    B = gzip.open(f).read(); n = struct.unpack('<I', B[:4])[0]; H = json.loads(B[4:4 + n]); W = H['W']; Q = np.concatenate(PT[c]); gz = np.abs(Q[:, 2]) < 1.2; s = H['surf']; ids = np.frombuffer(gzip.decompress(B[4 + n + s[0]:4 + n + s[0] + s[1]]), 'u1'); m = int(math.isqrt(len(ids))); ids = ids.reshape(m, m)
    u = np.clip(((Q[:, 0] - i * 400) * m / 400).astype(int), 0, m - 1); v = np.clip(((Q[:, 1] - j * 400) * m / 400).astype(int), 0, m - 1); g = ids[v, u]; P = shapely.points(Q[:, :2]); R = []
    def traf(G, d, k):
        if not len(G): return
        t = shapely.STRtree(G); a, b = t.query(P[gz], 'dwithin', distance=d); ix = np.flatnonzero(gz)[a]
        for x, z_ in zip(ix.tolist(), b.tolist()): R.append((k, round(float(Q[x, 0]), 1), round(float(Q[x, 1]), 1), int(Q[x, 3]), int(Q[x, 4]), z_))
    traf([q for q in (shapely.Polygon(b[:-1]) for b in W.get('buildings', []) if len(b) > 3) if q.is_valid], .5, 'dom'); traf([shapely.LineString([f[:2], f[2:4]]) for f in W.get('fences', [])], .8, 'plot'); traf([shapely.Point(l[:2]) for l in W.get('lamps', [])], .9, 'latarnia'); traf([shapely.Point(l[:2]) for l in W.get('trees', []) if l[2] not in (5, 10)], .8, 'drzewo'); traf([shapely.Point(l[:2]) for l in W.get('wies', [])], .9, 'slup')
    for x in np.flatnonzero(gz & ~np.isin(g, [0, 1, 2, 3, 15]) & (Q[:, 4] > 1)): R.append((f'grunt{g[x]}', round(float(Q[x, 0]), 1), round(float(Q[x, 1]), 1), int(Q[x, 3]), int(Q[x, 4]), 0))
    return c, Counter(g[gz].tolist()), R
if __name__ == '__main__':
    G, O, br = Counter(), defaultdict(list), []
    with mp.get_context('fork').Pool(int(sys.argv[4]) if len(sys.argv) > 4 else 4) as pool:
        for n, (c, g, R) in enumerate(pool.imap_unordered(kafel, list(PT), chunksize=16)):
            if g is None: br.append(c); continue
            G.update(g); [O[r[0]].append(r[1:]) for r in R]
            if n % 4000 == 0: print(n, flush=True)
    print('nawierzchnia pod pasami', G.most_common()); print('brak kafli', len(br), br[:5]); [print(k, 'punktów', len(l), 'odcinków', len({r[2] for r in l}), 'klasy', Counter(r[3] for r in l).most_common(7)) for k, l in sorted(O.items())]; json.dump(O, open(WY, 'w')); print('KONIEC')
