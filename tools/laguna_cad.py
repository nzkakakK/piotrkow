"""Laguna III faza 2 zbudowana od zera: bryła z przekrojów i obrysów zdjętych ze zdjęć i danych fabrycznych, siatka z pola odległości.
Użycie: python3 tools/laguna_cad.py <katalog> grandtour|laguna3|lagunac  -> <katalog>/<nazwa>/m.glb. Układ: x do przodu od osi tylnej, y w górę, z w bok [m]."""
import json, os, struct, sys, numpy as np
from scipy.interpolate import PchipInterpolator as Pch, CubicSpline, RegularGridInterpolator as RGI
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
A = lambda *a: np.array(a, float)
def smax(a, b, r): h = np.clip(.5 + .5 * (a - b) / r, 0, 1); return b + (a - b) * h + r * h * (1 - h)
def smin(a, b, r): return -smax(-a, -b, r)
def krzywa(p, n=400, zam=False): # gładka krzywa przez punkty
    p = np.asarray(p, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1) ** .5)]; u = np.linspace(0, t[-1], n); return np.c_[Pch(t, p[:, 0])(u), Pch(t, p[:, 1])(u)]
def rog(p, n=3): # zaokrąglenie wielokąta ścinaniem rogów
    p = np.asarray(p, float)
    for _ in range(n): q = np.roll(p, -1, 0); p = np.stack([p * .75 + q * .25, p * .25 + q * .75], 1).reshape(-1, 2)
    return p
def pole(p, q): # odległość punktów q od wielokąta p: ujemna w środku
    a = p; b = np.roll(p, -1, 0); out = np.empty(len(q))
    for s in range(0, len(q), 20000):
        x = q[s:s + 20000]; ab = b - a; t = np.clip(((x[:, None] - a) * ab).sum(2) / np.maximum((ab ** 2).sum(1), 1e-12), 0, 1); d = np.linalg.norm(x[:, None] - a - ab * t[..., None], axis=2).min(1)
        c = ((a[:, 1] > x[:, None, 1]) != (b[:, 1] > x[:, None, 1])) & (x[:, None, 0] < (b[:, 0] - a[:, 0]) * (x[:, None, 1] - a[:, 1]) / np.where(b[:, 1] == a[:, 1], 1e-12, b[:, 1] - a[:, 1]) + a[:, 0]); out[s:s + 20000] = np.where(c.sum(1) % 2, -d, d)
    return out
def linia(p, q): # odległość od łamanej
    p = np.asarray(p, float); a, b = p[:-1], p[1:]; ab = b - a; out = np.empty(len(q))
    for s in range(0, len(q), 20000): x = q[s:s + 20000]; t = np.clip(((x[:, None] - a) * ab).sum(2) / np.maximum((ab ** 2).sum(1), 1e-12), 0, 1); out[s:s + 20000] = np.linalg.norm(x[:, None] - a - ab * t[..., None], axis=2).min(1)
    return out

# ---------- wymiary i linie; wspólny przód (wszystko z przodu w odległości od osi przedniej) ----------
W = {
 'grandtour': dict(wb=2.756, tyl=1.031, H=1.445, hw=.905, drzwi=4),
 'laguna3': dict(wb=2.756, tyl=.925, H=1.445, hw=.905, drzwi=4),
 'lagunac': dict(wb=2.694, tyl=.935, H=1.398, hw=.906, drzwi=2),
}
def gladka(p, n=1600, sg=14): # obrys wygładzony po długości łuku: ciągła krzywizna, bez żeber w odbiciach
    from scipy.ndimage import gaussian_filter1d
    q = krzywa(p, 6000); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = np.linspace(0, t[-1], n); q = np.c_[np.interp(u, t, q[:, 0]), np.interp(u, t, q[:, 1])]; e = 120
    q = np.concatenate([q[e:0:-1] * [1, -1], q, q[-2:-e - 2:-1] * [1, -1]]); return gaussian_filter1d(q, sg, axis=0)[e:-e]
class Pole2: # pole dwuwymiarowe odczytywane gładko (sześcienne)
    def __init__(s, gx, gz, V): from scipy.interpolate import RectBivariateSpline as R; s.r = R(gx, gz, V, kx=3, ky=3); s.o = gx[0], gx[-1], gz[0], gz[-1]
    def __call__(s, x, z): return s.r.ev(np.clip(x, s.o[0], s.o[1]), np.clip(z, s.o[2], s.o[3]))
class Kr: # krzywa jednej zmiennej, wygładzona
    def __init__(s, x, y, sg=.03):
        from scipy.ndimage import gaussian_filter1d
        g = np.arange(x[0], x[-1] + .005, .005); v = Pch(x, y)(np.clip(g, x[0], x[-1])); s.c = CubicSpline(g, gaussian_filter1d(v, sg / .005, mode='nearest')); s.a, s.b = g[0], g[-1]
    def __call__(s, x): return s.c(np.clip(x, s.a, s.b))
