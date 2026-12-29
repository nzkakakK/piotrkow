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
 'lagunac': dict(wb=2.694, tyl=.905, H=1.398, hw=.906, drzwi=2),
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
    v = W[naz]; F, tl, coupe, gt = v['wb'], v['tyl'], naz == 'lagunac', naz == 'grandtour'; ob = .017 if coupe else 0
    n0 = .008 if coupe else .012; plan = gladka([(F + 1.014 - n0, 0), (F + 1.006 - n0, .20), (F + .975 - n0, .40), (F + .905 - n0 * .9, .575), (F + .775 - n0 * .6, .715), (F + .56, .812), (F + .25, .868), (F - .25, .893), (F - 1.0, .902), (1.0, .905), (.35, .908), (-.10, .902), (-.42, .888 if coupe else .876), (-tl + .30, .836 if coupe else .822), (-tl + .15, .742), (-tl + .058, .600), (-tl + .014, .33), (-tl, 0)])
    gx, gz = np.arange(-1.5, F + 1.5, .012), np.arange(-.12, 1.2, .012); X, Z = np.meshgrid(gx, gz, indexing='ij'); d, i = cKDTree(plan).query(np.c_[X.ravel(), Z.ravel()]); zn = np.sign(pole(np.r_[plan, plan[::-1] * [1, -1]], np.c_[X.ravel(), Z.ravel()])); tn = np.gradient(plan, axis=0); tn /= np.linalg.norm(tn, axis=1, keepdims=True); kx = tn[:, 1] * np.where(plan[:, 0] > 1, 1, 1)
    from scipy.ndimage import gaussian_filter; nrm = np.c_[tn[:, 1], -tn[:, 0]]; dw = ((np.c_[X.ravel(), Z.ravel()] - plan[i]) * nrm[i]).sum(1); dw *= np.sign((dw * zn).sum()); d2 = np.where(d < .3, np.abs(dw), d); fD = Pole2(gx, gz, (d2 * zn).reshape(X.shape)); nxp = np.where(plan[:, 0] > 1, 1, -1) * np.abs(tn[:, 1]); fN = Pole2(gx, gz, gaussian_filter(nxp[i].reshape(X.shape), 2.2))
    bok = Kr([0, .20, .245, .32, .45, .56, .66, .76, .845, .90, .97, 1.05], [.15, .085, .055, .024, .006, .000, .003, .012, .025, .040, .068, .11], .022)
    if coupe: bok = Kr([0, .18, .225, .30, .40, .52, .62, .72, .80, .86, .90, .94, .97, 1.05], [.15, .090, .058, .022, .004, .000, .002, .013, .036, .064, .092, .127, .148, .185], .018)
    przod = Kr([0, .20, .255, .32, .42, .56, .600, .622, .646, .70, .78, .84, .92, 1.2], [.30, .13, .055, .020, .002, .000, .005, .013, .052, .066, .098, .150, .27, .8], .010) if not coupe else Kr([0, .20, .255, .32, .42, .56, .625, .652, .674, .72, .78, .84, .92, 1.2], [.30, .13, .055, .020, .002, .000, .005, .013, .052, .070, .098, .150, .27, .8], .010) # zderzak wystaje przed lampy i maskę
    if gt: tylW = Kr([0, .24, .295, .33, .38, .43, .497, .512, .53, .70, .85, 1.02, 1.10, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .008, .046, .054, .066, .082, .115, .15, .24, .45], .006); tylR = Kr([0, .24, .295, .33, .38, .43, .50, .62, .77, .90, 1.02, 1.10, 1.2, 1.4], [.25, .11, .035, .014, .003, 0, .003, .030, .064, .078, .10, .14, .22, .4], .02)
    elif coupe: tylW = tylR = Kr([0, .20, .30, .36, .42, .49, .56, .640, .660, .70, .80, .92, .98, 1.02, 1.055, 1.10, 1.2, 1.4], [.34, .17, .090, .050, .018, 0, .004, .013, .028, .042, .074, .128, .150, .158, .160, .19, .4, .8], .009)
    else: tylW = tylR = Kr([0, .24, .295, .34, .40, .50, .60, .636, .652, .67, .80, .93, 1.02, 1.08, 1.12, 1.2, 1.4], [.32, .10, .034, .012, .002, 0, .003, .010, .040, .048, .046, .060, .082, .110, .15, .3, .6], .007)
    pas = Kr([-1.4, -tl, -.60, -.23, .18, 1.2, F - .735, F - .5, F + .2], A(1.045, 1.045, 1.043, 1.030, 1.008, .955, .918, .905, .89) if not coupe else A(1.05, 1.05, 1.05, 1.036, 1.014, .957, .930, .915, .89), .06)
    def S(p, okna=True):
        q = np.abs(p[:, 2]); y = p[:, 1]; d, n = fD(p[:, 0], q), np.clip(fN(p[:, 0], q), -1, 1); a, b = np.clip(n, 0, 1) ** 1.7, np.clip(-n, 0, 1) ** 1.7; w = y - pas(p[:, 0]); g = .5 * (w + np.sqrt(w * w + .0006)); kz = np.clip((q - np.interp(y, [.5, .56, .77, 1.02], [.560, .588, .628, .650]) + .004) / .040, 0, 1); kz = kz * kz * (3 - 2 * kz); w2 = np.minimum(y, pas(p[:, 0])); bo = bok(w2) + g * ((.36 if coupe else .50) + (.20 * np.clip((.4 - p[:, 0]) / 1.0, 0, 1) if coupe else .12 * np.clip((.3 - p[:, 0]) / .8, 0, 1) if not gt else 0)) + g * g * (.38 if coupe else .30)
        return d + bo * (1 - a - b) + przod(y) * a + (tylW(np.clip(y, 0, 1.4)) * (1 - kz) + tylR(np.clip(y, 0, 1.4)) * kz) * b
    if coupe: ho = Kr([-1.3, F - 1.0, F - .29, F - .05, F + .10, F + .33, F + .58, F + .72, F + .83, F + .92, F + 1.02, F + 1.3], [1.05, 1.05, 1.050, 1.034, 1.015, .977, .912, .860, .802, .728, .655, .42], .05); zs = Kr([-1.3, F - .3, F, F + .3, F + .6, F + .85, F + 1.3], [.11, .12, .150, .165, .125, .075, .06], .05)
    else: ho = Kr([-1.3, F - 1.0, F - .29, F - .05, F + .12, F + .40, F + .68, F + .82, F + .92, F + 1.02, F + 1.3], [1.04, 1.04, 1.038, .992, .953, .894, .808, .747, .682, .60, .40], .05); zs = Kr([-1.3, F - .3, F, F + .3, F + .6, F + .85, F + 1.3], [.10, .098, .106, .104, .074, .05, .045], .05)
    dk = None if gt else Kr([-1.5, -.90, -.765, -.71, -.46, -.335, 0], [.96, 1.02, 1.053, 1.060, 1.080, 1.098, 1.12], .015) if coupe else Kr([-1.5, -.92, -.79, -.70, -.60, -.4, 0], [1.04, 1.087, 1.099, 1.104, 1.108, 1.113, 1.12], .02)
    def Hd(p):
        x, z = p[:, 0], np.abs(p[:, 2]); zz = np.sqrt(z * z + 1e-4); h = ho(x) - zs(x) * (z / .78) ** 2.6; kr = .20 + .34 * np.clip((F + .85 - x) / 1.15, 0, 1); e = (zz - kr) / .05; h = h + .009 * (1 - 1 / (1 + np.exp(-e * 2))) * np.clip((F + .85 - x) / .2, 0, 1) - .009 * np.exp(-((z - kr - .07) / .06) ** 2) * np.clip((F + .85 - x) / .2, 0, 1); w = np.clip((x - (F - .66)) / .34, 0, 1); w = w * w * (3 - 2 * w); tyl = pas(x) + .03
        if dk is not None: ku = np.clip((-.18 - x) / .15, 0, 1); lip = (.001 if coupe else .012) * np.exp(-((x + (.735 if coupe else .775)) / (.028 if coupe else .035)) ** 2) * np.clip(((.50 if coupe else .60) - z) / .15, 0, 1); tyl = tyl * (1 - ku) + (dk(x) + lip - (.085 * (z / .64) ** 2.6 if coupe else .050 * (z / .66) ** 3)) * ku
        return h * w + tyl * (1 - w)
    if gt: dach = Kr([-1.5, -.86, -.50, -.10, .4, .9, 1.35, 1.75, 2.4], [1.18, 1.285, 1.350, 1.402, 1.435, 1.445, 1.425, 1.34, 1.1], .08); tz = [(-.20, 1.44), (-.335, 1.355), (-.60, 1.236), (-.865, 1.105), (-.93, 1.05), (-1.0, .95)]
    elif coupe: dach = Kr([-1.5, -.60, -.45, -.335, -.21, .039, .287, .536, .785, 1.23, 1.53, 1.78, 2.4], [.62, 1.005, 1.066, 1.104, 1.140, 1.217, 1.292, 1.350, 1.386, 1.398, 1.390, 1.36, 1.2], .06); tz = None
    else: dach = Kr([-1.5, -.80, -.584, -.472, -.29, -.107, .11, .342, .65, .931, 1.211, 1.49, 1.77, 2.4], [.68, 1.008, 1.104, 1.156, 1.234, 1.303, 1.361, 1.405, 1.438, 1.447, 1.443, 1.419, 1.353, 1.1], .05); tz = None
    pz = A((F - .10, .955), (F - .300, 1.050), (F - .60, 1.194), (F - .95, 1.318), (F - 1.38, 1.435), (F - 1.8, 1.52)) 
    if coupe: pz = A((F - .10, .955), (F - .235, 1.036), (2.240, 1.146), (1.995, 1.268), (1.75, 1.354), (1.3, 1.47))
    fp = Kr(pz[:, 1], pz[:, 0], .04); tz = tz and A(*tz); ft = tz is not None and Kr(tz[::-1, 1], tz[::-1, 0], .02)
    def G(p):
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); R = (y - (dach(x) - (.040 if not coupe else .030) * (z / .60) ** 2.4)) * .97; pr = (x - (fp(y) - .17 * (z / .62) ** 2 - .05 * (z / .72) ** 6)) * .45; ty = np.full(len(x), -9.) if not gt else ((ft(y) + .085 * (z / .62) ** 2 + .03 * (z / .7) ** 6) - x) * .42
        return smax(smax(S(p), R, .034 if coupe else .05), smax(pr, ty, .02), .04)
    def kl(p, r=.0): # nadkole: przetłoczony rant
        x, y = p[:, 0], p[:, 1]; o = np.zeros(len(p))
        for ax in (0, F): d = np.hypot(x - ax, y - .325); o += .009 * np.exp(-((d - (.392 if coupe else .374)) / .022) ** 2) * (y > .2)
        return o * np.clip((np.abs(p[:, 2]) - .6) / .1, 0, 1)
    def f(p):
        s = S(p); b = smax(s, (p[:, 1] - Hd(p)) * .95, .045 if gt else np.interp(p[:, 0], [-.65, -.35], [.010, .045])); r = smin(b, G(p), .0008 + .0212 * np.clip((p[:, 0] - (F - 1.15)) / .4, 0, 1)) - kl(p)
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); li = np.clip((x - .50) / .03, 0, 1) * np.clip((F - .44 - x) / .03, 0, 1); yl = .6185 - .060 * x; dy = y - (.445 - .012 * (x - 1.3)); r = r + (.021 * np.clip((x - .38) / .35, 0, 1) * np.clip((F - .40 - x) / .06, 0, 1) * np.where(dy > 0, np.exp(-(dy / .12) ** 2), np.clip(1 + dy / .055, 0, 1) ** 1.4) * (z > .6) if coupe else 0) - 0 * li * np.clip(1 - (np.abs(y - yl) / .025) ** 6, 0, 1) * (z > .6) # listwa ochronna drzwi
        if 1: # wnęka tablicy na klapie z miękkimi brzegami
            w_ = x < -.6; e_ = np.full(len(x), 1.); qz = np.maximum(z - np.interp(y, *(([.58, .76], [.305, .335]) if gt else ([.45, .61], [.345, .375]) if coupe else ([.42, .58], [.315, .345]))), np.abs(y - (.669 if gt else .530 if coupe else .500)) - (.079 if gt else .078 if coupe else .074)); e_[w_] = qz[w_]; k_ = np.clip(-e_ / (.030 if coupe else .022), 0, 1); r = r + (.022 if coupe else .017) * k_ * k_ * (3 - 2 * k_)
        pr = .235; r = r - .012 * np.clip((x - .38) / .04, 0, 1) * np.clip((F - .40 - x) / .04, 0, 1) * np.exp(-((y - .262) / .035) ** 4) * (z > .6) # próg
        return smax(r, np.interp(x, [-.45, -.30, F + .3, F + .5], [.268, .192 if coupe else .215, .192 if coupe else .215, .225]) - y, .025)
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
MAT = ['paint', 'glass', 'gloss', 'black', 'chrome', 'lens', 'lampred', 'satin', 'under', 'fogl', 'liner', 'clear', 'odblask', 'kratka']
LAK, SZY, POL, CZA, CHR, REF, TYL, SAT, SPO, FOG, NAD, KLR = range(12)
def pasek(p, w): return lambda q: linia(p, q) - w
def wgl(m, cz, gl, sciana=None, os_=None): # część cofnięta w głąb nadwozia ze ściankami na obwodzie
    w = np.isin(m.c, cz); T = m.t[w]; u, iv = np.unique(T, return_inverse=True); iv = iv.reshape(-1, 3); b = len(m.p); k = m.n[u] if os_ is None else np.tile(np.array(os_, float), (len(u), 1)); m.p = np.concatenate([m.p, m.p[u] - k * gl]); m.n = np.concatenate([m.n, m.n[u]]); m.t[w] = iv + b
    e = np.concatenate([iv[:, [0, 1]], iv[:, [1, 2]], iv[:, [2, 0]]]); kk = e[:, 0] * 10 ** 7 + e[:, 1]; od = e[:, 1] * 10 ** 7 + e[:, 0]; br = e[~np.isin(kk, od)]; P0, P1 = m.p[u[br[:, 0]]], m.p[u[br[:, 1]]]; ok = np.minimum(P0[:, 2], P1[:, 2]) > .002; br = br[ok]
    if len(br): a0, a1, d0, d1 = u[br[:, 0]], u[br[:, 1]], br[:, 0] + b, br[:, 1] + b; V = np.stack([m.p[a0], m.p[a1], m.p[d1], m.p[d0]], 1); nn = np.cross(V[:, 1] - V[:, 0], V[:, 3] - V[:, 0]); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); sr_ = m.p[u].mean(0) * [1, 1, 1 if m.p[u][:, 2].min() > .05 else 0]; zl_ = (nn * (sr_ - V.mean(1))).sum(1) > 0; V[zl_] = V[zl_][:, ::-1]; nn[zl_] *= -1; c0 = len(m.p); m.p = np.concatenate([m.p, V.reshape(-1, 3)]); m.n = np.concatenate([m.n, np.repeat(-nn, 4, 0)]); i = np.arange(len(V)) * 4 + c0; m.t = np.concatenate([m.t, np.c_[i, i + 2, i + 1], np.c_[i, i + 3, i + 2]]); m.c = np.r_[m.c, np.full(2 * len(V), sciana if sciana is not None else cz[0] if isinstance(cz, (list, tuple)) else cz)]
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
        w = m.tnij(np.where(m.p[:, 2] > .50, np.hypot(m.p[:, 0] - ax, m.p[:, 1] - .325) - (.376 if coupe else .358), 1.)); m.t, m.c = m.t[~w], m.c[~w]
    m.c[(m.n[m.t].mean(1)[:, 1] < -.75) & (m.p[m.t].mean(1)[:, 1] < .20)] = SPO
    lak = [LAK]
    # --- szyby boczne
    if gt: DLO = [(2.160, .902), (2.150, .965), (2.095, 1.045), (1.985, 1.135), (1.80, 1.236), (1.59, 1.318), (1.38, 1.362), (1.06, 1.376), (.60, 1.372), (.15, 1.340), (-.09, 1.302), (-.195, 1.250), (-.250, 1.155), (-.262, 1.085), (-.222, 1.046), (-.10, 1.030), (.2, 1.008), (.7, .984), (1.2, .956), (1.7, .926)]; dz = [((1.265, .9), (1.150, 1.4)), ((1.090, .9), (1.045, 1.4)), ((.495, .9), (.445, 1.4)), ((.455, .9), (.405, 1.4)), ((.245, .9), (.335, 1.4)), ((.150, .9), (.235, 1.4))]
    elif coupe: DLO = [(2.185, .910), (2.150, .960), (2.04, 1.036), (1.854, 1.128), (1.665, 1.206), (1.476, 1.257), (1.29, 1.284), (1.05, 1.293), (.816, 1.272), (.58, 1.226), (.344, 1.152), (.108, 1.066), (.024, 1.028), (.06, 1.018), (.45, .996), (.934, .966), (1.35, .952), (1.76, .938)]; dz = [((1.022, .9), (.988, 1.4)), ((.862, .9), (.835, 1.4))]
    else: DLO = [(2.160, .902), (2.150, .965), (2.095, 1.045), (1.985, 1.135), (1.80, 1.236), (1.59, 1.318), (1.38, 1.362), (1.06, 1.376), (.69, 1.354), (.43, 1.312), (.27, 1.262), (.172, 1.195), (.130, 1.12), (.135, 1.055), (.160, 1.012), (.45, .996), (.7, .984), (1.2, .956), (1.7, .926)]; dz = [((1.265, .9), (1.150, 1.4)), ((1.090, .9), (1.045, 1.4)), ((.485, .9), (.455, 1.4)), ((.445, .9), (.415, 1.4))]
    DLO = rog(DLO, 2); gd = lambda p: dal(BOK(p), pole(DLO, XY(p)))
    lin = lambda a, b: (lambda p: ((p[:, 0] - a[0]) * (b[1] - a[1]) - (p[:, 1] - a[1]) * (b[0] - a[0])) / np.hypot(b[0] - a[0], b[1] - a[1]))
    slup = lambda p: np.max([-np.abs((lin(*a)(p) + lin(*b)(p)) / 2) + np.abs(lin(*a)(p) - lin(*b)(p)) / 2 for a, b in zip(dz[::2], dz[1::2])], 0)
    m.maluj(lambda p: gd(p) - .012, CHR, lak); m.maluj(gd, POL, [CHR]); ram = (lambda p: np.where(p[:, 0] < .94, np.maximum(gd(p) + .034, .185 - p[:, 0]), np.maximum(gd(p) + .015, lin((1.93, .9), (1.80, 1.4))(p) * np.sign(lin((1.93, .9), (1.80, 1.4))(A((2.2, 1.0, 0)))[0])))) if coupe else (lambda p: gd(p) + .013) # coupé: mała szybka za drzwiami w szerokiej czarnej ramce, przed lusterkiem czarny trójkąt
    m.maluj(lambda p: np.maximum(ram(p), slup(p)), SZY, [POL])
    # chrom tylko pod szybą i z tyłu; nad drzwiami czarna uszczelka
    pass # chrom biegnie dookoła okien
    # --- szyba przednia i maska
    PS = [(-.05, 1.080 - ob), (.35, 1.072 - ob), (.60, 1.045 - ob), (.700, 1.022 - ob), (.685, 1.09 - ob), (.62, 1.21 - ob), (.565, 1.31 - ob), (.525, 1.372 - ob), (.44, 1.392 - ob), (-.05, 1.405 - ob)]; PS = np.array(PS); czo = lambda p: (p[:, 0] > F - (.985 if coupe else 1.24) - .05 * (1 - (p[:, 2] / .55) ** 2)) & (p[:, 0] < F - .1)
    m.maluj(lambda p: dal(czo(p), pole(PS, ZY(p))), POL, lak); m.maluj(lambda p: dal(czo(p), pole(PS, ZY(p)) + .022), SZY, [POL])
    xb = lambda p: F - .262 - .17 * (p[:, 2] / .62) ** 2 - .05 * (p[:, 2] / .72) ** 6; m.maluj(lambda p: dal((p[:, 1] > .98 - ob) & (p[:, 1] < 1.12) & czo(p), np.maximum(np.abs(p[:, 0] - xb(p)) - .032, p[:, 2] - .70)), CZA, [LAK, POL, SZY]) # podszybie
    # --- reflektory
    if not coupe: RE = rog(krzywa([(-.425, .688), (-.415, .726), (-.30, .768), (-.14, .800), (.02, .818), (.15, .821), (.272, .808)], 14).tolist() + krzywa([(.272, .808), (.20, .782), (.11, .745), (.0, .708), (-.10, .686), (-.24, .675), (-.425, .676)], 14)[1:].tolist(), 1)
    else: RE = rog(krzywa([(-.345, .672), (-.25, .720), (-.12, .772), (.02, .808), (.16, .823), (.28, .817), (.352, .800)], 14).tolist() + krzywa([(.352, .800), (.26, .768), (.14, .720), (.02, .686), (-.12, .664), (-.345, .655)], 14)[1:].tolist(), 1)
    gr = lambda p: dal(PRZ(p), pole(RE, WY(p))); m.maluj(lambda p: gr(p) - .0035, CZA, lak); m.maluj(gr, REF, [CZA])
    # --- wlot: rama, pole, tablica
    WL = rog([(-.5, .672), (.325, .672), (.352, .655), (.340, .56), (.322, .44), (.300, .345), (.262, .312), (.10, .300), (-.5, .298)] if not coupe else [(-.5, .545), (.35, .549), (.60, .555), (.690, .542), (.685, .478), (.630, .394), (.52, .352), (.28, .336), (-.5, .330)], 2); nos = lambda p: p[:, 0] > F + (.55 if not coupe else .45)
    gw = lambda p: dal(nos(p), pole(WL, ZY(p)))
    None if coupe else m.maluj(lambda p: dal(nos(p), np.maximum(gw(p) - .024, p[:, 1] - .664)), SAT, lak); m.maluj(gw, CZA, [SAT, LAK]); m.maluj(lambda p: dal(nos(p), np.maximum(np.abs(p[:, 1] - (.688 - ob * .4 if coupe else .676)) - (.017 if coupe else .028), p[:, 2] - (.445 if coupe else .385))), POL, lak) # szczelina pod maską
    # --- boczne wloty z listwą i przeciwmgielnymi
    BW = rog([(-.405, .540), (-.25, .540), (-.10, .534), (.01, .528), (.070, .510), (.055, .462), (.02, .408), (-.04, .366), (-.15, .345), (-.31, .336), (-.375, .345)] if not coupe else [(-.30, .50), (-.1, .515), (.10, .545), (.17, .555), (.12, .45), (.05, .37), (-.10, .33), (-.24, .33)], 2); gb = lambda p: dal(PRZ(p), pole(BW, WY(p)))
    coupe and m.maluj(lambda p: dal(PRZ(p) & (p[:, 0] > F + .42), p[:, 1] - np.interp(p[:, 2], [0, .55, .72, .82], [.288, .284, .26, .20])), CZA, lak); coupe or m.maluj(gb, CZA, lak); LI = krzywa([(-.40, .474), (-.2, .482), (-.02, .500), (.10, .525), (.19, .553)], 40); sz_ = lambda p: np.interp(WY(p)[:, 0], [-.4, -.02, .02, .2], [.010, .013, .020, .024])
    # --- pokrywa bagażnika, szyba tylna, lampy
    tyw = lambda p: p[:, 0] < (.0 if gt else .60)
    if gt: SZ = [(-.05, 1.078), (.35, 1.083), (.60, 1.098), (.690, 1.112), (.676, 1.16), (.640, 1.25), (.600, 1.335), (.575, 1.40), (-.05, 1.42)]; LA = [(.530, .768), (.548, .90), (.572, 1.022), (.72, 1.022), (.87, 1.002), (.950, .962), (1.008, .917), (.960, .876), (.87, .825), (.75, .795), (.64, .775)]; KL = [(-.05, 1.43), (.59, 1.40), (.655, 1.25), (.703, 1.112), (.690, 1.065), (.652, 1.022), (.628, .77), (.590, .57), (.555, .522), (.43, .508), (-.05, .504)]; TA = [(-.05, .752), (.31, .752), (.350, .735), (.325, .605), (.30, .590), (-.05, .588)]; CH = .80
    elif coupe: SZ = [(-.05, 1.088), (.30, 1.092), (.44, 1.104), (.515, 1.130), (.552, 1.175), (.556, 1.23), (.545, 1.30), (.525, 1.338), (.48, 1.352), (-.05, 1.366)]; LA = [(.300, .790), (.318, .888), (.53, .890), (.73, .884), (.87, .867), (.948, .848), (.882, .783), (.73, .783), (.53, .787)]; KL = [(-.05, 1.080), (.47, 1.078), (.57, 1.050), (.612, 1.00), (.608, .90), (.592, .775), (.545, .700), (.43, .676), (-.05, .668)]; CH = None
    else: SZ = [(-.05, 1.114), (.40, 1.118), (.60, 1.130), (.625, 1.152), (.590, 1.22), (.535, 1.30), (.492, 1.340), (.42, 1.356), (-.05, 1.366)]; LA = [(.298, .942), (.318, 1.058), (.55, 1.066), (.685, 1.058), (.832, .934), (.68, .924), (.50, .924)]; KL = [(-.05, 1.402), (.44, 1.390), (.545, 1.345), (.615, 1.24), (.662, 1.15), (.660, 1.08), (.646, 1.0), (.636, .90), (.620, .76), (.597, .692), (.54, .664), (-.05, .656)]; CH = None
    TA = [(0, 0), (1, 0), (1, 1)]
    XS = -.30 if gt else .50 if coupe else .36
    SZ, LA, KL, TA = np.array(SZ), np.array(LA), np.array(KL), np.array(TA)
    m.maluj(lambda p: dal(tyw(p) & (p[:, 1] > .9) & (p[:, 0] < XS), pole(SZ, ZY(p))), POL, lak); m.maluj(lambda p: dal(tyw(p) & (p[:, 1] > .9) & (p[:, 0] < XS), pole(SZ, ZY(p)) + .03), SZY, [POL])
    m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < -.30), pole(LA, UY(p)) - .003), CZA, lak); m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < -.30), pole(LA, UY(p))), TYL, [CZA])
    # --- szczeliny
    s_ = .0026
    def ln(uk, war, pk):
        pk = np.asarray(pk, float); u = uk(m.p); a, b = pk[:-1], pk[1:]; ab = b - a; d = np.empty(len(u))
        for i in range(0, len(u), 20000): x = u[i:i + 20000]; t_ = np.clip(((x[:, None] - a) * ab).sum(2) / np.maximum((ab ** 2).sum(1), 1e-12), 0, 1); r_ = x[:, None] - a - ab * t_[..., None]; l_ = np.linalg.norm(r_, axis=2); j_ = l_.argmin(1); e_ = np.arange(len(x)); d[i:i + 20000] = l_[e_, j_] * np.where(ab[j_, 0] * r_[e_, j_, 1] - ab[j_, 1] * r_[e_, j_, 0] > 0, 1, -1)
        m.tnij(np.where(war(m.p) & (abs(d) < .06), d, 9.)); m.maluj(lambda p: dal(war(p), linia(pk, uk(p)) - s_), CZA, [LAK, POL, CHR, SAT, TYL])
    kl_ = KL[(KL[:, 0] >= 0) & (KL[:, 1] < 1.45)]; kl_ = krzywa(np.r_[[(0, KL[0, 1])], kl_, [(0, KL[-1, 1])]], 120); tdl = lambda p: tyw(p) & (p[:, 2] < .78) & (m_ty(p)) & ((p[:, 1] < .99) | (not coupe)); m_ty = lambda p: p[:, 0] < (-.40 if gt else .30 if not coupe else -.30) 
    ln(ZY, tdl, kl_)
    bs = lambda p: BOK(p) & (p[:, 1] < 1.42)
    if not coupe:
        ln(XY, bs, krzywa([(2.285, .955), (2.315, .80), (2.322, .60), (2.322, .40), (2.318, .288)], 60)); ln(XY, bs, krzywa([(1.112, 1.38), (1.158, 1.1), (1.200, .96), (1.245, .78), (1.252, .55), (1.252, .288)], 60)); ln(XY, bs, [(2.318, .288), (.72, .288)]); ln(XY, bs, krzywa([(2.285, .955), (2.23, .935), (2.16, .900)], 9))
        ln(XY, bs, np.r_[krzywa([(.285, 1.33), (.215, 1.10), (.172, 1.0), (.190, .90), (.243, .797)], 30) if gt else krzywa([(.153, 1.012), (.160, .95), (.190, .88), (.243, .797)], 30), krzywa([(.243, .797), (.300, .68), (.340, .585), (.430, .44), (.575, .335), (.72, .288)], 50)])
    else:
        ln(XY, bs, krzywa([(2.195, .912), (2.240, .85), (2.258, .66), (2.252, .45), (2.236, .265)], 60)); ln(XY, bs, krzywa([(.905, 1.28), (.930, 1.05), (.930, .966), (.880, .860), (.868, .74), (.895, .52), (.955, .265)], 80)); ln(XY, bs, [(2.236, .265), (.955, .265)]); ln(XZ, lambda p: (p[:, 1] > .985) & (p[:, 0] < .02) & (p[:, 0] > -.80), krzywa([(.015, .715), (-.16, .650), (-.34, .575), (-.425, .530), (-.52, .560), (-.64, .595), (-.76, .612)], 40))
    mk = krzywa([(.56, F + .60), (.665, F + .40), (.735, F + .15), (.757, F - .10), (.745, F - .27)], 80); ln(lambda p: np.c_[p[:, 2], p[:, 0]], lambda p: (p[:, 1] > .72 - ob) & (p[:, 0] > F - .3), mk)
    ln(XY, lambda p: BOK(p) & (p[:, 0] > F), krzywa([(F + .400, .800), (F + .345, .745), (F + .285, .700), (F + .250, .660)] if not coupe else [(F + .46, .752), (F + .33, .715), (F + .20, .675)], 20)) # błotnik – zderzak
    ln(XY, lambda p: BOK(p) & TYLN(p), krzywa([(-.70, .803), (-.62, .745), (-.50, .690), (-.32, .655)] if gt else [(-.495, .782), (-.40, .735), (-.27, .665)] if coupe else [(-.541, .925), (-.43, .86), (-.329, .797), (-.224, .726)], 20))
    # --- klapa: wnęka tablicy, listwa
    
    if not gt: # czarny dół zderzaka i czerwone odblaski
        m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < -.36), p[:, 1] - (np.interp(p[:, 2], [0, .44, .64, .80], [.386, .386, .350, .27]) if coupe else np.interp(p[:, 0], [-.92, -.70, -.38], [.338, .332, .300]))), CZA, lak); ro = A((.42, .368), (.44, .384), (.60, .372), (.60, .356)) if coupe else A((.545, .342), (.560, .378), (.715, .378), (.735, .342)); m.maluj(lambda p: dal(TYLN(p) & (p[:, 0] < -.36), pole(ro, (ZY if coupe else UY)(p))), 12, [LAK, CZA])
    # --- wgłębienia
    wgl(m, [CZA_ for CZA_ in ()] or [99], .0) if False else None
    c0 = m.p[m.t].mean(1); wl_ = (m.c == CZA) & (c0[:, 0] > F + .5) & (gw(c0) < 0); bo_ = (m.c == CZA) & (c0[:, 0] > F + .2) & (gb(c0) < 0) & (not coupe); m.c[wl_] = 21; m.c[bo_] = 22; wgl(m, [21], .045, CZA, (1, 0, 0)); wgl(m, [22], .040, CZA, (.8, 0, .6)); m.c[np.isin(m.c, (21, 22))] = CZA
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
        w = krzywa([(-.385, .462), (-.2, .467), (-.08, .476), (.0, .487), (.066, .500)], 40); P = rzut(np.c_[F + .69 - w[:, 0] * r2, w[:, 1], .69 + w[:, 0] * r2], (r2, 0, r2)); P = P - norm(P) * .006
        dodaj(m, *rurka(P, np.interp(np.linspace(0, 1, 40), [0, .5, .72, .95, 1], [.0085, .011, .026, .024, .005]), 10, .55), SAT)
    # błyszcząca krawędź wlotu
    if not coupe: w = krzywa([(.333, .655), (.330, .56), (.312, .44), (.291, .352), (.255, .322), (.10, .310), (0, .309)], 60)
    else: # szeroka kratka coupé: cienka chromowana siatka
        gor, dol = (lambda z: np.interp(z, [0, .35, .61, .69], [.545, .549, .555, .545])), (lambda z: np.interp(z, [0, .28, .52, .625, .68, .695], [.330, .335, .351, .394, .478, .540]))
        for u in np.linspace(.10, .93, 5): zz = np.linspace(0, .672 - .055 * (1 - u) ** 1.5 * 1.6, 40); P = rzut(np.c_[np.full(40, F + .86), dol(zz * .97) * (1 - u) + gor(zz) * u, zz], (1, 0, .25)); dodaj(m, *rurka(P - norm(P) * .016, .0032, 6), CHR)
        for z_ in np.arange(.045, .67, .09): yy = np.linspace(dol(z_) + .004, gor(z_) - .004, 7); P = rzut(np.c_[np.full(7, F + .86), yy, np.full(7, z_)], (1, 0, .25)); dodaj(m, *rurka(P - norm(P) * .019, .0028, 6), CHR)
    if not coupe: P = rzut(np.c_[np.full(60, F + .9), w[:, 1], w[:, 0]], (1, 0, 0)); dodaj(m, *rurka(P - norm(P) * .001, .0075, 8), CHR)
    # przeciwmgielne w oprawkach
    fo = rzut([(F + .69 + .135 * r2 * 1.35, .415, .69 - .135 * r2 * 1.35)], (r2, 0, r2))[0]; dk = A(.86, 0, .51)
    if not coupe:
        for r, gl, c in ((.047, .020, CHR), (.038, .026, FOG)): dodaj(m, *bryla(lambda p: np.maximum(np.linalg.norm(p - (fo - dk * (gl + .05)), axis=1) - np.hypot(.05 if c == FOG else .02, r), np.linalg.norm(np.cross(p - fo, dk), axis=1) - r), fo - .13, fo + .08, .006), c)
    # kratka wlotu: poprzeczki i oczka jak plaster miodu w dolnej części
    y0, y1 = (.31, .66) if not coupe else (.275, .64); xg = rzut([(F + 1.0, .5, 0.)], (1, 0, 0))[0, 0] - .036
    for i, y in enumerate(np.arange(y0 + .02, y1, .026) if not coupe else []):
        zz = np.linspace(0, np.interp(y, [.31, .345, .45, .66], [.235, .275, .298, .318]) if not coupe else np.interp(y, [.275, .31, .37, .50, .64], [.33, .385, .425, .400, .345]), 23); dy = .0065 * np.where((np.arange(23) + i) % 2, 1, -1); X_ = rzut(np.c_[np.full(23, F + .9), np.full(23, y), zz], (1, 0, 0))[:, 0] - .036; dodaj(m, *rurka(np.c_[X_, y + dy, zz], .0036, 5), 13)
    if not coupe: zz = np.linspace(0, .306, 16); X_ = rzut(np.c_[np.full(16, F + .9), np.full(16, .485), zz], (1, 0, 0))[:, 0] - .022; dodaj(m, *rurka(np.c_[X_, np.full(16, .485), zz], .011, 8), POL)
    # spryskiwacze reflektorów
    sp = rzut([(F + .80, .625, .60) if not coupe else (F + .70, .628, .70)], (r2, 0, r2))[0]; sp = sp - A(.7, 0, .7) * .032; dodaj(m, *bryla(lambda p: elip(sp, (.040, .012, .040), 3.)(p), sp - .06, sp + .06, .005), LAK)
    # listwy ochronne drzwi: osobne paski ułożone na blasze
    if not coupe:
        for xa, xb in ((.515, 1.232), (1.272, 2.215)):
            U_ = np.linspace(0, 1, 60); V_ = np.linspace(-1, 1, 13); uu, vv = np.meshgrid(U_, V_, indexing='ij'); X_ = xa + (xb - xa) * uu; zw = np.clip(np.minimum(uu * (xb - xa), (1 - uu) * (xb - xa)) / .022, 0, 1) ** .5; Y_ = .6185 - .060 * X_ + .0225 * vv * (.55 + .45 * zw); P = rzut(np.c_[X_.ravel(), Y_.ravel(), np.full(X_.size, .96)], (0, 0, 1)); N_ = norm(P); wy = (.0125 * np.clip((1 - np.abs(vv)) / .17, 0, 1) ** .7 * zw - .011 * (np.abs(vv) > .99) - .005 * (zw < .05)).ravel(); P = P + N_ * wy[:, None]
            i, j = np.meshgrid(np.arange(59), np.arange(12), indexing='ij'); a = (i * 13 + j).ravel(); t = np.concatenate([np.c_[a, a + 13, a + 1], np.c_[a + 13, a + 14, a + 1]]); fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); z = fn[:, 2] < 0; t[z] = t[z][:, ::-1]; fn[z] *= -1; vn = np.zeros_like(P)
            for q_ in range(3): np.add.at(vn, t[:, q_], fn)
            dodaj(m, P, vn / np.linalg.norm(vn, axis=1, keepdims=True), t, LAK)
    # klamki
    for x, y in ([(1.39, .812), (.40, .905)] if not coupe else [(1.045, .752)]):
        c = rzut([(x, y, .95)], (0, 0, 1))[0]; e = c + A(0, -.002, .016); dodaj(m, *bryla(lambda p: elip(e, (.105, .0145, .013), 3.2)(p), e - A(.11, .02, .02), e + A(.11, .02, .02), .004), LAK if not coupe else SAT)
        w = m.tnij(np.where(m.p[:, 2] > .6, (((m.p[:, 0] - x + .01) / .075) ** 2 + ((m.p[:, 1] - y + .003) / .031) ** 2 - 1) * .03, 9.)); m.c[w & (m.c == LAK) & (m.p[m.t].mean(1)[:, 2] < c[2] + .003)] = 23
        wgl(m, [23], .012, LAK); m.c[m.c == 23] = LAK
    # lusterka
    c = A(2.030, 1.010, .975) if not coupe else A(1.985, .985, .965); ob_ = lambda p: smax(elip(c + A(.0, 0, 0), (.095, .073, .125), 2.5)(p + np.c_[np.zeros(len(p)), np.zeros(len(p)), np.zeros(len(p))] - np.c_[-(p[:, 2] - c[2]) * .22, (p[:, 2] - c[2]) * .10, np.zeros(len(p))]), (c[0] - .030) - p[:, 0] - (p[:, 2] - c[2]) * .20, .012)
    pp, nn, tt = bryla(ob_, c - A(.12, .10, .15), c + A(.12, .10, .15), .008); dodaj(m, pp, nn, tt, POL); w = (m.c == POL); ce = m.p[m.t].mean(1); w &= (abs(ce - c) < A(.12, .1, .15)).all(1) & (m.n[m.t].mean(1)[:, 0] < -.93) & (abs(ce[:, 1] - c[1]) < .055) & (abs(ce[:, 2] - c[2]) < .102); m.c[w] = CHR
    st = rzut([(c[0] + .055, c[1] - .075, .9)], (0, 0, 1))[0]; dodaj(m, *rurka(np.linspace(st - A(0, 0, .02), c + A(.02, -.045, -.05), 6), A(.030, .028, .026, .025, .025, .026), 10, 1.5), POL)
    # relingi, antena, spojler
    if gt:
        xs = np.linspace(1.45, -.20, 46); z0 = .570 - .035 * ((xs - .5) / 1.1) ** 2; yd = rzut(np.c_[xs, np.full(46, 1.47), z0], (0, 1, 0))[:, 1]; u = np.linspace(0, 1, 46); wy = .060 * np.clip(np.minimum(u, 1 - u) / .20, 0, 1) ** .6; dodaj(m, *rurka(np.c_[xs, yd + wy - .004, z0], np.interp(u, [0, .06, .5, .94, 1], [.010, .0135, .0135, .0135, .010]), 10, 1.25), SAT)
    def spoj(p): # przedłużenie dachu nad szybą
        x, y, z = p[:, 0], p[:, 1], np.abs(p[:, 2]); a, b, h, kk, wz = (-.10, -.445, 1.4035, .135, .590) if gt else (.12, -.215, 1.372, .33, .50); yt = h + (x - a) * kk - .050 * (z / .60) ** 2.4; gr = .012 + .020 * np.clip((a - x) / .2, 0, 1); return smax(smax(np.abs(y - yt + gr / 2 + .003) - gr / 2, np.maximum(x - a, (b + .07 * (z / .58) ** 2) - x), .010), z - (wz - .10 * np.clip((a - x) / .4, 0, 1) ** 2), .012)
    if gt:
        lo, hi = (A(-.47, 1.24, 0), A(-.08, 1.43, .62)) if gt else (A(-.26, 1.18, 0), A(.14, 1.41, .55)); pp, nn, tt = bryla(spoj, lo, hi, .009); w = pp[tt][..., 2].min(1) >= 0; dodaj(m, pp, nn, tt[w], LAK)
        xt = -.438 if gt else -.208; yy = spoj; zz = np.linspace(0, .16, 9); dodaj(m, *rurka(np.c_[np.full(9, xt) + .07 * (zz / .58) ** 2, np.full(9, (1.4035 + (xt + .10) * .135 - .017) if gt else (1.372 + (xt - .12) * .33 - .016)), zz], .0075, 6), TYL)
    an = [(-.06, 1.405, 0), (-.27, 1.575, 0)] if gt else [(.40, 1.365, 0), (.335, 1.415, 0)]; coupe or dodaj(m, *rurka(np.linspace(A(*an[0]), A(*an[1]), 6), np.linspace(.009, .0025, 6) if gt else np.linspace(.014, .005, 6), 7), POL)
    if coupe: P = rzut(np.c_[np.full(9, .47), np.full(9, 1.36), np.linspace(0, .15, 9)], (0, 1, 0)); dodaj(m, *rurka(P - A(.03, .006, 0), .0065, 6), TYL)
    # tył: listwa nad tablicą, znak, końcówki wydechu, wycieraczka
    if gt:
        y = .800; zz = np.linspace(0, .375, 24); P = rzut(np.c_[np.full(24, -tl - .02), y - .010 * (zz / .37) ** 2, zz], (-1, 0, 0)); dodaj(m, *rurka(P - A(.006, 0, 0), np.interp(zz, [0, .34, .375], [.0145, .0145, .006]), 10, 1.), CHR)
    wx = (.545, .296) if gt else (.565, .292) if coupe else (.53, .308); xx = -tl + .02
    c = A(xx + (.055 if gt else .070 if not coupe else .100), wx[1], wx[0]); e_ = lambda r, d: (lambda p: np.maximum(np.maximum((np.abs((p[:, 1] - c[1]) / .030) ** 2.4 + np.abs((p[:, 2] - c[2]) / .046) ** 2.4) ** (1 / 2.4) * .036 - .036, .0305 - (np.abs((p[:, 1] - c[1]) / .030) ** 2.4 + np.abs((p[:, 2] - c[2]) / .046) ** 2.4) ** (1 / 2.4) * .036), np.abs(p[:, 0] - c[0] - .05) - .075)); dodaj(m, *bryla(e_(0, 0), c - A(.04, .035, .05), c + A(.14, .035, .05), .0045), CHR)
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
    a = rzut([(F + .98, .775 - ob * .5, 0.)], (1, .6, 0)); znak(a[0] + A(.002, .002, 0), norm(a)[0] + A(.22, 0, 0), .070)
    a = rzut([(-tl - .01, .965 if gt else .985 if not coupe else .845, 0.)], (-1, .1, 0)); znak(a[0], norm(a)[0], .070)
    # napis i klapka wlewu: po jednej stronie, bez odbicia
    m.asym = []
    if 1:
        zz = np.linspace(.03, -.40, 14); u_ = (.03 - zz) / .43; P = rzut(np.c_[np.full(14, -tl - .02) if gt else -.50 + .42 * u_, yy + .105 - zz * .05 - .03 * np.exp(-((zz - .03) / .06) ** 2) if gt else 1.16 + .12 * u_, zz if gt else -.02 - .36 * u_], (-1, .3, 0) if gt else (-.4, 1, 0)); N_ = norm(P); coupe or m.asym.append((*rurka(P + N_ * .020, np.linspace(.015, .009, 14), 6), POL))
        LIT = dict(L=[[(0, 1), (0, 0), (.8, 0)]], A=[[(0, 0), (.5, 1), (1, 0)], [(.22, .36), (.78, .36)]], G=[[(.95, .82), (.65, 1), (.3, 1), (0, .7), (0, .3), (.3, 0), (.7, 0), (.95, .2), (.95, .48), (.55, .48)]], U=[[(0, 1), (0, .3), (.28, 0), (.67, 0), (.95, .3), (.95, 1)]], N=[[(0, 0), (0, 1), (.9, 0), (.9, 1)]]); y0 = .872 if gt else .785 if not coupe else .722; h = .026; zz = -.150
        for zn in 'LAGUNA':
            for l in LIT[zn]:
                P = np.array([(zz + a * .031, y0 + b * h) for a, b in l]); P = np.concatenate([np.linspace(P[i], P[i + 1], 3)[:-1] for i in range(len(P) - 1)] + [P[-1:]]); P = rzut(np.c_[np.full(len(P), -tl - .01), P[:, 1], P[:, 0]], (-1, 0, 0)); m.asym.append((*rurka(P - A(.002, 0, 0), .0026, 6), CHR))
            zz += .0535
    kw = np.array([(-.165, .985), (-.035, .985), (-.02, .97), (-.02, .855), (-.035, .84), (-.165, .84), (-.18, .855), (-.18, .97), (-.165, .985)]) + ([-.06, 0] if gt else [-.08, -.008] if not coupe else [-.02, -.10]); kw = np.concatenate([np.linspace(kw[i], kw[i + 1], 4)[:-1] for i in range(8)] + [kw[-1:]]); kw = np.c_[.40 + .072 * np.cos(np.linspace(0, 2 * np.pi, 33)), .865 + .072 * np.sin(np.linspace(0, 2 * np.pi, 33))] if coupe else kw; P = rzut(np.c_[kw, np.full(len(kw), .95)], (0, 0, 1)); m.asym.append((*rurka(P - norm(P) * .0012, .0024, 5), CZA))
    # próg i dolne narożniki zderzaka w kolorze srebrnym
    w = m.tnij(np.where(m.p[:, 2] > .6, np.maximum(np.abs(m.p[:, 1] - .255) - .017, np.maximum(.375 - m.p[:, 0], m.p[:, 0] - (F - .375))), 9.)); m.c[w & (m.c == LAK)] = SAT
    if not coupe: w = m.tnij(np.where(m.p[:, 2] > .45, np.maximum(np.abs(m.p[:, 1] - .272 - .02 * np.clip((F + .85 - m.p[:, 0]) / .5, 0, 1)) - .010, np.maximum(F + .42 - m.p[:, 0], m.p[:, 0] - (F + .70))), 9.)); m.c[w & (m.c == LAK)] = SAT
    # nadkola od środka
    for ax in (0, F):
        u = np.linspace(-.42, np.pi + .42, 40); R = .3755 if coupe else .3575; X_, Y_ = ax + R * np.cos(u), .325 + R * np.sin(u); Zz = np.empty(40)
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
            if m.F < 2.72: rr = np.hypot(p[:, 0], p[:, 1]); r0, R = .2285, .331; n_ = np.where(rr < r0, rr * 1.115, r0 * 1.115 + (rr - r0) * (R - r0 * 1.115) / (R - r0)); p = p * np.c_[n_ / np.maximum(rr, 1e-6), n_ / np.maximum(rr, 1e-6), np.ones(len(p))] if x == 0 else p # coupé: większe felgi, niższy profil opony
            for sg in (1, -1): czesc(h['group'], h['mat'], p * [1, 1, sg] + [x, .331, sg * .785], q * [1, 1, sg], i if sg > 0 else i[:, ::-1])
    j = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[len(nodes)])], nodes=nodes + [dict(name='root', children=list(range(0, len(nodes), 2)))], meshes=mesh, materials=mats, accessors=acc, bufferViews=bv, buffers=[dict(byteLength=len(B))])).encode(); j += b' ' * (-len(j) % 4)
    os.makedirs(sc, exist_ok=True); open(sc + '/m.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
if __name__ == '__main__':
    for naz in sys.argv[2:]: m, f, q = buduj(naz); dodatki(m, f, q, naz); m.F = q['F']; m.p[m.p[:, 2] < .0004, 2] = 0; zapis(m, sys.argv[1] + '/' + naz); print(naz, len(m.t) * 2, 'trójkątów')
