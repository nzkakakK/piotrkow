"""Miejsca bez obrysu budynku: Bugaj, parki, pomniki, trybuny, place po wyburzeniach, maszty. Stan na grudzień 2026.
Położenie odczytane ze zdjęcia lotniczego; współrzędne w metrach (x na wschód, z na południe)."""
import math, random
from shapely.geometry import Polygon, Point, box, LineString
from shapely.affinity import rotate
from shapely.ops import unary_union
from bryly import *

# ---------- zmiany nawierzchni
PLAZA = Polygon([(4417, 914), (4433, 893), (4452, 916), (4475, 952), (4494, 974), (4513, 990), (4534, 1001), (4527.5, 1014.6), (4501, 1007), (4477, 990.7), (4458, 972.5), (4435, 946)]) # Słoneczko; część za linią brzegową zabierze woda
USUN = box(1925, 2645, 2105, 2768) # dawne baseny letnie przy stadionie: dziś łąka
WODNY = Polygon([(-965.3, 1512), (-904.7, 1512), (-904.7, 1540.5), (-965.3, 1540.5)]) # wodny plac zabaw w Parku Belzackim
AMFI = Polygon([(1926, 998), (1962, 998), (1962, 1036), (1926, 1036)]); PLACJP = Polygon([(1971.5, 957), (1993, 957), (1993, 988), (1971.5, 988)])
MLYN = Polygon([(1480.3, 905.3), (1501.6, 907.1), (1496.9, 962.9), (1476.5, 961.5)]); KAM54 = Polygon([(1203, 883), (1226, 886), (1224, 906), (1201, 903)]); RATUSZ = box(2320, 996, 2342, 1018)
# trzciny w Słoneczku wzdłuż zachodniego brzegu, sięgające daleko w wodę
TRZCINY = Polygon([(4720, 535), (4680, 530), (4620, 580), (4560, 630), (4505, 710), (4475, 760), (4452, 838), (4468, 836), (4487, 795), (4528, 772), (4545, 725), (4598, 668), (4640, 628), (4672, 578), (4716, 552)])
# dziedziniec przed Sądem Okręgowym, ze zdjęcia lotniczego: jasna posadzka, fontanna w pierścieniu żywopłotu, dwa zielone półksiężyce i kwatery przy ryzalicie; auta tu nie wjeżdżają
SADD = Polygon([(2013.6, 899.6), (2047.6, 903.2), (2045, 935.4), (2024.4, 936.6), (2012.2, 932.2)]); FONT = (2029.3, 920.5)
SADZ = [Polygon([(2013.9, 913.4), (2020.4, 913.6), (2019.2, 917), (2019.2, 922), (2020.6, 926.5), (2024.4, 931.8), (2012.8, 931.2)]), Polygon([(2039.2, 916.2), (2045.8, 916.9), (2044.2, 934.2), (2032, 932.8), (2036.6, 928.6), (2039.4, 923.6), (2040, 919.6)]), Polygon([(2015.1, 900.2), (2021.6, 900.8), (2021.6, 903.6), (2025.4, 904.2), (2025.3, 906.5), (2015, 906)]), Polygon([(2036, 905), (2039.4, 905.4), (2039.8, 903.2), (2047, 904), (2046.4, 909.4), (2036, 908.4)])]
PUSTE = [SADD, PLAZA, box(2119, 2105, 2143, 2141), WODNY.buffer(12), AMFI, PLACJP, KAM54, RATUSZ, box(1955, 2495, 1977, 2640)] # tu nie sadzimy drzew
BEZ2 = [box(4425, 945, 4500, 1025), box(2110, 2095, 2155, 2150), box(2316, 992, 2344, 1020)] # boiska i murki, których nie ma albo mają własny model
bez = lambda g, i=0: USUN.contains(g.centroid) or g.geom_type.endswith('LineString') and g.intersects(SADD) and g.intersection(SADD).length > .45 * g.length or g.geom_type.endswith('LineString') and g.length < 60 and g.distance(Point(2028.3, 936.5)) < 3 or SADD.contains(g.centroid) or i and any(b.contains(g.centroid) and g.area < 3000 for b in BEZ2)

BIEL, STAL, DREW, KAM, BETON = '#f1f0ea', '#a9b0b4', '#a9794c', '#a8a39a', '#b9b6ae'
def lin(s, x0, y0, z0, x1, y1, z1, w, c, a=0): s.belka((x0, y0, z0), (x1, y1, z1), w, c, a)
def ogr(s, pts, h=2, c='#8f979b', pelne=False, kr=2.5, y=0): # ogrodzenie: panele stalowe albo pełna blacha
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        L = math.dist((x0, z0), (x1, z1)); n = max(1, round(L / kr)); an = math.atan2(z1 - z0, x1 - x0)
        if pelne: s.pud((x0 + x1) / 2, (z0 + z1) / 2, y, y + h, L, .06, an, c)
        else:
            for t in (.15, h / 2, h - .05): lin(s, x0, y + t, z0, x1, y + t, z1, .05, c)
            for i in range(n * 3 + 1): x, z = x0 + (x1 - x0) * i / n / 3, z0 + (z1 - z0) * i / n / 3; s.pud(x, z, y, y + h, .05, .05, an, c)
        s.kol.append((list(LineString([(x0, z0), (x1, z1)]).buffer(.08, cap_style='flat').exterior.coords)[:4], h))
def lawka(s, x, z, an): s.pud(x, z, .42, .5, 1.8, .45, an, DREW); s.pud(x, z, 0, .42, 1.3, .3, an, BETON)
def parasol(s, x, z, c, r=1.5, h=2.4): s.walec(x, z, .04, .04, 0, h, BIEL, 5); s.namiot(Point(x, z).buffer(r, quad_segs=2), h - .35, .6, c, 0)
def cokol(s, x, z, w, h, an=0, c=KAM): s.pud(x, z, 0, .25, w + 1.2, w + 1.2, an, ciem(c, .85)); s.pud(x, z, .25, h, w, w, an, c, kol=True); s.pud(x, z, h, h + .15, w + .2, w + .2, an, ciem(c, 1.06))
def figura(s, x, z, y, h, c='#4d5a50'): # stojąca postać: szata, ramiona, głowa
    k = h / 2.4; s.walec(x, z, .42 * k, .27 * k, y, y + 1.55 * k, c, 7); s.walec(x, z, .34 * k, .2 * k, y + 1.55 * k, y + 1.95 * k, c, 7); s.kopula(x, z, .17 * k, y + 2 * k, .34 * k, c, 7, 3); lin(s, x - .3 * k, y + 1.7 * k, z, x - .45 * k, y + 1.1 * k, z + .25 * k, .15 * k, c); lin(s, x + .3 * k, y + 1.7 * k, z, x + .5 * k, y + 1.5 * k, z + .4 * k, .15 * k, c)

