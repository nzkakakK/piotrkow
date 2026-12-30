# Charakterystyczne budynki Piotrkowa: każdy z własną bryłą. Wzorem były zdjęcia, obrysy i dachy z lotu ptaka; tam, gdzie brak zdjęcia, układ okien jest typowy dla epoki.
import math, random, numpy as np
from shapely.geometry import Polygon, Point, LineString, box as sbox
from shapely.affinity import rotate, scale
from shapely.ops import unary_union
from bryly import S, Rama, rgb, ciem, czesci, SZYBA, RAMA, KAMIEN
DACHOWKA, BLACHA, PATYNA, GRAFIT = '#b4552f', '#9fb3c1', '#6f9c8e', '#4a4c50'
def boki(p, kier=None, tol=.75, minL=1.5): # ściany zewnętrzne: (a, b, środek, normalna, długość, kierunek), najdłuższe pierwsze
    o = []; k = None if kier is None else np.array(kier, float) / np.linalg.norm(kier)
    for g in czesci(p):
        q = list(g.exterior.coords); q = q if g.exterior.is_ccw else q[::-1]
        for a, b in zip(q, q[1:]):
            L = math.dist(a[:2], b[:2])
            if L < minL: continue
            u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (u[1], -u[0])
            if k is None or n[0] * k[0] + n[1] * k[1] > tol: o.append((a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), n, L, u))
    return sorted(o, key=lambda t: -t[4])
def na(b, t, d=0): a, _, _, n, L, u = b; return (a[0] + u[0] * t + n[0] * d, a[1] + u[1] * t + n[1] * d) # punkt na ścianie t metrów od początku
def kat(b): return math.atan2(b[5][1], b[5][0])
def napis(s, txt, m, n, y, h, c, bg=None, d=.22, w=None): s.napisy.append([txt, round(m[0] + n[0] * d, 2), round(y, 2), round(m[1] + n[1] * d, 2), round(math.atan2(n[0], n[1]), 3), round(w or len(txt) * h * .78, 2), h, c, bg or 0])
def brama(s, m, n, w, h, c='#d9dcde', szyby=1, opaska=None): # brama segmentowa z rzędem okienek
    s.okno(m, n, w, 0, h, 'p', opaska or '#3b3f42', c, (0, 0), opaska, False, 0); an = math.atan2(n[0], -n[1])
    for i in range(1, 5): s.pud(m[0] + n[0] * .19, m[1] + n[1] * .19, h * i / 5 - .02, h * i / 5 + .02, w - .2, .03, an, ciem(c, .7))
    if szyby:
        for k in range(4): s.okno((m[0] - n[1] * (k - 1.5) * w / 4.4 + n[0] * .1, m[1] + n[0] * (k - 1.5) * w / 4.4 + n[1] * .1), n, w / 4.8, h * .42, h * .32, 'p', ciem(c, .8), SZYBA, (0, 0), None, False, .5)
def godlo(s, m, n, y, an): s.pud(m[0] + n[0] * .06, m[1] + n[1] * .06, y, y + .75, .65, .08, an, '#c4161c'); s.pud(m[0] + n[0] * .11, m[1] + n[1] * .11, y + .15, y + .6, .34, .04, an, '#f4f2ee')
def maszt(s, x, z, h, c='#e9e9e6', flaga=None, an=0):
    s.walec(x, z, .06, .04, 0, h, c, 6)
    if flaga: # pas górny i dolny
        for k, f in enumerate(flaga): s.pud(x + math.cos(an) * .75, z + math.sin(an) * .75, h - .45 * (k + 1), h - .45 * k, 1.4, .03, an, f)
def sprzet(s, p, y, k=8): # kominy i centrale na płaskim dachu
    b = p.bounds; q = p.buffer(-2)
    for _ in range(k * 4):
        x, z = s.r.uniform(b[0], b[2]), s.r.uniform(b[1], b[3])
        if k and q.contains(Point(x, z)): k -= 1; t = s.r.random(); s.pud(x, z, y, y + 1.1 + t * .6, .9 + t, .7 + t * .5, .1, '#9c9a94' if t < .6 else '#c9ccce'); s.pud(x, z, y + 1.1 + t * .6, y + 1.2 + t * .6, 1.1 + t, .9 + t * .5, .1, '#6d6b68')
def kolumna(s, x, z, r, y0, y1, c, glow=KAMIEN): s.pud(x, z, y0, y0 + .3, r * 2.8, r * 2.8, 0, glow); s.walec(x, z, r, r * .86, y0 + .3, y1 - .35, c, 10); s.pud(x, z, y1 - .35, y1, r * 2.9, r * 2.9, 0, glow)
def profil(s, x, z, pts, c, n=12): # hełm z profilu [(promień, wysokość)]
    for (a, b), (d, e) in zip(pts, pts[1:]): s.walec(x, z, a, d, b, e, c, n, gora=False)
def kwadrat(x, z, b, an): return rotate(sbox(x - b / 2, z - b / 2, x + b / 2, z + b / 2), an, use_radians=True)
def helm(s, x, z, b, y, c, k=1., krz=1.6, lat=None): # barokowy hełm: baniasty dół, latarnia, mała bania, iglica i krzyż
    r = b / 2 * 1.08; s.walec(x, z, r * 1.25, r * 1.1, y, y + .35, ciem(c, .85), 8)
    profil(s, x, z, [(r * 1.12, y + .35), (r * 1.08, y + .9 * k), (r * .8, y + 1.7 * k), (r * .5, y + 2.4 * k), (r * .44, y + 2.8 * k)], c); L = y + 2.8 * k
    s.walec(x, z, r * .42, r * .42, L, L + 1.7 * k, lat or ciem(c, .7), 8)
    for i in range(8): a = i * math.pi / 4 + .39; s.okno((x + math.cos(a) * r * .41, z + math.sin(a) * r * .41), (math.cos(a), math.sin(a)), r * .2, L + .25 * k, 1.1 * k, 'a', lat or c, '#23282b', (0, 0), None, False, 0, .03)
    profil(s, x, z, [(r * .56, L + 1.7 * k), (r * .52, L + 2.1 * k), (r * .3, L + 2.7 * k), (r * .1, L + 3.2 * k), (.05, L + 4.6 * k)], c); s.krzyz(x, L + 4.5 * k, z, krz, 0)
def wieza(s, x, z, b, an, h, c, gz=KAMIEN, okna=(), nar=None):
    g = kwadrat(x, z, b, an); s.elewacja(g, 0, h, c, okna, b, gzymsy=[(h - .4, .4, .3, gz)], naroza=nar); s.plyta(g, h, gz); s.kol.append((list(g.exterior.coords)[:-1], h)); return g
# ---------------------------------------------------------------- instytucje i szkoły
def dom(s, p, h, fl, dk=None, sp=None, tynk='#e6e0d0', akcent=None, cokol='#8b8680', rama='#f4f3ef', osie=3.3, okno=(2.1, 1.75), dz=(1, 1), dach=None, przod=(0, 1), wejscie=True, txt=None, tc='#1d3a6b', opaska=None, gz=None, pas=None, liz=None, luk=0, napis_y=None, dol=None, bez=None):
    """Budynek publiczny: pietra równych okien, cokół, gzyms, akcent barwny, wejście z daszkiem i napis od strony `przod`."""
    f = h / fl; ow, oh = okno; pt = []
    for k in range(fl): pt.append((k * f + (f - oh) * .52 + (.12 if k == 0 else 0), oh, ow, 'a' if luk and k < luk else 'p', dict(rama=rama, dziel=dz, opaska=opaska)))
    s.elewacja(p, 0, h, tynk, pt, osie, (cokol, .75), [(h - .3, .3, .18, gz or ciem(tynk, .82))] + ([(f - .12, .16, .09, gz)] if gz else []), pil=liz and (1, .45, liz, h - .3))
    if dol: s.elewacja(p.buffer(.05, join_style='mitre'), .7, f - .1, dol, [pt[0]], osie)
    F = boki(p, przod, .6) or boki(p)
    if akcent: # pionowe pola barwne: klatka schodowa i co kilka osi
        for b in boki(p, None, minL=14):
            k = max(1, round((b[4] - .6) / osie)); st = b[4] / k
            for i in range(1, k, 4): q = na(b, i * st, .03); s.pud(q[0], q[1], f * .98, h - .35, .7, .12, kat(b), akcent)
        for b in boki(p, None, minL=7):
            if b[4] < 18: q = na(b, b[4] * .5, .02); s.pud(q[0], q[1], h - .95, h - .32, b[4] * .98, .1, kat(b), akcent)
    if pas:
        for q in czesci(p.buffer(.06, join_style='mitre')): s.sciany(q, f - .45, f - .1, pas); s.plyta(q, f - .1, pas)
    if sp: s.kopertowy(p, h, dach[1] if dach else .55, dach[0] if dach else (DACHOWKA if dk in (0, 2) else BLACHA if dk in (3, 5) else GRAFIT), .5, 6)
    else: s.plaski(p, h, {5: '#e4e6e6', 3: '#8fa3b0'}.get(dk, '#6d6b6c'), .45, ciem(tynk, .9)); sprzet(s, p, h, int(min(14, p.area / 130)))
    if F and wejscie:
        b = F[0]; k = max(1, round((b[4] - .6) / osie)); st = b[4] / k; i = k // 2; m = na(b, st * (i + .5)); n = b[3]; an = kat(b)
        s.pud(m[0] + n[0] * .06, m[1] + n[1] * .06, 0, min(f, 3.1), 3.4, .14, an, ciem(tynk, .75)); s.drzwi((m[0] + n[0] * .12, m[1] + n[1] * .12), n, 2.2, 2.4, '#3d4449', szklane=True, schody=2)
        s.pud(m[0] + n[0] * 1.2, m[1] + n[1] * 1.2, 3., 3.22, 4.4, 2.4, an, akcent or pas or ciem(tynk, .6))
        for e in (-1.9, 1.9): s.walec(m[0] - n[1] * e + n[0] * 2.2, m[1] + n[0] * e + n[1] * 2.2, .08, .08, 0, 3., '#c9ccce', 8)
        if txt: napis(s, txt, m, n, napis_y or f + (f - oh) * .2, .62, tc, d=.2)
        godlo(s, na(b, max(1, st * (i + .5) - 2.4)), n, 2., an)
