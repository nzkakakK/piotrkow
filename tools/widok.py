"""Widoczność trójkątów auta: promienie z wielu kierunków. Naprawia ściany odwrócone tyłem, domyka prześwity, usuwa to, czego nigdy nie widać. Wymaga embreex."""
import numpy as np
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
def kierunki():
    o = []
    for el, n in ((-7, 12), (4, 20), (18, 16), (42, 10), (75, 4)):
        for i in range(n): a = 2 * np.pi * (i + .5 * (el % 2)) / n; e = np.radians(el); o.append((np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)))
    return np.array(o)
def pierwsze(T, d, ile):
    """z kierunku d: numer trójkąta trafionego jako pierwszy i znak: licem (1) czy tyłem (-1)"""
    lo, hi = T.min((0, 1)), T.max((0, 1)); c = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2; u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(u, d); P = (T.reshape(-1, 3) - c); a, b = P @ u, P @ v; gx = np.linspace(a.min(), a.max(), ile); gy = np.linspace(b.min(), b.max(), max(40, int(ile * np.ptp(b) / np.ptp(a)))); X, Y = np.meshgrid(gx, gy)
    o = c + d * R * 2 + X.reshape(-1, 1) * u + Y.reshape(-1, 1) * v; s = rs.EmbreeScene(); TriangleMesh(s, T.astype(np.float32)); h = s.run(o.astype(np.float32), np.repeat(-d[None], len(o), 0).astype(np.float32)); return h, X.shape
def przeglad(T, ile=240):
    fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); lic = np.zeros(len(T), int); tyl = np.zeros(len(T), int)
    s = rs.EmbreeScene(); TriangleMesh(s, T.astype(np.float32)); lo, hi = T.min((0, 1)), T.max((0, 1)); c = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2; P = T.reshape(-1, 3) - c
    for d in kierunki():
        u = np.cross(d, (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(u, d); a, b = P @ u, P @ v; X, Y = np.meshgrid(np.linspace(a.min(), a.max(), ile), np.linspace(b.min(), b.max(), max(40, int(ile * np.ptp(b) / np.ptp(a)))))
        h = s.run((c + d * R * 2 + X.reshape(-1, 1) * u + Y.reshape(-1, 1) * v).astype(np.float32), np.repeat(-d[None], X.size, 0).astype(np.float32)); h = h[h >= 0]; f = (fn[h] @ d) > 0; np.add.at(lic, h[f], 1); np.add.at(tyl, h[~f], 1)
    return lic, tyl
def napraw(B, nazwa=''):
    """B: siatka z rozwiniętymi wierzchołkami (P N U C A)"""
    # ściany podwójne w tym samym miejscu: zostaje ta, którą autor zwrócił na zewnątrz, przy remisie lakier, szkło i lampy przed czernią
    T = B.P.reshape(-1, 3, 3); lo, hi = T.min((0, 1)), T.max((0, 1)); od = np.round((T.mean(1) - lo) / np.ptp(T[..., 0]) * 60000).astype(np.int64) @ np.array([10 ** 12, 10 ** 6, 1]); n = B.N.reshape(-1, 3, 3).mean(1); zew = (n * (T.mean(1) - (lo + hi) / 2) / (hi - lo)).sum(1) > 0; o = np.lexsort((np.isin(B.A[::3], (2, 3)), ~zew, od)); m = np.zeros(len(T), bool); m[o[np.r_[True, np.diff(od[o]) != 0]]] = True
    if (~m).mean() > .02: print(nazwa, 'podwójne ściany', int((~m).sum())); B = B.maska(m)
    K = 'PNUCA'; T = B.P.reshape(-1, 3, 3); lic, tyl = przeglad(T); przed = tyl.sum() / max(1, (lic + tyl).sum()); dobre = przed < .08; odw = tyl > (lic * 3 + 3 if dobre else lic); # porządny model: odwracane są tylko oczywiste przypadki
    i = np.arange(len(B.P)).reshape(-1, 3); i[odw] = i[odw][:, ::-1]; i = i.ravel()
    for k in K: setattr(B, k, getattr(B, k)[i])
    lic, tyl = np.where(odw, tyl, lic), np.where(odw, lic, tyl); T = B.P.reshape(-1, 3, 3); fn = np.repeat(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), 3, 0); z = (B.N * fn).sum(1) < 0; B.N[z] *= -1
    # małe trójkąty mogły wypaść między promieniami: zostają, jeśli sąsiad (wspólny wierzchołek) jest widoczny
    wid = (lic + tyl) > 0; q = np.round(B.P * 500).astype(np.int64) @ np.array([10 ** 10, 10 ** 5, 1]); _, iv = np.unique(q, return_inverse=True); iv = iv.ravel(); vw = np.zeros(iv.max() + 1, bool); vw[iv[np.repeat(wid, 3)]] = True; pole = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1); blisko = vw[iv].reshape(-1, 3).sum(1) >= 2; m = wid | (blisko & (pole < np.percentile(pole[wid], 80)))
    podw = m & (tyl > (9 if dobre else 2)) & (tyl > (.2 if dobre else .04) * lic); n = int((~m).sum()); C = B.maska(podw); C.P = C.P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3).copy(); C.N = -C.N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); C.P = C.P + C.N * np.ptp(B.P, 0).max() * .0009; C.U = np.zeros_like(C.U); C.C = np.full_like(C.C, 9.); C.A = np.full_like(C.A, 3); D = B.maska(m)
    for k in K: setattr(D, k, np.concatenate([getattr(D, k), getattr(C, k)]))
    l2, t2 = przeglad(D.P.reshape(-1, 3, 3), 200); print(f'{nazwa} prześwity {przed * 100:.1f}% -> {t2.sum() / max(1, (l2 + t2).sum()) * 100:.2f}%, odwrócone {int(odw.sum())}, domknięte {int(podw.sum())}, niewidoczne {n} z {len(T)}'); return D