# ---------- Bugaj
def przystan(s): # szkielet nieczynnej przystani: same poprzeczki na pływakach
    for P, st in ((((5142.2, 823.1), (5196.9, 838.8)), 2.9), (((5144.4, 806.9), (5142.2, 823.1), (5135.4, 839.1)), 3), (((5171, 806.9), (5167.7, 830.6), (5157.9, 853.7)), 3), (((5193.1, 806), (5188.7, 836.5), (5176.2, 866.2)), 3)):
        for (x0, z0), (x1, z1) in zip(P, P[1:]):
            L = math.dist((x0, z0), (x1, z1)); an = math.atan2(z1 - z0, x1 - x0); n = round(L / st)
            for k in (-.75, .75): lin(s, x0 - math.sin(an) * k, -.02, z0 + math.cos(an) * k, x1 - math.sin(an) * k, -.02, z1 + math.cos(an) * k, .1, '#5b5650')
            for i in range(n + 1): x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n; s.pud(x, z, .04, .16, .28, 3, an, '#cfcabf'); s.pud(x, z, -.4, .04, .6, 1.2, an, '#6a665f')
    for x, z in ((5142.2, 823.1), (5167.7, 830.6), (5188.7, 836.5)): s.pud(x, z, .1, .2, 3.4, 3.8, .28, '#d8d3c8')

def bugaj(s):
    P = [(4446, 918), (4463, 907.7), (4487.4, 950.6), (4468, 961.5)] # pływający pomost w kształcie litery U
    for (x0, z0), (x1, z1) in zip(P, P[1:]):
        L = math.dist((x0, z0), (x1, z1)); an = math.atan2(z1 - z0, x1 - x0); n = round(L / 2.4); s.pud((x0 + x1) / 2, (z0 + z1) / 2, .28, .46, L + 2.2, 2.2, an, '#e8e6de')
        for i in range(n + 1):
            x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n; s.pud(x, z, .465, .475, .06, 2.2, an, '#b9b5aa')
            if i % 2: s.pud(x, z, -.3, .28, 1.7, 1.7, an, '#5f7f9b')
            if i % 3 == 0: ox, oz = -math.sin(an), math.cos(an); q = 1 if (x + ox - 4463) ** 2 + (z + oz - 932) ** 2 > (x - ox - 4463) ** 2 + (z - oz - 932) ** 2 else -1; s.walec(x + ox * q, z + oz * q, .035, .035, .46, 1.45, STAL, 5)
        ox, oz = -math.sin(an), math.cos(an); q = 1 if ((x0 + x1) / 2 + ox - 4463) ** 2 + ((z0 + z1) / 2 + oz - 932) ** 2 > ((x0 + x1) / 2 - ox - 4463) ** 2 + ((z0 + z1) / 2 - oz - 932) ** 2 else -1
        for y in (.95, 1.42): lin(s, x0 + ox * q, y, z0 + oz * q, x1 + ox * q, y, z1 + oz * q, .05, STAL)
    # niebieska zjeżdżalnia z drewnianą wieżą
    x, z = 4442.7, 922.6
    for a in (-1, 1):
        for b in (-1, 1): s.pud(x + a, z + b, 0, 3.6, .16, .16, 0, DREW, kol=True)
    s.pud(x, z, 2.6, 2.72, 2.3, 2.3, 0, DREW)
    for a, b, w, d in ((0, 1.05, 2.2, .06), (0, -1.05, 2.2, .06), (-1.05, 0, .06, 2.2)): s.pud(x + a, z + b, 3.5, 3.58, w, d, 0, DREW); s.pud(x + a, z + b, 3.1, 3.16, w, d, 0, DREW)
    for i in range(9): s.pud(x - 1.2 - i * .28, z, 2.6 - i * .3 - .06, 2.6 - i * .3, .3, 1, 0, DREW)
    pr = None
    for i in range(13):
        t = i / 12; q = (x + 1 + t * 12, 2.75 - 2.2 * math.sin(t * math.pi / 2) ** 1.1, z + math.sin(t * 3.4) * 1.6)
        if pr:
            an = math.atan2(q[2] - pr[2], q[0] - pr[0]); ox, oz = -math.sin(an) * .5, math.cos(an) * .5; lin(s, *pr, *q, .3, '#2f7fd6')
            for k in (-1, 1): lin(s, pr[0] + ox * k, pr[1] + .25, pr[2] + oz * k, q[0] + ox * k, q[1] + .25, q[2] + oz * k, .22, '#3f93ea')
            if i % 3 == 0 and q[1] > .6: s.walec(q[0], q[2], .07, .07, -.4, q[1], STAL, 5)
        pr = q
    # budynek wypożyczalni, sanitariaty, stanowisko ratownika
    r = rotate(box(4424, 893.5, 4432, 899.5), -38); s.elewacja(r, 0, 3, '#efe7d2', pietra=[(1, 1.2, 1.3, 'p')], osie=2.6, cokol=('#8a8378', .4)); s.dwuspad(r, 3, 1.5, '#3f7d5a', .6, '#efe7d2'); s.kol.append((list(r.exterior.coords)[:4], 4));
    for px, pz, an, c in ((4433.8, 932, .5, BIEL), (4439, 961, -.9, '#6d7f8d')): s.pud(px, pz, 0, 2.5, 4.8, 2.4, an, c, kol=True, wierzch='#5d6165'); s.pud(px, pz, .1, 2.1, 1, 2.46, an, '#3f6f9f')
    x, z = 4455, 944
    for a in (-.7, .7):
        for b in (-.7, .7): lin(s, x + a, 0, z + b, x + a * .7, 2.2, z + b * .7, .09, BIEL)
    s.pud(x, z, 2.1, 2.2, 1.2, 1.2, 0, BIEL); s.pud(x - .5, z, 2.2, 3, .08, 1.1, 0, '#d8322c'); parasol(s, x, z + .5, '#d8322c', 1.1, 4.2)
    s.walec(4446, 938, .06, .04, 0, 7, BIEL, 6); s.pud(4446.7, 938, 6.1, 6.9, 1.3, .03, 0, '#f0f0ee') # maszt: biała flaga, kąpiel dozwolona
    # siatkówka plażowa, leżaki, parasole, kosze
    for a in (-4.5, 4.5): s.walec(4478 + a * .75, 983 + a * .55, .05, .05, 0, 2.5, STAL, 5, kol=True)
    for y in (1.6, 2, 2.4): lin(s, 4474.6, y, 980.5, 4481.4, y, 985.5, .03, '#2c2c2c')
    rn = random.Random(4)
    for i in range(16):
        t = rn.random(); x, z = 4440 + t * 58 + rn.uniform(-3, 2), 938 + t * 58 - 8 * math.sin(t * 3.1) * .2 + rn.uniform(-3, 2)
        if not PLAZA.buffer(-3).contains(Point(x, z)): continue
        if i % 2: parasol(s, x, z, rn.choice(('#e8b32a', '#2f7fd6', '#d8322c', '#f3efe4')))
        c = rn.choice(('#e8b32a', '#3f93ea', '#e07a3a', '#f3efe4')); an = rn.uniform(-.5, .3); s.pud(x + 1.2, z, .3, .36, 1.3, .6, an, c); s.pud(x + 1.2 + math.cos(an) * .8, z + math.sin(an) * .8, .3, .8, .1, .6, an, c)
    # rowery wodne i kajaki przy pomoście, bojki kąpieliska
    for i in range(5): s.pud(4427.5 + i * .85, 888.6 + i * .3, .05, .4, .62, 3.6, -.5, ('#2f6fd0', '#f3f1ea', '#e8a822')[i % 3]) # kajaki wyciągnięte na trawę
    for a, b in (((4464, 909), (4486, 949)), ((4452, 925), (4470, 957))):
        for i in range(25): t = i / 24; s.kopula(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .16, 0, .2, ('#e0442e', '#f1efe8')[i % 2], 6, 2)
    # tyczki geodezyjne i tablica budowy: przebudowa ruszyła, teren na razie bez zmian
    for i in range(6): s.walec(4438 + i * 9, 957 + i * 8.2, .03, .03, 0, 1.5, '#e0442e' if i % 2 else BIEL, 4)
    s.pud(4416, 909, 1, 2.6, 2.6, .06, .5, '#f3f1ea'); s.pud(4416, 909.04, 2.2, 2.6, 2.6, .06, .5, '#1f4fa0')
    for a in (-1.1, 1.1): s.pud(4416 + a * .88, 909 + a * .48, 0, 1, .1, .1, .5, STAL)