def urzad(s, p, h, fl): # Pasaż Rudowskiego 10: szary tynk, cokół z piaskowca, bordowy pas, daszek na dwóch białych słupach, czerwona dachówka
    h = 11; R = Rama(p, (.1, -1)); w = dict(rama='#fbfaf6', dziel=(1, 1), opaska='#d3cec2')
    s.elewacja(p, 0, h, '#c3beb2', [(1.35, 2.05, 1.7, 'p', w), (4.75, 2.05, 1.7, 'p', w), (8.1, 1.8, 1.7, 'p', w)], 3.05, None, [(3.75, .16, .1, '#a9a498'), (h - .45, .45, .42, '#d8d3c7')], naroza='#b4aea1')
    q = p.buffer(.09, join_style='mitre'); s.sciany(q, 0, .85, '#c2b192'); s.plyta(q, .85, '#c2b192'); q2 = p.buffer(.16, join_style='mitre'); s.sciany(q2, .85, 1.15, '#8a2740'); s.plyta(q2, 1.15, '#8a2740')
    for b in boki(p): # okładzina: nieregularne płyty kamienia
        t = .1
        while t < b[4] - .8: d = .5 + s.r.random() * .6; m = na(b, t + d / 2, .1); s.pud(m[0], m[1], .08 + s.r.random() * .1, .42, d - .05, .04, kat(b), ciem('#c9b48c', .82 + s.r.random() * .3)); s.pud(m[0], m[1], .45, .8, d * .8, .04, kat(b), ciem('#bfae90', .82 + s.r.random() * .3)); t += d
    s.kopertowy(p, h, .62, '#b5402a', .7, 6)
    for a in (-17, -9, 3, 12, 19): m = R.W(a, 1.2); s.pud(*m, h + 2, h + 5.6, 1.3, .7, R.an, '#9a5a45'); s.pud(*m, h + 5.6, h + 5.8, 1.5, .9, R.an, '#6b6761')
    b = boki(p, (.1, -1))[0]; n = b[3]; m = na(b, b[4] * .5); an = kat(b); W = lambda a, d: (m[0] + b[5][0] * a + n[0] * d, m[1] + b[5][1] * a + n[1] * d)
    s.pud(*W(0, .12), 0, 3.5, 3.5, .3, an, '#b79c84'); s.drzwi(W(0, .25), n, 2.3, 2.75, '#3a2a25', szklane=True); s.pud(*W(0, 2), 0, .18, 7, 4, an, '#8f8b84')
    for e in (-1.9, 1.9): s.walec(*W(e, 3), .24, .24, .18, 3.05, '#efe9df', 14); s.walec(*W(e, 3), .2, .2, 3.05, 3.4, '#c8ccd0', 14); s.kol.append(([W(e - .25, 2.75), W(e + .25, 2.75), W(e + .25, 3.25), W(e - .25, 3.25)], 3.4))
    for e in (-2.3, 2.3): s.pud(*W(e, 1.9), 3.4, 3.62, .22, 3.9, an, '#4a2623')
    s.pud(*W(0, 3.8), 3.4, 3.62, 4.8, .22, an, '#4a2623')
    for i in range(8): s.pud(*W(0, .4 + i * .45), 3.46, 3.56, 4.5, .07, an, '#5a302b')
    s.wiel([(*W(-1, .4), 0)[:1] + (3.66,) + (W(-1, .4)[1],), (W(1, .4)[0], 3.66, W(1, .4)[1]), (W(1, 3.4)[0], 3.66, W(1, 3.4)[1]), (W(-1, 3.4)[0], 3.66, W(-1, 3.4)[1])], '#b9d3dc')
    godlo(s, W(-2.6, .05), n, 2.4, an)
    for i in range(2): napis(s, ('RADA MIASTA', 'PREZYDENT MIASTA')[i], W(-2.6, .1), n, 2.1 - i * .5, .4, '#ffffff', '#c4161c', d=.06, w=1.3)
    for e in (-1, 1): # poręcze i pochylnia
        s.belka((W(e * 3.4, .7)[0], .95, W(e * 3.4, .7)[1]), (W(e * 9, .7)[0], .95, W(e * 9, .7)[1]), .05, '#c8ccd0'); [s.belka((W(e * t, .7)[0], 0, W(e * t, .7)[1]), (W(e * t, .7)[0], .95, W(e * t, .7)[1]), .05, '#c8ccd0') for t in (3.4, 6.2, 9)]
    napis(s, 'URZĄD MIASTA', W(0, 0), n, 7.55, .75, '#8a2740'); [maszt(s, *W(8 + i * 1.6, 5), 7, flaga=f, an=an) for i, f in enumerate((('#f4f4f4', '#c4161c'), ('#c4161c', '#f1c93b'), ('#1f3f94', '#1f3f94')))]
def straz(s, p, h, fl): # Jagiellońska 11 po przebudowie: limonkowy tynk, oliwkowe obramowania, bramy segmentowe, czerwony napis
    L_, O, C = '#cfd894', '#8c9a4c', '#77803f'; h = 10.7; okno = dict(rama='#fbfbf7', opaska=O, dziel=(1, 0)); K = lambda a: Polygon(a)
    g = K([(2168, 1524), (2166, 1540), (2202, 1549), (2206, 1533), (2195, 1530), (2196, 1523)]).intersection(p.buffer(.5)); w = unary_union([p.intersection(sbox(2196, 1500, 2240, 1570)).difference(g.buffer(.05))]); z_ = p.difference(g.buffer(.05)).difference(w.buffer(.1)).buffer(-.2).buffer(.2)
    F = boki(g, (-.24, .97))[0]; front = lambda n, L, m: ([(4.75, 1.45, 1.5, 'p', okno), (7.9, 1.45, 1.5, 'p', okno)], 2.55) if n[1] > .8 and L > 20 else None
    s.elewacja(g, 0, h, L_, [(1.2, 1.4, 1.5, 'p', okno), (4.75, 1.45, 1.5, 'p', okno), (7.9, 1.45, 1.5, 'p', okno)], 3.2, None, [(h - .25, .3, .3, '#5a4a40')], wyjatki=front)
    k = 7; st = F[4] / k
    for i in range(k): m = na(F, st * (i + .5)); brama(s, m, F[3], 3.9, 3.35, '#e3e6e6', 1, O)
    m = na(F, F[4] / 2); s.pud(m[0] + F[3][0] * .05, m[1] + F[3][1] * .05, 3.75, 4.35, F[4] + .1, .14, kat(F), O); napis(s, 'PAŃSTWOWA   STRAŻ   POŻARNA', na(F, F[4] * .52), F[3], 4.12, 1.05, '#d8232a', d=.3, w=15)
    s.plaski(g, h, '#6e5a50', .2, C)
    if w.area > 5: # wschodnie skrzydło: poziome okna klatki i biura, maszt z anteną
        s.elewacja(w, 0, h + .9, '#b4c077', [(1.3, 1.3, 2., 'p', okno), (4.6, 1.35, 2., 'p', okno), (7.9, 1.35, 2., 'p', okno)], 3.1, (C, .8), [(h + .6, .3, .25, C)]); s.plaski(w, h + .9, '#66676a', .3, C); sprzet(s, max(czesci(w), key=lambda q: q.area), h + .9, 6); c = w.centroid
        for y in range(4): s.belka((c.x, h + .9 + y * 2, c.y), (c.x, h + 2.9 + y * 2, c.y), .18 - y * .03, '#c4c9cb')
        s.pud(c.x, c.y, h + 6, h + 6.2, 1.8, .08, 0, '#c4c9cb'); b = boki(w, (-.24, .97)); b and napis(s, 'KOMENDA MIEJSKA PSP', b[0][2], b[0][3], 4.1, .55, '#d8232a')
    for q in czesci(z_):
        if q.area > 6: s.elewacja(q, 0, 6.6, L_, [(1.3, 1.3, 1.4, 'p', okno), (4.3, 1.3, 1.4, 'p', okno)], 3.2, (C, .5)); s.plaski(q, 6.6, '#6e5a50', .2, C)
def wspinalnia(s): # stalowa wspinalnia na placu za strażnicą, 13 m
    x, z, an = 2189, 1509, .24; W = lambda a, b: (x + math.cos(an) * a - math.sin(an) * b, z + math.sin(an) * a + math.cos(an) * b); c, st = '#6f7b75', '#aeb6ba'
    for y0, y1 in ((0, 2.6), (4.2, 5.9), (7.5, 9.2), (10.8, 11.6)): s.pud(*W(0, 0), y0, y1, 4.6, .25, an, c)
    for a in (-1.95, 0, 1.95):
        for y in (2.6, 5.9, 9.2): s.pud(*W(a, 0), y, y + 1.65, .75 if a else .8, .25, an, c)
    for a in (-2.2, 2.2):
        for b in (0, -2.6): s.belka((*W(a, b)[:1], 0, W(a, b)[1]), (W(a, b)[0], 13, W(a, b)[1]), .16, st)
        for y in (2, 5.3, 8.6, 11.9): s.belka((W(a, 0)[0], y, W(a, 0)[1]), (W(a, -2.6)[0], y, W(a, -2.6)[1]), .1, st); s.belka((W(a, 0)[0], y, W(a, 0)[1]), (W(a, -2.6)[0], min(13, y + 3.2), W(a, -2.6)[1]), .07, st)
    for i, y in enumerate((2.5, 5.8, 9.1, 11.9)):
        s.pud(*W(0, -1.3), y, y + .1, 4.6, 2.6, an, '#8b9396')
        for t in (.55, 1.1): s.belka((W(-2.3, -2.6)[0], y + t, W(-2.3, -2.6)[1]), (W(2.3, -2.6)[0], y + t, W(2.3, -2.6)[1]), .05, st)
        if i: a, b = W(-1.8, -1.6), W(1.6, -1.6); s.belka((a[0], (0, 2.5, 5.8, 9.1)[i], a[1]), (b[0], y, b[1]), .5, '#98a1a4')
    s.pud(*W(0, .8), 12, 12.15, 5.6, 2.2, an, st); s.kol.append(([W(-2.4, -2.8), W(2.4, -2.8), W(2.4, .2), W(-2.4, .2)], 13)); s.plyta(kwadrat(x, z, 11, an), .1, '#c8b283'); s.plyta(Polygon([(2178, 1500), (2214, 1509), (2211, 1524), (2196, 1521), (2174, 1516)]), .07, '#8f8c88')
def policja(s, p, h, fl, front=(0, -1), glowny=False): # Szkolna 30/38: jasnoszary tynk, granatowy pas, ślusarka biała
    dom(s, p, h, fl, 1, None, '#d9d8d2', None, '#6f7278', osie=2.9, okno=(1.75, 1.6), przod=front, wejscie=glowny, pas='#1f3a78', txt=None, liz='#c6c5be')
    for b in boki(p, front, .8)[:1]:
        if glowny: m = na(b, b[4] / 2); n = b[3]; s.pud(m[0] + n[0] * 1.5, m[1] + n[1] * 1.5, 3.25, 3.95, 6.4, .3, kat(b), '#1f3a78'); napis(s, 'POLICJA', (m[0] + n[0] * 1.66, m[1] + n[1] * 1.66), n, 3.6, .6, '#ffffff', '#1f3a78', d=.03, w=3.4); [s.pud(*na(b, b[4] / 2 + e, .4), 2.7, 3.1, .5, .3, kat(b), '#2f6fe0', 255) for e in (-2.4, 2.4)]; [maszt(s, *na(b, b[4] / 2 + 6 + i * 1.5, 3), 7, flaga=f, an=kat(b)) for i, f in enumerate((('#f4f4f4', '#c4161c'), ('#c4161c', '#f1c93b')))]
def dziedziniec(s): # przed sądem: pierścień żywopłotu wokół fontanny, obwódki kwater, ogrodzenie
    import miejsca as MJ
    fx, fz = MJ.FONT
    for g in MJ.SADZ: # niska zimozielona obwódka i krzewy w środku
        ob = g.buffer(-.12).difference(g.buffer(-.6)); [s.bryla(p, 0, .42, '#3f5a2c', wierzch='#4f6d36') for p in (ob.geoms if hasattr(ob, 'geoms') else [ob]) if p.area > .2]
    for a, b in (((2012.6, 932.4), (2022.9, 934.1)), ((2032.3, 935.1), (2044.9, 935.5))): # kute ogrodzenie na cokole po obu stronach bramy
        L = math.dist(a, b); at = math.atan2(b[1] - a[1], b[0] - a[0]); mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; s.pud(mx, mz, 0, .35, L, .35, at, '#cfc8b8', kol=True); [s.pud(mx, mz, y, y + .05, L, .05, at, '#23272a') for y in (.55, 1.45)]
        for i in range(int(L / .16)): t = (i + .5) * .16 / L; s.pud(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .35, 1.6, .035, .035, at, '#23272a')
        for i in range(int(L / 2.6) + 1): t = min(1, i * 2.6 / L); s.pud(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .3, 1.75, .28, .28, at, '#cfc8b8')
    for i in range(22):
        a = i / 22 * math.tau
        if i % 11: s.pud(fx + math.cos(a) * 3.75, fz + math.sin(a) * 3.75, 0, .55, 1.02, .62, a + math.pi / 2, '#3f5a2c', wierzch='#517038')