def zaslona(P, N, zrodlo, zasieg=.30, ile=56):
    """0..1: jaka część półkuli nad punktem jest zasłonięta przez karoserię; blisko leżące ściany liczą się mocniej. Daje ciemne szczeliny drzwi, kratki i nadkola"""
    s = rs.EmbreeScene(); TriangleMesh(s, zrodlo.reshape(-1, 3, 3).astype(np.float32)); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); i = np.arange(ile) + .5; r = np.sqrt(i / ile); f = i * 2.399963; loc = np.stack([r * np.cos(f), r * np.sin(f), np.sqrt(1 - r * r)], 1)
    h = np.where(abs(N[:, [0]]) > .8, [[0, 1., 0]], [[1., 0, 0]]); u = np.cross(h, N); u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9); v = np.cross(N, u); o = (P + N * .0025).astype(np.float32); w = np.zeros(len(P))
    for a, b, c in loc: d = s.run(o, (u * a + v * b + N * c).astype(np.float32), query='DISTANCE'); w += np.clip(1 - d / zasieg, 0, 1) ** .7
    return w / ile
def kawalki(P, tol=.004):
    """numer spójnego kawałka siatki dla każdego trójkąta (P: wierzchołki rozwinięte)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    _, iv = np.unique(np.round(P / tol).astype(int), axis=0, return_inverse=True); t = iv.ravel().reshape(-1, 3); e = np.concatenate([t[:, :2], t[:, 1:]]); n = t.max() + 1; return cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1][t[:, 0]]
def szklane_lampy(B, H, L):
    """szkło na końcach auta, poniżej okien i po jednej stronie osi, to klosz lampy"""
    m = np.flatnonzero(B.A[::3] == 1); T = B.P.reshape(-1, 3, 3)[m]
    if not len(m): return 0
    k = kawalki(T.reshape(-1, 3)); ile = 0; A = B.A.reshape(-1, 3)
    for g in np.unique(k):
        t = T[k == g]; lo, hi = t.min((0, 1)), t.max((0, 1)); c = (lo + hi) / 2
        if abs(c[0]) > L * .33 and lo[2] * hi[2] > 0 and c[1] < H * .665 and hi[1] < H * .78: A[m[k == g]] = 5 if c[0] > 0 else 6; ile += int((k == g).sum())
    B.A = A.ravel(); return ile
def linie_drzwi(B, H, dwoje):
    """położenie krawędzi drzwi z układu bocznych szyb: przód, słupek, tył, dolna krawędź szyb"""
    T = B.P.reshape(-1, 3, 3); fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); m = (B.A[::3] == 1) & (abs(fn[:, 2]) > .6 * np.linalg.norm(fn, axis=1)) & (T[..., 2].mean(1) > 0); t = T[m]
    y = np.percentile(t[..., 1], 45); t = t[(t[..., 1].min(1) < y) & (t[..., 1].max(1) > y)]; X = np.linspace(-3, 3, 1201); z = np.zeros(1201, bool)
    for q in t:
        x = [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) for a, b in ((q[0], q[1]), (q[1], q[2]), (q[2], q[0])) if (a[1] - y) * (b[1] - y) < 0]
        if len(x) == 2: z |= (X >= min(x)) & (X <= max(x))
    i = np.flatnonzero(z); x0, x1 = X[i[-1]], X[i[0]]; d = np.flatnonzero(np.diff(i) > 4); sl = [(X[i[j]] + X[i[j + 1]]) / 2 for j in d]; sl = [s for s in sl if s < x0 - .5]; s = max(sl) if sl else x0 - (1.05 if not dwoje else 1.25); belt = float(np.percentile(T[m][..., 1], 4)); return [float(x0 + .10), float(s), float(s if dwoje else max(x1 - .02, s - .95)), belt]
def bez_znakow(B, L):
    """znaczek marki na osi auta oraz litery z tyłu: małe osobne kawałki siatki poza lakierem, szkłem i lampami"""
    T = B.P.reshape(-1, 3, 3); m = np.flatnonzero((abs(T[..., 0].mean(1)) > L * .34) & np.isin(B.A[::3], (0, 2, 3, 4))); k = kawalki(T[m].reshape(-1, 3), .0005); n = k.max() + 1; lo = np.full((n, 3), 9.); hi = -lo; np.minimum.at(lo, k, T[m].min(1)); np.maximum.at(hi, k, T[m].max(1)); c, r = (lo + hi) / 2, hi - lo; sz = r[:, 1:].max(1)
    os_ = (abs(c[:, 2]) < .035) & (sz < .30) & (r[:, 1] < .27) & (r[:, 2] > .02) & (r[:, 0] < .10) & (c[:, 1] > .45); lit = (c[:, 0] < 0) & (sz < .13) & (r[:, 0] < .06) & (c[:, 1] > .55) & (c[:, 1] < 1.25) & (abs(c[:, 2]) < .7) & (abs(c[:, 2]) > .035); lit &= np.bincount(k, minlength=n) > 7
    kolka = (c[:, 0] > 0) & (abs(c[:, 2]) < .17) & (r[:, 1] > .06) & (sz < .2) & (abs(r[:, 1] - r[:, 2]) < .035) & (r[:, 0] < .07) & (c[:, 1] > .5) & (np.bincount(k, minlength=n) > 60)
    z = os_ | lit | kolka; w = np.ones(len(T), bool); w[m[z[k]]] = False; return B.maska(w), int((~w).sum())
def klosze_uv(B):
    """współrzędne na kloszu: wzdłuż lampy od środka auta do boku i od dołu do góry; osobne małe lampki zostają bez współrzędnych. Zwraca wymiary [m]: przód, tył"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    A = B.A[::3]; T = B.P.reshape(-1, 3, 3); wym = []
    for zn, cz in ((1, (5, 14)), (-1, (6,))):
        w = [.45, .16]
        for bok in (1, -1):
            m = np.flatnonzero(np.isin(A, cz) & (T[..., 0].mean(1) * zn > .6) & (T[..., 2].mean(1) * bok > 0) & (B.U[::3, 2] == 0))
            if not len(m): continue
            P = T[m].reshape(-1, 3); q = np.round(P / .02).astype(int); _, iv = np.unique(q, axis=0, return_inverse=True); iv = iv.ravel(); t = iv.reshape(-1, 3); e = np.concatenate([t[:, :2], t[:, 1:]]); n = iv.max() + 1; _, lb = cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False); L = lb[t[:, 0]]
            pole = np.linalg.norm(np.cross(T[m][:, 1] - T[m][:, 0], T[m][:, 2] - T[m][:, 0]), axis=1); g = np.bincount(L, pole).argmax(); b = T[m][L == g].reshape(-1, 3); lo, hi = b.min(0) - .02, b.max(0) + .02; ce = T[m].mean(1); r = m[((ce > lo) & (ce < hi)).all(1)]
            V = T[r].reshape(-1, 3); s = abs(V[:, 2]) * .8 - zn * V[:, 0] * .6; s0, s1 = s.min(), s.max(); k = 28; f = (s - s0) / max(s1 - s0, 1e-6); d = np.full(k + 1, np.nan); u = np.full(k + 1, np.nan)
            # dół i góra lampy w przekrojach: z próbek na krawędziach trójkątów
            tt = T[r]; ff = f.reshape(-1, 3); pr = np.linspace(0, 1, 9); kr = ((0, 1), (1, 2), (2, 0)); S = np.concatenate([ff[:, [i]] * (1 - pr) + ff[:, [j]] * pr for i, j in kr], 1).ravel(); Y = np.concatenate([tt[:, i, 1:2] * (1 - pr) + tt[:, j, 1:2] * pr for i, j in kr], 1).ravel(); kk = np.round(S * k).astype(int)
            for i in range(k + 1):
                y = Y[abs(kk - i) <= 1]
                if len(y): d[i], u[i] = y.min(), y.max()
            ok = np.isfinite(d); x = np.arange(k + 1); d, u = [np.interp(x, x[ok], v[ok]) for v in (d, u)]; dd, uu = np.interp(f * k, x, d), np.interp(f * k, x, u); h = (V[:, 1] - dd) / np.maximum(uu - dd, .012)
            j = (r[:, None] * 3 + np.arange(3)).ravel(); B.U[j, 0] = .02 + .96 * np.clip(f, 0, 1); B.U[j, 1] = .02 + .96 * np.clip(h, 0, 1); w = [float(np.clip(s1 - s0, .1, .9)), float(np.clip(np.percentile(u - d, 75), .05, .6))]
        wym += w
    return wym