# ---------- Park Belzacki
def wodny(s):
    s.plyta(WODNY, .13, '#d9cdb2'); T, T2 = '#4fbfa8', '#83d6c4'; C = (-937, 1511)
    s.plyta(box(-946.7, 1512, -924.2, 1539), .16, T); s.plyta(Point(C).buffer(9.6, quad_segs=8).intersection(box(-960, 1495, -910, 1512)), .16, T); s.plyta(box(-946.7, 1524.5, -924.2, 1526.6), .175, T2); s.plyta(box(-936.6, 1512, -934.6, 1539), .18, T2); s.plyta(box(-939.4, 1522.6, -931.8, 1530.2), .2, '#6f9a45')
    for i in range(3): # tęczowe łuki z dyszami
        z = 1506 + i * 2.2; c = ('#e8452e', '#f2b526', '#2f7fd6')[i]; pr = None
        for k in range(11): t = k / 10 * math.pi; q = (C[0] + math.cos(t) * 5.5, .1 + math.sin(t) * 3, z); pr and lin(s, *pr, *q, .14, c); pr = q
    for x, z, h, c in ((-943, 1517, 3.2, '#e8452e'), (-928, 1516, 2.7, '#f2b526'), (-944, 1534, 2.8, '#2f7fd6'), (-927.5, 1535, 3.3, '#7b4fb0')): s.walec(x, z, .1, .08, 0, h, STAL, 6, kol=True); s.namiot(Point(x, z).buffer(1.2, quad_segs=2), h, .7, c, 0)
    for x, z in ((-941, 1519), (-930, 1520), (-942, 1530), (-929, 1531), (-934, 1534)): # gejzery
        s.walec(x, z, .1, .03, .18, 1.5, '#d9f2f5', 5); s.kopula(x, z, .32, 1.3, .3, '#eefafb', 6, 2)
    s.walec(-932, 1536, .5, .5, .15, .9, '#7b4fb0', 8); s.kopula(-932, 1536, .5, .9, .4, '#7b4fb0', 8, 3) # zabawka
    for x, z in ((-957, 1519), (-957, 1535.5), (-914, 1515.5), (-914, 1536)): # rabaty z ławkami
        s.pud(x, z, .1, .45, 5.6, 5, 0, '#8a6a4a', wierzch='#7b8f3f')
        for i in range(5): s.kopula(x - 2 + i, z + math.sin(i * 2) * 1.3, .5, .4, .5, ('#c45a6f', '#d8b13a', '#8d9f45')[i % 3], 6, 2)
        for a in (-1, 1): lawka(s, x + a * 4.8, z, math.pi / 2)
    x, z = -956, 1527.4 # altana
    for i in range(6): t = i * math.pi / 3; s.walec(x + math.cos(t) * 2.2, z + math.sin(t) * 2.2, .08, .08, .1, 2.6, '#7a4a30', 5, kol=True)
    s.namiot(Point(x, z).buffer(2.9, quad_segs=2), 2.5, 1.5, '#8a3b30', 0); x, z = -914.5, 1525.6 # pergola w gwiazdę
    for i in range(8): t = i * math.pi / 4; q = x + math.cos(t) * 3.6, z + math.sin(t) * 3.6; s.walec(*q, .09, .09, .1, 2.7, '#7a4a30', 5, kol=True); lin(s, x, 3.3, z, q[0] + math.cos(t) * .6, 2.65, q[1] + math.sin(t) * .6, .13, '#8a5a3a')
    ogr(s, [(-965.3, 1512), (-947.5, 1512)], 1.1, '#5d7f6a'); ogr(s, [(-923.5, 1512), (-904.7, 1512), (-904.7, 1540.5), (-940, 1540.5)], 1.1, '#5d7f6a'); ogr(s, [(-945, 1540.5), (-965.3, 1540.5), (-965.3, 1514)], 1.1, '#5d7f6a')
def linowy(s): # piramida linowa i sprawnościówka
    x, z = -1004, 1469; s.plyta(Point(x, z).buffer(8), .13, '#d6bf8a'); s.walec(x, z, .12, .08, 0, 6, STAL, 6, kol=True); R = [(x + math.cos(i * math.pi / 3) * 4.6, z + math.sin(i * math.pi / 3) * 4.6) for i in range(6)]
    for i, q in enumerate(R):
        lin(s, q[0], .1, q[1], x, 5.8, z, .06, '#c9302a'); n = R[(i + 1) % 6]
        for t in (.2, .4, .6, .8): f = lambda p: (p[0] + (x - p[0]) * t, .1 + 5.7 * t, p[1] + (z - p[1]) * t); lin(s, *f(q), *f(n), .05, '#c9302a')