def sad(s, p, h, fl): # Sąd Okręgowy, Słowackiego 5: jasny tynk, boniowany parter, łukowe okna pierwszego piętra, ryzalit z kolumnami, naczółkiem i rzeźbami w osi dziedzińca
    h = 14.9; c, k = '#e3ddcd', '#f3efe4'; o = dict(rama='#e9e6dd', opaska=k, dziel=(1, 1)); s.elewacja(p, 0, h, c, [(.25, .8, 1.1, 'p', dict(rama='#4a4844', dziel=(1, 0), opaska=None, parapet=False)), (1.9, 2.2, 1.3, 'p', o), (5.8, 3, 1.4, 'a', o), (10.9, 2.3, 1.35, 'p', o)], 3.1, ('#cfc8b8', 1.3), [(4.6, .4, .24, k), (9.8, .2, .14, k), (13.9, .3, .3, k), (14.3, .55, .65, k)], naroza=k)
    for y in (1.75, 2.3, 2.85, 3.4, 3.95, 5.5, 6.2, 6.9, 7.6, 8.3): q = p.buffer(.035, join_style='mitre'); s.sciany(q, y, y + .06, '#c9c2b1')
    s.kopertowy(p, h, .34, '#93aabb', .5, 3.6); an = .1; U, N = (math.cos(an), math.sin(an)), (-math.sin(an), math.cos(an)); W = lambda a, d: (2030.6 + U[0] * a + N[0] * d, 903.4 + U[1] * a + N[1] * d); T = lambda a, y, d: (W(a, d)[0], y, W(a, d)[1])
    r = Polygon([W(-8.4, -3), W(8.4, -3), W(8.4, 1.6), W(-8.4, 1.6)]); s.bryla(r, 0, 15.2, c, wierzch='#93aabb'); s.kol.append((list(r.exterior.coords)[:4], 15))
    for a in (-6.6, -2.1, 0, 2.1, 6.6):
        w = 1.9 if abs(a) > 5 else 1.35
        if a: s.okno(W(a, 1.62), N, w, 1.9, 2.3, 'p', **o)
        s.okno(W(a, 1.62), N, w, 5.8, 3, 'a', **o); s.okno(W(a, 1.62), N, w, 10.9, 2.3, 'p', **o); s.pud(*W(a, 1.68), 9.35, 9.75, w + .5, .14, an, k)
    for a in (-8.1, 8.1): s.pud(*W(a, 1.7), 4.6, 13.6, .7, .3, an, k)
    for a in (-4.3, 4.3): kolumna(s, *W(a, 2.2), .42, 5, 13.5, k)
    for y, q, d in ((4.6, .4, 2.2), (13.6, .35, 2.5), (14.2, .5, 2.9)): s.pud(*W(0, d / 2 + .1), y, y + q, 17.4, d, an, k)
    for a in (-4.3, -2.2, 2.2, 4.3): kolumna(s, *W(a, 3.2), .26, 1, 4.4, k) # portyk z balkonem
    s.pud(*W(0, 2.6), 4.3, 4.8, 10, 2.6, an, k); s.pud(*W(0, 2.7), 0, 1, 10.4, 2.8, an, '#bdb6a8', kol=True)
    for i in range(5): s.pud(*W(0, 4.2 + i * .32), 0, .9 - i * .18, 4, .34, an, '#c9c2b4')
    for i in range(21): s.pud(*W((i - 10) * .48, 3.8), 4.8, 5.6, .14, .14, an, k)
    s.pud(*W(0, 3.8), 5.6, 5.75, 10, .28, an, k)
    for e in (-1, 1): # attyka z tralkami i wazami
        for i in range(8): s.pud(*W(e * (4.9 + i * .42), 2.2), 14.7, 15.6, .16, .16, an, k)
        s.pud(*W(e * 6.4, 2.2), 15.6, 15.8, 3.8, .3, an, k)
        for a in (4.3, 8.3): s.pud(*W(e * a, 2.2), 14.7, 16, .8, .6, an, k); s.walec(*W(e * a, 2.2), .16, .34, 16, 16.7, k, 7); s.kopula(*W(e * a, 2.2), .3, 16.7, .45, k, 7, 3)
    s.wiel([T(-5.4, 14.7, 2.9), T(5.4, 14.7, 2.9), T(0, 17.3, 2.9)], k, w=T(0, 15, -3)); [s.wiel([T(e * 5.7, 14.65, 3.1), T(0, 17.5, 3.1), T(0, 17.5, -1), T(e * 5.7, 14.65, -1)], '#93aabb', w=T(0, 11, 0)) for e in (-1, 1)]
    for a, y, z in ((-1.3, 17, 1.7), (0, 17.5, 2.3), (1.3, 17, 1.7)): s.walec(*W(a, 2), .5, .3, y - .5, y + z * .6, '#d9d2c2', 7); s.kopula(*W(a, 2), .28, y + z * .6, .5, '#d9d2c2', 7, 3)
    s.drzwi(W(0, 1.65), N, 1.7, 3.1, '#4a3323', luk=True, y=1); napis(s, 'SĄD OKRĘGOWY', W(0, 3.95), N, 4.55, .42, '#6a5a3c', d=.1)
    dziedziniec(s); s.walec(2029.1, 920.7, 2.7, 2.7, 0, .7, '#c2bcae', 14, kol=True); s.walec(2029.1, 920.7, 2.4, 2.4, .7, .72, '#7fb4c4', 14); s.walec(2029.1, 920.7, .3, .2, .7, 2.2, '#c2bcae', 8); s.walec(2029.1, 920.7, 1, .2, 2, 2.3, '#c2bcae', 10) # fontanna
    for a in (-4.2, 4.2): q = (2027.6 + a, 934.6 + a * .1); s.pud(*q, 0, 3, 1, 1, an, k, kol=True); s.pud(*q, 3, 3.25, 1.3, 1.3, an, k); s.kopula(*q, .38, 3.35, .75, '#fff6dc', 8, 4)
def przesiadkowe(s, p, h, fl): # Powiatowe Centrum Przesiadkowe: jasne płyty, wąskie wysokie okna, na dachu grafitowy taras, ekran na słupie
    c = '#dcdad2'; s.elewacja(p, 0, 5.6, c, [(1.2, 3, 1.15, 'p', dict(rama='#3a3d42', dziel=(0, 0), nocne=.9))], 2.6, ('#b9b7ae', 1), [(5.2, .4, .06, '#cfcdc4')]); s.plaski(p, 5.6, '#e6e5e0', .3, '#cfcdc4')
    g = p.minimum_rotated_rectangle; b = boki(g, (1, 0), .8)[0]; an = kat(b); q = g.centroid; m, n = b[2], b[3]; G = '#2b2f36'
    s.pud(q.x + n[0] * .5, q.y + n[1] * .5, 8.4, 9.1, b[4] * .72, 12, an, G); s.pud(q.x - n[0] * 1, q.y - n[1] * 1, 5.6, 8.4, b[4] * .5, 7, an, '#4a5a63')
    for a in (-.34, -.12, .12, .34):
        for d in (-5, 6): x, z = q.x + b[5][0] * a * b[4] + n[0] * d, q.y + b[5][1] * a * b[4] + n[1] * d; s.pud(x, z, 5.6, 8.4, .35, .35, an, G)
    W = lambda a, d: (m[0] + b[5][0] * a + n[0] * d, m[1] + b[5][1] * a + n[1] * d); s.drzwi(W(1, .1), n, 2.6, 2.9, G, y=1, szklane=True); s.pud(*W(1, 1.4), 0, 1, 5, 2.6, an, '#c9c7be', kol=True)
    for e in (-1, 1):
        for i in range(5): s.pud(*W(1 + e * (2.7 + i * .34), 1.4), 0, .9 - i * .18, .36, 2.4, an, '#c9c7be')
    napis(s, 'POWIATOWE CENTRUM PRZESIADKOWE', W(0, 0), n, 4.75, .55, '#2b2f36', d=.12)
    x, z = 1625.5, 749; s.pud(x, z, 0, 6.4, .4, .4, .5, G, kol=True); s.pud(x, z, 4.2, 6.7, 4, .4, .5, G); s.pud(x - .1, z + .22, 4.35, 6.55, 3.7, .04, .5, '#f2b6d4', 255)
def zamek(s, p, h, fl): # Zamek Królewski: ceglana wieża mieszkalna, kamienne obramienia, szkarpy, namiotowy dach z patyną
    h = 15.5; c = '#a5492d'; k = '#c9b48c'; o = dict(rama='#4a4440', opaska=k, dziel=(1, 2)); s.elewacja(p, 0, h, c, [(1.6, 1.5, 1.1, 'p', dict(rama='#4a4440', opaska=k, dziel=(1, 1))), (5.2, 2.5, 1.55, 'p', o), (9.4, 2.3, 1.5, 'p', o), (13.1, 1.4, 1.2, 'p', dict(rama='#4a4440', opaska=k, dziel=(1, 1)))], 5.6, ('#8d8478', 1.1), [(4.4, .2, .1, '#8c3c25'), (h - .5, .5, .28, '#8c3c25')])
    for b in boki(p): # pojedyncze drobne okienka i ciemniejsze pasma cegły
        for t, y in ((.36, 6.6), (.66, 11)): s.okno(na(b, b[4] * t), b[3], .45, y, .5, 'p', '#4a4440', '#22282b', (0, 0), k, False, 0)
        for _ in range(26): t, y = s.r.uniform(.6, b[4] - .6), s.r.uniform(1.4, h - 1); m = na(b, t, .015); s.pud(m[0], m[1], y, y + .09, s.r.uniform(.5, 1.6), .03, kat(b), ciem(c, s.r.uniform(.78, 1.16)))
        for e in (.4, b[4] - .4): m = na(b, e, .45); s.pud(m[0], m[1], 0, 6.5, .95, .9, kat(b), ciem(c, .92)); m = na(b, e, .25); s.pud(m[0], m[1], 6.5, 9.5, .9, .5, kat(b), ciem(c, .92), wierzch=k)
    s.namiot(p.minimum_rotated_rectangle, h, 7.2, '#6fb3a5', .8); c_ = p.centroid; s.pud(c_.x, c_.y, h + 5.2, h + 8.4, 1.3, .9, .1, '#8c4a34'); b = boki(p, (0, 1))[0]; s.drzwi(b[2], b[3], 1.5, 2.5, '#4a3324', portal=k, schody=3)