def model(naz):
    v = W[naz]; F, tl, coupe, gt = v['wb'], v['tyl'], naz == 'lagunac', naz == 'grandtour'; ob = .04 if coupe else 0
    plan = gladka([(F + 1.014, 0), (F + 1.006, .20), (F + .975, .40), (F + .905, .575), (F + .775, .715), (F + .56, .812), (F + .25, .868), (F - .25, .893), (F - 1.0, .902), (1.0, .905), (.35, .908), (-.10, .902), (-.42, .876), (-tl + .30, .822), (-tl + .15, .742), (-tl + .058, .600), (-tl + .014, .33), (-tl, 0)])
    gx, gz = np.arange(-1.5, F + 1.5, .012), np.arange(-.12, 1.2, .012); X, Z = np.meshgrid(gx, gz, indexing='ij'); d, i = cKDTree(plan).query(np.c_[X.ravel(), Z.ravel()]); zn = np.sign(pole(np.r_[plan, plan[::-1] * [1, -1]], np.c_[X.ravel(), Z.ravel()])); tn = np.gradient(plan, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); kx = tn[:, 1] * np.where(plan[:, 0] > 1, 1, 1)
    from scipy.ndimage import gaussian_filter; nrm = np.c_[tn[:, 1], -tn[:, 0]]; dw = ((np.c_[X.ravel(), Z.ravel()] - plan[i]) * nrm[i]).sum(1); dw *= np.sign((dw * zn).sum()); d2 = np.where(d < .3, np.abs(dw), d); fD = Pole2(gx, gz, (d2 * zn).reshape(X.shape)); nxp = np.where(plan[:, 0] > 1, 1, -1) * np.abs(tn[:, 1]); fN = Pole2(gx, gz, gaussian_filter(nxp[i].reshape(X.shape), 2.2))
    bok = Kr([0, .20, .245, .32, .45, .56, .66, .76, .845, .90, .97, 1.05], [.15, .085, .055, .024, .006, .000, .003, .012, .025, .040, .068, .11], .022)
    przod = Kr([0, .20, .255, .32, .42, .56, .65, .72, .78, .84, .92, 1.2], [.30, .13, .055, .020, .002, .000, .012, .034, .07, .13, .26, .8], .02)
    if gt: tylW = Kr([0, .24, .295, .33, .38, .43, .497, .512, .53, .70, .85, 1.02, 1.10, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .008, .046, .054, .066, .082, .115, .15, .24, .45], .006); tylR = Kr([0, .24, .295, .33, .38, .43, .50, .62, .77, .90, 1.02, 1.10, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .003, .030, .064, .078, .10, .14, .22, .4], .02)
    elif coupe: tylW = tylR = Kr([0, .2, .27, .36, .445, .53, .70, .80, .86, .93, .98, 1.08, 1.2, 1.4], [.25, .12, .06, .018, .004, 0, .010, .022, .030, .038, .07, .3, .6, .9], .02)
    else: tylW = Kr([0, .24, .295, .33, .38, .43, .497, .512, .53, .70, .85, .97, 1.03, 1.08, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .008, .046, .054, .062, .066, .060, .075, .14, .3, .6], .006); tylR = Kr([0, .24, .295, .33, .38, .43, .50, .62, .77, .90, .97, 1.03, 1.1, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .003, .030, .060, .068, .075, .10, .17, .3, .6], .02)
    pas = Kr([-1.4, -tl, -.60, -.23, .18, 1.2, F - .735, F - .5, F + .2], (A(1.055, 1.055, 1.055, 1.045, 1.025, .980, .955, .945, .93) if not coupe else A(.99, .99, .995, .985, .965, .925, .905, .90, .89)), .06)
    def S(p, okna=True):
        q = np.abs(p[:, 2]); y = p[:, 1]; d, n = fD(p[:, 0], q), np.clip(fN(p[:, 0], q), -1, 1); a, b = np.clip(n, 0, 1) ** 1.7, np.clip(-n, 0, 1) ** 1.7; w = y - pas(p[:, 0]); g = .5 * (w + np.sqrt(w * w + .0006)); kz = np.clip((q - np.interp(y, [.5, .56, .77, 1.02], [.560, .588, .628, .650]) + .004) / .040, 0, 1); kz = kz * kz * (3 - 2 * kz); w2 = np.minimum(y, .97 - ob * .8); bo = bok(w2) + .13 * np.maximum(y - .97, 0) * 0 + g * .50 + g * g * .30
        return d + bo * (1 - a - b) + przod(y) * a + (tylW(np.clip(y, 0, 1.4)) * (1 - kz) + tylR(np.clip(y, 0, 1.4)) * kz) * b
    ho = Kr([-1.3, F - 1.0, F - .29, F - .05, F + .25, F + .50, F + .70, F + .82, F + .92, F + 1.02, F + 1.3], A(1.06, 1.06, 1.052, 1.018, .962, .900, .842, .800, .757, .700, .45) - ob * .5, .05); zs = Kr([-1.3, F - .3, F, F + .3, F + .6, F + .85, F + 1.3], [.085, .085, .078, .066, .055, .05, .05], .05)
    def Hd(p):
        x, z = p[:, 0], np.abs(p[:, 2]); zz = np.sqrt(z * z + 1e-4); h = ho(x) - zs(x) * (z / .78) ** 2.6; kr = .20 + .34 * np.clip((F + .85 - x) / 1.15, 0, 1); e = (zz - kr) / .05; h = h + .009 * (1 - 1 / (1 + np.exp(-e * 2))) * np.clip((F + .85 - x) / .2, 0, 1) - .009 * np.exp(-((z - kr - .07) / .06) ** 2) * np.clip((F + .85 - x) / .2, 0, 1); w = np.clip((x - (F - .66)) / .34, 0, 1); w = w * w * (3 - 2 * w); return h * w + (pas(x) + .03) * (1 - w)
    if gt: dach = Kr([-1.5, -.86, -.50, -.10, .4, .9, 1.35, 1.75, 2.4], [1.18, 1.285, 1.350, 1.402, 1.435, 1.445, 1.425, 1.34, 1.1], .08); tz = [(-.20, 1.44), (-.335, 1.355), (-.60, 1.236), (-.865, 1.105), (-.93, 1.05), (-1.0, .95)]
    elif coupe: dach = Kr([-1.5, -.9, -.6, -.2, .3, .8, 1.25, 1.65, 2.3], [.96, 1.035, 1.115, 1.235, 1.345, 1.396, 1.375, 1.29, 1.05], .08); tz = [(.35, 1.42), (.0, 1.31), (-.35, 1.185), (-.68, 1.06), (-.9, .97), (-1.2, .84)]
    else: dach = Kr([-1.5, -.9, -.55, -.2, .3, .9, 1.35, 1.75, 2.4], [.95, 1.10, 1.21, 1.32, 1.412, 1.445, 1.425, 1.34, 1.1], .08); tz = [(.0, 1.46), (-.25, 1.335), (-.50, 1.21), (-.72, 1.10), (-.86, 1.035), (-1.1, .93)]
    pz = A((F - .10, .96), (F - .289, 1.062), (F - .60, 1.198), (F - .95, 1.318), (F - 1.38, 1.435), (F - 1.8, 1.52)) - [0, ob]; fp = Kr(pz[:, 1], pz[:, 0], .04); tz = A(*tz); ft = Kr(tz[::-1, 1], tz[::-1, 0], .02)
    def G(p):
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); R = (y - (dach(x) - .050 * (z / .60) ** 2.4)) * .97; pr = (x - (fp(y) - .17 * (z / .62) ** 2 - .05 * (z / .72) ** 6)) * .45; ty = ((ft(y) + (.085 if gt else .12) * (z / .62) ** 2 + .03 * (z / .7) ** 6) - x) * .42
        return smax(smax(S(p), R, .06), smax(pr, ty, .02), .04)
    def kl(p, r=.0): # nadkole: przetłoczony rant
        x, y = p[:, 0], p[:, 1]; o = np.zeros(len(p))
        for ax in (0, F): d = np.hypot(x - ax, y - .325); o += .009 * np.exp(-((d - .372) / .022) ** 2) * (y > .2)
        return o * np.clip((np.abs(p[:, 2]) - .6) / .1, 0, 1)
    def f(p):
        s = S(p); b = smax(s, (p[:, 1] - Hd(p)) * .95, .045); r = smin(b, G(p), .0008 + .0212 * np.clip((p[:, 0] - (F - 1.15)) / .4, 0, 1)) - kl(p)
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); li = np.clip((x - .50) / .03, 0, 1) * np.clip((F - .44 - x) / .03, 0, 1); yl = .572 - .012 * (x - .5) ; r = r - (0 if coupe else .010) * li * np.clip(1 - (np.abs(y - yl) / .024) ** 6, 0, 1) * (z > .6) # listwa ochronna drzwi
        if 1: # wnęka tablicy na klapie z miękkimi brzegami
            w_ = x < -.6; e_ = np.full(len(x), 1.); qz = np.maximum(z - np.interp(y, [.58, .76] if not coupe else [.40, .56], [.305, .335]), np.abs(y - (.4775 if coupe else .669)) - (.070 if coupe else .079)); e_[w_] = qz[w_]; k_ = np.clip(-e_ / .022, 0, 1); r = r + .017 * k_ * k_ * (3 - 2 * k_)
        pr = .235; r = r - .012 * np.clip((x - .38) / .04, 0, 1) * np.clip((F - .40 - x) / .04, 0, 1) * np.exp(-((y - .262) / .035) ** 4) * (z > .6) # próg
        return smax(r, np.interp(x, [-.45, -.30, F + .3, F + .5], [.268, .215, .215, .225]) - y, .025)
    q = dict(F=F, tl=tl, pas=pas, coupe=coupe, gt=gt, ob=ob, plan=plan); return v, f, q

