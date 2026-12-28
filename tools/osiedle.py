"""Szeregówki na Liściastej: garaż w przyziemiu, schody na taras, loggie z drewnianą balustradą, brązowa okładzina piętra, ceglane słupki.
Rząd wschodni: jednakowe segmenty z trapezowymi lukarnami. Rząd zachodni: segmenty na przemian wysunięte i cofnięte, z oknami dachowymi."""
import math, random
import numpy as np
from shapely.geometry import Polygon
from bryly import ciem
H1, H2, H3, KD = 2.55, 5.4, 8.2, .56; BRAZ, CIEMNY, DACH, CEGLA, STOPIEN = '#6d3429', '#33261f', '#4b3a35', '#b5663c', '#b9b3a6'
TYNK = ('#ebe8de', '#e6cda8', '#dec789', '#ebe8de', '#e2d3b2')
KRZEWY = [] # żywe krzewy przy szeregówkach: x, z, gatunek, skala; dopisuje je kafel.py do drzew

TY2 = ('#efece4', '#e9e3d2', '#f0ede6', '#e8d6a6', '#efece4', '#e6dccb')
def dom_zach(s, m, n, L, D, d, lus, i, ogr=True):
    """Zachodnia strona Liściastej: skrzydło z garażem i dwoma dużymi oknami (górne wchodzi pod osobny daszek w połaci), obok cofnięta część
    z wejściem pod daszkiem i parą wąskich okien; lus: lustrzany układ co drugi segment. Zwraca (obrys, kolizje, None)"""
    r = random.Random(i * 53 + 11); m, n = np.array(m, float), np.array(n, float); n /= np.linalg.norm(n); R = np.array([n[1], -n[0]]) * (1 if lus else -1); an = math.atan2(R[1], R[0]); h = L / 2; t = TY2[i % 6]; cok = ('#c7a285', '#b98f74', '#cbb397')[i % 3]
    P = lambda a, b: tuple(m + R * a + n * b); T = lambda a, b, y: (P(a, b)[0], y, P(a, b)[1]); nn = tuple(n)
    def B(a0, a1, b0, b1, y0, y1, c, **k): s.pud(*P((a0 + a1) / 2, (b0 + b1) / 2), y0, y1, abs(a1 - a0), abs(b1 - b0), an, c, **k)
    lin = lambda p, q, w, c: s.belka(T(*p), T(*q), w, c)
    G1, H, K, C = 2.7, 7.0, .56, 1.9; al = .1; br = ('#6f3d2c', '#6a4a38', '#7a3a2c')[i % 3]; dt = ('#6b4a3c', '#74523f', '#5d4238')[i % 3]; ra = ('#8f5a34', '#f1efe9', '#8a4a2c')[i % 3]
    F = lambda b: H - K * b if b > -D / 2 else H + K * (D + b); ob = Polygon([P(-h, -D), P(h, -D), P(h, 0), P(al, 0), P(al, -C), P(-h, -C)]); w0 = T(0, -D / 2, 1)
    s.sciany(ob, 0, G1, cok); s.sciany(ob, G1, H, t); B(-h, al, -C - .15, -C, H - .1, F(-C) + .05, t); s.wiel([T(al, 0, H), T(al, -C, H), T(al, -C, F(-C))], t, w=w0)
    B(al - .02, h, 0, .03, G1 - .04, G1 + .04, ciem(cok, .85))
    # skrzydło: garaż z żebrowaną bramą, okno pierwszego piętra, okno pod daszkiem
    gc = (al + h) / 2 + .1; gw = min(1.25, (h - al) / 2 - .25); dg = ('#6b3a2a', '#7b5138', '#8a5a36', '#5b3b30')[i % 4]; B(gc - gw, gc + gw, -.02, .035, 0, 2.2, dg)
    for k in range(9): a = gc - gw + 2 * gw * (k + .5) / 9; B(a - .015, a + .015, .035, .05, 0, 2.2, ciem(dg, .72))
    B(gc - gw - .08, gc + gw + .08, 0, .06, 2.2, 2.3, ciem(cok, .8)); wx = gc - .05
    s.okno(P(wx, 0), nn, 1.4, 3.75, 1.35, 'p', rama=ra, dziel=(1, 0)); s.okno(P(wx, 0), nn, 1.4, 6.02, 1.45, 'p', rama=ra, dziel=(1, 0))
    for y, hh in ((3.75, 1.35), (6.02, 1.45)): # rolety: zamknięte, do połowy albo schowane
        q = r.random()
        if q < .45:
            f = 1 if q < .15 else .4; c = ('#7a4028', '#d8d4c8')[ra == '#f1efe9']; B(wx - .7, wx + .7, .06, .09, y + hh * (1 - f), y + hh, c)
            for z in np.arange(y + hh * (1 - f) + .05, y + hh, .09): B(wx - .7, wx + .7, .09, .1, z, z + .015, ciem(c, .75))
    if r.random() < .5:
        B(wx - .6, wx + .6, .06, .26, 3.6, 3.76, '#6a4a34')
        for a in np.arange(-.5, .55, .2): s.kopula(*P(wx + a, .17), .15, 3.72, .2, ('#d86a9a', '#e79ab8', '#c93a4a')[r.randrange(3)], 5, 2)
    s.tr([T(wx - .95, .02, H - .05), T(wx + .95, .02, H - .05), T(wx + .95, .02, 7.74), T(wx - .95, .02, 7.74)], (n[0], 0, n[1]), '#4a3027'); s.okno(P(wx, .03), nn, 1.4, 6.02, 1.45, 'p', rama=ra, dziel=(1, 0), parapet=False)
    yb = 7.66; b1 = -(yb + .11 - H) / (K - .2)
    s.wiel([T(wx - 1.15, .55, yb), T(wx + 1.15, .55, yb), T(wx + 1.15, b1, yb + .2 * (.55 - b1)), T(wx - 1.15, b1, yb + .2 * (.55 - b1))], dt, w=w0)
    for a in (-.95, .95): s.wiel([T(wx + a, 0, H), T(wx + a, 0, 7.74), T(wx + a, b1, F(b1))], '#4a3027', w=T(wx, -.5, H))
    B(wx - 1.2, wx + 1.2, .5, .62, yb - .1, yb + .03, br); B(wx - 1.15, wx + 1.15, 0, .52, yb - .1, yb - .05, '#4a3027')
    # część cofnięta: para wąskich okien z betonowymi płytami, daszek na słupkach, drzwi
    ec = (-h + al) / 2; pc = ('#cdbb9d', '#c9b48f')[i % 2]
    B(ec - 1.05, ec + 1.05, -C, -C + .04, 5.05, 6.65, pc)
    for y in (5.45, 5.85, 6.25): B(ec - 1.05, ec + 1.05, -C + .04, -C + .05, y, y + .02, ciem(pc, .75))
    for a in (-.42, .42): s.okno(P(ec + a, -C + .05), nn, .52, 5.15, 1.35, 'p', rama=ra, dziel=(0, 0))
    s.drzwi(P(ec - .3, -C), nn, 1, 2.1, ('#6b3d26', '#4a3226', '#7b4a2c')[i % 3], y=.45); s.okno(P(ec + .85, -C), nn, .5, 1.1, 1.2, 'p', rama=ra, dziel=(0, 0))
    for k in range(3): B(ec - 1.1, ec + .5, -C, -C + 1.5 - k * .3, k * .15, (k + 1) * .15, '#a99c8c' if k < 2 else '#b5a896')
    q = [T(-h + .1, -.35, 2.72), T(al - .02, -.35, 2.72), T(al - .02, -C, 3.4), T(-h + .1, -C, 3.4)]; s.wiel(q, dt, w=T(0, -1, 0)); s.wiel([(x, y - .07, z) for x, y, z in q], '#4a3027', w=T(0, -1, 9)); B(-h + .1, al - .02, -.38, -.3, 2.62, 2.74, br); B(-h + .16, -h + .28, -.52, -.4, 0, 2.7, '#5a3a2c')
    if i % 3 == 0: # drewniana krata przy ganku
        for k in range(7): lin((-h + .12, -C + .1 + k * .2, .9), (-h + .12, -C + .1 + k * .2, 2.5), .03, '#6a4028')
        for y in (.9, 1.3, 1.7, 2.1, 2.5): lin((-h + .12, -C + .1, y), (-h + .12, -.4, y), .03, '#6a4028')
    # dach: wspólna kalenica, okap skrzydła niżej, okap części cofniętej wyżej; rynny i rury spustowe
    yk = H + K * D / 2; o1, o2 = .5, -C + .55; w = T(0, -D / 2, H - 9); s.wiel([T(al, o1, F(o1)), T(h, o1, F(o1)), T(h, -D / 2, yk), T(al, -D / 2, yk)], dt, w=w); s.wiel([T(-h, o2, F(o2)), T(al, o2, F(o2)), T(al, -D / 2, yk), T(-h, -D / 2, yk)], dt, w=w); s.wiel([T(-h, -D - .5, F(-D - .5)), T(h, -D - .5, F(-D - .5)), T(h, -D / 2, yk), T(-h, -D / 2, yk)], dt, w=w)
    for k in range(1, 9): b = o1 - k * (D / 2 + o1) / 9; lin((al if b > o2 else -h, b, F(b) + .012), (h, b, F(b) + .012), .045, ciem(dt, .8))
    for a, b in ((h, o1), (-h, o2)): s.wiel([T(a, -D, H), T(a, 0 if a > 0 else -C, F(0 if a > 0 else -C)), T(a, -D / 2, yk)], t, w=T(0, -D / 2, H))
    B(al, h, 0, o1, F(o1) - .1, F(o1) - .05, '#4a3027'); B(-h, al, -C, o2, F(o2) - .1, F(o2) - .05, '#4a3027'); lin((al, o1, F(o1) - .06), (al, o2, F(o2) - .06), .14, '#4a3027'); lin((-h, -D / 2, yk + .04), (h, -D / 2, yk + .04), .18, ciem(dt, .85))
    for a0, a1, b in ((al - .05, h, o1), (-h, al, o2)): s.belka(T(a0, b + .05, F(b) - .03), T(a1, b + .05, F(b) - .03), .13, br)
    ry = lambda a, b0, b1_, y: (lin((a, b1_, y), (a, b0 + .08, y - .55), .09, br), lin((a, b0 + .08, y - .55), (a, b0 + .08, 0), .09, br))
    ry(h - .06, 0, o1, F(o1) - .1); ry(al - .12, -C, o2, F(o2) - .1)
    # komin, antena, talerz
    kb = -D * .32; ck = ('#e2ded4', '#6b4a40', '#dcd7cb', '#e2ded4')[i % 4]; B(-h - .15, -h + .45, kb - .7, kb + .7, F(kb) - .5, yk + .95, ck); B(-h - .22, -h + .52, kb - .77, kb + .77, yk + .95, yk + 1.05, '#8b8781')
    if ck == '#6b4a40':
        for b in np.arange(kb - .6, kb + .65, .15): B(-h + .45, -h + .465, b - .02, b + .02, F(kb) - .3, yk + .95, ciem(ck, .8))
    if i % 3 != 1:
        x, z = P(-h + .15, kb + .4); s.walec(x, z, .02, .02, yk + 1, yk + 1.7, '#8d8d8d', 5)
        if i % 2: c0 = np.array([x, yk + 1.75, z]); v = np.array([n[0] * .85 + R[0] * .2, .45, n[1] * .85 + R[1] * .2]); v /= np.linalg.norm(v); e1 = np.cross(v, [0, 1, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(v, e1); s.wiel([tuple(c0 + (e1 * math.cos(k * math.pi / 6) + e2 * math.sin(k * math.pi / 6)) * .42) for k in range(12)], '#d9d9d6', w=tuple(c0 - v)); s.wiel([tuple(c0 - v * .02 + (e1 * math.cos(k * math.pi / 6) + e2 * math.sin(k * math.pi / 6)) * .42) for k in range(12)], '#a9a9a6', w=tuple(c0 + v))
        else:
            for k in range(5): lin((-h + .15 - .3 + k * .02, kb + .1 + k * .14, yk + 1.65), (-h + .15 + .3 - k * .02, kb + .1 + k * .14, yk + 1.65), .015, '#9a9a9a')
    nt = tuple(-n)
    for y, l in ((.3, ((-1.5, 1.8, 2.1), (1.4, 1.3, 1.3))), (3.4, ((-1.5, 1.5, 1.4), (1.4, 1.5, 1.4))), (5.5, ((-1.5, 1.2, 1.2), (1.4, 1.2, 1.2)))):
        for a, w_, hh in l: s.okno(P(a, -D), nt, w_, y if hh < 2 else .1, hh, 'p', rama=ra)
    v = [tuple(x) for x in list(ob.exterior.coords)[:-1]]; kol = [(v, yk - 1.5)]; G = d - 2.1
    if ogr and G > 2.2: # ogród: klinkierowe słupki, kuta brama wjazdowa, furtka pod ceglanym łukiem, murek z kratą, tuje
        kc = ('#b4553c', '#bb5f42', '#a94c36')[i % 3]; cz = '#1c1d1f'
        def slup(a, hh=1.75):
            s.pud(*P(a, G), 0, hh, .42, .42, an, kc); s.namiot(Polygon([P(a - .25, G - .25), P(a + .25, G - .25), P(a + .25, G + .25), P(a - .25, G + .25)]), hh, .13, ciem(kc, .92), .03); kol.append(([P(a - .22, G - .22), P(a + .22, G - .22), P(a + .22, G + .22), P(a - .22, G + .22)], hh))
            for y in np.arange(.16, hh, .16): B(a - .214, a + .214, G - .214, G + .214, y, y + .018, '#cbb8a4')
        def krata(a0, a1, y0, hh, luk=0):
            k = max(3, round((a1 - a0) / .125)); top = lambda a: hh + luk * math.sin((a - a0) / (a1 - a0) * math.pi)
            for j in range(k + 1): a = a0 + (a1 - a0) * j / k; lin((a, G, y0), (a, G, top(a) + .1), .022, cz)
            for y in (y0 + .08, hh - .22): lin((a0, G, y), (a1, G, y), .04, cz)
            for j in range(6): p, q = a0 + (a1 - a0) * j / 6, a0 + (a1 - a0) * (j + 1) / 6; lin((p, G, top(p)), (q, G, top(q)), .035, cz)
            kol.append(([P(a0, G - .05), P(a1, G - .05), P(a1, G + .05), P(a0, G + .05)], hh))
        g0, g1 = gc - 1.35, min(h - .22, gc + 1.4); slup(g0, 1.85); slup(h - .22 if g1 > h - .5 else g1, 1.85); fu = g0 - 1.25
        if i % 4 != 1: krata(g0 + .21, (g0 + g1) / 2 - .02, .08, 1.5, .0); krata((g0 + g1) / 2 + .02, g1 - .21, .08, 1.5, .0)
        else: # otwarte skrzydła bramy
            for a in (g0 + .22, g1 - .22):
                for j in range(11): b = G - .1 - j * .125; lin((a, b, .08), (a, b, 1.6), .022, cz)
                for y in (.16, 1.28, 1.5): lin((a, G - .1, y), (a, G - 1.35, y), .035, cz)
        slup(fu, 1.95 if i % 2 else 1.75); krata(fu + .21, g0 - .21, .08, 1.45, .12)
        if i % 2: # łuk nad furtką
            am = (fu + g0) / 2; ro = (g0 - fu) / 2 + .2; ri = ro - .4; y0 = 1.85
            for k in range(10):
                f0, f1 = k * math.pi / 10, (k + 1) * math.pi / 10; q = [(ri, f0), (ro, f0), (ro, f1), (ri, f1)]; W = lambda b: [T(am + math.cos(f) * e, G + b, y0 + math.sin(f) * e * .8) for e, f in q]; mid = T(am + math.cos((f0 + f1) / 2) * (ri + .2), G, y0 + math.sin((f0 + f1) / 2) * (ri + .2) * .8)
                A, Z = W(.21), W(-.21); cc = kc if k % 2 else ciem(kc, .9); s.wiel(A, cc, w=mid); s.wiel(Z, cc, w=mid); s.wiel([A[1], A[2], Z[2], Z[1]], cc, w=mid); s.wiel([A[0], A[3], Z[3], Z[0]], cc, w=mid)
        if fu - .3 > -h + .2: B(-h, fu - .21, G - .13, G + .13, 0, .5, kc); B(-h, fu - .21, G - .16, G + .16, .5, .57, ciem(kc, .9)); krata(-h + .05, fu - .21, .57, 1.45)
        s.pud(*P(g0 - .02, G + .25), 1.05, 1.42, .26, .1, an, '#17181a') # skrzynka na listy
        s.plyta(Polygon([P(g0 + .2, .05), P(h - .05, .05), P(h - .05, G + .1), P(g0 + .2, G + .1)]), .112, ('#9a6350', '#b7ada0', '#8f5a4a')[i % 3])
        for j, a in enumerate(np.arange(-h + .55, g0 - .5, .95)): # tuje, świerczek i krzewy za płotem
            q = r.random(); b = G - 1.0 - r.random() * .5
            if q < .5: KRZEWY.append((*P(a, b), 6, 1.5 + r.random() * .9))
            elif q < .68: KRZEWY.append((*P(a, b), 4, 1.3 + r.random() * .5))
            elif q < .8: KRZEWY.append((*P(a, b), 11, .34 + r.random() * .12))
            else: KRZEWY.append((*P(a, b), 5, .7 + r.random() * .4))
    return ob, kol, None

def dom(s, m, n, L, D, d, wsch, wys, i):
    """m, n: środek i normalna frontu, L: szerokość, D: głębokość, d: odległość do jezdni; zwraca (obrys, kolizje, taras do chodzenia)"""
    r = random.Random(i * 31 + 7); m, n = np.array(m, float), np.array(n, float); n /= np.linalg.norm(n); R = np.array([n[1], -n[0]]); an = math.atan2(R[1], R[0]); h = L / 2; t = TYNK[i % 5]; sid = t == TYNK[0]
    if not wsch: # uskok co drugiego segmentu
        D0 = D; D = D - 3.2
        if not wys: m = m - n * 3.2; d += 3.2
        q0, q1 = (.05, 3.2) if not wys else (-D0, -D); s.plyta(Polygon([tuple(m + R * a + n * b) for a, b in ((-h, q0), (h, q0), (h, q1), (-h, q1))]), .03, '#a39a8c' if not wys else '#8b9a5c')
    P = lambda a, b: tuple(m + R * a + n * b); T = lambda a, b, y: (P(a, b)[0], y, P(a, b)[1])
    def B(a0, a1, b0, b1, y0, y1, c, **k): s.pud(*P((a0 + a1) / 2, (b0 + b1) / 2), y0, y1, abs(a1 - a0), abs(b1 - b0), an, c, **k)
    lin = lambda p, q, w, c: s.belka(T(*p), T(*q), w, c)
    al = -h + 3.65 * L / 6.3; ob = Polygon([P(-h, -D), P(h, -D), P(h, 0), P(-h, 0)]); wn = Polygon([P(-h, -D), P(h, -D), P(h, 0), P(al, 0), P(al - 1.05, -1.25), P(-h + .12, -1.25), P(-h + .12, 0), P(-h, 0)])
    s.sciany(ob, 0, H1, ciem(t, .9)); s.sciany(wn, H1, H3, t)
    B(-h, al + .02, -1.25, .12, H2 - .22, H2, '#d8d4c8'); s.plyta(Polygon([P(-h, -1.25), P(al, -1.25), P(al, 0), P(-h, 0)]), H1 + .02, '#b7a48c')
    s.plyta(Polygon([P(-h, -1.25), P(al, -1.25), P(al, .1), P(-h, .1)]), H3 - .03, '#8c7560', dol=True)
    nn = tuple(n); q = np.array(P(al, 0)) - np.array(P(al - 1.05, -1.25)); q /= np.linalg.norm(q); sk = np.array([-q[1], q[0]]); sk = sk if sk @ n > 0 else -sk
    for y in (H1, H2): # loggie: okno, drzwi balkonowe, wąskie okno w skośnej ścianie
        dr = -h + (1.75 if y == H1 else 1.1); ok = -h + (.75 if y == H1 else 2.0)
        if y == H1: s.drzwi(P(-h + 1.35, -1.25), nn, .95, 2.08, ('#4a3226', '#5d3a28', '#3b3f3a')[i % 3], y=y + .03)
        else: s.okno(P(-h + 1.2, -1.25), nn, 1.15, y + .85, 1.35, 'p', parapet=True)
        s.okno(tuple((np.array(P(al - .52, -.62)))), tuple(sk), .95, y + .08 if y == H2 else y + .75, 2.15 if y == H2 else 1.45, 'p', dziel=(0, 0), parapet=False)
    if sid: # biały siding
        for y in np.arange(H1 + .4, H3, .4): B(-h + .12, al - 1.05, -1.25, -1.235, y, y + .03, '#c4c1b6'); B(al, h, 0, .012, y, y + .03, '#c4c1b6') if y < H2 - .2 else None
    B(al, h - .06, 0, .1, H2 - .12, H3, BRAZ if wsch or i % 3 else '#c9a878') # okładzina z desek na piętrze
    for y in np.arange(H2 + .22, H3 - .1, .34): B(al, h - .06, .1, .115, y, y + .035, ciem(BRAZ if wsch or i % 3 else '#c9a878', .72))
    B(h - .1, h, 0, .14, 0, H3, '#5b4a42') # rura spustowa na granicy segmentów
    if i % 2: s.okno(P((al + h) / 2, 0), nn, .5, H1 + 1.3, .6, 'p', dziel=(0, 0))
    bal = '#3d2a22' if i % 4 else '#6a4a36'
    def balustrada(a0, b0, a1, b1, y):
        for k in range(4): lin((a0, b0, y + .28 + k * .22), (a1, b1, y + .28 + k * .22), .08, bal)
        for k in (0, .5, 1): lin((a0 + (a1 - a0) * k, b0 + (b1 - b0) * k, y), (a0 + (a1 - a0) * k, b0 + (b1 - b0) * k, y + 1), .07, bal)
    balustrada(-h + .12, .06, al - .05, .06, H2)
    # garaż i taras nad nim
    g = 1.75; B(-h + .1, al + .05, 0, g - .45, 0, H1 - .2, (ciem(BRAZ, .8), '#d9d4c6', '#a8856a')[i % 3]); B(-h + .1, al + .05, 0, g, H1 - .2, H1, '#cbc6ba'); dg = ('#4c2c22', '#3e332c', '#5a3a2a', '#d9d6cc')[i % 4]; B(-h + .5, al - .4, g - .45, g - .4, 0, 2.15, dg)
    for y in (.5, 1, 1.5): B(-h + .5, al - .4, g - .4, g - .39, y, y + .04, ciem(dg, .7))
    balustrada(-h + .15, g - .06, al, g - .06, H1); balustrada(-h + .15, .05, -h + .15, g - .06, H1)
    if r.random() < .55: # skrzynki z kwiatami
        for a in (-h + .9, (-h + al) / 2, al - .8):
            B(a - .35, a + .35, g, g + .2, H1 + .62, H1 + .8, '#7a4a32'); s.kopula(*P(a, g + .12), .36, H1 + .7, .36, r.choice(('#d9568a', '#e27aa2', '#c93a4a')), 6, 2); s.kopula(*P(a + .2, g + .16), .22, H1 + .62, .28, '#5f8a3a', 5, 2)
    # schody: spocznik przy ścianie i bieg w stronę ulicy
    N = 13; st, w0, w1 = .27, al + .08, al + 1.38; B(w0, w1, 0, 1, 0, H1, STOPIEN); run = min(N, max(8, int((d - 3.2) / st)))
    for k in range(run): y = H1 * (1 - (k + 1) / (run + 1)); B(w0, w1, 1 + k * st, 1 + (k + 1) * st, max(0, y - .5), y, STOPIEN if k % 2 else ciem(STOPIEN, .93))
    e = 1 + run * st
    for a in (w0 + .04, w1 - .04):
        for hh in (.45, .7, .95): lin((a, 1 if a < w0 + .1 else .1, H1 + hh), (a, 1, H1 + hh), .06, bal) if a > w0 + .1 else None; lin((a, 1, H1 + hh), (a, e, hh + .12), .06, bal)
        for k in (0, .5, 1): b = 1 + (e - 1) * k; y = H1 * (1 - k) + .1 * k; lin((a, b, y), (a, b, y + .98), .07, bal)
    # dach
    yk = H3 + KD * D / 2; ok_ = .5; dc = DACH if i % 5 or not wsch else '#7b3329'; tl = (0, H3 - 9, 0); c0 = P(0, -D / 2); w = (c0[0], H3 - 9, c0[1]); F = lambda b: H3 + KD * -b if b > -D / 2 else H3 + KD * (D + b)
    dt = (DACH if wsch else '#7c675c'); s.wiel([T(-h, ok_, H3 - KD * ok_), T(h, ok_, H3 - KD * ok_), T(h, -D / 2, yk), T(-h, -D / 2, yk)], dt, w=w); s.wiel([T(-h, -D - ok_, H3 - KD * ok_), T(h, -D - ok_, H3 - KD * ok_), T(h, -D / 2, yk), T(-h, -D / 2, yk)], ('#6b4a46', DACH, '#8a3a2e')[i % 3], w=w)
    for k in range(1, 7): b = ok_ - k * (D / 2 + ok_) / 7; lin((-h, b, F(b) + .01), (h, b, F(b) + .01), .05, ciem(dt, .82)) # rzędy dachówki
    for a in (-h, h): s.wiel([T(a, 0, H3), T(a, -D, H3), T(a, -D / 2, yk)], t, w=w)
    B(-h, h, ok_ - .02, ok_ + .1, H3 - KD * ok_ - .12, H3 - KD * ok_ + .03, '#4a3a34'); B(-h, h, -.02, ok_, H3 - KD * ok_ - .1, H3 - KD * ok_ - .06, '#6e5344'); lin((-h, -D / 2, yk + .04), (h, -D / 2, yk + .04), .2, ciem(dt, .85))
    if wsch: # trapezowa lukarna
        b0 = -1.35; y0 = F(b0) - .12; y1 = y0 + 1.62; b1 = -(y1 - H3) / KD; q = [T(-2.05, b0, y0), T(2.05, b0, y0), T(1.42, b0, y1), T(-1.42, b0, y1)]; s.tr(q, (n[0], 0, n[1]), ('#ece9e0', '#d8c7a4')[i % 4 == 2])
        for y in (.35, .7, 1.05, 1.4): e_ = 2.05 - .63 * y / 1.62; lin((-e_, b0 + .01, y0 + y), (e_, b0 + .01, y0 + y), .025, '#bdb9ad')
        s.okno(P(0, b0), nn, 1.65, y0 + .5, .82, 'p', parapet=False)
        for k in (-1, 1): s.wiel([T(k * 2.05, b0, y0), T(k * 1.42, b0, y1), T(k * 1.42, b1, y1)], DACH, w=T(0, b0 - 1, y0)); lin((k * 2.12, b0 + .12, y0), (k * 1.47, b0 + .12, y1), .13, '#3b2d29')
        s.wiel([T(-1.6, b0 + .3, y1 - .02), T(1.6, b0 + .3, y1 - .02), T(1.45, b1 - .5, y1 + .16), T(-1.45, b1 - .5, y1 + .16)], DACH); s.tr([T(-1.6, b0 + .3, y1 - .14), T(1.6, b0 + .3, y1 - .14), T(1.6, b0 + .3, y1), T(-1.6, b0 + .3, y1)], (n[0], 0, n[1]), '#3b2d29'); s.tr([T(-1.6, b0 + .3, y1 - .14), T(1.6, b0 + .3, y1 - .14), T(1.5, b0, y1 - .14), T(-1.5, b0, y1 - .14)], (0, -1, 0), '#5a463e')
    nrm = lambda k: tuple(np.array([n[0] * KD * k, 1, n[1] * KD * k]) / math.hypot(1, KD))
    for a, b, k in ([(-1.5, -2.6, 1), (1.3, -3.4, 1)] if not wsch else []) + [(.9, -D + 2.6, -1)]: # okna dachowe
        for o, c, e_, al_ in ((0, '#e9e7e0', .05, 0), (.09, '#5f7f94', .08, 60)): s.tr([T(a - .42 + o, b - .55 + o, F(b - .55 + o) + e_), T(a + .42 - o, b - .55 + o, F(b - .55 + o) + e_), T(a + .42 - o, b + .55 - o, F(b + .55 - o) + e_), T(a - .42 + o, b + .55 - o, F(b + .55 - o) + e_)], nrm(k), c, al_)
    kb = -D * .3; ck = ('#dcd9d0', '#4b4644', '#d3cfc4', '#5b4f4a')[i % 4]; B(h - .3, h + .2, kb - .55, kb + .55, F(kb) - .5, yk + .75, ck); B(h - .36, h + .26, kb - .62, kb + .62, yk + .75, yk + .85, '#8d8a84') # wysoki komin na granicy segmentów
    # tył: okna, drzwi na ogród, balkon
    nt = tuple(-n)
    for y, l in ((.35, ((-1.5, 1.9, 2.1), (1.4, 1.3, 1.3))), (H1 + .7, ((-1.5, 1.6, 1.4), (1.4, 1.5, 1.4))), (H2 + .6, ((-1.5, 1.4, 1.35), (1.4, 1.4, 1.35)))):
        for a, w_, hh in l: s.okno(P(a, -D), nt, w_, y if hh < 2 else .1, hh, 'p')
    # ogródek od ulicy: ceglane słupki, brama albo wolny wjazd, krzewy, kubeł
    G = d - 1.75; kc = (CEGLA, '#c08a4c', '#a9543a')[i % 3]; kol = [(list(ob.exterior.coords)[:4], yk - 1.5), ([P(-h + .1, 0), P(al + .05, 0), P(al + .05, g), P(-h + .1, g)], H1 - .02)]
    if G > e + .1:
        for a in (-h + .28, al - .1, h - .32):
            B(a - .25, a + .25, G - .25, G + .25, 0, 1.55, kc); s.pud(*P(a, G), 1.55, 1.64, .62, .62, an, ciem(kc, .78)); s.namiot(Polygon([P(a - .24, G - .24), P(a + .24, G - .24), P(a + .24, G + .24), P(a - .24, G + .24)]), 1.64, .16, ciem(kc, .9), .04); kol.append(([P(a - .25, G - .25), P(a + .25, G - .25), P(a + .25, G + .25), P(a - .25, G + .25)], 1.7))
            for y in np.arange(.2, 1.5, .26): s.sciany(Polygon([P(a - .255, G - .255), P(a + .255, G - .255), P(a + .255, G + .255), P(a - .255, G + .255)]), y, y + .025, '#cdb9a0')
        def sztachety(a0, a1, c, hh=1.35):
            for y in (.3, hh - .25): B(a0, a1, G - .03, G + .03, y, y + .07, ciem(c, .85))
            k = max(2, round((a1 - a0) / .17))
            for j in range(k): a = a0 + (a1 - a0) * (j + .5) / k; B(a - .03, a + .03, G - .01, G + .05, .08, hh + .05 * (j % 2), c)
            kol.append(([P(a0, G - .06), P(a1, G - .06), P(a1, G + .06), P(a0, G + .06)], hh))
        c = ('#7a3b2c', '#4a3a30', '#8a5236')[(i // 2) % 3]
        if i % 3 == 1: sztachety(-h + .55, al - .36, c) # brama zamknięta; w pozostałych wjazd otwarty
        sztachety(max(al + .16, w1 + .05) if i % 2 else al + .16, h - .58, c)
        s.pud(*P(al + .5, G - .75), 0, 1.02, .55, .62, an, ('#33383a', '#3f5a3a')[i % 2]); s.pud(*P(al + .5, G - .75), 1.02, 1.1, .6, .68, an, '#25292b')
        for j in range(2 + i % 2): # krzewy przy granicy działki
            a, b = h - .55 - .1 * j, 1.2 + (G - 2.2) * (j + .5) / (2 + i % 2)
            if r.random() < .4: KRZEWY.append((*P(a, b), 6, .85 + r.random() * .45)); r.choice((0, 1))
            else: KRZEWY.append((*P(a, b), 5, .6 + r.random() * .2)); r.random(); r.choice((0, 1, 2))
        lin((h - .02, .2, .55), (h - .02, G - .3, .55), .06, '#4a3a30'); lin((h - .02, .2, .9), (h - .02, G - .3, .9), .06, '#4a3a30')
        for j in range(5): b = .3 + (G - .7) * j / 4; lin((h - .02, b, 0), (h - .02, b, 1), .08, '#4a3a30')
        kol.append(([P(h - .06, .2), P(h + .02, .2), P(h + .02, G - .3), P(h - .06, G - .3)], 1))
    v = lambda p: [round(float(x), 2) for x in p]
    return ob, kol, [*v(m), round(float(n[0]), 4), round(float(n[1]), 4), *v((-h + .1, al + .06, g, w0, w1, e, H1))]