def byki(s, p, h, fl): # Zamek Bykowskich w Bykach, według zdjęć: długi korpus z ugrowym, odpadającym tynkiem, ośmioboczna wieża północna z basztami w narożach, środkowa z szerokim okapem i potrójnymi okienkami, kwadratowy alkierz od południa
    rn = random.Random(1604); c = '#d3b98c'; k = '#bfae8c'; d_ = '#c25a2b'; ra = '#4d3b2e'; O = np.array([-52.5, -2204.8]); d = np.array([-.1468, .9892]); n = np.array([.9892, .1468]); od = math.atan2(d[1], d[0]); Q = lambda a, b: O + d * a + n * b
    duze = dict(rama=ra, opaska=k, dziel=(1, 2)); kraty = dict(rama='#3a3430', opaska=None, dziel=(2, 1), parapet=False, nocne=.05); H = 7.3
    def zuzyty(b, y0, y1, ile, c): # ubytki tynku, cegła, zacieki
        for _ in range(ile):
            t, y, r = rn.uniform(.5, max(.6, b[4] - .5)), rn.uniform(y0 + .2, y1 - .5), rn.random(); w = min(rn.uniform(.5, 2.4), 2 * t, 2 * (b[4] - t)); m = na(b, t, .012); s.pud(*m, y, min(y1 - .4, y + rn.uniform(.3, 1.4)), max(.2, w * (.5 if r < .16 else 1)), .022, kat(b), ciem('#9a5a40', rn.uniform(.85, 1.1)) if r < .16 else ciem(c, rn.uniform(.84, 1.12)))
    korp = Polygon([tuple(Q(a, b)) for a, b in ((3, 0), (77.2, 0), (77.2, 8.9), (3, 8.9))]); s.elewacja(korp, 0, H, c, [(1.15, .75, .8, 'p', kraty), (4.25, 1.75, 1.15, 'p', duze)], 3.45, None, [(H - .38, .38, .24, k)])
    s.dwuspad(korp, H, 4.2, d_, .5, c)
    for b in boki(korp, minL=30):
        zuzyty(b, 0, H, 80, c); s.pud(*na(b, b[4] / 2, .02), 0, .5, b[4], .02, kat(b), ciem(c, .7)); s.pud(*na(b, b[4] / 2, .03), 3.35, 3.47, b[4], .06, kat(b), ciem(c, .9)); m_ = max(1, round((b[4] - .6) / 3.45)); st = b[4] / m_
        for i in range(m_): s.pud(*na(b, st * (i + .5), .14), 6.12, 6.28, 1.75, .3, kat(b), k) # gzymsiki nad oknami piętra
    for t in (8, 16, 22, 41, 47, 54, 61): q = Q(t, 5.6); s.pud(*q, H + 2.4, H + 4.7, .9, .65, od, '#cfc4ae', wierzch='#8f8779')
    # wieża środkowa: na przelot korpusu, płaski dach namiotowy z okapem na ponad metr
    r = Polygon([tuple(Q(a, b)) for a, b in ((25.2, -1.0), (35.4, -1.0), (35.4, 11.2), (25.2, 11.2))]); h2 = 11.3; s.elewacja(r, 0, h2, ciem(c, 1.04), [], 3.4, None, [(H - .1, .14, .08, k), (h2 - .3, .3, .2, k)])
    for b in boki(r):
        zuzyty(b, 0, h2, 16, c); L = b[4]
        for x in (-.85, 0, .85): s.okno(na(b, L / 2 + x), b[3], .55, 8.5, 1.15, 'a', ra, SZYBA, (0, 0), k, False, .2)
        for x in (-2.4, 2.4) if L > 9 else (): s.okno(na(b, L / 2 + x), b[3], 1.15, 4.3, 1.75, 'p', ra, SZYBA, (1, 2), k)
        if L > 9: s.okno(na(b, L / 2), b[3], 1.5, 4.0, 2.2, 'a', ra, SZYBA, (1, 2), k)
        if L > 9: s.drzwi(na(b, L / 2), b[3], 2.1, 2.7, '#4a3324', y=.1, portal='#b3a487', luk=True)
    s.namiot(r, h2, 3.4, d_, 1.25)
    # alkierz południowy z rzędem okien pod dachem
    g = max(czesci(p.intersection(Polygon([tuple(Q(a, b)) for a, b in ((66.6, 4.5), (90, 4.5), (90, 26), (66.6, 26))]))), key=lambda t: t.area).minimum_rotated_rectangle; s.elewacja(g, 0, 10, ciem(c, 1.08), [(1.15, .75, .8, 'p', kraty), (4.4, 1.6, 1.1, 'p', duze), (8.1, .95, .75, 'p', dict(rama=ra, opaska=k, dziel=(0, 1)))], 2.9, None, [(3.4, .14, .08, k), (9.65, .35, .24, k)]); s.namiot(g, 10, 4.2, d_, .55); [zuzyty(b, 0, 10, 14, c) for b in boki(g)]
    # ośmioboczna wieża północna: szeroki cokół, tynk szary, cztery baszty przy skosach
    e = Q(-1.6, 11.8); osm = lambda R: Polygon([(e[0] + math.cos(od + math.pi / 8 + i * math.pi / 4) * R, e[1] + math.sin(od + math.pi / 8 + i * math.pi / 4) * R) for i in range(8)]); w = '#cbc7bc'
    s.elewacja(osm(6.2), 0, 3.3, w, [(1.5, .7, .6, 'p', kraty)], 9, None, []); s.namiot(osm(6.2), 3.3, .9, '#b5552f', .25); s.elewacja(osm(5.4), 3.3, 12.2, w, [(4.6, 1.6, 1.05, 'p', duze), (8.6, 1.6, 1.05, 'p', duze)], 3.4, None, [(11.85, .35, .22, k)]); [zuzyty(b, 3.6, 11.8, 7, w) for b in boki(osm(5.4))]; s.namiot(osm(5.4), 12.2, 5.6, '#a94a2b', .5); s.pud(*e, 17.6, 18.9, .1, .1, 0, '#3a3634')
    for i in (0, 1, 2, 3):
        a = od + math.pi / 4 + i * math.pi / 2; x, z = e[0] + math.cos(a) * 5.1, e[1] + math.sin(a) * 5.1; s.walec(x, z, 1.25, 1.25, 0, 6.7, w, 14, gora=False); s.walec(x, z, 1.55, .05, 6.65, 8.4, '#b5552f', 14, gora=False)
        for q in (-.7, .7): X, Z = x + math.cos(a + q) * 1.26, z + math.sin(a + q) * 1.26; s.pud(X, Z, 4.9, 5.25, .3, .06, a + q + math.pi / 2, '#2c2a28')
def stare(s, p, h, fl): # zapuszczone bloki przy pętli na Wierzejach: szary tynk z zaciekami, łatami i odsłoniętą cegłą, różne okna, papa na dachu
    rn = random.Random(int(p.centroid.x * 7 + p.centroid.y)); c = rn.choice(('#a69d8c', '#a39a90', '#ab9f88')); H = 8.7; s.elewacja(p, 0, H, c, [], 3.3, ('#6d675f', .8), [(H - .3, .3, .22, '#7d776d')])
    for b in boki(p):
        an = kat(b); L = b[4]; n_ = max(1, round((L - .6) / 3.3)); st = L / n_
        for _ in range(int(L * 1.7)): # łaty tynku, cegła, zacieki od rynny i spod parapetów
            t, y, k = rn.uniform(.5, L - .5), rn.uniform(.9, H - .9), rn.random(); m = na(b, t, .012)
            if k < .2: w, g = rn.uniform(.5, 1.7), rn.uniform(.35, 1.2); s.pud(*m, y, min(H - .35, y + g), min(w, 2 * t, 2 * (L - t)), .03, an, ciem('#8c4f3a', rn.uniform(.8, 1.05)))
            elif k < .5: s.pud(*m, y, min(H - .35, y + rn.uniform(.5, 1.8)), min(rn.uniform(.6, 2.2), 2 * t, 2 * (L - t)), .024, an, ciem(c, rn.uniform(.84, 1.13)))
            else: g = rn.uniform(.8, 3.4); s.pud(*m, H - .32 - g, H - .3, rn.uniform(.12, .5), .02, an, ciem(c, rn.uniform(.6, .8)))
        if L < 3: continue
        for f in range(3):
            for i in range(n_):
                t = st * (i + .5); bia = rn.random() < .55; w = 1.45 if (i + f) % 3 else 1.0; y = 1.0 + f * 2.75
                s.okno(na(b, t), b[3], min(w, st - .5), y, 1.35, 'p', '#dcdad2' if bia else rn.choice(('#6b4a32', '#7d7468', '#8a5a3c')), SZYBA, (1, 0), None, True, .45)
                s.pud(*na(b, t + rn.uniform(-.4, .4), .02), max(.8, y - rn.uniform(.5, 1.3)), y - .06, rn.uniform(.3, .9), .02, an, ciem(c, .7))
                if rn.random() < .14 and f: q = na(b, t + .95, .35); s.walec(*q, .3, .3, y + .5, y + .56, '#c9c9c4', 10); s.pud(*na(b, t + .95, .18), y + .5, y + .56, .05, .4, an, '#5c5f62')
        s.pud(*na(b, L / 2, .015), 0, .55, L - .1, .02, an, '#57534c')
    b = boki(p)[0]; s.drzwi(na(b, b[4] * .32), b[3], 1.3, 2.1, '#5a4636', daszek='#6e6a62'); s.drzwi(na(b, b[4] * .72), b[3], 1.3, 2.1, '#6b4a34', daszek='#6e6a62')
    s.plaski(p, H, '#4b4a49', .22, '#7a756c', .2); r = p.minimum_rotated_rectangle.centroid
    for q in ((-3.2, .6), (.4, -1.4), (3, 1.2)): s.pud(r.x + q[0], r.y + q[1], H, H + 1.25, 1.5, .6, kat(b), '#7c4a38', wierzch='#2c2a29'); s.plyta(Point(r.x + q[0], r.y + q[1]).buffer(1.6, quad_segs=3), H + .035, '#2f2e2d'); s.belka((r.x + q[0] + .8, H, r.y + q[1]), (r.x + q[0] + .8, H + 2.6, r.y + q[1]), .05, '#8d9194')
def karczma(s, p, h, fl): # Karczma Pod Dobrym Aniołem: niski budynek z użytkowym poddaszem, wysoki dach z pomarańczowej dachówki, wystawki od strony parkingu
    c = '#ecdcb8'; bal = '#6e4526'; d_ = '#c8602e'; o = dict(rama='#5b3a22', opaska=bal, dziel=(1, 1)); r = p.minimum_rotated_rectangle; e = list(r.exterior.coords); H = 3.5; A = p.area < 230
    s.elewacja(p, 0, H, c, [(.95, 1.45, 1.35, 'p', o)], 2.9, ('#8a7a68', .7), [(H - .28, .28, .12, bal)], naroza=bal)
    u, v, L, W = s.dwuspad(r, H, min(math.dist(e[0], e[1]), math.dist(e[1], e[2])) / 2 * .92, d_, .75, bal, naczolek=.35); f = np.array([-.47, -.88]); v = v if v @ f > 0 else -v; q = np.array([r.centroid.x, r.centroid.y]); an = math.atan2(u[1], u[0])
    for t in ((-.28,) if A else (-.33, 0, .33)): # wystawki z trójkątnym szczytem
        m = q + u * L * t + v * (W / 2 - 1.2); g = Polygon([tuple(m + u * a + v * b) for a, b in ((-1.6, -2.4), (1.6, -2.4), (1.6, 1.25), (-1.6, 1.25))]); s.sciany(g, H - .4, H + 2.3, c); s.dwuspad(Polygon([tuple(m + u * a + v * b) for a, b in ((-1.6, 1.25), (-1.6, -3.6), (1.6, -3.6), (1.6, 1.25))]), H + 2.3, 1.5, d_, .35, bal); s.okno(tuple(m + v * 1.25), tuple(v), 1.3, H + .5, 1.35, 'p', '#5b3a22', SZYBA, (1, 0), bal)
        for a in (-1.5, 1.5): s.pud(*(m + u * a + v * 1.28), H - .3, H + 2.3, .16, .12, an, bal)
    if not A: # ganek z drewnianych słupów i wejście
        m = q + v * (W / 2 + 1.1); s.pud(*m, 0, .18, 5.4, 2.4, an, '#9a8f80'); [s.pud(*(m + u * a + v * .95), .18, 2.7, .2, .2, an, bal, kol=True) for a in (-2.4, -.8, .8, 2.4)]; s.dwuspad(Polygon([tuple(m + u * a + v * b) for a, b in ((-2.7, -1.3), (2.7, -1.3), (2.7, 1.2), (-2.7, 1.2))]), 2.7, 1.1, d_, .3, bal, wzdluz=False); s.drzwi(tuple(q + v * W / 2), tuple(v), 1.5, 2.2, bal, y=.18); napis(s, 'KARCZMA POD DOBRYM ANIOŁEM', q + u * L * -.27 + v * W / 2, v, 2.75, .42, '#5b2f14', '#ead9ae', .3)
    else: napis(s, 'HOTEL  BAR 24H', q + v * W / 2, v, 2.7, .5, '#f3e6c4', '#6e2f1c', .3)
    s.pud(*(q + u * L * .22), H + 2.2, H + 6, 1, .7, an, '#a4553a', wierzch='#8d8a83')