def czyste_blachy(B, r=.17):
    """przebudowa poszycia: w każdym punkcie lakieru dopasowana jest gładka krzywizna (powierzchnia drugiego stopnia) z okolicy r, tylko z próbek o podobnym kierunku.
    Falowanie paneli znika, a tam, gdzie kierunek blachy naprawdę się łamie (przetłoczenie, krawędź), po obu stronach powstają osobne gładkie płaty"""
    from scipy.spatial import cKDTree
    w = B.A == 0; P, N = B.P[w].astype(float), B.N[w].copy(); T = P.reshape(-1, 3, 3); fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); fa = np.linalg.norm(fn, axis=1); fn = fn / np.maximum(fa[:, None], 1e-15); zn = np.sign((fn * N.reshape(-1, 3, 3).mean(1)).sum(1)); fn *= np.where(zn == 0, 1, zn)[:, None]
    lic, tyl = przeglad(B.P.reshape(-1, 3, 3), 200); wid = ((lic + tyl) > 0)[(B.A[::3] == 0)]; rng = np.random.default_rng(3); n = 420000; pr = fa * wid; k = rng.choice(len(T), n, p=pr / pr.sum()); u = rng.random((n, 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; S = T[k, 0] + (T[k, 1] - T[k, 0]) * u[:, :1] + (T[k, 2] - T[k, 0]) * u[:, 1:]; NS = fn[k]; drz = cKDTree(S)
    # wstępne uśrednienie kierunków próbek: fazki przy szczelinach przestają się liczyć
    d, j = drz.query(S, k=40, distance_upper_bound=.03, workers=4); ok = np.isfinite(d); j = np.where(ok, j, 0); G1 = (NS[j] * ok[..., None]).sum(1); G1 /= np.maximum(np.linalg.norm(G1, axis=1, keepdims=True), 1e-9); zgodne = (NS * G1).sum(1) > .93; S, NS, G1 = S[zgodne], NS[zgodne], G1[zgodne]; drz = cKDTree(S)
    q = np.unique(np.c_[np.round(P / .0015), np.round(N * 8)].astype(np.int32), axis=0, return_index=True, return_inverse=True); ix, iv = q[1], q[2].ravel(); X, Nx = P[ix], N[ix].copy(); Y = X.copy(); ruch = np.zeros(len(X))
    d0, j0 = drz.query(X, k=24, distance_upper_bound=.035, workers=4); ok0 = np.isfinite(d0); j0 = np.where(ok0, j0, 0); sr = (G1[j0] * ok0[..., None]).sum(1); ln = np.linalg.norm(sr, axis=1, keepdims=True); sr = np.where(ln > 1e-6, sr / np.maximum(ln, 1e-9), Nx); najb = (G1[j0] * Nx[:, None]).sum(2) * ok0; baza = np.where((najb.max(1) > .90)[:, None], G1[j0[np.arange(len(X)), najb.argmax(1)]], sr)
    for a in range(0, len(X), 3000):
        x, n0 = X[a:a + 3000], baza[a:a + 3000]; d, j = drz.query(x, k=420, distance_upper_bound=r, workers=4); ok = np.isfinite(d); j = np.where(ok, j, 0); D = S[j] - x[:, None]; zg = (G1[j] * n0[:, None]).sum(2); wg = np.where(ok, np.exp(-(d / (r * .55)) ** 2) * np.exp(-np.maximum(1 - zg, 0) / .018), 0)
        h = np.where(abs(n0[:, [1]]) > .8, [[1., 0, 0]], [[0, 1., 0]]); e1 = np.cross(h, n0); e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e2 = np.cross(n0, e1); uu, vv, zz = (D * e1[:, None]).sum(2), (D * e2[:, None]).sum(2), (D * n0[:, None]).sum(2); M = np.stack([np.ones_like(uu), uu, vv, uu * uu, uu * vv, vv * vv], 2)
        for _ in range(2): # drugi raz bez punktów odstających (listwy, klamki)
            MW = M * wg[..., None]; AA = np.einsum('nki,nkj->nij', MW, M) + np.eye(6) * np.array([1e-6, 1e-7, 1e-7, 1e-6, 1e-6, 1e-6]); c = np.linalg.solve(AA, np.einsum('nki,nk->ni', MW, zz)[..., None])[..., 0]; res = zz - np.einsum('nki,ni->nk', M, c); wg = wg * np.exp(-(res / .006) ** 2)
        dobre = wg.sum(1) > 6; nn = n0 - e1 * c[:, [1]] - e2 * c[:, [2]]; nn /= np.linalg.norm(nn, axis=1, keepdims=True); s_ = np.clip(c[:, 0], -.014, .014) * dobre * (abs(c[:, 0]) < .03); Y[a:a + 3000] = x + n0 * s_[:, None]; Nx[a:a + 3000] = np.where(dobre[:, None], nn, n0); ruch[a:a + 3000] = s_
    print('blachy: średnia korekta %.1f mm, największa %.1f mm' % (abs(ruch).mean() * 1000, abs(ruch).max() * 1000)); B.P[w] = Y[iv]; B.N[w] = Nx[iv]; return B
def cien_szczelin(m, i, zrodlo):
    """zasłonięcie wierzchołków; na dużych trójkątach cień szczeliny nie rozlewa się na całą blachę, taki róg dostaje własny wierzchołek"""
    t = i.reshape(-1, 3).astype(np.int64); w = zaslona(m.P, m.N, zrodlo); T = m.P[t]; n = m.N[t].mean(1); L = np.max([np.linalg.norm(T[:, a] - T[:, b], axis=1) for a, b in ((0, 1), (1, 2), (2, 0))], 0); d = np.flatnonzero(L > .06); W = w[t]
    if len(d): s = zaslona(T[d].mean(1), n[d], zrodlo); W[d] = np.minimum(W[d], s[:, None] + np.clip(.012 / L[d] * 1.2, .03, .25)[:, None])
    q = np.round(W * 12).astype(np.int64).ravel(); k = t.ravel() * 64 + q; _, f, iv = np.unique(k, return_index=True, return_inverse=True); r = t.ravel()[f]
    for x in 'PNUCA': setattr(m, x, getattr(m, x)[r])
    m.O = W.ravel()[f]; m.O[m.A == 1] = 0; return m, iv.ravel().astype(np.uint32)
def normalne(B, zapas):
    """normalne autora zostają tam, gdzie zgadzają się ze ścianą; reszta z sąsiednich trójkątów"""
    T = B.P.reshape(-1, 3, 3); fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); fn = np.repeat(fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-20), 3, 0); n = B.N / np.maximum(np.linalg.norm(B.N, axis=1, keepdims=True), 1e-9); zle = (n * fn).sum(1) < .80; zle = np.repeat(zle.reshape(-1, 3).any(1), 3); B.N = np.where(zle[:, None], zapas(B.P, .72), n); return float(zle.mean())