# ---------- Park Śródmiejski
def amfiteatr(s):
    B, Z = '#8a6f5c', '#3f8f6d'; ST = (1953.9, 1029)
    for sek, an, w in ((Polygon([(1937.6, 1000.8), (1947.4, 1000.8), (1947.4, 1019.8), (1927.8, 1019.8), (1927.2, 1009.5)]), .8, 0), (box(1948.6, 1003.4, 1959.6, 1017.2), math.pi / 2, 0), (box(1928.4, 1021.4, 1941, 1031.8), 0, 0)):
        d = (math.cos(an), math.sin(an)); pr = [x * d[0] + z * d[1] for x, z in sek.exterior.coords]; a1 = max(pr); a0 = min(pr); n = int((a1 - a0) / 1.05); c = sek.centroid
        for i in range(n): # stopnie rosną od sceny
            m = a1 - (i + .5) * (a1 - a0) / n; f = m - c.x * d[0] - c.y * d[1]; pas = rotate(box(c.x + f - (a1 - a0) / n / 2, c.y - 30, c.x + f + (a1 - a0) / n / 2, c.y + 30), an, origin=(c.x, c.y), use_radians=True).intersection(sek)
            for q in czesci(pas):
                h = .15 + i * .15; s.bryla(q, 0, h, B, wierzch='#a59a8c'); k = q.buffer(-.12); l = rotate(box(c.x + f - .22, c.y - 30, c.x + f + .22, c.y + 30), an, origin=(c.x, c.y), use_radians=True).intersection(k)
                for t in czesci(l): s.bryla(t, h + .3, h + .42, Z)
        s.kol.append((list(sek.exterior.coords)[:-1], .15 + n * .15))
def placjp(s):
    s.plyta(PLACJP, .12, '#cfcbc3')
    for i in range(1, 7): s.pud(1982.2, 957 + i * 4.4, .12, .128, 21, .12, 0, '#a9a49a')
    s.krzyz(1986.7, .1, 973.4, 9.5, .75, '#6d5a48'); s.kol.append((list(Point(1986.7, 973.4).buffer(.4, quad_segs=1).exterior.coords)[:4], 9))
    P = Polygon([(1981.4, 976.6), (1986, 975.6), (1986.8, 979.8), (1983.6, 981)]); s.bryla(P, 0, .7, '#8f8a80'); s.kol.append((list(P.exterior.coords)[:-1], 7)) # strzelisty pomnik z dwóch skośnych płyt
    for a, b in ((-.5, 0), (.6, .4)):
        q = [(1982.6 + a, .7, 977 + b), (1985.6 + a, .7, 977.8 + b), (1983.4 + a, 8.6 + a, 977.6 + b)]; r = [(x, y, z + .55) for x, y, z in q]; w = (1983.8 + a, 3, 977.7 + b)
        for f in (q, r, [q[0], q[2], r[2], r[0]], [q[1], q[2], r[2], r[1]]): s.wiel(f, '#77736b', w=w)
    cokol(s, 1975.8, 977.7, 1.3, 1.4); figura(s, 1975.8, 977.7, 1.55, 2.7, '#e6e2d8')
    for x, z, a in ((1973, 966, 1.57), (1973, 984, 1.57), (1991.6, 984, 1.57)): lawka(s, x, z, a)

# ---------- Rynek i okolice
def ratusz(s): # zarys fundamentów rozebranego ratusza w posadzce
    R = [(2322.0, 999.0), (2327.0, 999.0), (2327.0, 1000.6), (2334.0, 1000.6), (2334.0, 999.0), (2339.0, 999.0), (2339.0, 1014.0), (2333.0, 1014.0), (2333.0, 1012.6), (2328.0, 1012.6), (2328.0, 1014.0), (2322.0, 1014.0)]
    p = Polygon(R); s.plyta(p, .125, '#cdc7ba'); s.bryla(p.difference(p.buffer(-.7, join_style='mitre')), .1, .32, '#a4543c', wierzch='#b86a50')
    for q in (box(2322.0, 1006.0, 2339.0, 1006.7), box(2330.2, 1000.6, 2330.9, 1012.6)): s.bryla(q, .1, .3, '#a4543c', wierzch='#b86a50')
    s.walec(2330.5, 1015.6, 1.6, 1.6, 0, .4, KAM, 10); s.walec(2330.5, 1015.6, .22, .18, .4, 2.6, KAM, 8, kol=True); s.kopula(2330.5, 1015.6, .3, 2.6, .5, KAM, 8, 3)
def nieznany(s): # Grób Nieznanego Żołnierza
    x, z = 2150, 943; s.pud(x, z, 0, .3, 7, 5, 0, '#8f8a82'); s.pud(x, z + .6, .3, .7, 2.6, 1.5, 0, '#5b5854'); s.pud(x, z - 1.2, .3, 3.6, 3.4, .7, 0, '#a7a198', kol=True); s.pud(x, z - 1.2, 3.6, 3.9, 3.8, 1, 0, '#8f8a82'); s.walec(x + 1.9, z + .8, .25, .32, .3, .9, '#3c3a38', 7); s.kopula(x + 1.9, z + .8, .16, .9, .45, '#ffb13d', 6, 3)
    for a in (-2.6, 2.6): s.walec(x + a, z - 1.4, .05, .04, .3, 6, BIEL, 5); s.pud(x + a + .55, z - 1.4, 5.4, 5.85, 1, .03, 0, BIEL); s.pud(x + a + .55, z - 1.4, 4.95, 5.4, 1, .03, 0, '#d22a35')