def wielka(s, p, h, fl): # Wielka Synagoga: biały tynk, trójkątne szczyty, wysokie okna łukowe parami pod wspólnym łukiem
    R = Rama(p, (.94, -.33)); w = '#eceae2'; g = '#d9d5c9'; h = 9.6; cg = '#f7f6f1'; s.elewacja(p, 0, h, w, [(.9, 1.5, 1.5, 'p', dict(rama='#3b3a38', dziel=(2, 1))), (4.1, 4.2, 1.5, 'a', dict(rama='#3b3a38', dziel=(2, 3)))], 3.4, ('#c9c5ba', .6), [(3.3, .18, .1, cg), (h - .35, .35, .22, cg)], naroza=cg, wyb=lambda n, L, m: not R.przod(n, .75) and not R.przod(-np.array(n), .75))
    a, b = R.D / 2, R.L / 2; s.dwuspad(Polygon([R.W(-b, -a), R.W(b, -a), R.W(b, a), R.W(-b, a)]).buffer(-.6, join_style='mitre'), h, 6.4, '#8fa6bb', .1, None, wzdluz=True) if R.D > R.L else None
    for e in (1, -1): # szczyty wschodni i zachodni
        v = R.v * e; n = tuple(v); u = np.array([-v[1], v[0]]); m = R.c + v * (R.D / 2 - .35); W = lambda t, d=0.: tuple(m + u * t + v * d); T = lambda t, y, d=0.: (W(t, d)[0], y, W(t, d)[1]); B = R.L / 2 - .4; an = math.atan2(u[1], u[0])
        for d, f in ((.35, 1), (-.15, -1)): s.wiel([T(-B, 0, d), T(B, 0, d), T(B, h + .6, d), T(1.1, h + 7.3, d), T(1.1, h + 8.2, d), T(-1.1, h + 8.2, d), T(-1.1, h + 7.3, d), T(-B, h + .6, d)], w, w=T(0, 5, .1))
        for q in (-1, 1): s.belka(T(q * B, h + .65, .1), T(q * 1.1, h + 7.35, .1), .55, cg); s.pud(*W(q * (B - .1), .1), 0, h + 1.4, .9, .9, an, cg)
        s.pud(*W(0, .1), h + 8.2, h + 8.5, 2.7, .9, an, cg)
        for q in (-1, 1):
            for t in (2.7, 5.1): s.okno(W(q * t, .35), n, 1.55, 4.4, 4.3, 'a', '#3b3a38', dziel=(2, 3), parapet=False); s.okno(W(q * t, .35), n, 1.6, .9, 1.5, 'p', '#3b3a38', dziel=(2, 1))
            for i in range(8): x0, x1 = -2.6 + i * .65, -1.95 + i * .65; f = lambda x: 8.9 + .75 * math.cos(x / 2.6 * math.pi / 2); s.belka(T(q * 3.9 + x0, f(x0), .42), T(q * 3.9 + x1, f(x1), .42), .22, cg)
        for t in (-.42, .42): s.okno(W(t, .35), n, .7, 5.9, 2, 'a', '#3b3a38', dziel=(0, 1), parapet=False)
        s.okno(W(0, .35), n, 1.3, 1, 3.2, 'a', w, ciem(w, .86), (0, 0), None, False, 0); s.pud(*W(0, .4), 3.4, 3.55, 2 * B, .2, an, cg); s.pud(*W(0, .4), h + .2, h + .45, 2 * B, .3, an, cg)
        for t in (-4.2, 0, 4.2): s.okno(W(t, .35), n, .9, h + 1.7, 1.4, 'a', cg, '#2c3134', (0, 0), cg, False, 0)
    s.kol.append((list(p.exterior.coords)[:-1], h + 6))
def mala(s, p, h, fl): w = '#eceae2'; s.elewacja(p, 0, 7.4, w, [(1.2, 1.7, 1.2, 'p', dict(rama='#3b3a38', dziel=(1, 1))), (4.4, 2.2, 1.2, 'p', dict(rama='#3b3a38', dziel=(1, 2)))], 4., ('#c9c5ba', .6), [(7.05, .35, .22, '#f7f6f1')]); s.dwuspad(p.minimum_rotated_rectangle, 7.4, 3, '#8fa6bb', .3, w)
# ---------------------------------------------------------------- kościoły
def nawa(s, p, h, c, okna, osie, dach, k, gz=KAMIEN, cok='#a09a8f', szk=None, hmax=12): s.elewacja(p, 0, h, c, okna, osie, (cok, .8), [(h - .45, .45, .32, gz)], pil=szk); s.kopertowy(p, h, k, dach, .5, hmax)
def bernardyni(s, p, h, fl): # Podwyższenia Krzyża Świętego: biały barok, zielonkawoczarny dach z sygnaturką, wieża od północy
    w = '#efece1'; d = '#56635c'; t = (2106.7, 975.4); nv = p.difference(kwadrat(*t, 7, .1)); nv = max(czesci(nv), key=lambda q: q.area) if nv.area > 20 else p; s.elewacja(p, 0, 11.5, w, [(6.2, 3.1, 1.3, 'a', dict(rama='#5c5a55', dziel=(1, 2), opaska='#f9f7f0'))], 5.2, ('#b5afa2', .8), [(11, .5, .4, '#f9f7f0')], pil=(1, .55, '#f9f7f0', 11)); s.kopertowy(p, 11.5, 1.25, d, .6, 7.4)
    wieza(s, *t, 6.2, .06, 19.5, w, '#f9f7f0', [(6, 2, 1, 'a', dict(rama='#5c5a55')), (11, 1.8, .8, 'a', dict(rama='#5c5a55')), (15.2, 2.6, 1.1, 'a', dict(rama='#5c5a55', szyba='#24282a'))], '#f9f7f0'); s.namiot(kwadrat(*t, 6.2, .06), 19.5, 2.6, d, .5); helm(s, *t, 4, 21, d, 1.25, 1.8); [s.okno((t[0] + n[0] * 3.1, t[1] + n[1] * 3.1), n, 1.7, 17.6, 1.7, 'k', '#2b2b2b', '#e9e4d2', (0, 0), None, False, 1) for n in ((.06, -1), (0, 1), (1, .06), (-1, 0))]
    x, z = 2106.5, 993; s.walec(x, z, 1.4, 1.2, 17, 20, d, 8); helm(s, x, z, 2.1, 20, d, .9, 1.4); s.okno((2106, 1016.1), (0, 1), 1.1, 8, 1.1, 'k', '#5c5a55', dziel=(0, 0)); s.drzwi((2107, 970.1), (0, -1), 1.9, 3, '#4a3324', portal='#e2dccb', luk=True, schody=3)
def klasztor(s, p, h, fl, c='#ece5d2', d='#b9c6c4', k=.75): s.elewacja(p, 0, 7.6, c, [(1.2, 1.6, 1.05, 'p', dict(rama='#6a5a48', opaska='#f7f3e6', dziel=(1, 1))), (4.7, 1.6, 1.05, 'p', dict(rama='#6a5a48', opaska='#f7f3e6', dziel=(1, 1)))], 3.3, ('#a39b8c', .7), [(3.7, .15, .1, '#f7f3e6'), (7.2, .4, .35, '#f7f3e6')]); s.kopertowy(p, 7.6, k, d, .5, 5.2)
def dominikanki_k(s, p, h, fl): klasztor(s, p, h, fl, '#efeadc', '#cf5f2c', .8)
def dominikanki(s, p, h, fl): # Matki Bożej Śnieżnej: jasny tynk, dachówka, kopuła kaplicy od wschodu
    w = '#efeadc'; nawa(s, p, 11, w, [(5.6, 3, 1.25, 'a', dict(rama='#5c5a55', dziel=(1, 2), opaska='#faf7ee'))], 5, '#cf5f2c', 1., '#faf7ee', szk=(1, .5, '#faf7ee', 10.5)); x, z = 2210.5, 924; s.walec(x, z, .95, .85, 16, 18.6, '#5f7a70', 8); helm(s, x, z, 1.7, 18.4, '#5f7a70', .75, 1.2); s.walec(2220.5, 910.5, 3, 3, 0, 6.5, w, 14, kol=True); s.kopula(2220.5, 910.5, 3.3, 6.5, 2.6, '#8a9ca3', 14); s.walec(2220.5, 910.5, .5, .4, 9, 10.2, '#8a9ca3', 8); s.krzyz(2220.5, 10.2, 910.5, 1, 0)
    b = boki(p, (1, 0))[0]; s.drzwi(na(b, b[4] * .75), b[3], 1.7, 2.8, '#4a3324', portal='#d9d0ba', luk=True, schody=2)
def fara(s, p, h, fl): # św. Jakuba: ceglany gotyk, schodkowy szczyt, wieża z blaszaną latarnią
    c, d, k = '#a4553a', '#8a4630', '#e9e2d2'; b = p.bounds; o = dict(rama='#4a3a32', opaska=d, dziel=(1, 3)); nv = p.intersection(sbox(2428, 1040, 2500, 1100)); nv = max(czesci(nv), key=lambda q: q.area); s.elewacja(p, 0, 9.5, c, [(3.4, 4.6, 1.35, 'o', o)], 5.4, ('#8d8478', 1), [(9, .5, .3, d)], pil=(1, .7, d, 8.2))
    R = nv.minimum_rotated_rectangle; s.kopertowy(p.difference(kwadrat(2423.3, 1070.5, 8.6, .08)).buffer(-.05), 9.5, 1.35, '#94523a', .4, 10.5); x0 = 2451.5
    for x in (2428.6, x0): # schodkowe szczyty: zachodni przy wieży i nad łukiem tęczowym
        for i in range(-5, 6): z = 1070.5 + i * 1.35 - (x - 2428) * .02; y = 21.4 - abs(i) * 2.1; s.pud(x, z, 9, y, .7, 1.3, 0, c); s.pud(x, z, y, y + 1.1, .55, .5, 0, k if i % 2 else d); s.pud(x - .37, z, 10, y - .5, .06, .45, 0, k)
    w = (2423.3, 1070.8); g = wieza(s, *w, 8.4, .08, 27, c, d, [(8, 2.2, .8, 'o', dict(rama='#4a3a32', opaska=d)), (15, 1.9, .8, 'o', dict(rama='#4a3a32', opaska=d)), (21.6, 2.8, 1.2, 'a', dict(rama='#4a3a32', szyba='#24282a', opaska=d))]); s.sciany(g.buffer(.06, join_style='mitre'), 19.5, 26.8, '#b56a50'); [s.okno((w[0] + n[0] * 4.27, w[1] + n[1] * 4.27), n, 1.2, 21.6, 2.8, 'a', '#4a3a32', '#24282a', (0, 0), d, False, 0) for n in ((.08, -1), (-.08, 1), (1, .08), (-1, -.08))]
    a = '#b9c1c4'; s.namiot(kwadrat(*w, 8.4, .08), 27, 3.2, a, .5); s.walec(*w, 2.5, 2.3, 28.4, 29.6, a, 8); [s.belka((w[0] + math.cos(i * math.pi / 4) * 1.9, 29.6, w[1] + math.sin(i * math.pi / 4) * 1.9), (w[0] + math.cos(i * math.pi / 4) * 1.9, 32.4, w[1] + math.sin(i * math.pi / 4) * 1.9), .3, '#3d4346') for i in range(8)]; s.walec(*w, 1.2, 1.2, 29.6, 32.4, '#3d4346', 8); profil(s, *w, [(2.7, 32.3), (2.6, 32.8), (2.1, 33.8), (1.2, 34.7), (.8, 35.2), (.8, 36.4), (1.1, 36.5), (.9, 37.3), (.3, 38), (.06, 40.4)], a, 8); s.krzyz(w[0], 40.2, w[1], 1.9, 0); s.drzwi((2419, 1070.5), (-1, 0), 1.9, 3.2, '#4a3324', portal='#cbbd9f', luk=True, schody=3)
    s.walec(2440, 1087, 3.2, 3.2, 0, 8, k, 12); s.kopula(2440, 1087, 3.5, 8, 2.6, a, 12); s.walec(2440, 1087, .7, .6, 10.4, 12.2, k, 8); s.kopula(2440, 1087, .8, 12.2, .8, a, 8); s.krzyz(2440, 13, 1087, 1, 0)