def siatka(f, F, tl, k=.0125):
    x, y, z = np.arange(-tl - .06, F + 1.08, k), np.arange(.12, 1.50, k), np.arange(-.05, 1.0, k); V = np.empty((len(x), len(y), len(z)), np.float32); Y, Z = np.meshgrid(y, z, indexing='ij')
    for i in range(0, len(x), 12): xs = x[i:i + 12]; P = np.stack([np.repeat(xs, Y.size), np.tile(Y.ravel(), len(xs)), np.tile(Z.ravel(), len(xs))], 1); V[i:i + 12] = f(P).reshape(len(xs), len(y), len(z))
    p, t, _, _ = marching_cubes(V, 0, spacing=(k, k, k)); p = (p + [x[0], y[0], z[0]]).astype(float); t = t[:, ::-1]
    def grad(q, h=.002): return np.stack([f(q + e) - f(q - e) for e in np.eye(3) * h], 1) / (2 * h)
    for _ in range(4): g = grad(p); p = p - g * (f(p) / np.maximum((g ** 2).sum(1), .05))[:, None]
    g = grad(p); n = g / np.linalg.norm(g, axis=1, keepdims=True); fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); z_ = (fn * n[t].mean(1)).sum(1) < 0; t[z_] = t[z_][:, ::-1]; return p, n, t
class M: # siatka z numerem części na trójkąt, cięta wzdłuż linii pól
    def __init__(s, p, n, t): s.p, s.n, s.t, s.c = p, n, t, np.zeros(len(t), int)
    def tnij(s, g): # g: pole na wierzchołkach; rozcina trójkąty na linii zera i zwraca maskę „w środku” (g < 0)
        g = np.where(abs(g) < 1e-7, 1e-7, g); a = g[s.t]; m = (a > 0).any(1) & (a < 0).any(1); T, C = s.t[m], s.c[m]; pa = {}; np_, nn_ = [], []; b0 = len(s.p); nowe, nc = [], []; gl = list(g)
        def sr(i, j):
            k = (i, j) if i < j else (j, i)
            if k not in pa: u = gl[k[0]] / (gl[k[0]] - gl[k[1]]); pa[k] = b0 + len(np_); np_.append(s.p[k[0]] * (1 - u) + s.p[k[1]] * u); q = s.n[k[0]] * (1 - u) + s.n[k[1]] * u; nn_.append(q / np.linalg.norm(q))
            return pa[k]
        ws = []
        for (i, j, k), c in zip(T, C):
            zn = [gl[i] > 0, gl[j] > 0, gl[k] > 0]
            while not (zn[0] != zn[1] and zn[0] != zn[2]): i, j, k = j, k, i; zn = zn[1:] + zn[:1]
            a1, a2 = sr(i, j), sr(i, k); nowe += [(i, a1, a2), (a1, j, k), (a1, k, a2)]; nc += [c] * 3; ws += [not zn[0], zn[0], zn[0]]
        w0 = (a[~m] < 0).all(1); s.t = np.concatenate([s.t[~m], np.array(nowe, int).reshape(-1, 3)]); s.c = np.r_[s.c[~m], np.array(nc, int)]
        if np_: s.p = np.concatenate([s.p, np_]); s.n = np.concatenate([s.n, nn_])
        return np.r_[w0, np.array(ws, bool)]
    def maluj(s, g, cz, tylko=None): w = s.tnij(g(s.p) if callable(g) else g); s.c[w & (np.isin(s.c, tylko) if tylko is not None else True)] = cz

# ---------- części ----------
MAT = ['paint', 'glass', 'gloss', 'black', 'chrome', 'lens', 'lampred', 'satin', 'under', 'fogl', 'liner', 'clear']
LAK, SZY, POL, CZA, CHR, REF, TYL, SAT, SPO, FOG, NAD, KLR = range(12)
def pasek(p, w): return lambda q: linia(p, q) - w
def wgl(m, cz, gl, sciana=None, os_=None): # część cofnięta w głąb nadwozia ze ściankami na obwodzie
    w = np.isin(m.c, cz); T = m.t[w]; u, iv = np.unique(T, return_inverse=True); iv = iv.reshape(-1, 3); b = len(m.p); k = m.n[u] if os_ is None else np.tile(np.array(os_, float), (len(u), 1)); m.p = np.concatenate([m.p, m.p[u] - k * gl]); m.n = np.concatenate([m.n, m.n[u]]); m.t[w] = iv + b
    e = np.concatenate([iv[:, [0, 1]], iv[:, [1, 2]], iv[:, [2, 0]]]); kk = e[:, 0] * 10 ** 7 + e[:, 1]; od = e[:, 1] * 10 ** 7 + e[:, 0]; br = e[~np.isin(kk, od)]; P0, P1 = m.p[u[br[:, 0]]], m.p[u[br[:, 1]]]; ok = np.minimum(P0[:, 2], P1[:, 2]) > .002; br = br[ok]
    if len(br): a0, a1, d0, d1 = u[br[:, 0]], u[br[:, 1]], br[:, 0] + b, br[:, 1] + b; V = np.stack([m.p[a0], m.p[a1], m.p[d1], m.p[d0]], 1); nn = np.cross(V[:, 1] - V[:, 0], V[:, 3] - V[:, 0]); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); c0 = len(m.p); m.p = np.concatenate([m.p, V.reshape(-1, 3)]); m.n = np.concatenate([m.n, np.repeat(-nn, 4, 0)]); i = np.arange(len(V)) * 4 + c0; m.t = np.concatenate([m.t, np.c_[i, i + 2, i + 1], np.c_[i, i + 3, i + 2]]); m.c = np.r_[m.c, np.full(2 * len(V), sciana if sciana is not None else cz[0] if isinstance(cz, (list, tuple)) else cz)]
def dodaj(m, p, n, t, c): m.t = np.concatenate([m.t, np.asarray(t) + len(m.p)]); m.p = np.concatenate([m.p, p]); m.n = np.concatenate([m.n, n]); m.c = np.r_[m.c, np.full(len(t), c)]
def bryla(f, lo, hi, k): # mała część z własnego pola odległości
    a = [np.arange(l - 2 * k, h + 2 * k, k) for l, h in zip(lo, hi)]; X = np.stack(np.meshgrid(*a, indexing='ij'), -1); V = f(X.reshape(-1, 3)).reshape(X.shape[:3]); p, t, _, _ = marching_cubes(V, 0, spacing=(k,) * 3); p = (p + [x[0] for x in a]).astype(float); t = t[:, ::-1]; g = lambda q: np.stack([f(q + e) - f(q - e) for e in np.eye(3) * k * .2], 1) / (.4 * k)
    for _ in range(3): G = g(p); p = p - G * (f(p) / np.maximum((G ** 2).sum(1), .05))[:, None]
    n = g(p); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); z = (fn * n[t].mean(1)).sum(1) < 0; t[z] = t[z][:, ::-1]; return p, n, t
def elip(c, r, w=2.): c, r = np.array(c, float), np.array(r, float); return lambda p: ((np.abs((p - c) / r) ** w).sum(1) ** (1 / w) - 1) * r.min()
def rurka(sc, r, n=10, spl=None): # rura wzdłuż łamanej
    P = np.asarray(sc, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); h = np.array([0, 1., 0]) if abs(T[:, 1]).max() < .9 else np.array([0, 0, 1.]); A_ = np.cross(T, h); A_ /= np.linalg.norm(A_, axis=1, keepdims=True); B_ = np.cross(A_, T); u = np.linspace(0, 2 * np.pi, n, endpoint=False); rr = np.broadcast_to(np.asarray(r, float).reshape(-1, 1) if np.ndim(r) else np.array([[r]]), (len(P), 1)); sy = spl or 1
    N = A_[:, None] * np.cos(u)[None, :, None] + B_[:, None] * np.sin(u)[None, :, None]; V = P[:, None] + (A_[:, None] * np.cos(u)[None, :, None] * sy + B_[:, None] * np.sin(u)[None, :, None]) * rr[:, :, None]; i = np.arange(len(P) - 1)[:, None] * n + np.arange(n); j = np.arange(len(P) - 1)[:, None] * n + (np.arange(n) + 1) % n; t = np.concatenate([np.stack([i, j, i + n], -1).reshape(-1, 3), np.stack([j, j + n, i + n], -1).reshape(-1, 3)]); p = V.reshape(-1, 3); nn = N.reshape(-1, 3); fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); z = (fn * nn[t].mean(1)).sum(1) < 0; t[z] = t[z][:, ::-1]; return p, nn, t

