"""Ostra mapa z góry dla lotu: nawierzchnie i drzewa z kafli data/c, pola, łąki i lasy w barwach ze zdjęcia satelitarnego (tools/okolica.py), a poza kaflami drogi z mapy.
Wynik: data/l/i_j.webp (2 x 2 kafle, 1024 px na 800 m) i data/lotnicza.webp (całość, 3,1 m na piksel).
Użycie: python3 tools/lotnicza.py [katalog wyjściowy]"""
import gzip, json, struct, os, sys, numpy as np
from scipy.ndimage import zoom, gaussian_filter, maximum_filter, minimum_filter, laplace, uniform_filter, map_coordinates
from multiprocessing import Pool
from PIL import Image, ImageDraw
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); WY = sys.argv[1] if len(sys.argv) > 1 else K + '/data'
M = json.load(gzip.open(K + '/data/miasto.json.gz')); I0, J0, NI, NJ = M['i0'], M['j0'], M['ni'], M['nj']; N = 512; S = 2
lin = lambda h: np.array([(lambda c: c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)], np.float32)
# średnie barwy warstw z src/textures.js
BAZA = np.array([lin(h) for h in ('#6e6e6d', '#8f8c8a', '#a19b97', '#b9b2a8', '#b6a694', '#925e4e', '#b0a9a1', '#9b9083', '#2f4a4a', '#cfbb90', '#ab694c', '#907250', '#6d6b3a', '#6d7a42')], np.float32)
POLA = {14: (.50, .36, .24), 15: (.42, .60, .20), 16: (.74, .62, .30), 17: (.30, .50, .17), 18: (.60, .62, .28), 19: (.80, .72, .22), 20: (.34, .62, .2), 21: (1.5, 1.5, 1.5)}
KOR = {0: 2.4, 1: 3.0, 2: 1.9, 3: 3.1, 4: 1.2, 5: 1.0, 6: 1.2, 7: 2.6, 8: 2.8, 9: 2.8, 10: .7, 11: 1.5}
LIS = np.array([lin(h) for h in ('#55703a', '#4b6733', '#3f5a31', '#506b35', '#5d7440', '#6f7c45', '#5d7440', '#47632f', '#4b6733', '#4b6733', '#7f8450', '#52693a')], np.float32)
def szum():
    """ten sam szum co uNz w src/core.js"""
    n = 128; h = lambda i, j, m, s: (lambda v: v - np.floor(v))(np.sin((i % m) * 127.1 + (j % m) * 311.7 + s * 74.7) * 43758.5453)
    def v(x, y, m, s): i = np.floor(x); j = np.floor(y); a = x - i; b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h(i, j, m, s) * (1 - a) + h(i + 1, j, m, s) * a) * (1 - b) + (h(i, j + 1, m, s) * (1 - a) + h(i + 1, j + 1, m, s) * a) * b
    x, y = np.meshgrid(np.arange(n) / 4, np.arange(n) / 4); a = v(x, y, 32, 1); return np.stack([a * .55 + v(x * 2, y * 2, 64, 2) * .3 + v(x * 4 + .5, y * 4 + .5, 128, 3) * .15, a], -1).astype(np.float32)
NZ = szum(); NB = len(NZ)
def nz(X, Z, k):
    u = (X / 32 * NB - .5) % NB; v = (Z / 32 * NB - .5) % NB; a = np.floor(u).astype(int); b = np.floor(v).astype(int); fu = u - a; fv = v - b; g = NZ[..., k]; a %= NB; b %= NB; c = (a + 1) % NB; d = (b + 1) % NB
    return (g[b, a] * (1 - fu) + g[b, c] * fu) * (1 - fv) + (g[d, a] * (1 - fu) + g[d, c] * fu) * fv
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SAT = (np.asarray(Image.open(K + '/tools/satelita.webp')).astype(np.float32) / 255) ** 2 * .4; OK = json.load(gzip.open(K + '/tools/okolica.json.gz'))
def budynki():
    b = gzip.decompress(open(K + '/data/daleki.bin.gz', 'rb').read()); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); a = np.frombuffer(b, np.dtype([('p', '<i2', 2), ('s', '<u2', 2), ('b', 'u1', 4)]), h['b'], 4 + n); return np.column_stack([a['p'] / 3, a['s'].max(1) / 20 + 24])