def jezuici(s, p, h, fl): # św. Franciszka Ksawerego: biało-kremowa fasada od Pijarskiej, dwie wieże z hełmami, dachówka
    w, k = '#ede3c8', '#faf6ea'; nawa(s, p, 13, w, [(2.4, 2.6, 1.3, 'a', dict(rama='#5c5a55', opaska=k, dziel=(1, 2))), (8.4, 3, 1.4, 'a', dict(rama='#5c5a55', opaska=k, dziel=(1, 2)))], 5, '#cf6a32', .95, k, szk=(1, .6, k, 12.5), hmax=9)
    for x in (2340.3, 2352.8): wieza(s, x, 1091.4, 6, .04, 24, w, k, [(3, 2.6, 1.1, 'a', dict(rama='#5c5a55', opaska=k)), (10, 2.8, 1.2, 'a', dict(rama='#5c5a55', opaska=k)), (18.2, 3, 1.3, 'a', dict(rama='#5c5a55', szyba='#24282a', opaska=k))], k); helm(s, x, 1091.4, 5.6, 24, '#5d6f6b', 1.45, 2)
    x, z = 2346.5, 1088.3; s.pud(x, z, 0, 17, 7, 1, .04, w); T = lambda a, y: (x + a, y, z - .7); s.wiel([T(-3.8, 17), T(3.8, 17), T(0, 20)], k, w=(x, 17, z + 4)); s.wiel([(x - 3.8, 17, z + .5), (x + 3.8, 17, z + .5), (x, 20, z + .5)], k, w=(x, 17, z - 4)); s.krzyz(x, 20, z, 1.6, 0); s.okno((x, z - .5), (0, -1), 1.8, 9, 3.4, 'a', '#5c5a55', dziel=(1, 2), opaska=k); [kolumna(s, x + e, z - .9, .35, .9, 7, k) for e in (-2.4, 2.4)]; s.pud(x, z - .9, 7, 7.8, 6.2, 1, .0, k); s.drzwi((x, z - .5), (0, -1), 2.2, 3.6, '#4a3324', portal=k, luk=True, schody=4)
def ewangelicy(s, p, h, fl): # kościół ewangelicko-augsburski (popijarski): kremowy klasycyzm, wieża od zachodu, patyna
    w, k = '#ead9ae', '#faf4e2'; d = '#73a18f'; nawa(s, p, 11, w, [(4.4, 3.8, 1.4, 'a', dict(rama='#5c5a55', opaska=k, dziel=(1, 3)))], 5, d, .8, k, szk=(1, .6, k, 10.5), hmax=6); x, z = 2272.2, 921.4; wieza(s, x, z, 5.6, .2, 21, w, k, [(4, 2.6, 1, 'a', dict(rama='#5c5a55', opaska=k)), (15.6, 2.8, 1.2, 'a', dict(rama='#5c5a55', szyba='#24282a', opaska=k))], k); helm(s, x, z, 5.2, 21, d, 1.3, 1.8); b = boki(p, (1, .2))[0]; s.drzwi(b[2], b[3], 2, 3.2, '#4a3324', portal=k, luk=True, schody=3)
def jacek(s, p, h, fl): # św. Jacka i Doroty (podominikański)
    w, k = '#efe9d8', '#faf7ec'; nawa(s, p, 11.5, w, [(5, 4, 1.2, 'o', dict(rama='#5c5a55', opaska=k, dziel=(1, 3)))], 5.4, '#a8543a', 1.05, k, szk=(1, .8, k, 9), hmax=9.5); x, z = 2261.7, 837; s.walec(x, z, 1.2, 1.1, 19, 21.4, '#6fa08f', 8); helm(s, x, z, 2, 21.2, '#6fa08f', .9, 1.4); b = boki(p, (-.3, .95), .6)[0]; s.drzwi(b[2], b[3], 1.9, 3, '#4a3324', portal=k, luk=True, schody=3)