def buduj(naz, k=.011):
    v, f, q = model(naz); F, tl, ob, coupe, gt, pas = q['F'], q['tl'], q['ob'], q['coupe'], q['gt'], q['pas']; p, n, t = siatka(f, F, tl, k); w = p[t][..., 2].max(1) > .0005; t = t[w]; m = M(p, n, t)
    m.p[:, 2] = np.maximum(m.p[:, 2], 0); r2 = 2 ** -.5
    XY = lambda p: p[:, :2]; ZY = lambda p: np.c_[p[:, 2], p[:, 1]]; WY = lambda p: np.c_[(p[:, 2] - (p[:, 0] - F)) * r2, p[:, 1]]; UY = lambda p: np.c_[(p[:, 2] + p[:, 0] + tl) * r2, p[:, 1]]; XZ = lambda p: np.c_[p[:, 0], p[:, 2]]
    dal = lambda war, g: np.where(war, np.minimum(g, 9), 9.)
    PRZ = lambda p: p[:, 0] > F + .1
    TYLN = lambda p: p[:, 0] < .1
    BOK = lambda p: p[:, 2] > .35
    # nadkola
    for ax in (0, F):
        w = m.tnij(np.where(m.p[:, 2] > .50, np.hypot(m.p[:, 0] - ax, m.p[:, 1] - .325) - .356, 1.)); m.t, m.c = m.t[~w], m.c[~w]
    m.c[(m.n[m.t].mean(1)[:, 1] < -.75) & (m.p[m.t].mean(1)[:, 1] < .20)] = SPO
    lak = [LAK]
    # --- szyby boczne
    if gt: DLO = [(2.17, .958), (2.10, 1.005), (1.93, 1.105), (1.72, 1.205), (1.48, 1.285), (1.22, 1.335), (.95, 1.350), (.55, 1.347), (.15, 1.326), (-.09, 1.290), (-.195, 1.240), (-.250, 1.150), (-.262, 1.090), (-.222, 1.058), (-.10, 1.045), (.2, 1.030), (.7, 1.008), (1.2, .985), (1.7, .966)]; dz = [((1.205, .9), (1.165, 1.4)), ((1.095, .9), (1.065, 1.4)), ((.455, .9), (.395, 1.4)), ((.415, .9), (.355, 1.4)), ((.215, .9), (.130, 1.4)), ((.115, .9), (.030, 1.4))]
    elif coupe: DLO = [(2.10, .912), (2.02, .965), (1.86, 1.06), (1.66, 1.155), (1.42, 1.235), (1.15, 1.285), (.85, 1.300), (.55, 1.280), (.28, 1.225), (.06, 1.145), (-.10, 1.065), (-.17, 1.010), (-.10, .985), (.2, .972), (.7, .950), (1.2, .930), (1.7, .915)]; dz = [((.66, .9), (.60, 1.4)), ((.61, .9), (.55, 1.4))]
    else: DLO = [(2.17, .958), (2.10, 1.005), (1.93, 1.105), (1.72, 1.205), (1.48, 1.285), (1.22, 1.335), (.95, 1.345), (.60, 1.320), (.32, 1.265), (.12, 1.190), (.00, 1.115), (-.06, 1.065), (.0, 1.040), (.2, 1.030), (.7, 1.008), (1.2, .985), (1.7, .966)]; dz = [((1.205, .9), (1.165, 1.4)), ((1.095, .9), (1.065, 1.4)), ((.455, .9), (.395, 1.4)), ((.415, .9), (.355, 1.4))]
    DLO = rog(DLO, 2); gd = lambda p: dal(BOK(p), pole(DLO, XY(p)))
    lin = lambda a, b: (lambda p: ((p[:, 0] - a[0]) * (b[1] - a[1]) - (p[:, 1] - a[1]) * (b[0] - a[0])) / np.hypot(b[0] - a[0], b[1] - a[1]))
    slup = lambda p: np.max([-np.abs((lin(*a)(p) + lin(*b)(p)) / 2) + np.abs(lin(*a)(p) - lin(*b)(p)) / 2 for a, b in zip(dz[::2], dz[1::2])], 0)
    m.maluj(lambda p: gd(p) - .012, CHR, lak); m.maluj(gd, POL, [CHR]); m.maluj(lambda p: np.maximum(gd(p) + .013, slup(p)), SZY, [POL])
    # chrom tylko pod szybą i z tyłu; nad drzwiami czarna uszczelka
    g_ = lambda p: np.where(BOK(p), p[:, 1] - np.interp(p[:, 0], [-.5, -.05, .3, 2.2], [1.40, 1.30, 1.10, .985] if gt else [1.2, 1.12, 1.05, .985] if not coupe else [1.1, 1.05, 1.0, .94]), -1.); w = m.tnij(-g_(m.p)); m.c[w & (m.c == CHR)] = POL
    # --- szyba przednia i maska
    PS = [(-.05, 1.080 - ob), (.35, 1.072 - ob), (.60, 1.045 - ob), (.700, 1.022 - ob), (.685, 1.09 - ob), (.62, 1.21 - ob), (.565, 1.31 - ob), (.525, 1.372 - ob), (.44, 1.392 - ob), (-.05, 1.405 - ob)]; PS = np.array(PS); czo = lambda p: (p[:, 0] > F - 1.75) & (p[:, 0] < F - .1)
    m.maluj(lambda p: dal(czo(p), pole(PS, ZY(p))), POL, lak); m.maluj(lambda p: dal(czo(p), pole(PS, ZY(p)) + .022), SZY, [POL])
    xb = lambda p: F - .262 - .17 * (p[:, 2] / .62) ** 2 - .05 * (p[:, 2] / .72) ** 6; m.maluj(lambda p: dal((p[:, 1] > .98 - ob) & (p[:, 1] < 1.12) & czo(p), np.maximum(np.abs(p[:, 0] - xb(p)) - .032, p[:, 2] - .70)), CZA, [LAK, POL, SZY]) # podszybie
    # --- reflektory
    RE = rog(krzywa([(-.425, .688), (-.418, .745), (-.30, .796), (-.12, .842), (.06, .880), (.22, .910), (.375, .934)], 14).tolist() + krzywa([(.375, .934), (.31, .870), (.215, .798), (.10, .738), (-.04, .702), (-.22, .684), (-.425, .680)], 14)[1:].tolist() - A(0, ob * .4), 1); gr = lambda p: dal(PRZ(p), pole(RE, WY(p)))
    m.maluj(gr, REF, lak)
    # --- wlot: rama, pole, tablica
    WL = rog([(-.5, .672), (.325, .672), (.352, .655), (.340, .56), (.322, .44), (.300, .345), (.262, .312), (.10, .300), (-.5, .298)] if not coupe else [(-.5, .650), (.36, .650), (.40, .62), (.43, .50), (.46, .36), (.40, .275), (.2, .262), (-.5, .26)], 2); nos = lambda p: p[:, 0] > F + .55
    gw = lambda p: dal(nos(p), pole(WL, ZY(p)))
    m.maluj(lambda p: dal(nos(p), np.maximum(gw(p) - .024, p[:, 1] - .664)), SAT, lak); m.maluj(gw, CZA, [SAT, LAK]); m.maluj(lambda p: dal(nos(p), np.maximum(np.abs(p[:, 1] - .688 + ob * .4) - .017, p[:, 2] - .385)), POL, lak) # szczelina pod maską
    # --- boczne wloty z listwą i przeciwmgielnymi
    BW = rog([(-.405, .552), (-.20, .556), (0, .568), (.175, .588), (.150, .52), (.10, .440), (.03, .378), (-.12, .345), (-.31, .336), (-.375, .345)] if not coupe else [(-.30, .50), (-.1, .515), (.10, .545), (.17, .555), (.12, .45), (.05, .37), (-.10, .33), (-.24, .33)], 2); gb = lambda p: dal(PRZ(p), pole(BW, WY(p)))
    m.maluj(gb, CZA, lak); LI = krzywa([(-.40, .474), (-.2, .482), (-.02, .500), (.10, .525), (.19, .553)], 40); sz_ = lambda p: np.interp(WY(p)[:, 0], [-.4, -.02, .02, .2], [.010, .013, .020, .024])
    # --- pokrywa bagażnika, szyba tylna, lampy
    tyw = lambda p: p[:, 0] < (.0 if gt else .55)
    if gt: SZ = [(-.05, 1.078), (.35, 1.083), (.60, 1.098), (.690, 1.112), (.676, 1.16), (.640, 1.25), (.600, 1.335), (.575, 1.40), (-.05, 1.42)]; LA = [(.530, .768), (.548, .90), (.572, 1.022), (.72, 1.022), (.87, 1.005), (.955, .972), (1.008, .935), (.965, .895), (.87, .838), (.75, .795), (.64, .775)]; KL = [(-.05, 1.43), (.59, 1.40), (.655, 1.25), (.703, 1.112), (.690, 1.065), (.652, 1.022), (.628, .77), (.590, .57), (.555, .522), (.43, .508), (-.05, .504)]; TA = [(-.05, .752), (.31, .752), (.350, .735), (.325, .605), (.30, .590), (-.05, .588)]; CH = .80
    elif coupe: SZ = [(-.05, 1.045), (.35, 1.05), (.56, 1.065), (.60, 1.085), (.57, 1.17), (.525, 1.27), (.48, 1.325), (-.05, 1.345)]; LA = [(.445, .800), (.450, .868), (.60, .880), (.80, .886), (.98, .880), (1.05, .866), (.99, .834), (.90, .806), (.70, .794)]; KL = [(-.05, 1.03), (.60, 1.015), (.655, .97), (.64, .90), (.625, .80), (.58, .70), (.50, .672), (-.05, .665)]; TA = [(-.05, .545), (.29, .545), (.32, .53), (.30, .425), (.28, .41), (-.05, .41)]; CH = None
    else: SZ = [(-.05, 1.085), (.35, 1.09), (.58, 1.105), (.635, 1.12), (.61, 1.20), (.565, 1.30), (.52, 1.37), (-.05, 1.395)]; LA = [(.462, .775), (.470, .87), (.478, .960), (.62, .982), (.80, .985), (.98, .970), (1.13, .940), (1.08, .895), (.97, .835), (.84, .790), (.66, .770)]; KL = [(-.05, 1.42), (.56, 1.40), (.625, 1.28), (.675, 1.13), (.680, 1.03), (.645, .975), (.628, .77), (.590, .57), (.555, .522), (.43, .508), (-.05, .504)]; TA = [(-.05, .737), (.31, .737), (.350, .72), (.325, .60), (.30, .586), (-.05, .584)]; CH = .728
    XS = -.30 if gt else .20 if coupe else -.13
    SZ, LA, KL, TA = np.array(SZ), np.array(LA), np.array(KL), np.array(TA)
    m.maluj(lambda p: dal(tyw(p) & (p[:, 1] > .9) & (p[:, 0] < XS), pole(SZ, ZY(p))), POL, lak); m.maluj(lambda p: dal(tyw(p) & (p[:, 1] > .9) & (p[:, 0] < XS), pole(SZ, ZY(p)) + .03), SZY, [POL])
    m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < .35 - tl + .45), pole(LA, UY(p))), TYL, lak)
    # --- szczeliny
    s_ = .0021
    def ln(uk, war, pk):
        pk = np.asarray(pk, float); u = uk(m.p); a, b = pk[:-1], pk[1:]; ab = b - a; d = np.empty(len(u))
        for i in range(0, len(u), 20000): x = u[i:i + 20000]; t_ = np.clip(((x[:, None] - a) * ab).sum(2) / np.maximum((ab ** 2).sum(1), 1e-12), 0, 1); r_ = x[:, None] - a - ab * t_[..., None]; l_ = np.linalg.norm(r_, axis=2); j_ = l_.argmin(1); e_ = np.arange(len(x)); d[i:i + 20000] = l_[e_, j_] * np.where(ab[j_, 0] * r_[e_, j_, 1] - ab[j_, 1] * r_[e_, j_, 0] > 0, 1, -1)
        m.tnij(np.where(war(m.p) & (abs(d) < .06), d, 9.)); m.maluj(lambda p: dal(war(p), linia(pk, uk(p)) - s_), CZA, [LAK, POL, CHR, SAT])
    kl_ = KL[(KL[:, 0] >= 0) & (KL[:, 1] < 1.45)]; kl_ = krzywa(np.r_[[(0, KL[0, 1])], kl_, [(0, KL[-1, 1])]], 120); tdl = lambda p: tyw(p) & (p[:, 2] < .78) & (m_ty(p)); m_ty = lambda p: p[:, 0] < (-.40 if gt else .45) 
    ln(ZY, tdl, kl_)
    bs = lambda p: BOK(p) & (p[:, 1] < 1.42)
    if not coupe:
        ln(XY, bs, krzywa([(2.285, .955), (2.300, .80), (2.300, .60), (2.285, .40), (2.262, .288)], 60)); ln(XY, bs, krzywa([(1.150, 1.36), (1.172, 1.1), (1.192, .85), (1.205, .55), (1.205, .288)], 60)); ln(XY, bs, [(2.262, .288), (.735, .288)]); ln(XY, bs, krzywa([(2.285, .955), (2.23, .957), (2.17, .952)], 9))
        a_ = np.linspace(.03, 1.13, 30); ln(XY, bs, np.r_[krzywa([(.125, 1.30), (.165, 1.10), (.185, 1.0), (.215, .87), (.285, .755)], 30) if gt else krzywa([(.06, 1.15), (.10, 1.03), (.15, .90), (.225, .80), (.285, .755)], 30), krzywa([(.285, .755), (.40, .64), (.475, .50), (.52, .37), (.60, .318), (.735, .288)], 50)])
    else:
        ln(XY, bs, krzywa([(2.225, .905), (2.240, .75), (2.240, .55), (2.220, .36), (2.195, .288)], 60)); ln(XY, bs, krzywa([(.600, 1.29), (.640, 1.05), (.655, .90), (.645, .65), (.660, .42), (.72, .325), (.80, .288)], 80)); ln(XY, bs, [(2.195, .288), (.80, .288)])
    mk = krzywa([(.50, F + .665 + .0), (.62, F + .45), (.715, F + .15), (.750, F - .10), (.740, F - .27)], 80); ln(lambda p: np.c_[p[:, 2], p[:, 0]], lambda p: (p[:, 1] > .72 - ob) & (p[:, 0] > F - .3), mk)
    ln(XY, lambda p: BOK(p) & (p[:, 0] > F), krzywa([(F + .385, .872 - ob * .4), (F + .352, .770), (F + .30, .700), (F + .27, .660)], 20)) # błotnik – zderzak
    ln(XY, lambda p: BOK(p) & TYLN(p), krzywa([(-.70, .803), (-.62, .745), (-.50, .690), (-.32, .655)] if not coupe else [(-.60, .775), (-.5, .70), (-.40, .66), (-.32, .652)], 20))
    # --- klapa: wnęka tablicy, listwa
    
    if coupe: m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < -.4), np.maximum(p[:, 1] - np.interp(p[:, 2], [0, .5, .7, .8], [.335, .33, .28, .18]), .0 * p[:, 1] - 1)), CZA, lak)
    # --- wgłębienia
    wgl(m, [CZA_ for CZA_ in ()] or [99], .0) if False else None
    c0 = m.p[m.t].mean(1); wl_ = (m.c == CZA) & (c0[:, 0] > F + .5) & (gw(c0) < 0); bo_ = (m.c == CZA) & (c0[:, 0] > F + .2) & (gb(c0) < 0); m.c[wl_] = 21; m.c[bo_] = 22; wgl(m, [21], .045, CZA, (1, 0, 0)); wgl(m, [22], .040, CZA, (.8, 0, .6)); m.c[np.isin(m.c, (21, 22))] = CZA
    return m, f, q