def postac(x, z, h=2.2, w=2.4, c='#4d5a50'): return x, z, lambda s: (cokol(s, x, z, 1.3, w), figura(s, x, z, w + .15, h, c))
def kolumna_m(s): x, z = 2128, 977; cokol(s, x, z, 1.4, 1.6, 0, '#cfc6b4'); s.walec(x, z, .32, .25, 1.75, 6, '#d8d0be', 10); s.pud(x, z, 6, 6.3, .8, .8, 0, '#d8d0be'); figura(s, x, z, 6.3, 1.8, '#d8d0be')
def katyn(s): x, z = 2122, 1002; s.pud(x, z, 0, .3, 4, 2.4, 0, '#8f8a82'); s.pud(x, z, .3, 2.6, 2.4, .5, 0, '#6f6a64', kol=True); s.krzyz(x, 2.5, z, 2.4, 0, '#3a3633')
def glaz(x, z): return x, z, lambda s: (s.pud(x, z, 0, .2, 3, 2.4, 0, '#8f8a82'), s.kopula(x, z, 1.1, .2, 1.7, '#8d877e', 7, 3), s.pud(x, z + .95, .7, 1.3, .9, .12, 0, '#2f2d2b'))
def fontanna(s): # fontanna pływająca na stawie w Parku Poniatowskiego
    x, z = 2086.7, 2003; s.walec(x, z, .9, .9, -.1, .2, '#4a5257', 10)
    for i in range(9): t = i * math.pi * 2 / 9; lin(s, x + math.cos(t) * .3, .2, z + math.sin(t) * .3, x + math.cos(t) * 1.2, 2.6, z + math.sin(t) * 1.2, .13, '#dff2f6'); lin(s, x + math.cos(t) * 1.2, 2.6, z + math.sin(t) * 1.2, x + math.cos(t) * 2.4, .1, z + math.sin(t) * 2.4, .11, '#eef9fb')
    s.walec(x, z, .16, .05, .2, 3.8, '#eef9fb', 6)