def cerkiew(s, p, h, fl): # Wszystkich Świętych: jasne ściany z pasami, arkadowe gzymsy, ciemne kopuły cebulaste, dzwonnica od Słowackiego
    w, k, d = '#efe6cc', '#fbf8ee', '#2f3436'; c = (1876.3, 892.3); o = dict(rama='#4a3a30', opaska=k, dziel=(1, 2)); s.elewacja(p, 0, 8, w, [(2.6, 3.2, 1.1, 'a', o)], 3.6, ('#c47a62', .8), [(1.9, .14, .08, k), (6, .16, .1, k), (7.3, .7, .35, k)], naroza=k); s.kopertowy(p, 8, .42, d, .4, 2.2)
    for b in boki(p): # fryz arkadkowy
        for i in range(int(b[4] // .9)): m = na(b, (i + .5) * .9, .06); s.okno((m[0], m[1]), b[3], .55, 6.35, .75, 'a', k, ciem(w, .82), (0, 0), None, False, 0, .06)
    def cebula(x, z, r, y, kk=1.): profil(s, x, z, [(r * .95, y), (r * 1.18, y + r * .45), (r * 1.2, y + r * .8), (r * .95, y + r * 1.3), (r * .5, y + r * 1.75), (r * .18, y + r * 2.15), (.05, y + r * 2.8)], d, 14); s.kopula(x, z, r * .16, y + r * 2.75, r * .3, '#d8b04a', 8); s.krzyz(x, y + r * 2.8, z, 1.7 * kk, 0, '#d8b04a'); s.pud(x, z, y + r * 2.8 + .45 * kk, y + r * 2.8 + .55 * kk, .5 * kk, .08, .4, '#d8b04a')
    s.walec(*c, 3.9, 3.9, 8, 13, w, 16); [s.okno((c[0] + math.cos(i * math.pi / 4) * 3.84, c[1] + math.sin(i * math.pi / 4) * 3.84), (math.cos(i * math.pi / 4), math.sin(i * math.pi / 4)), 1, 9, 2.8, 'a', '#4a3a30', dziel=(1, 1), opaska=k, parapet=False) for i in range(8)]; s.walec(*c, 4.3, 4.3, 12.6, 13.2, k, 16); cebula(*c, 3.7, 13.2)
    for e, f in ((-1, -1), (1, -1), (1, 1), (-1, 1)): x, z = c[0] + e * 5.2, c[1] + f * 5.2; g = kwadrat(x, z, 2.4, .1); s.elewacja(g, 7, 11.4, w, [(8.6, 1.9, .9, 'a', dict(rama=k, szyba='#24282a', opaska=k, nocne=0))], 2.4, None, [(11, .4, .25, k)]); s.plyta(g, 11.4, k); cebula(x, z, 1.15, 11.4, .7)
    t = (1876.5, 910.2); g = wieza(s, *t, 5.4, .06, 17, w, k, [(3, 2.8, 1, 'a', o), (12.2, 3, 1.3, 'a', dict(rama=k, szyba='#24282a', opaska=k, nocne=0))], k); s.walec(*t, 2.2, 2.2, 17, 20.2, w, 8); s.walec(*t, 2.5, 2.4, 19.8, 20.3, k, 8); s.walec(*t, 2.5, .35, 20.3, 26.4, d, 8); cebula(*t, .8, 26.2, .9); s.drzwi((t[0], t[1] + 2.75), (0, 1), 1.7, 2.9, '#5e2c1f', portal=k, luk=True, schody=3); s.okno((t[0], t[1] + 2.72), (0, 1), 1.5, 5.6, 1.5, 'k', k, '#b98a4a', (0, 0), k, False, 0)
def krolowa(s, p, h, fl): # Matki Bożej Królowej Polski (os. Wyzwolenia): łamane ściany z pionowymi witrażami, wysoki czerwony dach
    w = '#ece9e1'; s.elewacja(p, 0, 7, w, [(1, 5, .7, 'p', dict(rama='#6a4a3a', szyba='#5a5f86', dziel=(0, 2), nocne=.8))], 2.4, ('#9a6a52', .7), [(6.7, .3, .2, '#a5432f')], minL=.9); r = p.buffer(.3).minimum_rotated_rectangle.buffer(-1.2, join_style='mitre'); s.kopertowy(p.simplify(1.4), 7, 1.05, '#b5452f', .5, 9.5)
    for i in range(5): x = -35 + 3 + i * 4.3 + 1; z = 1084 - abs(i - 2) * .6; y = 13.5 - abs(i - 2) * 2.4; s.wiel([(x - 2.2, 0, z), (x + 2.2, 0, z), (x + 2.2, y - 3, z), (x, y, z), (x - 2.2, y - 3, z)], w, w=(x, 3, z - 5)); s.wiel([(x - 2.3, y - 3, z + .1), (x, y + .1, z + .1), (x, y + .1, z - 6), (x - 2.3, y - 3, z - 6)], '#b5452f', w=(x, 0, z)); s.wiel([(x + 2.3, y - 3, z + .1), (x, y + .1, z + .1), (x, y + .1, z - 6), (x + 2.3, y - 3, z - 6)], '#b5452f', w=(x, 0, z)); s.okno((x, z), (0, 1), 1.1, 3.2, y - 7, 'p', '#6a4a3a', '#5a5f86', (0, 2), None, False, 1); s.drzwi((x, z), (0, 1), 1.8, 2.5, '#6a3f2a') if i in (1, 2, 3) else 0
    s.krzyz(-22.4, 13.6, 1083, 3, 0)
def milosierdzia(s, p, h, fl):
    w = '#efe4cb'; nawa(s, p, 8.5, w, [(2.4, 4.4, 1.2, 'a', dict(rama='#6a4a3a', szyba='#55608a', opaska='#fbf6ea', dziel=(1, 2), nocne=.7))], 4.4, '#b8584c', .8, '#fbf6ea', szk=(1, .5, '#fbf6ea', 8), hmax=8.5); x, z = 868, -704; g = wieza(s, x, z, 5, -.5, 19, w, '#fbf6ea', [(3, 2.4, 1, 'a', dict(rama='#6a4a3a')), (13.6, 3.2, 1.4, 'a', dict(rama='#6a4a3a', szyba='#24282a', nocne=0))], '#fbf6ea'); s.namiot(g, 19, 7, '#b8584c', .3); s.krzyz(x, 25.8, z, 2, 0); b = boki(p, (-.5, .87), .5) or boki(p); s.drzwi(b[0][2], b[0][3], 2.4, 3.2, '#5a3a28', portal='#fbf6ea', luk=True, schody=3)
def bolesna(s, p, h, fl): # Matki Bożej Bolesnej: namiotowy dach opadający ku ziemi, wysoki krzyż
    w = '#e6dfcf'; s.elewacja(p, 0, 5.5, w, [(1, 3.6, 1.6, 'p', dict(rama='#5a4a3e', szyba='#56628c', dziel=(1, 2), nocne=.7))], 3.6, ('#8b7a68', .7), [(5.2, .3, .3, '#6b5a4c')]); q = p.convex_hull.simplify(1.2); o = (2531.5, 1690.5); e = list(q.exterior.coords)
    for a, b in zip(e, e[1:]): s.wiel([(a[0], 5.4, a[1]), (b[0], 5.4, b[1]), (o[0], 17, o[1])], '#5f6b66', w=(o[0], 0, o[1]))
    s.plyta(q, 5.4, '#4d5652', dol=True); s.belka((o[0], 16.6, o[1]), (o[0], 24, o[1]), .3, '#7d8488'); s.belka((o[0] - 1.6, 21.6, o[1]), (o[0] + 1.6, 21.6, o[1]), .28, '#7d8488'); b = boki(p, (-.8, .5), .5); b and s.drzwi(b[0][2], b[0][3], 2.6, 2.8, '#5a3a28', szklane=True, daszek='#6b5a4c')
def nmp(s, p, h, fl): w = '#f2ecdc'; nawa(s, p, 5.4, w, [(1.8, 2.4, .95, 'a', dict(rama='#6a4a3a', opaska='#fffaf0', dziel=(1, 1)))], 3.4, '#cf6233', 1.1, '#fffaf0', hmax=5); s.walec(2396, 1698.5, .8, .7, 9.6, 11.6, '#6f7f78', 8); helm(s, 2396, 1698.5, 1.4, 11.4, '#6f7f78', .7, 1.1); s.drzwi((2387, 1697.4), (-1, .1), 1.4, 2.4, '#4a3324', portal='#e2d9c4', luk=True)
def albert(s, p, h, fl): nawa(s, p, 6.2, '#eee6d4', [(1.7, 3, 1.1, 'a', dict(rama='#6a4a3a', szyba='#5a648c', dziel=(1, 2)))], 3.8, '#8d4a40', .85, '#fbf5e8', hmax=7); s.krzyz(5379, 12.6, 718, 2.2, 0); b = boki(p, (1, 0), .6)[0]; s.drzwi(b[2], b[3], 2, 2.8, '#5a3a28', portal='#fbf5e8', luk=True, schody=2)
def budowa_jp2(s, p, h, fl): # św. Jana Pawła II: surowe mury z bloczków, gotowy grafitowy dach
    s.elewacja(p, 0, 8, '#c9c6bd', [(1.2, 4.6, 1.4, 'o', dict(rama='#8f8b82', szyba='#2a2d30', dziel=(0, 0), nocne=0))], 4.2, None, [(3.2, .3, .02, '#a8a49a'), (7.6, .4, .05, '#a8a49a')]); s.kopertowy(p, 8, 1.1, '#4b5058', .5, 7.5); s.krzyz(212, 15.4, 405, 2.4, 0)
# ---------------------------------------------------------------- hale, pływalnie, handel
def targowa(s, p, h, fl): # Hala Targowa: wyższa nawa z doświetlem i rdzawym dachem, płaskie nawy boczne, jasne ściany szczytowe
    w, k = '#e8dfc8', '#f7f2e2'; o = dict(rama='#5d4a3a', dziel=(3, 1), opaska=k); s.elewacja(p, 0, 5.6, w, [(.7, 3.6, 2.6, 'p', dict(rama='#5d4a3a', dziel=(2, 1), opaska=k, nocne=.8))], 4.2, ('#8b8478', .6), [(5.2, .4, .3, k)], pil=(1, .6, k, 5.2)); s.plaski(p, 5.6, '#686a6e', .4, k); x, z = 1779, 1348.5; n = rotate(sbox(x - 6, z - 27, x + 6, z + 27), 1.5); s.elewacja(n, 5.6, 9, w, [(6.4, 1.8, 3.2, 'p', dict(rama='#5d4a3a', dziel=(4, 0), nocne=.6))], 3.8, None, [(8.7, .3, .25, k)]); s.dwuspad(n, 9, 2.6, '#7e4a30', .4, w)
    for e, zz in ((-1, 1314.6), (1, 1382.6)): # wejścia pod łukiem
        xx = 1779 + (zz - 1348.5) * -.026; s.pud(xx, zz - e * 2, 0, 10.6, 13, 4, .026, w); s.pud(xx, zz - e * 2, 10.6, 11, 13.8, 4.8, .026, k); s.okno((xx, zz), (0, e), 6.4, .2, 7.6, 'a', '#5d4a3a', dziel=(5, 3), opaska=k, parapet=False, nocne=1); [s.pud(xx + q, zz + e * .1, 0, 10.6, .8, .4, .026, k) for q in (-6, -4.2, 4.2, 6)]; s.drzwi((xx, zz + e * .1), (0, e), 2.6, 2.6, '#5d4a3a', szklane=True); napis(s, 'HALA TARGOWA', (xx, zz), (0, e), 9.1, .85, '#7a2f22')
        for q in (-3.4, 3.4): s.pud(xx + q, zz + e * .55, 3.5, 3.75, .22, .5, 0, '#2f3336'); s.pud(xx + q, zz + e * .72, 3.42, 3.5, .3, .3, 0, '#ffe2b0', 255) # kinkiety przy portalu
        for i, q in enumerate((-10.5, -7.6, 7.6, 10.5)): # stragany z markizami w pasy, skrzynki z warzywami
            z_ = zz + e * 3.2; kol = ('#a8322c', '#2f6a45', '#c08a2a', '#31577f')[i]
            for a in (-1.15, 1.15):
                for b_ in (-.8, .8): s.walec(xx + q + a, z_ + b_, .03, .03, 0, 2.35, '#8d9396', 5)
            for j in range(6): s.pud(xx + q - 1.12 + j * .45, z_, 2.35, 2.42, .45, 2.1, 0, kol if j % 2 else '#ece5d4')
            s.pud(xx + q, z_, .72, .8, 2.3, 1.1, 0, '#8a6a45'); s.pud(xx + q, z_, .1, .72, 2.2, 1., 0, '#6e543a')
            for j, c_ in enumerate(('#b8432e', '#6f8f3a', '#d0a03a', '#7a4a7a')): s.pud(xx + q - .82 + j * .55, z_ + e * .1, .8, .95, .48, .7, 0, '#a5814f'); s.pud(xx + q - .82 + j * .55, z_ + e * .1, .95, 1.02, .4, .6, 0, c_)
    for i in range(6): s.walec(1779 + (i % 2 * 2 - 1) * 9.5, 1328 + i * 8, .45, .45, 5.6, 6.5, '#a4a9ab', 10); s.walec(1779 + (i % 2 * 2 - 1) * 9.5, 1328 + i * 8, .6, .2, 6.5, 6.85, '#8d9396', 10)
def relax(s, p, h, fl): # hala sportowa: blacha trapezowa, pas okien pod dachem, świetliki
    a = p.intersection(rotate(sbox(2218, 1300, 2280, 1362), 12, origin=(2240, 1334))); a = max(czesci(a), key=lambda q: q.area); b = p.difference(a.buffer(.05)); s.elewacja(a, 0, 10, '#d8d4c6', [(6.6, 1.7, 99, 'p', dict(rama='#4f5a50', dziel=(5, 0), nocne=.7))], 6, ('#8a857c', 1.2), [(9.6, .4, .15, '#3f7a4e'), (5.9, .3, .05, '#3f7a4e')], pil=(1, .5, '#bdb9ab', 9.6)); s.plaski(a, 10, '#6b6e73', .4, '#3f7a4e')
    for i in range(12): s.pud(2224 + i * 2.6, 1326 + i * .55, 10, 10.8, 1.9, 1.5, .2, '#cfdde2', 60)
    for q in czesci(b):
        if q.area > 25: s.elewacja(q, 0, 7, '#e6dfc9', [(1.1, 1.7, 2, 'p', dict(dziel=(1, 0))), (4.3, 1.7, 2, 'p', dict(dziel=(1, 0)))], 3.1, ('#8a857c', .7), [(6.7, .3, .15, '#3f7a4e')]); s.plaski(q, 7, '#6b6e73', .3)
    f = boki(p, (-1, 0), .7)[0]; s.drzwi(f[2], f[3], 3, 2.6, '#3f4a42', szklane=True, daszek='#3f7a4e'); napis(s, 'HALA RELAX', f[2], f[3], 6.1, .8, '#3f7a4e')
def plywalnia(s, p, h, fl): # Belzacka 106: biała hala basenowa, granatowy walec zjeżdżalni w narożniku, szklany parter
    c = (66.5, 1185.3); w = '#eef0ef'; hala = p.difference(Point(c).buffer(8.4)); hala = max(czesci(hala), key=lambda q: q.area); s.elewacja(hala, 0, 8.6, w, [(.7, 3.1, 99, 'p', dict(rama='#e6e9ea', dziel=(2, 0), nocne=.9)), (5.4, 1.5, 99, 'p', dict(rama='#e6e9ea', dziel=(2, 0), nocne=.7))], 4.2, ('#2f5fa8', .55), [(4.2, .55, .08, '#2f5fa8'), (8.2, .4, .2, '#2f5fa8')], pil=(1, .4, '#c9d0d2', 8.2)); s.plaski(hala, 8.6, '#eceeed', .35, '#d5dadb')
    e = scale(Point(c).buffer(1, 10), 7.8, 10.4); s.elewacja(e, 0, 13, '#23407c', [(1, 10.5, 1.15, 'p', dict(rama='#d6dcdf', szyba='#5d86a8', dziel=(0, 5), nocne=.95))], 2.6, None, [(12.6, .4, .3, '#e9ecec')], minL=1.2); s.plyta(e, 13, '#8d9396'); s.plyta(scale(e, .8, .8), 13.1, '#7b8184')
    for i in range(40): # żółta rura zjeżdżalni widoczna nad dachem hali
        a0, a1 = i * .42, (i + 1) * .42; f = lambda a, i: (c[0] + 9.5 + math.cos(a) * 2.6, 13.6 - i * .11, c[1] + 6 + math.sin(a) * 2.6); s.belka(f(a0, i), f(a1, i + 1), .9, '#e9b820') if i < 36 else 0
    b = boki(hala, (0, -1), .7)[0]; s.drzwi(b[2], b[3], 4, 2.7, '#2f5fa8', szklane=True, daszek='#2f5fa8'); napis(s, 'PŁYWALNIA', b[2], b[3], 7.5, 1.1, '#2f5fa8'); napis(s, 'OSiR', (c[0] - 7.9, c[1]), (-1, 0), 10.6, 2, '#ffffff', d=.25)
def szpital(s, p, h, fl): dom(s, p, h, 5, 1, None, '#e4e6e0', '#3f8f8a', '#7f8486', osie=3.1, okno=(2.2, 1.7), pas='#3f8f8a', przod=(0, 1), txt='SZPITAL WOJEWÓDZKI', tc='#c4161c', napis_y=4.3)
def poczta(s, p, h, fl): dom(s, p, 11.5, 3, 1, None, '#d9cfb8', None, '#7c756b', rama='#5a4636', osie=3.4, okno=(1.7, 2), opaska='#ece4d0', gz='#ece4d0', przod=(0, 1), txt='POCZTA POLSKA', tc='#c4161c', dol='#b9ad95')
def krol_straz(s, p, h, fl): dom(s, p, 7.6, 2, 0, True, '#e8d9b4', None, '#8b8274', rama='#fbfaf6', osie=3, okno=(1.15, 1.75), opaska='#faf3e0', gz='#faf3e0', przod=(0, 1), txt='STRAŻ MIEJSKA', tc='#1f3a78', dach=('#b5552f', .7))
def I(**k): return lambda s, p, h, fl, dk=None, sp=None: dom(s, p, h, fl, dk, sp, **k)
# ---------------------------------------------------------------- wykaz: punkt na budynku -> model
def mediateka(s, p, h, fl): # Mediateka 800-lecia: przesunięte grafitowe segmenty, od zachodu i południa szklana kurtyna z czarnym podziałem, na dachu rozchodnik i niebieskie świetliki
    H = 10.2; G = '#33363b'; s.sciany(p, 0, H, G); s.plaski(p, H, '#6e6238', .45, '#8f9395', .35); bl = boki(p, None, minL=.4); rn = random.Random(800); w0 = None
    for b in bl:
        a, _, m, n, L, u = b; szklo = n[0] < -.75 and L > 2 or n[1] > .75 and L > 3 or L < 3; k = max(1, round(L / 2.5)); an = kat(b)
        if szklo:
            R = (.12, 1.75, 3.5, 4.7, 6.3, 8, 9.8)
            for i in range(k):
                q0, q1 = na(b, L * i / k, .1), na(b, L * (i + 1) / k, .1)
                for y0, y1 in zip(R, R[1:]): s.tr([(q0[0], y0, q0[1]), (q1[0], y0, q1[1]), (q1[0], y1, q1[1]), (q0[0], y1, q0[1])], (n[0], 0, n[1]), rn.choice(('#3f5f6a', '#4a6f7c', '#5b8796', '#37525c', '#6f9dac')), 95)
                s.pud(*na(b, L * i / k, .14), 0, 9.9, .09, .12, an, '#1d1f22')
            for y in R: s.pud(*na(b, L / 2, .14), y - .035, y + .035, L, .1, an, '#1d1f22')
        else:
            for i in range(1, k): s.pud(*na(b, L * i / k, .02), 0, H, .05, .06, an, '#25272b')
            for i in range(k // 3): s.okno(na(b, L * (i + .5) / (k // 3)), n, 1.1, .8, 8.2, 'p', '#1d1f22', '#4a6f7c', (0, 4), None, False, .8)
    zach = sorted([b for b in bl if b[3][0] < -.75 and b[4] > 6], key=lambda b: b[2][1])
    if len(zach) > 1:
        a, b = zach[0], zach[-1]; napis(s, 'MEDIATEKA 800-LECIA', na(b, b[4] * .42), b[3], 8.9, 1.25, '#f4f4f0', d=.3); napis(s, 'MIEJSKA BIBLIOTEKA PUBLICZNA', na(b, b[4] * .42), b[3], 4.1, .7, '#f4f4f0', d=.3)
        d = na(a, (0 if a[0][1] > a[1][1] else a[4]) + (2.6 if a[0][1] > a[1][1] else -2.6), .1); s.drzwi(d, a[3], 3.2, 2.9, '#1d1f22', szklane=True)
        q = na(a, a[4] * .55, 3); s.pud(*q, .5, 2.9, 2.6, 1, kat(a), '#4a4e57', kol=True); s.belka((q[0] - .9, 0, q[1]), (q[0] - .9, .6, q[1]), .1, '#1d1f22'); s.belka((q[0] + .9, 0, q[1]), (q[0] + .9, .6, q[1]), .1, '#1d1f22'); s.napisy.append(['WRZUTNIA KSIĄŻEK', round(q[0] + a[3][0] * .54, 2), 2, round(q[1] + a[3][1] * .54, 2), round(math.atan2(a[3][0], a[3][1]), 3), 2, .25, '#ffffff', 0])
    for x0, z0, x1, z1 in ((2797.4, 958, 2801.8, 990), (2805.8, 960.5, 2810.5, 988.5), (2812.4, 941, 2817.6, 973), (2823.5, 951.5, 2828.8, 983), (2829.8, 934.8, 2833, 954.5)): # świetliki
        L = math.dist((x0, z0), (x1, z1)); an = math.atan2(z1 - z0, x1 - x0); s.pud((x0 + x1) / 2, (z0 + z1) / 2, H, H + 1, L, 2.7, an, '#8f9395', wierzch='#3f86c4')
        for i in range(1, int(L // 2.2)): t = i / (L // 2.2); s.pud(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, H + 1, H + 1.06, .1, 2.7, an, '#cfd8dc')
def estrada(s, p, h, fl): # scena amfiteatru: podest, tylna ściana, słupy i ciemny dach, otwarta na widownię
    s.bryla(p, 0, .9, '#8a6f5c', wierzch='#9b8468'); s.kol.append((list(p.exterior.coords)[:-1], 6)); c = p.centroid; r = list(p.exterior.coords); s.bryla(p.buffer(.8, join_style='mitre'), 5.4, 5.9, '#4d5257', wierzch='#3f4246', dol=True)
    for a, b in zip(r, r[1:]):
        L = math.dist(a, b); mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if L < .5: continue
        if (mx - c.x) + (mz - c.y) * 1.2 > -1: s.pud(mx, mz, .9, 5.4, L, .3, math.atan2(b[1] - a[1], b[0] - a[0]), '#8a6f5c')
        else: s.walec(*a[:2], .16, .16, .9, 5.4, '#d5d8d6', 7)
OB = [(-53, -2170, byki), (5249.6, 1268.6, stare), (5256.6, 1295.7, stare), (5289.8, 1264.5, stare), (5137.5, 1752, karczma), (5151, 1745, karczma), (1953.5, 1031, estrada), (1613, 732, przesiadkowe), (2813, 962, mediateka), (1863, 1394, urzad), (2195, 1534, straz), (2033, 897, sad), (2650, 915, zamek), (2709, 863, wielka), (2720, 881, mala), (2107, 994, bernardyni), (2068, 992, klasztor), (2191, 865, dominikanki_k), (2210, 920, dominikanki), (2444, 1069, fara), (2347, 1107, jezuici), (2285, 923, ewangelicy), (2261, 832, jacek), (1876, 893, cerkiew),
    (-25, 1062, krolowa), (853, -698, milosierdzia), (2530, 1690, bolesna), (2397, 1698, nmp), (5379, 718, albert), (212, 405, budowa_jp2), (1783, 1348, targowa), (2237, 1334, relax), (78, 1202, plywalnia), (3563, -135, szpital), (1786, 905, poczta), (1717, 900, krol_straz),
    (1104, 670, lambda s, p, h, fl: policja(s, p, 13.2, 4, glowny=True)), (1134, 670, lambda s, p, h, fl: policja(s, p, 13.2, 4)), (1071, 688, lambda s, p, h, fl: policja(s, p, h, fl)), (1124, 700, lambda s, p, h, fl: policja(s, p, h, fl)), (1084, 727, lambda s, p, h, fl: policja(s, p, h, fl, (0, 1)))]
# zespoły: wszystkie budynki o polu ponad 90 m² w promieniu r dostają wspólny charakter; napis trafia na największy albo najbliższy punktowi
ZESP = [(1971, 1230, 48, I(tynk='#d6d5c6', cokol='#8f8d85', osie=3.1, okno=(2.2, 1.85), liz='#c4c3b4', przod=(-1, 0), txt='SZKOŁA PODSTAWOWA NR 10', pas='#8fb04a')), (151, 1225, 62, I(tynk='#ecebe6', akcent='#e0a126', cokol='#6f7276', osie=3, okno=(2.2, 1.8), przod=(0, -1), txt='SZKOŁA PODSTAWOWA NR 12')),
    (400, 460, 75, I(tynk='#efe3bf', akcent='#d07a2d', cokol='#857a6c', osie=3.2, okno=(2.3, 1.8), przod=(0, -1), txt='SZKOŁA PODSTAWOWA NR 2')), (1185, -235, 62, I(tynk='#e9dcc0', akcent='#5b9a62', cokol='#7f7a70', osie=3.2, okno=(2.3, 1.8), przod=(1, 0), txt='SZKOŁA PODSTAWOWA NR 3')),
    (2755, 497, 62, I(tynk='#e7e2d2', akcent='#3f79b0', cokol='#7d7a74', osie=3.2, okno=(2.3, 1.8), przod=(-.55, .83), txt='SZKOŁA PODSTAWOWA NR 5')), (3262, 1340, 50, I(tynk='#e8d6b4', akcent='#a34d36', cokol='#7f7568', osie=3.1, okno=(2, 1.8), przod=(-1, .2), txt='SZKOŁA PODSTAWOWA NR 11')),
    (1240, 1615, 52, I(tynk='#e4e3da', akcent='#4a8fb5', cokol='#7b7c7c', osie=3.2, okno=(2.3, 1.8), przod=(0, 1), txt='SZKOŁA PODSTAWOWA NR 13')), (2371, 1330, 62, I(tynk='#ecdfba', akcent='#c7622f', cokol='#82786a', osie=3.2, okno=(2.3, 1.8), przod=(1, 0), txt='SZKOŁA PODSTAWOWA NR 16')),
    (2385, 1128, 30, I(tynk='#ecdcb4', cokol='#8f8676', rama='#6b4d35', osie=3.1, okno=(1.4, 2.2), dz=(1, 1), opaska='#fbf4e2', gz='#fbf4e2', przod=(0, 1), dach=('#c45a30', .8), txt='I LICEUM OGÓLNOKSZTAŁCĄCE', tc='#5a2f20', liz='#f4ead0')), (2256, 1715, 34, I(tynk='#f0efe9', akcent='#8d2f36', cokol='#5f6266', osie=3.1, okno=(2.3, 1.9), przod=(0, 1), txt='II LICEUM OGÓLNOKSZTAŁCĄCE', tc='#8d2f36')),
    (938, 687, 40, I(tynk='#e7cf9f', cokol='#867a69', osie=3.1, okno=(1.7, 1.9), opaska='#f8efd9', gz='#f8efd9', przod=(1, 0), dach=('#c9602f', .7), txt='III LICEUM OGÓLNOKSZTAŁCĄCE', tc='#5a2f20')), (3258, 738, 45, I(tynk='#e6e3d6', akcent='#2f6fa3', cokol='#74767a', osie=3.2, okno=(2.3, 1.8), przod=(0, 1), txt='IV LICEUM OGÓLNOKSZTAŁCĄCE')),
    (1953, 1800, 38, I(tynk='#e9ddc0', cokol='#82796b', osie=3.1, okno=(1.6, 1.9), gz='#f8f0dc', opaska='#f8f0dc', przod=(1, 0), txt='ZSP NR 1')), (105, 1805, 72, I(tynk='#e2e0d5', akcent='#d28f2c', cokol='#77766f', osie=3.2, okno=(2.3, 1.8), przod=(0, -1), txt='ZSP NR 2')), (3552, 860, 38, I(tynk='#ded9ca', akcent='#6f8f3f', cokol='#77736a', osie=3.2, okno=(2.3, 1.8), przod=(0, 1), txt='ZSP NR 3')),
    (1885, 795, 45, I(tynk='#e8e2cf', akcent='#3b6ea5', cokol='#7a766e', osie=3.2, okno=(2.2, 1.8), przod=(0, -1), txt='ZSP NR 4')), (3042, 985, 34, I(tynk='#e8d7ae', cokol='#857a68', osie=3, okno=(1.6, 1.9), gz='#f7eed8', przod=(0, 1), txt='ZSP NR 5')), (2439, 1626, 20, I(tynk='#d9b48c', cokol='#7f7264', rama='#f4f0e6', osie=3.1, okno=(1.7, 1.9), gz='#efe2c8', przod=(-1, 0), txt='ZSP NR 6')),
    (565, 972, 42, I(tynk='#e3e1d8', akcent='#7a2433', cokol='#6e6c69', osie=3.1, okno=(2.3, 1.8), przod=(0, 1), txt='AKADEMIA PIOTRKOWSKA', tc='#7a2433')), (2134, 1426, 9, I(tynk='#efdfb6', cokol='#877c6b', osie=3.1, okno=(1.6, 2), gz='#faf3e0', opaska='#faf3e0', przod=(-1, 0), txt='MIEJSKI OŚRODEK KULTURY', tc='#7a2433')),
    (1733, 741, 6, I(tynk='#ead9b2', cokol='#8a806f', rama='#5a4636', osie=2.9, okno=(1.3, 2), gz='#faf3e0', opaska='#faf3e0', przod=(-1, 0), txt='STAROSTWO POWIATOWE', tc='#5a2f20')), (2008, 1395, 22, I(tynk='#eedcae', cokol='#8a806f', rama='#6b4d35', osie=3, okno=(1.4, 2.2), gz='#fbf4e2', opaska='#fbf4e2', liz='#f8efd6', przod=(0, 1), txt='SZKOŁA MUZYCZNA', tc='#5a2f20')),
    (2056, 1432, 5, I(tynk='#e6dcc2', cokol='#7f776a', osie=3, okno=(1.5, 1.9), gz='#f6eedb', opaska='#f6eedb', przod=(-1, 0), txt='PROKURATURA OKRĘGOWA', tc='#5a2f20')), (2148, 1353, 5, I(tynk='#e8e1cb', cokol='#7f776a', osie=3, okno=(1.6, 1.8), gz='#f6eedb', przod=(-1, 0), txt='SANEPID', tc='#0f6f5a'))]
def znajdz(p):
    if p.area < 60: return None
    for x, z, f in OB:
        if p.distance(Point(x, z)) < 1.2: return f, 0
    if p.area < 90: return None
    for x, z, r, f in ZESP:
        c = p.centroid
        if math.hypot(c.x - x, c.y - z) < r: return f, 1
    return None
WOLNE = [(2189, 1509, wspinalnia)] # obiekty bez obrysu budynku
def model(f, zesp, p, h, fl, dk, sp, pierwszy):
    s = S(); s.napisy = []; n0 = 0
    if zesp: f(s, p, h, fl, dk, sp)
    else: f(s, p, h, fl)
    if zesp and not pierwszy: s.napisy = []
    return s