def lampy(B, nazwa, H, hw, L, gdzie=None):
    """klosze: pole części 5 z przodu i 6 z tyłu; gdy brak, płat dopasowany do karoserii promieniami. gdzie: {'p': (y0, y1, z0, z1), 't': ...} w metrach"""
    T = B.P.reshape(-1, 3, 3); A = B.A[::3]; pole = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; x = T[..., 0].mean(1); fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); s = None; opis = []
    for zn, cz, k in ((1, (5, 14), 'p'), (-1, (6,), 't')):
        m = np.isin(A, cz) & (x * zn > L * .25) & (fn[:, 0] * zn > 0); p = pole[m].sum(); opis.append(round(float(p), 3)); q = (gdzie or {}).get(k)
        if (p > .018 and not q) or q == 0: continue
        if q is None: q = (.40 * H, .50 * H, .50 * hw, .86 * hw) if zn > 0 else (.50 * H, .61 * H, .58 * hw, .90 * hw)
        if s is None: s = rs.EmbreeScene(); TriangleMesh(s, T.astype(np.float32))
        ny, nz = 5, 11; Y, Z = np.meshgrid(np.linspace(q[0], q[1], ny), np.linspace(q[2], q[3], nz), indexing='ij'); d = np.array([-zn, 0, 0], np.float32)
        for bok in (1, -1):
            o = np.stack([np.full(Y.size, zn * L), Y.ravel(), Z.ravel() * bok], 1); h = s.run(o.astype(np.float32), np.repeat(d[None], len(o), 0), query='DISTANCE'); X = np.where(h < L * .95, zn * (L - h), np.nan); X = X.reshape(ny, nz)
            if np.isfinite(X).sum() < ny * nz * .6: continue
            wz = np.nanmax(X * zn); X = np.where(np.isfinite(X) & (X * zn > wz - .55), X, np.nan)
            G = np.stack([X + zn * .006, Y, Z * bok], -1); tr = []
            for i in range(ny - 1):
                for j in range(nz - 1):
                    a, b, c, e = G[i, j], G[i, j + 1], G[i + 1, j + 1], G[i + 1, j]
                    if np.isnan([a, b, c, e]).any() or np.ptp([a[0], b[0], c[0], e[0]]) > .13: continue
                    for t in ((a, b, c), (a, c, e)):
                        t = np.array(t); n = np.cross(t[1] - t[0], t[2] - t[0]); tr.append(t if n[0] * zn > 0 else t[::-1])
            if not tr: continue
            tr = np.array(tr); n = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True); N = np.repeat(n, 3, 0); P = tr.reshape(-1, 3); w = len(P); B.P = np.r_[B.P, P]; B.N = np.r_[B.N, N]; B.U = np.r_[B.U, np.zeros((w, 3))]; B.C = np.r_[B.C, np.full((w, 3), 200.) if zn > 0 else np.tile([120., 10, 8], (w, 1))]; B.A = np.r_[B.A, np.full(w, cz[0])]
        opis.append('+' + k)
    print(nazwa, 'lampy m2', *opis); return B