def slizgawka(s): # asfaltowy tor z bandami w Parku Poniatowskiego
    p = box(2121.5, 2107.5, 2140.5, 2139).buffer(-4).buffer(4, quad_segs=3); s.plyta(p, .12, '#55565a'); r = list(p.exterior.coords)
    for a, b in zip(r, r[1:]):
        if a[1] > 2138.9 and b[1] > 2138.9: continue # wejście od południa
        s.pud((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 1.1, math.dist(a, b), .1, math.atan2(b[1] - a[1], b[0] - a[0]), '#d9dcdb'); s.kol.append((list(LineString([a, b]).buffer(.1, cap_style='flat').exterior.coords)[:4], 1.1))

# ---------- stadion OSiR
def trybuny(s):
    for z0, z1, dach in ((2499, 2550, 0), (2552, 2589, 1), (2591, 2638, 0)):
        for k in range(6):
            h = 2.7 - k * .45; x = 1965.4 + k * 1.6; s.pud(x, (z0 + z1) / 2, 0, h, z1 - z0, 1.6, math.pi / 2, '#a9a59c'); n = int((z1 - z0) // 7)
            for j in range(n):
                L = (z1 - z0) / n; s.pud(x - .35, z0 + (j + .5) * L, h, h + .36, L - 1.2, .45, math.pi / 2, '#c8463c' if (j + k // 3) % 3 else '#ece8df')
        s.kol.append(([(1964.6, z0), (1974.6, z0), (1974.6, z1), (1964.6, z1)], 2.8))
        if dach: # zadaszenie: słupy z tyłu, wspornikowe dźwigary, jasna blacha
            s.pud(1963.6, (z0 + z1) / 2, 0, 6.4, z1 - z0, .25, math.pi / 2, '#d5d8d6'); m = 9
            for i in range(m + 1):
                z = z0 + (z1 - z0) * i / m; s.pud(1963.4, z, 0, 7, .3, .3, 0, '#3f5f8a'); lin(s, 1963.4, 6.7, z, 1976.8, 7.6, z, .25, '#3f5f8a'); lin(s, 1963.4, 4.6, z, 1968.5, 6.9, z, .15, '#3f5f8a')
            for i in range(m): z = z0 + (z1 - z0) * (i + .5) / m; L = (z1 - z0) / m; c = '#dfe5e4' if i % 2 else '#b9cdd2'; q = [(1962.8, 6.85, z - L / 2), (1977, 7.8, z - L / 2), (1977, 7.8, z + L / 2), (1962.8, 6.85, z + L / 2)]; s.wiel(q, c, w=(1970, 0, z)); s.wiel([(x, y - .08, w) for x, y, w in q], ciem(c, .75), w=(1970, 20, z))
            for i in range(11): s.pud(1964.4, z0 + 2 + i * 3.3, 3.6, 5.4, 2.2, .08, math.pi / 2, SZYBA)
    s.pud(2081, 2520, 0, 1.4, 14, 4, 1, '#a9a59c'); s.pud(2081, 2520, 1.4, 1.8, 13, .5, 1, '#c8463c') # mała trybuna na łuku

# ---------- miejsca po wyburzeniach w 2026 r.
def gruz(s, p, n, rn, c=('#a4553f', '#9a9086', '#b8aea0', '#7f5a48')):
    x0, z0, x1, z1 = p.bounds
    for _ in range(n):
        x, z = rn.uniform(x0, x1), rn.uniform(z0, z1)
        if p.contains(Point(x, z)): w = rn.uniform(.3, 1.4); s.pud(x, z, 0, rn.uniform(.1, .5), w, w * rn.uniform(.5, 1), rn.uniform(0, 3), rn.choice(c))
def koparka(s, x, z, an, c='#e8a822'):
    W = lambda a, b: (x + math.cos(an) * a - math.sin(an) * b, z + math.sin(an) * a + math.cos(an) * b)
    for b in (-1.1, 1.1): s.pud(*W(0, b), 0, .8, 3.6, .6, an, '#2e2e30')
    s.pud(*W(-.3, 0), .9, 2, 3, 2.4, an, c, kol=True); s.pud(*W(.6, -.6), 2, 3.1, 1.3, 1, an, SZYBA, wierzch=c); a, b, d = W(1.2, .4), W(4.2, .4), W(5.6, .4); lin(s, a[0], 1.6, a[1], b[0], 4.4, b[1], .4, c); lin(s, b[0], 4.4, b[1], d[0], 1.4, d[1], .3, c); s.pud(*d, .4, 1.4, 1, 1.1, an, '#4a4a4c')
def tablica(s, x, z, an): s.pud(x, z, 1, 2.2, 1.8, .06, an, '#f2cf1d'); s.pud(x, z, 0, 1, .08, .08, an, STAL)
def mlyn(s): # po młynie przy Słowackiego: plac z gruzem, od torów zostawiony mur parteru na 2 m
    rn = random.Random(36); s.plyta(MLYN, .1, '#a8967c'); a, b = (1498.8, 912), (1495.6, 955); L = math.dist(a, b); an = math.atan2(b[1] - a[1], b[0] - a[0]); s.pud((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 2, L, .5, an, '#9a5a44', wierzch='#b98f7a', kol=True)
    for i in range(9): t = (i + .5) / 9; s.pud(a[0] + (b[0] - a[0]) * t - .26, a[1] + (b[1] - a[1]) * t, 1, 2.02, 1.2, .1, an, '#6e3f30')
    gruz(s, MLYN.buffer(-2), 110, rn); s.kopula(1487, 951, 4, 0, 2.3, '#9c7d68', 8, 3); s.kopula(1490, 943, 3, 0, 1.6, '#a89b8c', 8, 3); koparka(s, 1489, 932, 1.2); ogr(s, [(1476.5, 961.5), (1480.3, 905.3), (1501.6, 907.1), (1500.6, 920)], 2, '#9aa3a7'); tablica(s, 1490, 905.2, .1)
def budka(s): # posterunek dróżnika przy przejeździe na Słowackiego: żółte ściany, niebieski płaski dach z okapem
    an = .08; s.pud(1533, 911, 0, .25, 5.4, 3.7, an, '#9a968e'); s.pud(1533, 911, .25, 2.75, 5, 3.3, an, '#d9b45f', kol=True); s.pud(1533, 911, 2.75, 3.2, 6, 4.3, an, '#3f7f9f')
    for x, w in ((-1.5, 1.2), (.1, 1.2)): s.pud(1533 + x, 909.33 + x * .08, 1.15, 2.3, w, .08, an, '#2c3a42')
    s.pud(1534.7, 909.46, .25, 2.3, .95, .08, an, '#7a4a2c'); s.pud(1530.5, 910.8, 1.15, 2.3, .08, 1.6, an, '#2c3a42')
def ulica(s): # Słowackiego między McDonaldem a dworcem, z nagrania: słup ogłoszeniowy przy Staszica, płot z banerami przed torami, słupki przy krawężniku za przejazdem
    s.walec(1413.5, 879, .62, .62, 0, .35, '#7d7a74', 14); s.walec(1413.5, 879, .56, .56, .35, 2.75, '#e4e0d6', 14); s.walec(1413.5, 879, .8, .8, 2.75, 2.95, '#3f86b8', 14); s.walec(1413.5, 879, .7, .1, 2.95, 3.45, '#3f86b8', 14)
    for i, c in enumerate(('#d8b43a', '#b8433a', '#3f6fa3', '#e8e4da', '#4f8a5a', '#c9772f')): a = i * 1.047; s.pud(1413.5 + math.cos(a) * .57, 879 + math.sin(a) * .57, .8 + i % 2 * .5, 1.7 + i % 2 * .6, .48, .03, a + math.pi / 2, c)
    A, Q = (1441, 885.6), (1484, 888.6); L = math.dist(A, Q); an = math.atan2(Q[1] - A[1], Q[0] - A[0]); n = round(L / 2.4)
    for i in range(n):
        t = (i + .5) / n; x, z = A[0] + (Q[0] - A[0]) * t, A[1] + (Q[1] - A[1]) * t
        if i in (5, 11): continue # furtki
        s.pud(x, z, 0, .35, 2.4, .2, an, '#a09a90'); s.pud(x, z, .35, 1.5, 2.36, .05, an, '#6b5a45' if i % 3 else '#54605a'); s.pud(x - 1.2 * math.cos(an), z - 1.2 * math.sin(an), 0, 1.65, .12, .12, an, '#5c5850')
        if i % 3 == 1: s.pud(x + .04, z + .06, .5, 1.45, 2, .04, an, ('#e9e6dc', '#c23b32', '#f0ede4', '#3b7f5a')[i // 3 % 4])
    for i in range(20): x = 1561 + i * 1.7; s.walec(x, 909.2 + (x - 1561) * .062, .05, .045, 0, 1, '#1f2224', 7)
def ogrodki(s): # ogródki kawiarniane na Rynku: parasole, stoliki z krzesłami, niskie płotki z donicami
    rn = random.Random(9)
    for x0, z0, n, an, c in ((2301, 990.6, 5, .02, '#b9ad92'), (2327, 991.4, 5, .02, '#7c3230'), (2299.4, 1003, 4, math.pi / 2, '#3f5a48'), (2349.5, 999, 4, math.pi / 2, '#e4dcc8')):
        ux, uz = math.cos(an), math.sin(an)
        for i in range(n):
            x, z = x0 + ux * i * 3.3, z0 + uz * i * 3.3; s.walec(x, z, .035, .035, 0, 2.5, '#d9d4c8', 6); s.pud(x, z, 0, .08, .55, .55, an, '#6d6a66'); s.namiot(rotate(box(x - 1.45, z - 1.45, x + 1.45, z + 1.45), an, use_radians=True), 2.2, .55, c, 0)
            for dx, dz in ((-.95, .2), (.95, -.2)):
                tx, tz = x + dx * ux - dz * uz, z + dx * uz + dz * ux; s.walec(tx, tz, .33, .33, .7, .74, '#5a4030', 10); s.walec(tx, tz, .03, .03, 0, .7, '#26282a', 5)
                for k in range(3):
                    a = k * 2.1 + rn.random(); kx, kz = tx + math.cos(a) * .62, tz + math.sin(a) * .62; s.pud(kx, kz, .42, .46, .38, .38, a, '#8a6240'); s.pud(kx + math.cos(a) * .18, kz + math.sin(a) * .18, .46, .88, .04, .38, a, '#8a6240'); s.pud(kx, kz, 0, .42, .3, .3, a, '#2a2c2e')
        for i in range(n + 1): # donice na brzegu od placu
            x, z = x0 + ux * (i - .5) * 3.3, z0 + uz * (i - .5) * 3.3; sg = 1 if an < 1 else (-1 if x0 < 2320 else 1); px, pz = x - uz * 2.1 * sg, z + ux * 2.1 * sg; s.pud(px, pz, 0, .45, 1.1, .36, an, '#4a3a2e', kol=True)
            for k in range(4): s.kopula(px + ux * (k * .26 - .39), pz + uz * (k * .26 - .39), .17, .42, .26, ('#4b6b36', '#a8405c', '#5b7a3f', '#c98a3a')[(k + i) % 4], 6, 2)
def kam54(s): # Słowackiego 54: ogrodzony plac budowy, wykop pod nowy budynek
    rn = random.Random(54); s.plyta(KAM54, .1, '#b39a74'); gruz(s, KAM54.buffer(-2), 30, rn); q = KAM54.exterior.coords; ogr(s, list(q)[:-1] + [q[0]], 2, '#4f86a8', True); s.kopula(1208, 898, 3.4, 0, 1.9, '#a5824f', 8, 3); koparka(s, 1216, 895, 2.6); tablica(s, 1214, 884, .13)
    for i in range(4): s.pud(1220, 899 + i * .02, .1 + i * .35, .4 + i * .35, 2.2, 1.2, .1, '#b0664a')

def maszt_k(x, z, h=42): # kratownica telefonii
    def f(s):
        w = lambda y: 1.7 - 1.2 * y / h; n = 14
        for i in range(n):
            y0, y1 = h * i / n, h * (i + 1) / n; a, b = w(y0), w(y1); A = [(-a, -a), (a, -a), (a, a), (-a, a)]; B = [(-b, -b), (b, -b), (b, b), (-b, b)]; c = '#c8413a' if i % 4 < 2 and h > 38 else '#d9dcdc'
            for k in range(4): lin(s, x + A[k][0], y0, z + A[k][1], x + B[k][0], y1, z + B[k][1], .14, c); m = (k + 1) % 4; lin(s, x + A[k][0], y0, z + A[k][1], x + B[m][0], y1, z + B[m][1], .07, c)
        for i in range(6): t = i * math.pi / 3; s.pud(x + math.cos(t) * 1.3, z + math.sin(t) * 1.3, h - 4 - i % 2 * 4, h - 1.8 - i % 2 * 4, .3, .18, t, BIEL)
        s.kopula(x, z, .22, h, .4, '#ff4030', 6, 2); s.kol.append(([(x - 2, z - 2), (x + 2, z - 2), (x + 2, z + 2), (x - 2, z + 2)], h)); s.pud(x + 4, z, 0, 2.4, 3, 2.2, 0, '#d5d8d6', kol=True)
    return x, z, f

def ladowarka(x, z, dx, dz): # ładowarka pantografowa na pętli: biała szafa, maszt i ramię z kapturem nad jezdnią; (dx, dz) wskazuje jezdnię
    l = math.hypot(dx, dz); dx /= l; dz /= l; an = math.atan2(dz, dx) + math.pi / 2; W = lambda a, b: (x + math.cos(an) * a + dx * b, z + math.sin(an) * a + dz * b)
    def f(s):
        s.pud(*W(0, 0), 0, .15, 1.9, 1.5, an, '#a9a9a4'); s.pud(*W(0, 0), .15, 2.75, 1.4, 1, an, BIEL, kol=True); s.pud(*W(0, .51), .5, 2.3, 1.1, .03, an, '#dfe3e4'); s.pud(*W(-.3, .53), 1.7, 2.1, .36, .03, an, '#23407c'); s.pud(*W(.35, .53), 1.3, 1.55, .3, .03, an, '#35b92f', 60)
        for i in range(7): s.pud(*W(0, -.51), .5 + i * .28, .62 + i * .28, 1.1, .03, an, '#8d9396')
        s.pud(*W(1.15, 0), 0, 5, .34, .34, an, BIEL, kol=True); s.pud(*W(1.15, 2.1), 4.75, 5.05, .4, 4.6, an, BIEL); s.pud(*W(1.15, 3.9), 4.45, 4.75, .9, 1.7, an, '#e4e7e7'); s.pud(*W(1.15, 3.9), 4.38, 4.45, .7, 1.4, an, '#2f3336')
        for i in range(3): s.pud(*W(1.6 + i * .001, -1.2 + i * .9), 0, .9, .12, .12, an, '#e8b62c')
    return x, z, f
# ---------- Bugaj: umocnienia brzegu odrysowane ze zdjęcia lotniczego; linie prowadzone po krawędzi wody, ląd po prawej stronie kierunku
POCHYLNIA = [(4493.4, 1306.7), (4490.6, 1318), (4489.8, 1327), (4491.3, 1341), (4493.6, 1351), (4502, 1376), (4511.7, 1401), (4521, 1424), (4533.2, 1446), (4546, 1468.5), (4559.7, 1491), (4564, 1497.6), (4573.3, 1512), (4583.7, 1522.5), (4598.8, 1532), (4614, 1539.2), (4626, 1543.6), (4636, 1545)]
STOPNIE = [(4636, 1545), (4642, 1545), (4648.2, 1543.4), (4657, 1538), (4666, 1531.6), (4691, 1514.8), (4716, 1498.2), (4741, 1481.8), (4766, 1465.3), (4797, 1445), (4830, 1423.4), (4857, 1406.5)]
AZUR = [(4797, 592), (4776, 628), (4752, 668), (4729, 708), (4706, 752), (4690, 790), (4672, 832), (4654, 878), (4636, 925), (4618, 968), (4598, 1010), (4577, 1050), (4555.6, 1090), (4540, 1121), (4526, 1150), (4514, 1175), (4506, 1196), (4502.6, 1220), (4499.4, 1244), (4494.4, 1296), (4493.4, 1306)]
BETONY = unary_union([LineString(P).buffer(9) for P in (POCHYLNIA, STOPNIE, AZUR)]) # tu bez drzew, trzcin i płotów
PUSTE.append(BETONY)
def odc(P, st): # punkty co st metrów: (x, z, kierunek x, kierunek z, długość)
    g = LineString(P); n = max(1, round(g.length / st)); q = [g.interpolate(i / n, normalized=True) for i in range(n + 1)]
    for a, b in zip(q, q[1:]): L = math.dist((a.x, a.y), (b.x, b.y)); yield a, b, (b.x - a.x) / L, (b.y - a.y) / L, L
def poch(s): # gładka pochylnia z płyt betonowych, murek oporowy u góry
    rn = random.Random(5)
    for a, b, ux, uz, L in odc(POCHYLNIA, 3.1):
        nx, nz = NL * -uz, NL * ux; k = .02; A = (a.x + ux * k, a.y + uz * k); B = (b.x - ux * k, b.y - uz * k); c = ciem('#8e8c85', rn.uniform(.86, 1.1)); T = lambda p, d, y: (p[0] + nx * d, y, p[1] + nz * d); w = (a.x, -9, a.y)
        for d0, d1, y0, y1, q in ((0, .35, -.02, .02, 1.22), (.35, 2.4, .02, .17, 1), (2.4, 4.5, .17, .32, .96)): s.wiel([T(A, d0, y0), T(B, d0, y0), T(B, d1, y1), T(A, d1, y1)], ciem(c, q), w=w)
        s.wiel([T(A, 0, -.7), T(B, 0, -.7), T(B, 0, -.02), T(A, 0, -.02)], ciem(c, .7), w=(a.x + nx * 5, -.3, a.y + nz * 5)); m = ((a.x + b.x) / 2 + nx * 4.62, (a.y + b.y) / 2 + nz * 4.62); s.pud(*m, 0, .82, L + .05, .24, math.atan2(uz, ux), ciem('#a7a49b', rn.uniform(.92, 1.06)), kol=True)
    for t in (.12, .36, .61, .86): g = LineString(POCHYLNIA); a, b = g.interpolate(t, normalized=True), g.interpolate(t + .002, normalized=True); an = math.atan2(b.y - a.y, b.x - a.x); [s.pud(a.x - math.sin(an) * NL * d, a.y + math.cos(an) * NL * d, 0, .06 + d * .085, 1.5, .5, an, '#b9b6ad') for d in (.5, 1.1, 1.7, 2.3, 2.9, 3.5, 4.1)] # schodki do wody
def stopnie(s): # korona zapory: szerokie betonowe stopnie do siedzenia, turkusowa barierka i jasna ścieżka
    rn = random.Random(8)
    for a, b, ux, uz, L in odc(STOPNIE, 4):
        nx, nz = NL * -uz, NL * ux; an = math.atan2(uz, ux); mx, mz = (a.x + b.x) / 2, (a.y + b.y) / 2; c = ciem('#77756f', rn.uniform(.9, 1.08))
        for i in range(4): d = .55 + i * 1.12; s.pud(mx + nx * d, mz + nz * d, -.6 if not i else 0, .04 + i * .15, L - .03, 1.12, an, ciem(c, 1.16 if not i else 1 - i * .02))
        d = 4.75; s.pud(mx + nx * d, mz + nz * d, 0, .72, L + .04, .26, an, '#a19e95', kol=True)
        for y in (1.05, 1.38): s.belka((a.x + nx * d, y, a.y + nz * d), (b.x + nx * d, y, b.y + nz * d), .05, '#5fa394')
        for t in (.0, .5): s.pud(a.x + ux * L * t + nx * d, a.y + uz * L * t + nz * d, .72, 1.4, .06, .06, an, '#5fa394')
def azur(P): # płyty ażurowe z trawą w szczelinach
    def f(s):
        rn = random.Random(int(P[0][1]))
        for a, b, ux, uz, L in odc(P, 3):
            nx, nz = NL * -uz, NL * ux; an = math.atan2(uz, ux)
            for d in (.8, 2.35, 3.9):
                if rn.random() < .07: continue # zarośnięte
                s.pud((a.x + b.x) / 2 + nx * d, (a.y + b.y) / 2 + nz * d, -.4 if d < 1 else 0, .03 + d * .035, L - .16, 1.42, an + rn.uniform(-.012, .012), ciem(rn.choice(('#b5b09c', '#a9a78f', '#bdb8a6', '#9da081')), rn.uniform(.9, 1.05)))
    return f
def przelew(s): # sześciokątna budowla przelewowa z pomostem, kładką i turkusowymi poręczami
    Q = Polygon([(4712, 1472.8), (4720.6, 1477.5), (4721.7, 1487.1), (4709.3, 1495.3), (4701, 1490.3), (4699.5, 1480.6)]); w = Q.buffer(-2.1, join_style='mitre'); r = Q.difference(w); s.bryla(r, -1.4, .55, '#8b8880', wierzch='#a5a299'); s.plyta(w, -.9, '#232a26')
    for g in (Q.buffer(-.12, join_style='mitre'), w.buffer(.12, join_style='mitre')):
        q = list(g.exterior.coords)
        for a, b in zip(q, q[1:]):
            if g.area > 200 and LineString([a, b]).distance(Point(4716.6, 1491.8)) < 1: # przerwa na kładkę
                t = [(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k) for k in (.3, .52)]; cz = [(a, t[0]), (t[1], b)]
            else: cz = [(a, b)]
            for c, d in cz:
                for y in (1.05, 1.5): lin(s, c[0], y, c[1], d[0], y, d[1], .05, '#5fa394')
                n = max(1, round(math.dist(c, d) / 1.6))
                for i in range(n + 1): s.pud(c[0] + (d[0] - c[0]) * i / n, c[1] + (d[1] - c[1]) * i / n, .55, 1.52, .05, .05, 0, '#5fa394')
    lin(s, 4707, .1, 1478.5, 4714.4, .1, 1489, .35, '#a5a299'); a, b = (4715.4, 1490.6), (4722.2, 1501.4); an = math.atan2(b[1] - a[1], b[0] - a[0]); L = math.dist(a, b); s.pud((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .3, .56, L, 2.1, an, '#9c9990')
    for k in (-.98, .98):
        ox, oz = -math.sin(an) * k, math.cos(an) * k
        for y in (1.05, 1.5): lin(s, a[0] + ox, y, a[1] + oz, b[0] + ox, y, b[1] + oz, .05, '#5fa394')
        for i in range(7): s.pud(a[0] + (b[0] - a[0]) * i / 6 + ox, a[1] + (b[1] - a[1]) * i / 6 + oz, .5, 1.52, .05, .05, an, '#5fa394')
    s.pud(4732.6, 1510.4, 0, .5, 9, 4.6, an - math.pi / 2, '#9a978e'); s.pud(4732.6, 1510.4, .5, .52, 8, 3.6, an - math.pi / 2, '#1c1f1d') # komora za zaporą
def plywajace(s): # drewniana zagroda na wodzie przy wędkarzach
    P = [(4764, 606), (4748.6, 589.6), (4759, 575), (4767.6, 580)]
    for (x0, z0), (x1, z1) in zip(P, P[1:]): lin(s, x0, .12, z0, x1, .12, z1, .3, '#a58d52')
NL = 1 # normalna w stronę lądu
def karczma_ogr(s): # parasole i ławy przed karczmą
    for x, z in ((5136.7, 1736.7), (5140.8, 1733.8)):
        parasol(s, x, z, '#eceae2', 1.9, 2.6); s.pud(x, z, .68, .75, 1.9, .8, -.5, DREW)
        for q in (-.75, .75): s.pud(x + .48 * q, z + .88 * q, .4, .46, 1.9, .3, -.5, DREW)
WOLNE = [(4500, 1370, poch), (4740, 1482, stopnie), (4711, 1484, przelew), (4760, 590, plywajace), (4748, 670, azur(AZUR[:7])), (4620, 960, azur(AZUR[6:13])), (4520, 1160, azur(AZUR[12:])), (5138, 1735, karczma_ogr), ladowarka(117.5, 1736.5, -.42, -.91), ladowarka(141, 1717, .07, 1), (4440, 925, bugaj), (5168, 835, przystan), (-935, 1525, wodny), (-1004, 1469, linowy), (1945, 1012, amfiteatr), (1982, 972, placjp), (2330, 1006, ratusz), (2150, 943, nieznany), (2128, 977, kolumna_m), (2122, 1002, katyn), postac(2386, 1163, 2.4, 2.2, '#5b5a52'),
    glaz(2089, 1042), (2086.7, 2003, fontanna), (2131, 2123, slizgawka), (1969, 2570, trybuny), (1533, 911, budka), (1440, 885, ulica), (2325, 1005, ogrodki), (1214, 894, kam54), maszt_k(-534, -1352), maszt_k(1509, 1520, 34), maszt_k(3969, -2602)]