BUD = budynki()
def barwa(a):
    """odbicie z satelity -> barwa w grze: jaśniej, lekko nasycone, jasne gleby przygaszone"""
    c = a * np.array([2.75, 2.75, 2.25], np.float32); l = c @ np.array([.3, .6, .1], np.float32); c = np.maximum(l[..., None] + (c - l[..., None]) * 1.22, .004); return c / (1 + .55 * l[..., None])
def teren(x0, z0, m, n):
    """zdjęcie (5 m) dla prostokąta z ostrymi granicami pól: powiększenie i filtr uderzeniowy; n pikseli na bok"""
    g = 24; w = int(m / 5) + 2 * g; i, j = int((x0 - M['bounds'][0]) / 5) - g, int((z0 - M['bounds'][1]) / 5) - g; a = SAT[np.clip(np.arange(j, j + w), 0, SAT.shape[0] - 1)][:, np.clip(np.arange(i, i + w), 0, SAT.shape[1] - 1)]
    a = np.stack([zoom(a[..., k], 3, order=3, mode='nearest', grid_mode=True) for k in range(3)], -1)
    for t in range(9):
        L = gaussian_filter(a.mean(-1), 2.6); e = np.sign(laplace(L))[..., None]; gr = a.max(-1, keepdims=True); mx = np.stack([maximum_filter(a[..., k], footprint=KRZ) for k in range(3)], -1); mn = np.stack([minimum_filter(a[..., k], footprint=KRZ) for k in range(3)], -1); a = a + .32 * np.where(e < 0, mx - a, np.where(e > 0, mn - a, 0))
    a = np.stack([gaussian_filter(a[..., k], .8) for k in range(3)], -1); a = np.maximum(a, 0); q = g * 3 + (np.arange(n) + .5) * (m / 5 * 3 / n) - .5; Y, X = np.meshgrid(q, q, indexing='ij'); return np.stack([map_coordinates(a[..., k], [Y, X], order=1) for k in range(3)], -1)
KRZ = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
def dane(i, j):
    f = f'{K}/data/c/{i}_{j}.bin'
    if not os.path.exists(f): return None
    b = gzip.decompress(open(f, 'rb').read()); n = struct.unpack('<I', b[:4])[0]; return json.loads(b[4:4 + n]), b, 4 + n
