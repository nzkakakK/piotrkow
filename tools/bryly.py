# Dokładne bryły charakterystycznych budynków: siatka z barwą w wierzchołkach (dowolne kolory), okna, gzymsy, pilastry, wieże, hełmy, dachy.
# Alfa barwy: 0 zwykła powierzchnia, 40–200 szyba świecąca nocą, 255 napis lub lampa.
import math, random, shapely, numpy as np, mapbox_earcut as earcut
from shapely.geometry import Polygon, Point, LineString, box as sbox
from shapely.affinity import rotate
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
ciem = lambda c, k: '#%02x%02x%02x' % tuple(max(0, min(255, int(v * k))) for v in rgb(c))
SZYBA, RAMA, KAMIEN = '#3f5a66', '#f2efe8', '#cfc6b4'
def czesci(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > .01]
class S:
    def __init__(s): s.P, s.N, s.C, s.I, s.kol = [], [], [], [], []; s.r = random.Random(7)
    def tr(s, pts, n, c, a=0):
        b = len(s.P); q = np.asarray(pts, float); m = np.cross(q[1] - q[0], q[2] - q[0]); f = np.dot(m, n) < 0; c = (*rgb(c), a) if isinstance(c, str) else (*c, a)
        for p in pts: s.P.append(tuple(p)); s.N.append(tuple(n)); s.C.append(c)
        for i in range(1, len(pts) - 1): s.I.append((b, b + i + 1, b + i) if f else (b, b + i, b + i + 1))
    def wiel(s, pts, c, a=0, w=None): # wielokąt z normalną liczoną; w: punkt wewnątrz bryły
        q = np.asarray(pts, float); n = np.cross(q[1] - q[0], q[2] - q[0]); l = np.linalg.norm(n)
        if l < 1e-6: return
        n = n / l; n = n if (w is None and n[1] >= 0) or (w is not None and np.dot(q.mean(0) - np.asarray(w, float), n) > 0) else -n; s.tr(pts, n, c, a)
    def plyta(s, p, y, c, a=0, dol=False):
        for g in czesci(p):
            R = [np.array(g.exterior.coords)[:-1, :2]] + [np.array(h.coords)[:-1, :2] for h in g.interiors]; v = np.vstack(R); ix = earcut.triangulate_float64(v, np.cumsum([len(r) for r in R]).astype(np.uint32)).reshape(-1, 3)
            for t in ix: s.tr([(v[i][0], y, v[i][1]) for i in t], (0, -1 if dol else 1, 0), c, a)
    def sciany(s, p, y0, y1, c, a=0, wn=False):
        for g in czesci(p):
            for k, r in enumerate([g.exterior, *g.interiors]):
                q = list(r.coords); q = q if r.is_ccw == (k == 0) else q[::-1]
                for (x0, z0, *_), (x1, z1, *_) in zip(q, q[1:]):
                    L = math.hypot(x1 - x0, z1 - z0)
                    if L > .02: n = np.array([(z1 - z0) / L, 0, -(x1 - x0) / L]); s.tr([(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], -n if wn else n, c, a)
    def bryla(s, p, y0, y1, c, wierzch=None, dol=False):
        s.sciany(p, y0, y1, c); s.plyta(p, y1, wierzch or c)
        if dol: s.plyta(p, y0, c, dol=True)
    def pud(s, x, z, y0, y1, w, d, an, c, a=0, wierzch=None, kol=False): # prostopadłościan: w wzdłuż kąta an
        r = rotate(sbox(x - w / 2, z - d / 2, x + w / 2, z + d / 2), an, use_radians=True); s.sciany(r, y0, y1, c, a); s.plyta(r, y1, wierzch or c, a)
        if y0 > 1: s.plyta(r, y0, ciem(c, .8) if isinstance(c, str) else c, a, True)
        if kol: s.kol.append((list(r.exterior.coords)[:-1], y1))
    def walec(s, x, z, r0, r1, y0, y1, c, n=10, a=0, kol=False, gora=True):
        A = [(math.cos(2 * math.pi * i / n), math.sin(2 * math.pi * i / n)) for i in range(n)]
        for i in range(n):
            u, v = A[i], A[(i + 1) % n]; m = (u[0] + v[0], (r0 - r1) / max(.01, y1 - y0) * 2, u[1] + v[1]); l = math.sqrt(sum(t * t for t in m)); m = tuple(t / l for t in m)
            pts = [(x + u[0] * r0, y0, z + u[1] * r0), (x + v[0] * r0, y0, z + v[1] * r0), (x + v[0] * r1, y1, z + v[1] * r1), (x + u[0] * r1, y1, z + u[1] * r1)]; s.tr(pts if r1 > .01 else pts[:3], m, c, a)
        if gora and r1 > .01: s.tr([(x + u[0] * r1, y1, z + u[1] * r1) for u in A], (0, 1, 0), c, a)
        if kol: s.kol.append(([(x + u[0] * r0, z + u[1] * r0) for u in A[::max(1, n // 6)]], y1))
    def kopula(s, x, z, r, y, h, c, n=12, k=5, f=lambda t: (math.cos(t * math.pi / 2), math.sin(t * math.pi / 2))): # obrót profilu: t 0..1 -> (promień, wysokość)
        for i in range(k): (a, b), (d, e) = f(i / k), f((i + 1) / k); s.walec(x, z, r * a, r * d, y + h * b, y + h * e, c, n, gora=False)
    def belka(s, a, b, w, c, al=0): # pręt między dwoma punktami
        a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.linalg.norm(d)
        if L < .01: return
        d /= L; u = np.cross(d, (0, 1, 0)); u = np.array([1., 0, 0]) if np.linalg.norm(u) < 1e-3 else u / np.linalg.norm(u); v = np.cross(d, u); Q = [u * i + v * j for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; h = w / 2
        for i in range(4): p, q = Q[i] * h, Q[(i + 1) % 4] * h; n = (Q[i] + Q[(i + 1) % 4]) / 2; n = n / np.linalg.norm(n); s.tr([a + p, a + q, b + q, b + p], n, c, al)
    def krzyz(s, x, y, z, h, an, c='#2b2b2b'): s.pud(x, z, y, y + h, h * .07, h * .07, an, c); s.pud(x, z, y + h * .62, y + h * .7, h * .5, h * .07, an, c)
    # ---------- okno: m punkt na ścianie (x, z), n normalna na zewnątrz
    def okno(s, m, n, w, y, h, t='p', rama=RAMA, szyba=SZYBA, dziel=(1, 0), opaska=None, parapet=True, nocne=.35, d=.1):
        u = (-n[1], n[0]); P = lambda a, b, e: (m[0] + u[0] * a + n[0] * e, b, m[1] + u[1] * a + n[1] * e); N = (n[0], 0, n[1]); al = 90 + int(s.r.random() * 90) if s.r.random() < nocne else 0
        def obrys(w, y, h): # kształt od lewego dołu przeciwnie do zegara
            if t in 'pw': return [(-w / 2, y), (w / 2, y), (w / 2, y + h), (-w / 2, y + h)]
            if t == 'k': return [(math.cos(i * math.pi / 6) * w / 2, y + h / 2 + math.sin(i * math.pi / 6) * h / 2) for i in range(12)]
            if t == 'a': r = w / 2; return [(-r, y), (r, y)] + [(r * math.cos(i * math.pi / 6), y + h - r + r * math.sin(i * math.pi / 6)) for i in range(7)]
            r = w; q = math.pi / 3; g = [(-w / 2 + r * math.cos(i * q / 4), y + h - r * math.sin(q) + r * math.sin(i * q / 4)) for i in range(5)]; return [(-w / 2, y), (w / 2, y)] + g + [(-a, b) for a, b in g[-2::-1]]
        if opaska: s.tr([P(a, b, d * .55) for a, b in obrys(w + .5, y - (.18 if t != 'k' else .25), h + (.43 if t != 'k' else .5))], N, opaska)
        s.tr([P(a, b, d) for a, b in obrys(w + .14, y - .07, h + .14)], N, rama); s.tr([P(a, b, d * 1.7) for a, b in obrys(w - .1, y + .05, h - .1)], N, szyba, al)
        e = d * 2.2; mur = getattr(s, 'mur', None)
        if mur and t in 'pa' and .6 < w < 4.2 and h > .7: # ościeże: obramienie wystaje przed szybę, więc rzuca na nią cień
            k = ciem(opaska or mur, .96); an = math.atan2(u[1], u[0]); hh = h - (w / 2 if t == 'a' else 0)
            for q in (-1, 1): s.pud(m[0] + u[0] * q * (w / 2 + .09) + n[0] * .17, m[1] + u[1] * q * (w / 2 + .09) + n[1] * .17, y - .05, y + hh, .12, .34, an, k)
            if t == 'p': s.pud(m[0] + n[0] * .19, m[1] + n[1] * .19, y + h + .02, y + h + .15, w + .3, .38, an, k)
        for i in range(1, dziel[0] + 1): a = -w / 2 + w * i / (dziel[0] + 1); hh = h - (w / 2 if t in 'ao' and dziel[0] > 1 else .06); s.tr([P(a - .035, y, e), P(a + .035, y, e), P(a + .035, y + hh, e), P(a - .035, y + hh, e)], N, rama)
        for j in range(1, dziel[1] + 1): b = y + (h - (w / 2 if t == 'a' else 0)) * j / (dziel[1] + 1) if t != 'p' or dziel[1] > 1 else y + h * .68; s.tr([P(-w / 2, b - .035, e), P(w / 2, b - .035, e), P(w / 2, b + .035, e), P(-w / 2, b + .035, e)], N, rama)
        if parapet and t in 'pa': s.pud(m[0] + n[0] * .1, m[1] + n[1] * .1, y - .14, y - .05, w + .24, .24, math.atan2(u[1], u[0]), opaska or '#c9c5bc')
    def drzwi(s, m, n, w, h, c='#5b3a26', y=.0, portal=None, luk=False, szklane=False, daszek=None, schody=0):
        u = (-n[1], n[0]); an = math.atan2(u[1], u[0])
        if portal: s.pud(m[0] + n[0] * .1, m[1] + n[1] * .1, 0, y + h + .55, w + 1, .3, an, portal); s.pud(m[0] + n[0] * .2, m[1] + n[1] * .2, y + h + .55, y + h + .8, w + 1.4, .6, an, portal)
        k = .3 if portal else .1; s.okno((m[0] + n[0] * (k - .1), m[1] + n[1] * (k - .1)), n, w, y, h, 'a' if luk else 'p', c, SZYBA if szklane else ciem(c, .8), (max(1, round(w / 1.1) - 1), 0), None, False, .9 if szklane else 0)
        for i in range(schody): s.pud(m[0] + n[0] * (.3 * (schody - i) / 2 + .1), m[1] + n[1] * (.3 * (schody - i) / 2 + .1), i * y / schody, (i + 1) * y / schody, w + 1.4 + .5 * (schody - i), .3 * (schody - i) + .2, an, '#b9b2a6')
        if daszek: s.pud(m[0] + n[0] * .9, m[1] + n[1] * .9, y + h + .2, y + h + .42, w + 1.6, 1.8, an, daszek)
    # ---------- elewacja: piętra okien na każdej ścianie obrysu
    def elewacja(s, p, y0, y1, c, pietra=(), osie=3.2, cokol=None, gzymsy=(), pil=None, naroza=None, minL=2.2, wyb=None, wyjatki=None):
        """pietra: [(y, h, w, kształt, opcje)], gzymsy: [(y, wys, wysięg, barwa)], pil: (co ile osi, szer, barwa, y1); wyb(n, L, m) -> czy ściana ma okna; wyjatki(n, L, m) -> inne pietra/osie"""
        s.sciany(p, y0, y1, c); s.mur = c
        if cokol: 
            for q in czesci(p.buffer(.07, join_style='mitre')): s.bryla(Polygon(q.exterior), 0, cokol[1], cokol[0])
        for y, h, d, k in gzymsy:
            for q in czesci(p.buffer(d, join_style='mitre')): s.sciany(q, y, y + h, k); s.plyta(q, y + h, k); s.plyta(q, y, ciem(k, .75), dol=True)
        for g in czesci(p):
            q = list(g.exterior.coords); q = q if g.exterior.is_ccw else q[::-1]
            for a, b in zip(q, q[1:]):
                L = math.dist(a[:2], b[:2])
                if L < .6: continue
                u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (u[1], -u[0]); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); an = math.atan2(u[1], u[0])
                if naroza:
                    for e in (a, b): e = (e[0] + (u[0] * .35 if e is a else -u[0] * .35), e[1] + (u[1] * .35 if e is a else -u[1] * .35)); s.pud(e[0] + n[0] * .04, e[1] + n[1] * .04, y0, y1, .7, .16, an, naroza)
                pt, os_ = pietra, osie
                if wyb and not wyb(n, L, m): continue
                if wyjatki: w_ = wyjatki(n, L, m); pt, os_ = w_ if w_ else (pt, os_)
                if L < minL: continue
                if y0 < 1 and y1 > 4.5 and L > 9: # rury spustowe przy końcach długich ścian
                    for e in ((a[0] + u[0] * .28, a[1] + u[1] * .28),) + (((b[0] - u[0] * .28, b[1] - u[1] * .28),) if L > 26 else ()):
                        s.walec(e[0] + n[0] * .2, e[1] + n[1] * .2, .065, .065, .25, y1 - .1, '#7f8588', 6, gora=False); s.pud(e[0] + n[0] * .2, e[1] + n[1] * .2, y1 - .35, y1 - .05, .3, .24, an, '#767c80')
                k = max(1, round((L - .6) / os_)); st = L / k
                for i in range(k):
                    e = (a[0] + u[0] * st * (i + .5), a[1] + u[1] * st * (i + .5))
                    for y, h, w, t, *o in pt:
                        o = dict(o[0]) if o else {}; co = o.pop('co', None)
                        if co and not co(i, k): continue
                        s.okno(e, n, min(w, st - .3) if w < 50 else st - .12, y, h, t, **o)
                if pil:
                    for i in range(0, k + 1, pil[0]): e = (a[0] + u[0] * min(max(st * i, pil[1] / 2), L - pil[1] / 2), a[1] + u[1] * min(max(st * i, pil[1] / 2), L - pil[1] / 2)); s.pud(e[0] + n[0] * .08, e[1] + n[1] * .08, y0, pil[3], pil[1], .22, an, pil[2])
    # ---------- dachy
    def namiot(s, p, y, h, c, okap=.4): # hełm lub daszek: połacie zbiegające się w punkcie
        for g in czesci(p.buffer(okap, join_style='mitre')):
            o = g.centroid; q = list(g.exterior.coords)
            for a, b in zip(q, q[1:]): s.wiel([(a[0], y, a[1]), (b[0], y, b[1]), (o.x, y + h, o.y)], c, w=(o.x, y - 5, o.y))
            s.plyta(g, y, ciem(c, .6), dol=True)
    def dwuspad(s, r, y, h, c, okap=.4, szczyt=None, wzdluz=True, naczolek=0): # r: prostokąt; szczyt: barwa ściany szczytowej; naczolek 0..1: skos na końcach
        q = [np.array(v[:2]) for v in list(r.exterior.coords)[:4]]
        if (math.dist(q[0], q[1]) < math.dist(q[1], q[2])) == wzdluz: q = q[1:] + q[:1]
        a, b, d, e = q; L, W = math.dist(a, b), math.dist(b, d); u, v = (b - a) / L, (d - b) / W; ce = (*((a + d) / 2),); w = (ce[0], y - 9, ce[1]); k = h / (W / 2); ins = naczolek * W / 2
        A, B, D, E_ = a - u * okap - v * okap, b + u * okap - v * okap, d + u * okap + v * okap, e - u * okap + v * okap; y0 = y - okap * k; r0, r1 = (a + e) / 2 - u * (okap if not ins else 0) + u * ins, (b + d) / 2 + u * (okap if not ins else 0) - u * ins; T = lambda p, yy: (p[0], yy, p[1])
        s.wiel([T(A, y0), T(B, y0), T(r1, y + h), T(r0, y + h)], c, w=w); s.wiel([T(D, y0), T(E_, y0), T(r0, y + h), T(r1, y + h)], c, w=w)
        if ins: s.wiel([T(B, y0), T(D, y0), T(r1, y + h)], c, w=w); s.wiel([T(E_, y0), T(A, y0), T(r0, y + h)], c, w=w)
        elif szczyt: s.wiel([T(b, y), T(d, y), T((b + d) / 2, y + h)], szczyt, w=w); s.wiel([T(e, y), T(a, y), T((a + e) / 2, y + h)], szczyt, w=w)
        s.plyta(Polygon([A, B, D, E_]), y0, ciem(c, .55), dol=True); return u, v, L, W
    def kopertowy(s, p, y, k, c, okap=.4, hmax=99): # dach wielospadowy: prostokąt dokładnie, inne obrysy pierścieniami od okapu do kalenicy
        for g in czesci(p):
            r = g.minimum_rotated_rectangle; e = list(r.exterior.coords); W = min(math.dist(e[0], e[1]), math.dist(e[1], e[2]))
            if g.area > .87 * r.area and W * k / 2 <= hmax * 1.25: s.dwuspad(r, y, W / 2 * k, c, okap, naczolek=1); continue
            q0 = max(czesci(g.simplify(1.3)) or [g], key=lambda t: t.area).buffer(okap, join_style='mitre'); st = 2.; lv = [(q, 0) for q in czesci(q0)]; T = q0.boundary; H = lambda x, z: y + k * min(hmax / k, T.distance(Point(x, z)))
            for q, _ in lv: s.plyta(q, y, ciem(c, .55), dol=True)
            pts = []
            while lv:
                q, d = lv.pop(); inn = [t for t in czesci(q.buffer(-st, join_style='mitre')) if t.area > .4] if d * k < hmax else []; pts += list(shapely.segmentize(q.exterior, 2.6).coords)[:-1]; [pts.extend(list(h.coords)[:-1]) for h in q.interiors]; lv += [(t, d + st) for t in inn]
                if not inn: # kalenica
                    r2 = q.minimum_rotated_rectangle
                    if r2.geom_type == 'Polygon' and d * k < hmax: f = list(r2.exterior.coords); i = 0 if math.dist(f[0], f[1]) > math.dist(f[1], f[2]) else 1; m0, m1 = np.add(f[i], f[(i + 3) % 4]) / 2, np.add(f[i + 1], f[i + 2]) / 2; w = min(math.dist(f[0], f[1]), math.dist(f[1], f[2])) / 2; L = math.dist(m0, m1); w = min(w, L / 2); pts += [tuple(m0 + (m1 - m0) * t) for t in ((w / L, .5, 1 - w / L) if L > .1 else (.5,)) if q.contains(Point(*(m0 + (m1 - m0) * t)))]
            for t in shapely.delaunay_triangles(shapely.MultiPoint([v[:2] for v in pts])).geoms:
                if q0.contains(t.representative_point()) and t.area > .005: s.wiel([(x, H(x, z), z) for x, z in list(t.exterior.coords)[:3]], c)
    def plaski(s, p, y, c='#6d6b6c', attyka=.5, ca='#b9b5ac', gr=.3):
        s.plyta(p, y + .02, c)
        for q in czesci(p):
            i = q.buffer(-gr, join_style='mitre'); s.sciany(q, y, y + attyka, ca); s.plyta(q.difference(i), y + attyka, ca)
            for t in czesci(i): s.sciany(t, y, y + attyka, ca, wn=True)
    def zapis(s, gb, cx, cz):
        n = len(s.P)
        if not n: return None
        P = np.array(s.P); P[:, 0] -= cx; P[:, 2] -= cz; small = n < 65536
        return dict(n=n, c=len(s.I) * 3, w=int(not small), p=gb.add(np.round(np.column_stack([P, np.zeros(n)]) * 100).clip(-32000, 32000).astype('<i2')), q=gb.add(np.round(np.column_stack([np.array(s.N), np.zeros(n)]) * 127).astype('i1')), k=gb.add(np.array(s.C).astype('u1')), i=gb.add(np.array(s.I).astype('<u2' if small else '<u4')))
class Rama: # układ budynku: środek i kierunek dłuższego boku; W(a, b) -> świat, a wzdłuż, b w poprzek (dodatnie b ku `przod`)
    def __init__(s, p, przod):
        r = p.minimum_rotated_rectangle; q = [np.array(c) for c in r.exterior.coords]; e = [q[1] - q[0], q[2] - q[1]]; s.c = np.array(r.centroid.coords[0]); f = np.array(przod, float); f /= np.linalg.norm(f)
        k = max(range(2), key=lambda i: abs(np.dot(e[i] / np.linalg.norm(e[i]), f))); v = e[k] / np.linalg.norm(e[k]); s.v = v if np.dot(v, f) > 0 else -v; s.u = np.array([-s.v[1], s.v[0]]); s.D, s.L = np.linalg.norm(e[k]), np.linalg.norm(e[1 - k]); s.an = math.atan2(s.u[1], s.u[0])
    def W(s, a, b): return tuple(s.c + s.u * a + s.v * b)
    def pr(s, a0, a1, b0, b1): return Polygon([s.W(a0, b0), s.W(a1, b0), s.W(a1, b1), s.W(a0, b1)])
    def przod(s, n, tol=.7): return np.dot(n, s.v) > tol