def dodatki(m, f, q, naz): # osobne części: listwy, znaki, lusterka, klamki, relingi, wydech, wnętrze wlotu
    F, tl, ob, coupe, gt = q['F'], q['tl'], q['ob'], q['coupe'], q['gt']
    def rzut(P, k, zasieg=.5): # przesunięcie punktów na nadwozie wzdłuż kierunku k
        P = np.asarray(P, float).copy(); k = np.asarray(k, float); k = k / np.linalg.norm(k)
        for _ in range(60): d = f(P); P -= k * np.clip(d, -.04, .04)[:, None] * .8
        return P
    def norm(P, h=.004): g = np.stack([f(P + e) - f(P - e) for e in np.eye(3) * h], 1); return g / np.linalg.norm(g, axis=1, keepdims=True)
    # listwy we wlotach: srebrny dekor, łagodnie szerszy na zewnątrz
    r2 = 2 ** -.5
    if not coupe:
        w = krzywa([(-.385, .476), (-.2, .484), (-.02, .502), (.10, .526), (.178, .556)], 40); P = rzut(np.c_[F + .69 - w[:, 0] * r2, w[:, 1], .69 + w[:, 0] * r2], (r2, 0, r2)); P = P - norm(P) * .006
        dodaj(m, *rurka(P, np.interp(np.linspace(0, 1, 40), [0, .6, .8, .97, 1], [.0095, .012, .020, .017, .004]), 10, .55), SAT)
    # błyszcząca krawędź wlotu
    if not coupe: w = krzywa([(.333, .655), (.330, .56), (.312, .44), (.291, .352), (.255, .322), (.10, .310), (0, .309)], 60)
    else: w = krzywa([(.36, .643), (.392, .60), (.42, .50), (.448, .37), (.40, .285), (.2, .272), (0, .270)], 60)
    P = rzut(np.c_[np.full(60, F + .9), w[:, 1], w[:, 0]], (1, 0, 0)); dodaj(m, *rurka(P - norm(P) * .001, .0075, 8), CHR)
    # przeciwmgielne w oprawkach
    fo = rzut([(F + .69 + .135 * r2 * 1.35, .415, .69 - .135 * r2 * 1.35)], (r2, 0, r2))[0]; dk = A(.86, 0, .51)
    if not coupe:
        for r, gl, c in ((.047, .020, CHR), (.038, .026, FOG)): dodaj(m, *bryla(lambda p: np.maximum(np.linalg.norm(p - (fo - dk * (gl + .05)), axis=1) - np.hypot(.05 if c == FOG else .02, r), np.linalg.norm(np.cross(p - fo, dk), axis=1) - r), fo - .13, fo + .08, .006), c)
    # kratka wlotu: poprzeczki i oczka jak plaster miodu w dolnej części
    y0, y1 = (.31, .66) if not coupe else (.275, .64); xg = rzut([(F + 1.0, .5, 0.)], (1, 0, 0))[0, 0] - .036
    for i, y in enumerate(np.arange(y0 + .02, y1, .026)):
        zz = np.linspace(0, np.interp(y, [.31, .345, .45, .66], [.235, .275, .298, .318]) if not coupe else np.interp(y, [.275, .31, .37, .50, .64], [.33, .385, .425, .400, .345]), 23); dy = .0065 * np.where((np.arange(23) + i) % 2, 1, -1); X_ = rzut(np.c_[np.full(23, F + .9), np.full(23, y), zz], (1, 0, 0))[:, 0] - .036; dodaj(m, *rurka(np.c_[X_, y + dy, zz], .0032, 5), POL)
    if not coupe: zz = np.linspace(0, .306, 16); X_ = rzut(np.c_[np.full(16, F + .9), np.full(16, .485), zz], (1, 0, 0))[:, 0] - .022; dodaj(m, *rurka(np.c_[X_, np.full(16, .485), zz], .011, 8), POL)
    # spryskiwacze reflektorów
    sp = rzut([(F + .80, .625, .60)], (r2, 0, r2))[0]; sp = sp - A(.7, 0, .7) * .032; dodaj(m, *bryla(lambda p: elip(sp, (.040, .012, .040), 3.)(p), sp - .06, sp + .06, .005), LAK)
    # klamki
    for x, y in ([(1.44, .850), (.395, .895)] if not coupe else [(.86, .845)]):
        c = rzut([(x, y, .95)], (0, 0, 1))[0]; e = c + A(0, -.002, .016); dodaj(m, *bryla(lambda p: elip(e, (.105, .0145, .013), 3.2)(p), e - A(.11, .02, .02), e + A(.11, .02, .02), .004), LAK if not coupe else SAT)
        w = m.tnij(np.where(m.p[:, 2] > .6, (((m.p[:, 0] - x + .01) / .075) ** 2 + ((m.p[:, 1] - y + .003) / .031) ** 2 - 1) * .03, 9.)); m.c[w & (m.c == LAK) & (m.p[m.t].mean(1)[:, 2] < c[2] + .003)] = 23
        wgl(m, [23], .012, LAK); m.c[m.c == 23] = LAK
    # lusterka
    c = A(2.005, 1.040 - ob, .975) if not coupe else A(1.955, .995, .965); ob_ = lambda p: smax(elip(c + A(.0, 0, 0), (.095, .073, .125), 2.5)(p + np.c_[np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p))] - np.c_[-(p[:, 2] - c[2]) * .22, (p[:, 2] - c[2]) * .10, np.zeros(len(p))]), (c[0] - .030) - p[:, 0] - (p[:, 2] - c[2]) * .20, .012)
    pp, nn, tt = bryla(ob_, c - A(.12, .10, .15), c + A(.12, .10, .15), .008); dodaj(m, pp, nn, tt, POL); w = (m.c == POL); ce = m.p[m.t].mean(1); w &= (abs(ce - c) < A(.12, .1, .15)).all(1) & (m.n[m.t].mean(1)[:, 0] < -.93) & (abs(ce[:, 1] - c[1]) < .055) & (abs(ce[:, 2] - c[2]) < .102); m.c[w] = CHR
    st = rzut([(c[0] + .055, c[1] - .075, .9)], (0, 0, 1))[0]; dodaj(m, *rurka(np.linspace(st - A(0, 0, .02), c + A(.02, -.045, -.05), 6), A(.030, .028, .026, .025, .025, .026), 10, 1.5), POL)
    # relingi, antena, spojler
    if gt:
        xs = np.linspace(1.33, -.20, 46); z0 = .575 - .03 * ((xs - .5) / 1.1) ** 2; yd = rzut(np.c_[xs, np.full(46, 1.47), z0], (0, 1, 0))[:, 1]; u = np.linspace(0, 1, 46); wy = .040 * np.clip(np.minimum(u, 1 - u) / .10, 0, 1) ** .55; dodaj(m, *rurka(np.c_[xs, yd + wy - .004, z0], np.interp(u, [0, .06, .5, .94, 1], [.010, .0135, .0135, .0135, .010]), 10, 1.25), SAT)
    def spoj(p): # przedłużenie dachu nad szybą
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); a, b, h, kk, wz = (-.10, -.445, 1.4035, .135, .590) if gt else (.12, -.215, 1.372, .33, .50); yt = h + (x - a) * kk - .050 * (z / .60) ** 2.4; gr = .012 + .020 * np.clip((a - x) / .2, 0, 1); return smax(smax(np.abs(y - yt + gr / 2 + .003) - gr / 2, np.maximum(x - a, (b + .07 * (z / .58) ** 2) - x), .010), z - (wz - .10 * np.clip((a - x) / .4, 0, 1) ** 2), .012)
    if not coupe:
        lo, hi = (A(-.47, 1.24, 0), A(-.08, 1.43, .62)) if gt else (A(-.26, 1.18, 0), A(.14, 1.41, .55)); pp, nn, tt = bryla(spoj, lo, hi, .009); w = pp[tt][..., 2].min(1) >= 0; dodaj(m, pp, nn, tt[w], LAK)
        xt = -.438 if gt else -.208; yy = spoj; zz = np.linspace(0, .16, 9); dodaj(m, *rurka(np.c_[np.full(9, xt) + .07 * (zz / .58) ** 2, np.full(9, (1.4035 + (xt + .10) * .135 - .017) if gt else (1.372 + (xt - .12) * .33 - .016)), zz], .0075, 6), TYL)
    an = [(-.06, 1.405, 0), (-.27, 1.575, 0)] if gt else [(.30, 1.405, 0), (.06, 1.58, 0)] if not coupe else [(.30, 1.34, 0), (.24, 1.36, 0)]; dodaj(m, *rurka(np.linspace(A(*an[0]), A(*an[1]), 6), np.linspace(.009, .0025, 6) if not coupe else np.linspace(.02, .012, 6), 7), POL)
    # tył: listwa nad tablicą, znak, końcówki wydechu, wycieraczka
    if not coupe:
        y = .800 if gt else .775; zz = np.linspace(0, .375, 24); P = rzut(np.c_[np.full(24, -tl - .02), y - .010 * (zz / .37) ** 2, zz], (-1, 0, 0)); dodaj(m, *rurka(P - A(.006, 0, 0), np.interp(zz, [0, .34, .375], [.0145, .0145, .006]), 10, 1.), CHR)
    wx = (.545, .296) if not coupe else (.56, .30); xx = -tl + .02
    c = A(xx + .055, wx[1], wx[0]); e_ = lambda r, d: (lambda p: np.maximum(np.maximum((np.abs((p[:, 1] - c[1]) / .030) ** 2.4 + np.abs((p[:, 2] - c[2]) / .046) ** 2.4) ** (1 / 2.4) * .036 - .036, .0305 - (np.abs((p[:, 1] - c[1]) / .030) ** 2.4 + np.abs((p[:, 2] - c[2]) / .046) ** 2.4) ** (1 / 2.4) * .036), np.abs(p[:, 0] - c[0] - .05) - .075)); dodaj(m, *bryla(e_(0, 0), c - A(.04, .035, .05), c + A(.14, .035, .05), .0045), CHR)
    yy = 1.100 if gt else 1.115; 
    if not coupe:
        pass
        if gt:
            P = rzut([(-tl - .02 if gt else -tl, yy + .02, 0.)], (-1, .3, 0) if gt else (-.5, 1, 0)); dodaj(m, *bryla(elip(P[0], (.03, .028, .035)), P[0] - .04, P[0] + .04, .006), POL)
    # wycieraczki przednie
    for za, zb in (((.02, .60)), ):
        zz = np.linspace(za, zb, 16); P = rzut(np.c_[np.full(16, F - .2) - .17 * (zz / .62) ** 2, 1.075 - ob + .050 * (zz - za), zz], (.6, 1, 0)); dodaj(m, *rurka(P + norm(P) * .012, .006, 6), POL)
    # znak: romb
    def romb(sr, k, sk):
        k = A(*k); k = k / np.linalg.norm(k); g = np.cross(A(0, 0, 1), k); g /= np.linalg.norm(g); g *= np.sign(g[1]); P = np.array([sr + g * sk * a + A(0, 0, 1) * sk * b for a, b in ((1, 0), (.5, .36), (0, .72), (-.5, .36), (-1, 0))]); P = P * [1, 1, 1]; P = np.concatenate([np.linspace(P[i], P[i + 1], 4)[:-1] for i in range(4)] + [P[-1:]]); return P - A(0, 0, 1) * sk * 0 + k * .008
    def znak(sr, k, sk): # romb z fazowanych listew z otworem w środku
        k = k * [1, 1, 0]; k /= np.linalg.norm(k); g = np.cross(A(0, 0, 1), k); g *= np.sign(g[1])
        def fz(p):
            q = p - sr; a, b, h = q @ g, np.abs(q[:, 2]), q @ k; r_ = (np.abs(a) / sk + b / (sk * .74)) * sk * .595; return smax(np.maximum(r_ - sk * .595, sk * .27 - r_) , h - .012 + np.abs(r_ - sk * .43) * .55, .002)
        fz2 = lambda p: np.maximum(fz(p), -.01 - (p - sr) @ k); dodaj(m, *(lambda pp, nn, tt: (pp, nn, tt[pp[tt][..., 2].min(1) >= -1e-9]))(*bryla(fz2, A(sr[0] - .08, sr[1] - .095, 0), A(sr[0] + .08, sr[1] + .095, .070), .004)), CHR)
    a = rzut([(F + .98, .775 - ob * .5, 0.)], (1, .6, 0)); znak(a[0] + A(.012, .004, 0), norm(a)[0] + A(.75, 0, 0), .080)
    a = rzut([(-tl - .01, .965 if gt else .925 if not coupe else .80, 0.)], (-1, .1, 0)); znak(a[0], norm(a)[0], .070)
    # napis i klapka wlewu: po jednej stronie, bez odbicia
    m.asym = []
    if not coupe:
        zz = np.linspace(.03, -.40, 14); P = rzut(np.c_[np.full(14, -tl - .02 if gt else -tl), yy + .035 - zz * .03 - .03 * np.exp(-((zz - .03) / .06) ** 2), zz], (-1, .3, 0) if gt else (-.5, 1, 0)); N_ = norm(P); gt and m.asym.append((*rurka(P + N_ * .014, np.linspace(.013, .007, 14), 6), POL))
        LIT = dict(L=[[(0, 1), (0, 0), (.8, 0)]], A=[[(0, 0), (.5, 1), (1, 0)], [(.22, .36), (.78, .36)]], G=[[(.95, .82), (.65, 1), (.3, 1), (0, .7), (0, .3), (.3, 0), (.7, 0), (.95, .2), (.95, .48), (.55, .48)]], U=[[(0, 1), (0, .3), (.28, 0), (.67, 0), (.95, .3), (.95, 1)]], N=[[(0, 0), (0, 1), (.9, 0), (.9, 1)]]); y0 = .872 if gt else .835; h = .026; zz = -.150
        for zn in 'LAGUNA':
            for l in LIT[zn]:
                P = np.array([(zz + a * .031, y0 + b * h) for a, b in l]); P = np.concatenate([np.linspace(P[i], P[i + 1], 3)[:-1] for i in range(len(P) - 1)] + [P[-1:]]); P = rzut(np.c_[np.full(len(P), -tl - .01), P[:, 1], P[:, 0]], (-1, 0, 0)); m.asym.append((*rurka(P - A(.002, 0, 0), .0026, 6), CHR))
            zz += .0535
    kw = np.array([(-.165, .985), (-.035, .985), (-.02, .97), (-.02, .855), (-.035, .84), (-.165, .84), (-.18, .855), (-.18, .97), (-.165, .985)]) + ([-.03, 0] if gt else [.02, -.02] if not coupe else [.03, -.06]); kw = np.concatenate([np.linspace(kw[i], kw[i + 1], 4)[:-1] for i in range(8)] + [kw[-1:]]); P = rzut(np.c_[kw, np.full(len(kw), .95)], (0, 0, 1)); m.asym.append((*rurka(P - norm(P) * .0012, .0024, 5), CZA))
    # próg i dolne narożniki zderzaka w kolorze srebrnym
    w = m.tnij(np.where(m.p[:, 2] > .6, np.maximum(np.abs(m.p[:, 1] - .255) - .017, np.maximum(.375 - m.p[:, 0], m.p[:, 0] - (F - .375))), 9.)); m.c[w & (m.c == LAK)] = SAT
    if not coupe: w = m.tnij(np.where(m.p[:, 2] > .45, np.maximum(np.abs(m.p[:, 1] - .272 - .02 * np.clip((F + .85 - m.p[:, 0]) / .5, 0, 1)) - .010, np.maximum(F + .42 - m.p[:, 0], m.p[:, 0] - (F + .88))), 9.)); m.c[w & (m.c == LAK)] = SAT
    # nadkola od środka
    for ax in (0, F):
        u = np.linspace(-.42, np.pi + .42, 40); R = .3555; X_, Y_ = ax + R * np.cos(u), .325 + R * np.sin(u); Zz = np.empty(40)
        lo, hi = np.full(40, .5), np.full(40, .95)
        for _ in range(24): mi = (lo + hi) / 2; g = f(np.c_[X_, Y_, mi]) < 0; lo, hi = np.where(g, mi, lo), np.where(g, hi, mi)
        V = np.concatenate([np.c_[X_, Y_, lo], np.c_[X_, Y_, np.full(40, .52)]]); N_ = np.tile(np.c_[-np.cos(u), -np.sin(u), 0 * u], (2, 1)); i = np.arange(39); t = np.concatenate([np.c_[i, i + 1, i + 40], np.c_[i + 1, i + 41, i + 40]]); fn = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); z = (fn * N_[t[:, 0]]).sum(1) < 0; t[z] = t[z][:, ::-1]; dodaj(m, V, N_, t, NAD)
        V = np.r_[[(ax, .325, .52)], np.c_[X_, Y_, np.full(40, .52)]]; dodaj(m, V, np.tile(A(0, 0, 1), (41, 1)), np.c_[np.zeros(39, int), i + 1, i + 2], NAD)
    return m