def kafel(a):
    i, j = a; D = dane(i, j)
    x0, z0 = i * 400, j * 400; n = N * S; k = n / 400; im = Image.new('L', (n, n), 13); d = ImageDraw.Draw(im); px = lambda q: [((x - x0) * k, (z - z0) * k) for x, z in q]; blisko = lambda q, m: min(x for x, _ in q) < x0 + 400 + m and max(x for x, _ in q) > x0 - m and min(z for _, z in q) < z0 + 400 + m and max(z for _, z in q) > z0 - m
    if D: h, b, o = D
    else:
        h = dict(g=[])
        for q in OK['lasy']:
            if blisko(q, 0): d.polygon(px(q), fill=12)
        for q in OK['wody']:
            if blisko(q, 0): d.polygon(px(q), fill=8)
        for t, w, q in OK['drogi']:
            if blisko(q, 9): d.line(px(q), fill=t, width=max(1, round(w * k)), joint='curve')
    for q in h['g']:
        p = np.frombuffer(b, '<i2', q['n'] * 4, o + q['p']).reshape(-1, 4) / 100; la = np.frombuffer(b, np.uint8, q['n'] * 4, o + q['a']).reshape(-1, 4); ix = np.frombuffer(b, '<u4' if q['w'] else '<u2', q['c'], o + q['i']).reshape(-1, 3)
        X = (p[:, 0] + q['x'] - x0) * k; Z = (p[:, 2] + q['z'] - z0) * k; L = la[:, 0]
        ar = np.abs((X[ix[:, 1]] - X[ix[:, 0]]) * (Z[ix[:, 2]] - Z[ix[:, 0]]) - (X[ix[:, 2]] - X[ix[:, 0]]) * (Z[ix[:, 1]] - Z[ix[:, 0]])); ix = ix[ar > .05]; P = np.stack([X, Z], 1)
        for t in ix.tolist(): A, B, C = t; d.polygon([tuple(P[A]), tuple(P[B]), tuple(P[C])], fill=int(L[A]))
    L = np.asarray(im); g = (np.arange(n) + .5) / k; XX, ZZ = np.meshgrid(x0 + g, z0 + g); m1 = nz(XX * .045, ZZ * .045, 0); m2 = nz(XX * .31 + 9, ZZ * .31 + 9, 0); c = BAZA[np.minimum(L, 13)] * (.9 + .2 * m2)[..., None]
    w = L < 2; c[w] = BAZA[L[w]] * (.88 + .2 * m1[w])[..., None]
    # trawa, pola i las: barwa ze zdjęcia; między domami mniej, bo 10 m na piksel miesza tam trawę z dachami
    miek = (L >= 10) & (L != 15) | (L > 13); tw = gaussian_filter((~miek)[::8, ::8].astype(np.float32), 5); tw = np.kron(tw, np.ones((8, 8), np.float32)); u = 1 - .8 * ss(.10, .42, tw); b_ = teren(x0, z0, 400, n); q = ss(1.16, 1.42, b_[..., 0] / np.maximum(b_[..., 1], .01)) * (b_[..., 0] > .07); q = np.maximum(q, ss(.34, .5, b_.mean(-1)) * .8); u = u * (1 - q) # czerwone i białe dachy to nie trawa
    b_ = barwa(b_); g0 = BAZA[13] * np.array([.95, 1, .95]) * (.9 + .25 * m1)[..., None]; c_ = (b_ * u[..., None] + g0 * (1 - u[..., None])) * (.86 + .28 * m2)[..., None] * (.95 + .1 * nz(XX * 1.7, ZZ * 1.7, 1))[..., None]; w = miek & (L != 10); c[w] = c_[w]
    # place, które w danych są szare, a nie stoi przy nich żaden budynek, to w rzeczywistości pola: barwa ze zdjęcia
    if (L == 6).any():
        bu = Image.new('L', (n // 8, n // 8), 0); db = ImageDraw.Draw(bu); kk = k / 8
        for x, z, r in BUD[(np.abs(BUD[:, 0] - x0 - 200) < 200 + BUD[:, 2]) & (np.abs(BUD[:, 1] - z0 - 200) < 200 + BUD[:, 2])].tolist(): x, z, r = (x - x0) * kk, (z - z0) * kk, r * kk; db.ellipse((x - r, z - r, x + r, z + r), fill=1)
        w = (L == 6) & (np.kron(np.asarray(bu), np.ones((8, 8), np.uint8)) == 0); c[w] = b_[w] * (.9 + .2 * m2[w])[:, None]
    # drzewa: także z sąsiednich kafli, żeby korona na granicy nie była ucięta
    T = []
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            E = D if not (di or dj) else dane(i + di, j + dj)
            if D and E: T += [t for t in E[0]['W'].get('trees') or [] if x0 - 6 < t[0] < x0 + 406 and z0 - 6 < t[1] < z0 + 406]
    if not D and (L == 12).any(): # las poza kaflami: korony w miejscach, gdzie na zdjęciu jest las
        rg = np.random.default_rng(abs(i * 977 + j)); q = np.arange(-4, 404, 4.6); xx, zz = np.meshgrid(x0 + q, z0 + q); xx = (xx + rg.uniform(-2, 2, xx.shape)).ravel(); zz = (zz + rg.uniform(-2, 2, zz.shape)).ravel(); u_ = np.clip(((xx - x0) * k).astype(int), 0, n - 1); v_ = np.clip(((zz - z0) * k).astype(int), 0, n - 1); w = (L[v_, u_] == 12) & (b_[v_, u_].mean(-1) < .13); T = [(float(x), float(z), 3, float(e)) for x, z, e in zip(xx[w], zz[w], rg.uniform(.7, 1.15, w.sum()))]
    cie = Image.new('L', (n, n), 0); dc = ImageDraw.Draw(cie); kor = Image.new('L', (n, n), 255); dk = ImageDraw.Draw(kor); jas = Image.new('L', (n, n), 0); dj_ = ImageDraw.Draw(jas); T.sort(key=lambda t: t[3])
    for t in T:
        r = KOR.get(t[2], 2) * t[3] * k; x, z = (t[0] - x0) * k, (t[1] - z0) * k; s = r * .55; dc.ellipse((x - r + s, z - r + s, x + r + s, z + r + s), fill=255); v = int(t[0] * 7 + t[1] * 13) % 9
        dk.ellipse((x - r, z - r, x + r, z + r), fill=t[2]); dj_.ellipse((x - r, z - r, x + r, z + r), fill=70 + v * 9); q = r * .6; e = r * .25; dj_.ellipse((x - q - e, z - q - e, x + q - e, z + q - e), fill=110 + v * 11)
    c *= (1 - .42 * (np.asarray(cie) > 0))[..., None]; G = np.asarray(kor); w = G < 255; lw = (.25 + .55 * (L[w] == 12))[:, None]; c[w] = (LIS[G[w]] * (1 - lw) + b_[w] * 1.5 * lw) * (np.asarray(jas)[w] / 128)[:, None]
    c = c.reshape(N, S, N, S, 3).mean((1, 3)); return a, c.astype(np.float32)
def srgb(c): c = np.clip(c, 0, 1); return (np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055) * 255 + .5).astype(np.uint8)
def czworka(a):
    i, j = a; O = np.empty((2 * N, 2 * N, 3), np.float32); O[:] = BAZA[13]; jest = 0
    for u in (0, 1):
        for v in (0, 1):
            if i + u >= I0 + NI or j + v >= J0 + NJ: continue
            _, c = kafel((i + u, j + v))
            if c is not None: O[v * N:v * N + N, u * N:u * N + N] = c; jest = 1
    if jest: Image.fromarray(srgb(O)).save(f'{WY}/l/{(i - I0) // 2}_{(j - J0) // 2}.webp', quality=72, method=4)
    return a, jest, O.reshape(N // 2, 4, N // 2, 4, 3).mean((1, 3))
if __name__ == '__main__':
    os.makedirs(WY + '/l', exist_ok=True); D_ = os.environ.get('PIERSCIEN')
    if D_: Image.fromarray(srgb(barwa((np.asarray(Image.open(D_)).astype(np.float32) / 255) ** 2 * .4))).save(WY + '/okolica.webp', quality=80, method=6)
    A = [(I0 + u, J0 + v) for u in range(0, NI, 2) for v in range(0, NJ, 2)]
    if os.environ.get('TYLKO'): A = [tuple(map(int, q.split(','))) for q in os.environ['TYLKO'].split()]
    C = np.empty(((NJ + 1) // 2 * 256, (NI + 1) // 2 * 256, 3), np.float32); C[:] = BAZA[13]; L = []
    with Pool(4) as p:
        for (i, j), jest, c in p.imap_unordered(czworka, A):
            u, v = (i - I0) // 2, (j - J0) // 2; C[v * 256:v * 256 + 256, u * 256:u * 256 + 256] = c
            if jest: L.append((u, v))
    if not os.environ.get('TYLKO'): Image.fromarray(srgb(C[:NJ * 128, :NI * 128])).save(WY + '/lotnicza.webp', quality=82, method=6)
    print('kafle', len(L), 'MB', round(sum(os.path.getsize(f'{WY}/l/{u}_{v}.webp') for u, v in L) / 1e6, 1))