def zapis(m, sc): # GLB: obie strony, koła z bryły z aplikacji (te same felgi co w kabinie i warsztacie)
    import gzip
    B = b''; bv, acc, mesh, nodes, mats, ML = [], [], [], [], [], {}
    def dod(a, typ, ct, cel):
        nonlocal B
        b = a.tobytes(); bv.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), target=cel)); d = dict(bufferView=len(bv) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=typ)
        if a.ndim > 1: d.update(min=[float(v) for v in a.min(0)], max=[float(v) for v in a.max(0)])
        B += b + b'\0' * (-len(b) % 4); acc.append(d); return len(acc) - 1
    def czesc(gr, mt, P, N, I):
        if mt not in ML: ML[mt] = len(mats); mats.append(dict(name=mt, pbrMetallicRoughness=dict(baseColorFactor=[.5, .5, .5, 1])))
        mesh.append(dict(primitives=[dict(attributes=dict(POSITION=dod(P.astype('<f4'), 'VEC3', 5126, 34962), NORMAL=dod(N.astype('<f4'), 'VEC3', 5126, 34962)), indices=dod(I.astype('<u4').ravel(), 'SCALAR', 5125, 34963), material=ML[mt])])); nodes.append(dict(name=gr, children=[len(nodes) + 1])); nodes.append(dict(name='m', mesh=len(mesh) - 1))
    F = m.F
    for c in np.unique(m.c):
        T = m.t[m.c == c]; ar = np.linalg.norm(np.cross(m.p[T[:, 1]] - m.p[T[:, 0]], m.p[T[:, 2]] - m.p[T[:, 0]]), axis=1); T = T[ar > 1e-10]; u, iv = np.unique(T, return_inverse=True); iv = iv.reshape(-1, 3); P, N = m.p[u], m.n[u]; mi = [1, 1, -1]; k = len(P); czesc('body', MAT[c], np.r_[P, P * mi], np.r_[N, N * mi], np.r_[iv, iv[:, ::-1] + k])
    for p, n, t, c in m.asym: czesc('body', MAT[c], p, n, t)
    z = gzip.open(os.path.dirname(os.path.abspath(__file__)) + '/../data/laguna_pc.bin.gz').read(); n = struct.unpack('<I', z[:4])[0]; H = json.loads(z[4:4 + n]); at = 4 + n
    for h in H:
        if h['group'] not in ('wheel', 'disc', 'caliper'): continue
        p = np.frombuffer(z, '<i2', h['n'] * 3, at + h['p']).reshape(-1, 3) / 1e4; q = np.frombuffer(z, '<i2', h['n'] * 3, at + h['q']).reshape(-1, 3) / 32767; i = np.frombuffer(z, '<u4' if h['w'] == 4 else '<u2', h['c'], at + h['i']).reshape(-1, 3)
        for x in (0, F):
            for sg in (1, -1): czesc(h['group'], h['mat'], p * [1, 1, sg] + [x, .331, sg * .785], q * [1, 1, sg], i if sg > 0 else i[:, ::-1])
    j = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[len(nodes)])], nodes=nodes + [dict(name='root', children=list(range(0, len(nodes), 2)))], meshes=mesh, materials=mats, accessors=acc, bufferViews=bv, buffers=[dict(byteLength=len(B))])).encode(); j += b' ' * (-len(j) % 4)
    os.makedirs(sc, exist_ok=True); open(sc + '/m.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
if __name__ == '__main__':
    for naz in sys.argv[2:]: m, f, q = buduj(naz); dodatki(m, f, q, naz); m.F = q['F']; m.p[m.p[:, 2] < .0004, 2] = 0; zapis(m, sys.argv[1] + '/' + naz); print(naz, len(m.t) * 2, 'trójkątów')
