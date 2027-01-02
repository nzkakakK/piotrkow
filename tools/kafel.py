"""Jeden kafel 400 × 400 m: teren, budynki, zieleń, ogrodzenia, latarnie, mapa powierzchni i światła. Uruchamiany przez world.py
w przestrzeni nazw z danymi globalnymi oraz CI, CJ = numer kafla. Geometria liczona z marginesem, zapisywane jest tylko wnętrze."""
G_DRIVE = drive; MARG = 70; X0_, Y0_ = CI * CS, CJ * CS; CELL = box(X0_, Y0_, X0_ + CS, Y0_ + CS); DOM = CELL.buffer(MARG, join_style='mitre'); BIG = CELL.buffer(130, join_style='mitre'); CX, CZ = X0_ + CS / 2, Y0_ + CS / 2; prepare(CELL); prepare(DOM)
inC = lambda x, z: X0_ <= x < X0_ + CS and Y0_ <= z < Y0_ + CS
infra = Tinf(BIG); land = Tland(DOM); use = Tuse(DOM); drive = Tdr(DOM); serv = Tsv(DOM); foots = Tft(DOM); track = Ttk(DOM); edges = drive + serv; railc = Trl(DOM); load = lambda t: Twat(DOM) if t == 'water' else Tbld(BIG)
def union(l): return unary_union(l) if len(l) else Polygon()
buf = lambda e, d=0: e['g'].buffer(e['w'] / 2 + d, cap_style='round', join_style='round', quad_segs=6)
road = unary_union([buf(e) for e in drive])
near = unary_union([Point(nodes[n]).buffer(17) for n, es in deg.items() if len(es) >= 3 and DOM.contains(Point(nodes[n]))])
closed = road.buffer(5, quad_segs=6).buffer(-5, quad_segs=6)
ow_ = {}
for e in drive:
    if e['ow'] and not e['rb'] and e['n'] and e['cl'] != 'motorway': ow_.setdefault(e['n'], []).append(buf(e))
med = unary_union([p for l in ow_.values() if len(l) > 1 for p in polys(unary_union(l).buffer(7).buffer(-7).difference(road)) if p.area > 25]) # pas między jezdniami tej samej ulicy
# wysepki przy prawoskrętach: trójkąt między łącznicą a jezdniami głównymi zostaje zielony, zamiast zlać się z asfaltem
wys_ = []
for e in drive:
    if e['sub'] != 'link' or e['cl'] in ('motorway', 'trunk') or e['g'].length > 90: continue
    sa = {o for q in deg[e['a']] for o in ((q['a'], q['b']) if isinstance(q, dict) else ())}; sb = {o for q in deg[e['b']] for o in ((q['a'], q['b']) if isinstance(q, dict) else ())}
    for c in (sa & sb) - {e['a'], e['b']}:
        t = Polygon([*e['g'].coords, nodes[c]]).buffer(0)
        for p in polys(t.difference(road.buffer(.25)).buffer(-.6).buffer(.6)):
            if p.area > 5: wys_.append(p)
med = unary_union([med, *wys_])
road = road.union(closed.intersection(near).difference(med)).buffer(.02)
road = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 6]) for p in polys(road)])
svc = unary_union([buf(e) for e in serv]); svc = svc.union(road).buffer(2, quad_segs=4).buffer(-2, quad_segs=4).difference(road).difference(med)
PLACP = Polygon([(-320.7, 709.4), (-302.7, 711.0), (-287.8, 712.3), (-274.8, 713.0), (-259.9, 714.9), (-244.1, 717.0), (-239.6, 716.8), (-239.2, 712.3), (-233.3, 712.3), (-233.3, 717.9), (-231.5, 721.2), (-228.2, 722.7), (-224.5, 722.2), (-219.8, 717.9), (-219.8, 736.5), (-222.4, 734.5), (-225.0, 734.0), (-237.5, 733.4), (-248.3, 732.1), (-257.1, 731.2), (-271.1, 728.6), (-282.2, 728.0), (-293.4, 727.5), (-296.2, 728.6), (-297.9, 731.4), (-298.1, 735.6), (-297.0, 739.3), (-295.3, 742.1), (-309.3, 742.1), (-306.0, 738.4), (-304.1, 734.7), (-303.6, 726.3), (-304.1, 723.5), (-305.5, 721.8), (-313.0, 721.0), (-321.4, 720.3)]).buffer(0) # pętla autobusowa przy Słowackiego: cały plac z asfaltu, obrys ze zdjęcia lotniczego
PLACZ = box(-322, 706, -221, 741).difference(PLACP.buffer(.3)) # wokół placu trawnik, bez utwardzeń
if DOM.intersects(PLACP): svc = svc.difference(PLACZ).union(PLACP).difference(road).difference(med)
trk = unary_union([buf(e) for e in track]) if track else Polygon()
# ---------------------------------------------------------------- budynki
B = [r for r in load('building') if r['g'].area > 8 and code(r['g'].centroid) != 'x']
bl = []
for r in B:
    for p in polys(make_valid(r['g'])):
        if p.area > 8 and BIG.contains(p.centroid): bl.append((p, r))
# szopy i garaże, które mapa stawia na jezdni: małe budynki zachodzące na pas ruchu znikają
SZL_ = unary_union([e['g'].buffer(e['w'] / 2 - .2, cap_style='flat') for e in drive if not e['tun'] and e['g'].intersects(BIG)] or [Polygon()]); bl = [t for t in bl if t[0].area > 190 or t[0].intersection(SZL_).area < max(1.2, .05 * t[0].area)]
AUT_ = unary_union([e['g'].buffer(e['w'] / 2 + 9, cap_style='flat') for e in drive if e['cl'] == 'motorway' and not e['tun'] and e['g'].intersects(BIG)] or [Polygon()]); bl = [t for t in bl if t[0].area > 120 or not t[0].intersects(AUT_)] # w pasie autostrady nie ma budek ani altan
bl.sort(key=lambda t: -t[0].area)
btree = STRtree([p for p, _ in bl]); drop = set()
for i, (p, r) in enumerate(bl): # obrysy powielone przez różne źródła
    for j in btree.query(p):
        if j > i and i not in drop and bl[j][0].intersection(p).area > .5 * bl[j][0].area: drop.add(int(j))
bl = [b for i, b in enumerate(bl) if i not in drop]
BU = unary_union([p for p, _ in bl]); BUb = BU.buffer(.4)


# ---------------------------------------------------------------- powierzchnie
U = lambda f: unary_union([p for r in use if f(r) for p in polys(make_valid(r['g']))] or [Polygon()]).intersection(DOM)
parkp = [p for r in infra if r['class'] == 'parking' for p in polys(make_valid(r['g'])) if p.intersection(BU).area < .3 * p.area]
mall = next((p for p, r in bl if nm(r) == 'Focus Mall'), Polygon())
resid = [e for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified') and not e['rb']]
fw = [e for e in foots if not e['tun']]
_las = unary_union([p for q in land if q['class'] in ('wood', 'forest') for p in polys(make_valid(q['g']))] + [p for q in use if q['class'] in ('forest',) for p in polys(make_valid(q['g']))] or [Polygon()]).intersection(BIG)
DZIK = [e for e in fw if e['cl'] in ('path', 'footway', 'cycleway') and not e['n'] and not _las.is_empty and e['g'].intersection(_las).length > .5 * e['g'].length]; _dz = {id(e) for e in DZIK}; fw = [e for e in fw if id(e) not in _dz] # w lesie są wydeptane ścieżki, nie chodniki z kostki
fpoly = unary_union([e['g'].buffer(e['sw'] / 2 if e.get('sw') and e['cl'] != 'steps' else {'pedestrian': 2, 'path': .9, 'steps': 1}.get(e['cl'], 1.15), cap_style='round') for e in fw if e['cl'] != 'cycleway' and not (e['cl'] == 'path' and not e['surf'])])
dirt = unary_union([e['g'].buffer(.6) for e in fw if e['cl'] == 'path' and not e['surf']])
half = lambda e, sd: e['g'].buffer(sd * (e['w'] / 2 + e.get('sk', 1.9)), single_sided=True, join_style='round') # w układzie z osią z w dół lewa strona shapely to prawa strona jezdni
side = unary_union([half(e, sd) for e in resid for sd, k in ((1, 0), (-1, 1)) if e['sd'][k]] + [buf(e, e.get('sk', 1.9)) for e in resid if all(e['sd'])]).difference(unary_union([buf(e, 3) for e in drive if e['cl'] in ('secondary', 'tertiary')]))
plat = unary_union([p for r in infra if r['class'] == 'platform' for p in polys(r['g'])] + [r['g'].buffer(1.5) for r in infra if r['class'] == 'platform' and r['g'].geom_type == 'Point'])
plaza = U(lambda r: r['class'] in ('plaza', 'pedestrian')).union(mall.buffer(7).difference(mall))
# trawnik wrysowany w plac albo chodnik zostaje trawnikiem; teren nieopisany w danych jest utwardzony tam, gdzie zieleń opisano szczegółowo, i na podwórkach śródmieścia
GREEN = ('grass', 'village_green', 'garden', 'flowerbed', 'meadow', 'park', 'recreation_ground', 'cemetery', 'allotments', 'farmland', 'orchard', 'farmyard')
pg = lambda g: unary_union([p for p in polys(g) if p.area > .01]) if polys(g) else Polygon()
lawn = pg(U(lambda r: r['class'] in ('grass', 'village_green', 'garden', 'flowerbed') and r['g'].area < 9000)); green = pg(U(lambda r: r['class'] in GREEN).union(unary_union([p for r in land if r['class'] in ('wood', 'forest', 'scrub', 'grass', 'grassland', 'heath', 'wetland') for p in polys(make_valid(r['g']))] or [Polygon()])))
OLD = box(1540, 560, 2900, 1720); small = unary_union([p.buffer(13) for p, r in bl if 45 < p.area < 230 and (r['num_floors'] or 1) < 3 and r['class'] not in ('retail', 'commercial', 'garages', 'roof') and not OLD.contains(p.centroid)])
STN = Polygon([(1536, 900), (1547, 780), (1556, 640), (1604, 640), (1604, 700), (1668, 712), (1665, 806), (1655, 820), (1619, 820), (1617, 846), (1636, 880), (1636, 905)])
BUSY = Polygon([(1629, 772), (1643, 758), (1648, 711), (1667, 713), (1663.5, 760), (1660, 806), (1653, 819), (1620, 818.5), (1624, 806), (1626, 790)]) # plac manewrowy Powiatowego Centrum Przesiadkowego
yard = unary_union([lawn.buffer(15).buffer(-9).difference(small), unary_union([p for p, _ in bl if OLD.contains(p.centroid)]).buffer(9).buffer(-6.5), STN]); yard = pg(pg(yard).difference(green))
CEN = SRODEK(Point(CX, CZ)); cem = pg(U(lambda r: r['class'] == 'cemetery')) if CEN else Polygon(); hale = pg(unary_union([p for p, r in bl if (code(r['g'].centroid) or 'h')[0] in 'ir' and p.area > 240])) if CEN else Polygon()
if CEN and not hale.is_empty: yard = pg(unary_union([yard, hale.buffer(8), hale.buffer(24).intersection(U(lambda r: r['class'] in ('industrial', 'commercial', 'retail')))]).difference(green)) # place wokół hal i sklepów
# zieleń i utwardzenie sprawdzone na zdjęciu satelitarnym kafla (katalog kom, tools/zdjecia.py): puste działki zostają trawą, prawdziwe place i parkingi dostają nawierzchnię
def satelita():
    from PIL import Image; from scipy.ndimage import uniform_filter, binary_opening, binary_closing, label
    f = f'{SRC}/kom/{CI}_{CJ}.jpg'
    if not os.path.exists(f): return Polygon(), Polygon(), None
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); a = a.reshape(420, 2, 420, 2, 3).mean((1, 3)); r, g, b = (uniform_filter(a[..., k], 3) for k in range(3)); L = (r + g + b) / 3
    zz = (2 * g - r - b > .24 * np.maximum(L, 25)) & (g > b * 1.10); ziel = zz & (L > 48); W_ = np.zeros((420, 420), bool)
    from PIL import ImageDraw; im = Image.new('1', (420, 420)); dr = ImageDraw.Draw(im)
    for q in polys(BU.buffer(26)): dr.polygon([(x - X0_ + 10, y - Y0_ + 10) for x, y in q.exterior.coords], fill=1)
    przy = np.asarray(im) # przy domach utwardzone jest także to, co beżowe (żwir, płyty); dalej to zwykle goła ziemia
    szary = ~zz & (L > 78) & (abs(r - g) < 22) & ((r - b < 24) | przy & (r - b < 40))
    ziel = binary_closing(binary_opening(ziel, np.ones((4, 4))), np.ones((4, 4))); szary = binary_opening(binary_closing(szary, np.ones((4, 4))) & ~ziel, np.ones((5, 5)))
    def obr(m, mn):
        lb, n = label(m); ile = np.bincount(lb.ravel()); out = []
        for y in range(m.shape[0]):
            w = lb[y]; k = np.flatnonzero(np.diff(np.r_[0, w > 0, 0]))
            for s_, e_ in zip(k[::2], k[1::2]):
                if ile[w[s_]] >= mn: out.append(box(X0_ - 10 + s_, Y0_ - 10 + y, X0_ - 10 + e_, Y0_ - 10 + y + 1.001))
        return unary_union(out).buffer(1.6).buffer(-3).buffer(1.5).simplify(.7) if out else Polygon()
    return obr(ziel, 45), obr(szary, 130), np.where((2 * g - r - b > .24 * np.maximum(L, 25)) & (g > b * 1.10), -1, np.where(L > 74, 1, 0)).astype(np.int8) # -1 zieleń, 1 jasny bruk lub asfalt, 0 cień albo ciemne auto
ZIEL, SZARY, TWARDE = satelita()
# rzędy zaparkowanych aut widoczne na zdjęciu satelitarnym: wzdłuż ulic i dróg osiedlowych szuka się powtarzalnego wzoru auto - przerwa co ok. 2,5 m; miejsce powstaje tylko tam, gdzie naprawdę parkują
PSL = []; pasy_ = []
FOTO = os.path.join(SRC, 'kom', f'{CI}_{CJ}.jpg')
if TWARDE is not None and os.path.exists(FOTO):
    from PIL import Image as _I; from scipy.ndimage import uniform_filter1d
    _a = np.asarray(_I.open(FOTO).convert('RGB')).astype(np.float32); _L = _a.mean(2); _Z = ((2 * _a[..., 1] - _a[..., 0] - _a[..., 2] > .24 * np.maximum(_L, 25)) & (_a[..., 1] > _a[..., 2] * 1.10)).astype(np.float32); _H, _W = _L.shape
    def pr(M, x, z): i = np.clip(((x - X0_ + 10) * 2).astype(int), 0, _W - 1); j = np.clip(((z - Y0_ + 10) * 2).astype(int), 0, _H - 1); return M[j, i]
    zaj = unary_union([BU.buffer(1.2), road.buffer(-.5), unary_union(parkp) if parkp else Polygon(), plat, U(lambda r: r['class'] in ('pitch', 'playground', 'cemetery', 'track', 'swimming_pool')).buffer(1)]); domki = unary_union([p.buffer(8) for p, t_ in bl if 55 < p.area < 210]); from shapely import prepare as _p0; _p0(zaj); _p0(domki); lat_ = np.arange(-1.7, 1.75, .5); KR = .5; ob_ = box(X0_ - 8, Y0_ - 8, X0_ + 408, Y0_ + 408); mam = []
    def plac(q): i_ = np.clip((q[:, 0] - X0_ + 10).astype(int), 0, 419); j_ = np.clip((q[:, 1] - Y0_ + 10).astype(int), 0, 419); return uniform_filter1d((TWARDE[j_, i_] > 0).astype(np.float32), 13) > .7
    for e in serv + [q for q in drive if q['cl'] in ('living_street', 'residential', 'unclassified', 'tertiary') and not q['rb']]:
        if e['tun'] or e['g'].length < 14 or not e['g'].intersects(ob_): continue
        Lg = e['g'].length; ss = np.arange(1, Lg - 1, KR); pt = np.array([e['g'].interpolate(s).coords[0] for s in ss]); q1 = np.array([e['g'].interpolate(min(Lg, s + .6)).coords[0] for s in ss]) - np.array([e['g'].interpolate(max(0, s - .6)).coords[0] for s in ss]); q1 /= np.maximum(np.linalg.norm(q1, axis=1, keepdims=True), 1e-6)
        if len(ss) < 24: continue
        for sd, pas_ in [(q, t) for t in range(6 if e['cl'] != 'tertiary' else 1) for q in (-1, 1)]: # pas 0: przy samej jezdni; dalsze: kolejne rzędy na placu równoległym do drogi, tylko gdy przed rzędem jest utwardzony przejazd
            n_ = np.column_stack([-q1[:, 1], q1[:, 0]]) * sd; naj = None
            for o_ in np.arange(-1.2, 3.3, .5) + pas_ * 4.5:
                D_ = e['w'] / 2 + o_ + 2.4; P_ = pt[:, None, :] + n_[:, None, :] * (D_ + lat_)[None, :, None]; m2 = pr(_L, P_[..., 0], P_[..., 1]); v = m2.mean(1); g_ = pr(_Z, P_[..., 0], P_[..., 1]).mean(1)
                d_ = v - uniform_filter1d(v, 11); k_ = 5; a0 = uniform_filter1d(d_ * d_, 21); ak = uniform_filter1d(d_ * np.roll(d_, k_), 21) / np.maximum(a0, 1); al = uniform_filter1d(d_ * np.roll(d_, 3), 21) / np.maximum(a0, 1) # siła wzoru i powtarzalność co 2,5 m, bez powtarzalności co 1,5 m
                dl = m2 - uniform_filter1d(m2, 11, axis=0); sp = a0 / np.maximum(uniform_filter1d((dl * dl).mean(1), 21), 1) # spójność w poprzek: auto stojące prostopadle jest jednolite na całej długości, cień drzewa nie
                sc = np.sqrt(np.maximum(a0, 0)) * ((ak - al * .5 > .16) | (sp > .52) & (ak - al * .5 > -.12)) * (sp > .36) * (uniform_filter1d(g_, 17) < (.3 if pas_ else .43)); sc = sc if not pas_ else sc * np.maximum(plac(pt + n_ * (D_ - 4.6)), plac(pt + n_ * (D_ + 4.6))); w_ = np.where(sc > 9.5, sc, 0).sum()
                if naj is None or w_ > naj[0]: naj = (w_, o_, sc, v, g_)
            w_, o_, sc, v, g_ = naj
            if os.environ.get('DBG') == '2' and pas_ == 0: print('dr', e['cl'], [round(t) for t in pt[len(pt) // 2]], sd, round(w_), o_, round(float(Lg)), 'sygn %.1f' % float(np.median(np.sqrt(np.maximum(a0, 0)))))
            if w_ < 9.5 * 14: continue
            on = sc > 9.5; i = 0
            while i < len(on):
                if not on[i]: i += 1; continue
                j = i
                while j < len(on) and (on[j] or on[j:j + 10].any()): j += 1
                a_, b_ = max(0, i - 6), min(len(on), j + 6); i = j
                if (b_ - a_) * KR < 10: continue
                best = max(range(5), key=lambda f: abs(sum(v[q] - (v[max(a_, q - 2)] + v[min(b_ - 1, q + 2)]) / 2 for q in range(a_ + f, b_, 5)))); D_ = e['w'] / 2 + max(o_, .1) + 2.4
                nowe = []
                for q in range(a_ + best, b_, 5):
                    if q >= len(ss): break
                    c_ = pt[q] + n_[q] * D_; an_ = math.atan2(n_[q][1], n_[q][0]); r_ = rotate(box(c_[0] - 2.3, c_[1] - 1.05, c_[0] + 2.3, c_[1] + 1.05), an_, use_radians=True)
                    if zaj.intersects(r_) or domki.intersects(r_) or any(abs(c_[0] - m[0]) + abs(c_[1] - m[1]) < 6 and math.hypot(c_[0] - m[0], c_[1] - m[1]) < (2.2 if abs(math.cos(an_ - m[2])) > .9 else 3.4) for m in mam): continue
                    nowe.append((q, c_, an_))
                gr_ = []; # tylko zwarte grupy: pojedyncze auto to nie parking
                for t in nowe:
                    if gr_ and t[0] - gr_[-1][-1][0] <= 5: gr_[-1].append(t)
                    else: gr_.append([t])
                for _, c_, an_ in [t for q in gr_ if len(q) >= (5 if pas_ else 3) for t in q]: mam.append((c_[0], c_[1], an_)); PSL.append(((float(c_[0]), float(c_[1])), an_)); pasy_.append(rotate(box(c_[0] - 2.75, c_[1] - 1.45, c_[0] + 2.5, c_[1] + 1.45), an_, use_radians=True))
print('miejsca', CI, CJ, len(PSL)) if os.environ.get('DBG') else 0
# auta rozpoznane na zdjęciu lotniczym liczą się tylko na parkingu z mapy albo na utwardzonym placu z dojazdem; trawnik, chodnik i pobocze to nie parking
PETLA = PLACP.buffer(3).union(PLACZ) # tu nie parkują osobówki
parkp += [q for q in (Polygon([(1030, 645), (1154, 654.2), (1154, 659.3), (1029, 649.5)]), Polygon([(1036, 632.6), (1142, 641), (1142, 646), (1035, 637.5)])) if q.intersects(BIG)] # parking przed komendą ciągnie się bez przerw po obu stronach ulicy
TWA_ = unary_union(parkp + [svc.difference(unary_union([buf(e, .5) for e in serv] or [Polygon()])).buffer(.4)]).difference(road.buffer(1.5)).difference(PETLA); __import__('shapely').prepare(TWA_)
SERW_ = unary_union([e['g'] for e in serv] or [Point(1e7, 1e7)]); PUB_ = unary_union([e['g'].buffer(e['w'] / 2) for e in drive if not e['tun']] or [Point(1e7, 1e7)])
def rzad_(k): # prawdziwy rząd: co najmniej cztery auta obok siebie przy drodze wewnętrznej, z dala od jezdni publicznej
    c, a = PSL[k]; P = Point(c)
    if PETLA.contains(P) or P.distance(SERW_) > 7.8 or P.distance(PUB_) < 4.6: return False
    return sum(1 for d, b in PSL if abs(d[0] - c[0]) < 11 and abs(d[1] - c[1]) < 11 and math.hypot(d[0] - c[0], d[1] - c[1]) < 10.5 and abs(math.sin(a - b)) < .35) >= 4
rz_ = [k for k in range(len(PSL)) if rzad_(k)]; tw_ = [k for k, q in enumerate(PSL) if TWA_.contains(rotate(box(q[0][0] - 2.0, q[0][1] - .8, q[0][0] + 2.0, q[0][1] + .8), q[1], use_radians=True))]; PSL0 = [Point(q[0]) for q in PSL]; PUL_ = unary_union([e['g'].buffer(e['w'] / 2) for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified', 'unknown') and not e['tun']] or [Point(1e7, 1e7)]); GL_ = unary_union([e['g'].buffer(e['w'] / 2 + 6) for e in drive if e['cl'] in ('primary', 'secondary', 'tertiary', 'motorway', 'trunk')] or [Point(1e7, 1e7)])
kr_ = [k for k in range(len(PSL)) if k not in {*rz_, *tw_} and Point(PSL[k][0]).distance(PUL_) < 4.6 and not GL_.contains(Point(PSL[k][0])) and pasy_[k].intersection(ZIEL).area < .3 * pasy_[k].area]; RZL_ = [] # rzędy aut wzdłuż ulic osiedlowych, także na trawniku: zwarte i bez zieleni w obrysie
kr_ = [k for k in kr_ if sum(1 for j in kr_ if math.dist(PSL[j][0], PSL[k][0]) < 10.5 and abs(math.sin(PSL[j][1] - PSL[k][1])) < .35) >= 4]; RZL_ = [q for q in polys(unary_union([pasy_[k] for k in kr_]).buffer(.5, join_style='mitre').buffer(-.5, join_style='mitre')) if q.area > 40]
pasy_ = [pasy_[k] for k in rz_]; PSL = [PSL[k] for k in sorted({*rz_, *tw_})]; parkp = [q for q in parkp if not PETLA.buffer(3).contains(q.centroid)]
PASY = pg(unary_union(pasy_).buffer(.4).buffer(-.4)) if pasy_ else Polygon()
if not ZIEL.is_empty: yard = pg(yard.difference(ZIEL))
if not SZARY.is_empty: yard = pg(unary_union([yard, SZARY.difference(unary_union([U(lambda r: r['class'] in ('pitch', 'playground', 'cemetery', 'farmland', 'allotments', 'railway')), unary_union([p for r in load('water') for p in polys(make_valid(r['g']))] or [Polygon()]).buffer(4), unary_union([g.buffer(6) for g, _ in railc]) if railc else Polygon()]))]).buffer(-.8).buffer(.8))
if not PASY.is_empty: yard = pg(yard.union(PASY))
if DOM.intersects(PLACZ): yard = pg(yard.difference(PLACZ).union(Polygon([(-286.2, 712.4), (-286.0, 709.4), (-276.7, 709.4), (-274.8, 712.2), (-259.9, 714.4), (-259.9, 712.3), (-239.6, 714.7), (-239.6, 716.8), (-244.1, 717.0), (-259.9, 714.9), (-274.8, 713.0)]))); pasy_ = pasy_
yard = pg(yard.union(unary_union([w_.buffer(4) for w_ in WIATY if w_.intersects(CELL)] or [Polygon()]).difference(BU).difference(road)))
if not cem.is_empty: yard = pg(yard.union(cem))
yard = pg(yard.union(Polygon([(608.865 + u * .9824 - v * .1866, 293.505 + u * .1866 + v * .9824) for u, v in [(-22, -8.6), (1, -8.6), (1, 9.4), (-14, 9.4), (-22, 4)]]).difference(BU).difference(road))) # dojazd do warsztatu przy Kostromskiej
# pasy dzielące: szeroka część w całości zielona, zwężenia i końce w całości brukowane; chodnik zostaje tylko na przejściach
medz = pg(med.buffer(-.75, join_style='mitre').buffer(.75, join_style='mitre').intersection(med)); medk = pg(med.difference(medz.buffer(.02))); yard = pg(yard.difference(med)); side = pg(side.difference(medz))
svc = pg(svc).union(pg(BUSY.intersection(DOM)).difference(lawn).difference(BU.buffer(.6)).difference(plat)).difference(road)
# autostrada i jej łącznice: asfaltowe pobocze bez krawężnika, dalej trawa zamiast bruku
MWE_ = [e for e in drive if e['cl'] in ('motorway', 'trunk') and not e['tun']]; POBA = Polygon()
if MWE_:
    POBA = unary_union([e['g'].buffer(e['w'] / 2 + (1 if e['sub'] == 'link' else 2.5), cap_style='flat') for e in MWE_]).buffer(1.2).buffer(-1.2).difference(road).difference(BU).difference(unary_union([UPC, DOWN]).intersection(BIG)); mw_ = unary_union([e['g'].buffer(e['w'] / 2 + 16) for e in MWE_]); yard = pg(yard.difference(mw_)); svc = pg(svc.difference(mw_.difference(unary_union([buf(e) for e in serv] or [Polygon()]))).union(POBA)).difference(road)
plaza = plaza.difference(lawn); slab = unary_union([p for r in use if r['class'] in ('plaza', 'pedestrian') and 'Rynek' in (nm(r) or '') for p in polys(make_valid(r['g']))] or [Polygon()]).difference(BU) # rynek z jasnych płyt
# zatoki postojowe, których nie ma w mapie: na zdjęciu lotniczym to szary, utwardzony pas przylegający do jezdni osiedlowej; dawniej wychodził z tego pusty jasny chodnik
ZAT_ = []; dz_ = [e for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified', 'unknown') and not e['tun'] and not e['rb'] and not e.get('prb') and e['g'].intersects(BIG)] + serv
if dz_ and not yard.is_empty:
    nie_ = unary_union([fpoly.buffer(.15), side, plat.buffer(9), DOWN.intersection(BIG), UPC.intersection(BIG), STN, BU.buffer(1.4), PETLA, slab, unary_union([Point(nodes[n]).buffer(8) for n, es in deg.items() if len(es) > 2 and BIG.contains(Point(nodes[n]))]), unary_union([Point(z[0], z[1]).buffer(5) for z in zebra if BIG.contains(Point(z[0], z[1]))]), unary_union([e['g'].buffer(e['w'] / 2 + 1) for e in drive if e['cl'] in ('primary', 'secondary', 'tertiary', 'motorway', 'trunk')]).buffer(5), *parkp, Point(2364, 975).buffer(270)]) # stare miasto ma własny bruk
    pas_y = unary_union([e['g'].buffer(e['w'] / 2 + 5.4, cap_style='flat') for e in dz_]); jez_ = road.union(svc)
    for q in polys(yard.intersection(pas_y).difference(nie_).difference(jez_).buffer(-1.05, join_style='mitre').buffer(1.05, join_style='mitre')):
        if q.area < 14 or q.distance(jez_) > .5: continue
        m = q.minimum_rotated_rectangle.exterior; m = list(m.coords); dl_ = sorted((math.dist(m[0], m[1]), math.dist(m[1], m[2])))
        if dl_[1] < 5.5 or jez_.buffer(.6).intersection(q.exterior).length < 5: continue # musi się opierać o jezdnię całym bokiem, a nie rogiem
        if q.area < .8 * q.convex_hull.area and dl_[1] < 18 or 2 * q.area / q.length < 1.7: continue # trójkąty na wjazdach
        if q.distance(PUL_) > .6 and sum(q.buffer(.8).contains(c) for c in PSL0) < max(2, dl_[1] / 13): continue # przy drodze wewnętrznej tylko tam, gdzie na zdjęciu stoją auta
        ZAT_.append(q)
    ZAT_ += [z for q in RZL_ for z in polys(q.difference(nie_).difference(jez_).difference(unary_union(ZAT_ or [Polygon()]).buffer(.05))) if z.area > 24]
    parkp += ZAT_; yard = pg(yard.difference(unary_union(ZAT_))) if ZAT_ else yard
if os.environ.get('ZDEB'): open(os.environ['ZDEB'], 'a').write(json.dumps([[[R2(v) for v in c] for c in q.exterior.coords] for q in ZAT_]) + chr(10))
# miejsca przy ulicy leżą w danych obok jezdni ze szparą, w której wyrastał krawężnik z trawnikiem: wąskie zatoki i parkingi bez dojazdu dochodzą do jezdni, chyba że w szparze biegnie chodnik
wjazd = []; RS_ = road.union(svc); chod = unary_union([fpoly, unary_union([e['g'].buffer(1.2) for e in fw if e['cl'] == 'cycleway'])])
for p in parkp:
    if p.area < 12 or not p.buffer(-3.7).is_empty and p.distance(RS_) < .25: continue
    R_ = RS_.intersection(p.buffer(7))
    if R_.is_empty: continue
    for q in polys(p.union(R_).buffer(2.4, join_style='mitre').buffer(-2.4, join_style='mitre').difference(p).difference(RS_).difference(BU.buffer(.5))):
        if q.area > .15 and q.distance(p) < .05 and q.distance(R_) < .05 and q.intersection(chod).area < .35 * q.area: wjazd.append(q)
park = unary_union(parkp + [q.buffer(.03) for q in wjazd]).difference(road)
hard = pg(road.union(svc).union(park))
cyc = unary_union([e['g'].buffer(1.2, cap_style='round') for e in fw if e['cl'] == 'cycleway']).difference(hard)
pav = unary_union([fpoly, side, plat, plaza.difference(slab), unary_union([STN.difference(green), medk]).intersection(DOM)]).buffer(.35, quad_segs=2).buffer(-.35, quad_segs=2).difference(hard).difference(cyc)
kerbA = road.union(svc).union(park).buffer(.14, quad_segs=3, join_style='mitre').difference(hard)
if MWE_: kerbA = kerbA.difference(POBA.buffer(.4))
PRk = PRB.intersection(CELL.buffer(60)); PRok = not PRk.is_empty
RUR = [RURE[k] for k in RURT.query(CELL.buffer(60), 'intersects') if RURE[k]['n'] != 'Kleszcz']
if RUR: kerbA = kerbA.difference(unary_union([e['g'].buffer(e['w'] / 2 + 4.2, cap_style='flat') for e in RUR]))
if PRok: pav = pav.difference(PRB.buffer(8, cap_style='flat'))
pav = pav.difference(kerbA); cyc = cyc.difference(kerbA)
# fronty segmentów w zabudowie szeregowej i bliźniaczej: podjazd do garażu, ścieżka do drzwi, płotek między ogródkami
LIS = lambda c: -45 < c.x < 45 and -70 < c.y < 62 # szeregówki na Liściastej: osobny model w osiedle.py
fr = {}; frd = {}; drv = []; frf = []; BUi = BU.buffer(-.3); __import__('shapely').prepare(BUi); _t = STRtree([p for p, _ in bl]); _r = STRtree([e['g'] for e in resid])
for bi, (p, r) in enumerate(bl):
    if not 60 < p.area < 200 or (r['num_floors'] or 0) > 3 or (r['class'] or 'house') not in ('house', 'terrace', 'residential', 'semidetached_house', 'detached', 'yes'): continue
    nb = [bl[j][0] for j in _t.query(p.buffer(.3), 'intersects') if j != bi and 60 < bl[j][0].area < 200]
    if not nb: continue
    q = max(nb, key=lambda t: t.buffer(.3).intersection(p).area); v = np.array([q.centroid.x - p.centroid.x, q.centroid.y - p.centroid.y]); v /= np.linalg.norm(v) or 1
    c = np.array(p.minimum_rotated_rectangle.exterior.coords); best = None
    for a, b in zip(c, c[1:]):
        L = math.dist(a, b); u = (b - a) / L
        if abs(u @ v) < .8 or not 4.8 < L < 13: continue
        m = (a + b) / 2; n = np.array([-u[1], u[0]]); n = n if n @ (m - [p.centroid.x, p.centroid.y]) > 0 else -n; k = _r.nearest(Point(*m))
        if k is None: continue
        d = resid[k]['g'].distance(Point(*m)) - resid[k]['w'] / 2
        if best is None or d < best[0]: best = (d, m, n, u, L)
    if not best or not 2.6 < best[0] < 22: continue
    d, m, n, u, L = best
    if BUi.intersects(LineString([m + n * .6, m + n * (d - .3)])): continue
    R_ = np.array([n[1], -n[0]]); s_ = -1 if int((m @ R_) // L) % 2 else 1; k = L / 6.5; frd[bi] = d, s_, int((m @ R_) // L); s_ = 1 if LIS(p.centroid) else s_ # oś +x elewacji patrząc z ulicy
    fr[bi] = (m, n, L, s_); g = m - R_ * s_ * 1.45 * k; e = m + R_ * s_ * 1.3 * k
    drv += [LineString([g + n * .8, g + n * (d + .5)]).buffer(1.45, cap_style='flat'), LineString([e, e + n * (d + .5)]).buffer(.6, cap_style='flat')]
    for q in (1, -1):
        if d > 4 and not LIS(p.centroid): frf.append(LineString([m + R_ * q * L / 2 + n * .3, m + R_ * q * L / 2 + n * max(1, d - 2.4)]))
mpg = lambda g: unary_union(polys(g)) if polys(g) else Polygon()
drvU = mpg(union(drv)).difference(mpg(unary_union([hard, kerbA, cyc, BU]))); pav = pav.union(drvU)
RWY = union([r['g'].buffer(9 if r['class'] == 'runway' else 4.5, cap_style='flat' if r['class'] == 'runway' else 'round') for r in infra if r['class'] in ('runway', 'taxiway')]).difference(BU); APR = union([r['g'] for r in infra if r['class'] in ('apron', 'helipad')]).difference(BU).difference(RWY) # lotnisko i lądowisko szpitalne
_szl = unary_union([buf(e) for e in drive if e['n'] == 'Kleszcz' and e['g'].centroid.y > 1712 and e['g'].centroid.x > 4000] or [Polygon()])
if not _szl.is_empty: kerbA = kerbA.difference(_szl.buffer(.4))
occ = mpg(unary_union([hard.difference(_szl), kerbA, pav, cyc, RWY]))
apron = BU.buffer(.5, join_style='mitre').difference(BU).difference(occ)
layers = {}
def lay(name, g):
    global occ
    layers[name] = mpg(g).intersection(DOM)
lay('asphalt', road.difference(_szl)); lay('svc', unary_union([svc, RWY]).difference(road)); lay('parking', park.difference(svc)); lay('kerb', kerbA); lay('paving', pav); lay('cycle', cyc)
def rest(name, g):
    global occ
    g = mpg(mpg(g).difference(occ)); lay(name, g); occ = mpg(occ.union(g))
POB = Polygon()
if RUR: # pobocza dróg za miastem: piach o nierównym brzegu
    pb_ = []
    for e in RUR:
        pr_ = random.Random(round(e['g'].length * 100)); g_ = e['g']; h_ = e['w'] / 2; pb_.append(g_.buffer(h_ + .4, cap_style='flat'))
        for t in np.arange(0, g_.length, .9):
            q = g_.interpolate(t)
            if not CELL.buffer(20).contains(q): continue
            a = dirat(g_, t); sd = pr_.choice((1, -1)); d_ = (h_ + pr_.uniform(.1, .5)) * sd; pb_.append(Point(q.x - math.sin(a) * d_, q.y + math.cos(a) * d_).buffer(pr_.uniform(.35, .95), quad_segs=3))
    POB = unary_union(pb_).intersection(DOM); rest('sand', POB)
def trzcina(): # trzcinowiska: mokradła i pas wzdłuż brzegów Bugaju, bez plaży i kamiennego umocnienia zapory
    w = [p for r in land if r['class'] == 'wetland' for p in polys(make_valid(r['g']))] + [MJ.TRZCINY]; big = [p for r in load('water') for p in polys(r['g']) if p.area > 5e4]
    for p in big:
        b = p.buffer(3.2).difference(p.buffer(-3.8)); xs = p.bounds; b = b if p.area < 1e5 else b.intersection(box(4850, xs[1], xs[2] + 9, xs[3] + 9)); rr = random.Random(5)
        w.append(b.difference(unary_union([Point(*p.exterior.interpolate(rr.random() * p.exterior.length).coords[0]).buffer(rr.uniform(6, 16)) for _ in range(int(p.exterior.length / 70))])))
    return unary_union(w).intersection(BIG).difference(MJ.PLAZA.buffer(9)) if w else Polygon()
def brzeg(p): # linia brzegu jezior i stawów: zaokrąglone załamania i drobne zatoczki zamiast prostych odcinków z mapy
    if p.area < 800: return p
    q = p.buffer(1.6).buffer(-3.2).buffer(1.6).segmentize(.9); f = lambda a: np.column_stack([a[:, 0] + .75 * np.sin(a[:, 0] * .21 + a[:, 1] * .33) + .34 * np.sin(a[:, 0] * .83 + a[:, 1] * .41) + .2 * np.sin(a[:, 1] * 1.63 + a[:, 0] * .5), a[:, 1] + .75 * np.sin(a[:, 1] * .24 - a[:, 0] * .29 + 1) + .34 * np.sin(a[:, 1] * .77 - a[:, 0] * .36 + 2) + .2 * np.sin(a[:, 0] * 1.71 - a[:, 1] * .6)]); return transform(q, f).buffer(0) if not q.is_empty else p
TRZ = trzcina(); PLYTY_ = unary_union([e['g'].buffer(1.55) for e in track + serv if e['g'].centroid.y > 120 and 4440 < e['g'].centroid.x < 5000 and LineString(MJ.AZUR + MJ.POCHYLNIA[1:]).buffer(55).contains(e['g'])] or [Polygon()]); rest('concrete', apron.union(APR).union(slab).union(PLYTY_)); SZUT_ = unary_union([buf(e) for e in drive if e['n'] == 'Kleszcz' and e['g'].centroid.y > 1712 and e['g'].centroid.x > 4000] or [Polygon()]); ZATW_ = Polygon([(5016.7, -5.6), (5027.2, -5.2), (5047.8, -15), (5062.2, -22.8), (5067.8, -16.7), (5071, -11), (5039, 4), (5017.5, 15)]); rest('gravel', ZATW_.union(SZUT_).union(unary_union([e['g'].buffer(.75) for e in DZIK] or [Polygon()])).union(trk.union(union([g.buffer(1.75, cap_style='flat') for g, _ in railc])).union(U(lambda r: r['class'] in ('brownfield', 'construction')).buffer(0)))); TRZ = pg(TRZ.difference(MJ.BETONY)); rest('trzcina', TRZ); rest('water', unary_union([brzeg(p) for r in load('water') for p in polys(r['g'])] + [r['g'].buffer(1.3) for r in load('water') if r['g'].geom_type.endswith('LineString') and not r.get('is_intermittent')]))
rest('concrete2', yard.difference(unary_union([p for r in use if r['class'] in ('playground', 'pitch') for p in polys(make_valid(r['g']))] or [Polygon()])).buffer(-.4).buffer(.4)); layers['concrete'] = mpg(layers['concrete'].union(layers.pop('concrete2')))
def grzedy(): # ogródki działkowe: grządki w równych rzędach na każdej działce
    o = []; zr = random.Random(CI * 911 + CJ * 37)
    for r in use:
        if r['class'] != 'allotments': continue
        g = make_valid(r['g']); q = list(g.minimum_rotated_rectangle.exterior.coords); a = math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]); c, s = math.cos(a), math.sin(a); q0 = q[0]; L1 = math.dist(q[0], q[1]); L2 = math.dist(q[1], q[2]); h = pr0(g.intersection(CELL.buffer(6)).difference(BU.buffer(1.5)).buffer(-1.5)); sg = 1 if (q[2][0] - q[1][0]) * -s + (q[2][1] - q[1][1]) * c > 0 else -1
        for i in range(int(L1 / 15)):
            for j in range(int(L2 / 12)):
                if zr.random() < .25: continue
                u, v = i * 15 + 7 + zr.uniform(-1, 1), j * 12 + 6 + zr.uniform(-1, 1); x, z = q0[0] + u * c - v * s * sg, q0[1] + u * s + v * c * sg
                if not h.contains(Point(x, z)): continue
                w, d = zr.uniform(1.6, 3.4), zr.uniform(1.4, 2.4); o.append(Polygon([(x + (k * w) * c - (m * d) * s, z + (k * w) * s + (m * d) * c) for k, m in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
    return unary_union(o) if o else Polygon()
from shapely.prepared import prep as pr0
pob_ = layers.get('sand'); rest('sand', unary_union([U(lambda r: r['class'] == 'playground'), MJ.PLAZA.intersection(DOM)])); layers['sand'] = mpg(unary_union([layers['sand'], pob_])) if pob_ is not None else layers['sand']; 
def boiska(): # murawa (piłka nożna i duże boiska), bieżnie, białe linie; reszta boisk ma nawierzchnię sztuczną
    tr, bi, li = [], [], []
    for r in use:
        g = make_valid(r['g'])
        if r['class'] not in ('pitch', 'track') or not g.intersects(CELL.buffer(60)): continue
        t = dict(r.get('source_tags') or []); sp = t.get('sport') or ''
        if r['class'] == 'track':
            if sp != 'horse_racing': bi.append(g.difference(g.buffer(-8.5)) if g.area > .6 * g.convex_hull.area else g)
            continue
        if not ('soccer' in sp or r.get('surface') == 'recreation_grass' or t.get('surface') == 'grass' or g.area > 3500 and not sp): continue
        tr.append(g); q = [np.array(c) for c in g.minimum_rotated_rectangle.exterior.coords][:4]
        if g.area < .85 * g.minimum_rotated_rectangle.area: continue
        if math.dist(q[0], q[1]) < math.dist(q[1], q[2]): q = q[1:] + q[:1]
        L, W = math.dist(q[0], q[1]) - 3, math.dist(q[1], q[2]) - 3; u, n = (q[1] - q[0]) / (L + 3), (q[2] - q[1]) / (W + 3); m = (q[0] + q[2]) / 2; k = min(1, L / 100)
        P = lambda a, b: tuple(m + u * a + n * b); ring = lambda a0, a1, b0, b1: LineString([P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1), P(a0, b0)])
        l = [ring(-L / 2, L / 2, -W / 2, W / 2), LineString([P(0, -W / 2), P(0, W / 2)]), Point(*m).buffer(9.15 * k).exterior] + [ring(*sorted((s * L / 2, s * (L / 2 - d * k))), -b * k, b * k) for s in (-1, 1) for d, b in ((16.5, 20), (5.5, 9.2))]
        li += [x.buffer(.09, cap_style='square', join_style='mitre') for x in l]
    f = lambda a: unary_union(a) if a else Polygon()
    return f(tr), f(bi), f(li)
BO_, BI_, LI_ = boiska(); rest('linie', LI_); rest('boisko', BO_); rest('tartan', U(lambda r: r['class'] == 'pitch').union(BI_)); rest('soil', dirt.union(grzedy()))
wood = unary_union([p for r in land if r['class'] in ('wood', 'forest') for p in polys(r['g'])]).intersection(DOM); scrub = unary_union([p for r in land if r['class'] == 'scrub' for p in polys(r['g'])]).intersection(DOM)
rest('forest', wood); layers['grass'] = DOM.difference(occ)
if MJ.SADD.intersects(DOM): # posadzka dziedzińca sądu, zieleń tylko w kwaterach
    q_ = MJ.SADD.difference(unary_union(MJ.SADZ)).intersection(DOM).difference(BU); layers['paving'] = mpg(layers.get('paving', Polygon()).union(q_)); [layers.__setitem__(k_, mpg(v_.difference(MJ.SADD))) for k_, v_ in list(layers.items()) if k_ not in ('paving', 'grass')]; layers['grass'] = mpg(layers['grass'].difference(q_).union(unary_union(MJ.SADZ).intersection(DOM)))
from shapely import set_precision, union_all
polep = [[] for _ in range(6)]; ogr = unary_union([p.buffer(16) for p, _ in bl if p.area > 40] + ([PRB.buffer(16)] if PRok else [])) # pola uprawne: wąskie pasy z różnymi uprawami, wzdłuż dłuższego boku pola
for r in use:
    if r['class'] not in ('farmland', 'meadow', 'orchard'): continue
    g = make_valid(r['g']); q = list(g.minimum_rotated_rectangle.exterior.coords); q = q if math.dist(q[0], q[1]) > math.dist(q[1], q[2]) else q[1:] + [q[1]]; a = math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]); a = a if a > -1e-9 else a + math.pi; u, n = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); pr_ = [c[0] * n[0] + c[1] * n[1] for c in q[:4]]; al = [c[0] * u[0] + c[1] * u[1] for c in q[:4]]; v, k = min(pr_), 0; zr = random.Random(round(v * 7 + min(al))); gc = g.intersection(CELL.buffer(2))
    if gc.is_empty: continue
    while v < max(pr_):
        w = zr.choice((14, 18, 22, 30, 44)); t = zr.choice((0, 1, 2, 3, 4, 5)); m0, m1 = min(al) - 5, max(al) + 5; s = Polygon([(u[0] * i + n[0] * j, u[1] * i + n[1] * j) for i, j in ((m0, v), (m1, v), (m1, v + w), (m0, v + w))])
        if s.intersects(gc): polep[t] += [p for p in polys(set_precision(s.intersection(gc), .01)) if p.area > 6]
        v += w
zaj = Polygon(); trawa = mpg(set_precision(mpg(layers['grass']), .01).difference(mpg(set_precision(mpg(ogr), .01)), grid_size=.01))
for k in range(6): f_ = mpg(mpg(mpg(union_all(polep[k] or [Polygon()], grid_size=.01)).intersection(trawa, grid_size=.01)).difference(zaj, grid_size=.01)); layers[f'pole{k}'] = f_; zaj = mpg(zaj.union(f_, grid_size=.01))
if not zaj.is_empty: layers['grass'] = mpg(mpg(set_precision(mpg(layers['grass']), .01)).difference(mpg(zaj), grid_size=.01))
LN = ['asphalt', 'svc', 'parking', 'kerb', 'paving', 'cycle', 'concrete', 'gravel', 'water', 'sand', 'tartan', 'soil', 'forest', 'grass'] + [f'pole{k}' for k in range(6)] + ['boisko', 'linie', 'trzcina'] # 22: trzcinowisko; 14–19: pola
HY = dict(trzcina=-.1, boisko=.075, linie=.085, **{f'pole{k}': .07 for k in range(6)}, kerb=.12, paving=.1, cycle=.1, concrete=.09, grass=.07, forest=.07, soil=.07, sand=.07, tartan=.08, water=-.25)

# ---------------------------------------------------------------- siatka terenu (cztery ćwiartki, wycięte korytarze tuneli)
def tri(p):
    rings = [np.array(p.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in p.interiors]
    v = np.vstack(rings); ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
    return v, earcut.triangulate_float64(v, ends).reshape(-1, 3)
class Bin:
    def __init__(s): s.b = bytearray(); s.h = []
    def add(s, a):
        a = a if isinstance(a, bytes) else a.tobytes(); o = len(s.b); s.b += a; s.b += b'\0' * (-len(s.b) % 4); return o
# nawierzchnie z kostki: 1 trylinka, 2 kostka czerwono-szara, 3 szara kostka na jezdni, 4 szara „kość” na chodniku
RYN_ = lambda c: math.hypot(c.x - 2364, c.y - 975) < 270 # stare miasto ma własny bruk
bk_ = [(e, 1 if e['n'] == 'Liściasta' else 3) for e in drive + serv if 'paving_stones' in e['surf'] or e['n'] == 'Liściasta']; bk_ = [(e, k) for e, k in bk_ if e['g'].intersects(BIG) and not RYN_(e['g'].centroid)]
BRJ = {k: unary_union([e['g'].buffer(e['w'] / 2 + .6, cap_style='flat') for e, q in bk_ if q == k] or [Polygon()]) for k in (1, 3)}; BRJ[3] = BRJ[3].difference(BRJ[1])
cho_ = lambda e: 2 if e['n'] == 'Liściasta' else (2, 4, 0, 4, 2)[sum(map(ord, e['n'] or 'x')) % 5]
import osrodek as OSR
if OSR.TEREN.intersects(BIG): # plac i tor ośrodka jazdy: jednolity asfalt, reszta terenu to krótka trawa
    A_ = OSR.ASFALT.intersection(DOM)
    for n_ in list(layers):
        if not layers[n_].is_empty and layers[n_].intersects(OSR.TEREN): layers[n_] = pg(layers[n_].difference(OSR.TEREN if n_ not in ('asphalt', 'svc') else A_))
    layers['svc'] = pg(unary_union([layers['svc'], A_])); layers['grass'] = pg(unary_union([layers['grass'], OSR.TEREN.intersection(DOM).difference(unary_union([layers['svc'], layers['asphalt']]))]))
BRC = {k: unary_union([e['g'].buffer(11 if e['n'] == 'Liściasta' else e['w'] / 2 + 5, cap_style='flat') for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified') and e['g'].intersects(BIG) and not RYN_(e['g'].centroid) and cho_(e) == k] or [Polygon()]) for k in (2, 4)}; BRC[4] = BRC[4].difference(BRC[2])
def brukuj(n, g):
    B_ = BRJ if n in ('asphalt', 'svc') else BRC if n == 'paving' else {}; o = []
    for k, b in B_.items():
        if b.is_empty or g.is_empty: continue
        o += [(p, k) for p in polys(g.intersection(b))]; g = g.difference(b)
    return o + [(p, 0) for p in polys(g)]
# skarpa: miękki grunt schodzi do wody na ostatnich 2,6 m, więc tafla sama wyznacza linię brzegu
WOD = layers['water']; SK = [0, .3, .8, 1.5, 2.6]; SKB = [WOD] + [WOD.buffer(d, quad_segs=3) for d in SK[1:]]; SKR = [SKB[k + 1].difference(SKB[k]) for k in range(4)] if not WOD.is_empty else []; SKM = {'gravel', 'sand', 'soil', 'forest', 'grass', 'trzcina', 'boisko', *(f'pole{k}' for k in range(6))}
def skarpa(n, g):
    if not SKR or n not in SKM or g.is_empty or not g.intersects(SKB[-1]): return [(p, nw, 0) for p, nw in brukuj(n, g)]
    return [(p, 0, 1) for b in SKR for p in polys(g.intersection(b)) if p.area > .001] + [(p, nw, 0) for p, nw in brukuj(n, g.difference(SKB[-1]))]
gb = Bin(); GH = []; T = CS / 2
for j in range(2):
    for i in range(2):
        t = box(X0_ + i * T, Y0_ + j * T, X0_ + (i + 1) * T, Y0_ + (j + 1) * T); cx, cz = X0_ + (i + .5) * T, Y0_ + (j + .5) * T; P, A, I = [], [], []; base = 0
        if DOWN.intersects(t): t = t.difference(DOWN)
        for li, n in enumerate(LN):
            y = HY.get(n, 0); lt = layers[n].intersection(t)
            for p, nw, sk in skarpa(n, lt):
                p = p if sk else p.simplify(.04)
                if p.is_empty or p.area < .03 or p.geom_type != 'Polygon': continue
                v, ix = tri(p)
                if not len(ix): continue
                a, b, c = v[ix[:, 0]], v[ix[:, 1]], v[ix[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
                ix = np.where((cr > 0)[:, None], ix[:, [0, 2, 1]], ix)
                fs = (1 - np.clip(shapely.distance(shapely.points(v), WOD) / 2.6, 0, 1)) ** 1.7 if sk else np.zeros(len(v)); P.append(np.column_stack([v[:, 0] - cx, y - (y + .38) * fs, v[:, 1] - cz])); A.append(np.column_stack([np.full(len(v), li), np.full(len(v), 255), np.full(len(v), nw), np.round(fs * 255)])); I.append(ix + base); base += len(v)
            if n == 'kerb' and not lt.is_empty: # pionowe ścianki krawężnika
                for ln in lines(MultiPolygon(polys(lt)).boundary):
                    q = np.array(ln.simplify(.05).coords)
                    for (x0, z0), (x1, z1) in zip(q, q[1:]):
                        P.append(np.array([[x0 - cx, -.05, z0 - cz], [x1 - cx, -.05, z1 - cz], [x1 - cx, .12, z1 - cz], [x0 - cx, .12, z0 - cz]])); A.append(np.array([[3, 0, 0, 0]] * 4)); I.append(np.array([[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) + base); base += 4
        if not P: continue
        P, A, I = np.vstack(P), np.vstack(A), np.vstack(I); small = len(P) < 65536
        GH.append(dict(x=cx, z=cz, n=len(P), c=int(I.size), w=int(not small), p=gb.add(np.round(np.column_stack([P, np.zeros(len(P))]) * 100).astype('<i2')), a=gb.add(A.astype('u1')), i=gb.add(I.astype('<u2' if small else '<u4'))))

# ---------------------------------------------------------------- mapa powierzchni i światła z góry
from PIL import ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt
PX = .390625; MP = 128; S = 1024 + 2 * MP; ox, oz = X0_ - MP * PX, Y0_ - MP * PX # 0,39 m na piksel, margines 50 m
idm = Image.new('L', (S, S), LN.index('grass')); d = ImageDraw.Draw(idm); px = lambda c: [((x - ox) / PX, (z - oz) / PX) for x, z in c]
def paint(p, v):
    if not p.interiors: d.polygon(px(p.exterior.coords), fill=v); return
    m = Image.new('1', (S, S)); q = ImageDraw.Draw(m); q.polygon(px(p.exterior.coords), fill=1)
    for h in p.interiors: q.polygon(px(h.coords), fill=0)
    idm.paste(v, mask=m)
for n in ['forest', 'soil', 'sand', 'tartan', 'gravel', 'water', 'concrete', 'paving', 'cycle', 'kerb', 'parking', 'svc', 'asphalt']:
    for p in polys(layers[n]): paint(p, LN.index(n))
for p in polys(layers['trzcina']): paint(p, 14)
for p, _ in bl: paint(p, 15)
free = BU.buffer(1.2); prepare(free); hard25 = hard.buffer(.25); prepare(hard25); lamps = []; lall = []; LISC_ = unary_union([e['g'] for e in drive if e['n'] == 'Liściasta' and e['g'].intersects(BIG)] or [Polygon()]); LISC_ = None if LISC_.is_empty else LISC_
for l in Tlamp(CELL.buffer(45)):
    q_ = Point(l[0], l[1])
    if not DOM.contains(q_) or hard25.contains(q_) or free.contains(q_) or any(abs(a[0] - l[0]) < 14 and math.hypot(a[0] - l[0], a[1] - l[1]) < 14 for a in lall): continue
    if DOWN.buffer(1).contains(q_) or UPC.contains(q_): continue
    if LISC_ and LISC_.distance(q_) < 9: l = [*l[:3], 4] # niskie latarnie parkowe
    if 1030 < l[0] < 1935 and abs(l[1] - 903 - (l[0] - 1557) * (.085 if l[0] < 1557 else .06)) < 11 or 1512 < l[0] < 1935 and 880 < l[1] < 1010: l = [*l[:3], 7] # czarne pastorały z koszami kwiatów: Słowackiego od przejazdu i okolice
    elif 2050 < l[0] < 2730 and 870 < l[1] < 1165: l = [*l[:3], 4.5] # wieloramienne latarnie Starego Miasta i okolic zamku
    lall.append(l)
    if inC(l[0], l[1]): lamps.append(list(l))
S2 = S // 2; sx = PX * 2; lm = np.zeros((S2, S2), np.float32); yy, xx = np.mgrid[0:S2, 0:S2].astype(np.float32)
for x, z, a, h in lall:
    x += math.cos(a) * (1.6 if h > 8 else .8 if h > 5 else 0); z -= math.sin(a) * (1.6 if h > 8 else .8 if h > 5 else 0)
    r = h * 4; i0, i1 = max(0, int((x - r - ox) / sx)), max(0, int((x + r - ox) / sx) + 1); j0, j1 = max(0, int((z - r - oz) / sx)), max(0, int((z + r - oz) / sx) + 1)
    X = ox + (xx[j0:j1, i0:i1] + .5) * sx - x; Z = oz + (yy[j0:j1, i0:i1] + .5) * sx - z; d2 = X * X + Z * Z
    lm[j0:j1, i0:i1] += (h / np.sqrt(d2 + h * h)) ** 3.2 * np.clip(1 - np.sqrt(d2) / r, 0, 1) * (1. if h > 8 else .8 if h > 5 else .65)
bm = np.array(idm.resize((S2, S2), 0)) == 15
ao = np.exp(-distance_transform_edt(~bm) * sx / 2.2) if bm.any() else np.zeros((S2, S2)); ao2 = gaussian_filter(bm.astype(np.float32), 6); m2 = MP // 2
def enc(im, **k): o = io.BytesIO(); im.save(o, **k); return o.getvalue()
light = Image.fromarray(np.dstack([np.clip(lm * 190, 0, 255), np.clip(np.maximum(ao * .75, ao2) * 255, 0, 255), np.zeros_like(lm)]).astype('u1')[m2:m2 + 512, m2:m2 + 512]); lb = enc(light, format='WEBP', quality=82, method=4)
ids = np.array(idm)[MP:MP + 1024, MP:MP + 1024]; sb = gzip.compress(ids[::2, ::2].tobytes(), 6)
os.makedirs('/tmp/claude-0/ids', exist_ok=True); np.save(f'/tmp/claude-0/ids/{CI}_{CJ}.npy', ids[::2, ::2])

# ---------------------------------------------------------------- budynki: typ, wysokość, siatka
def inuse(p, *cl): return any(r['class'] in cl and r['g'].contains(p) for r in use if r['g'].geom_type.endswith('Polygon'))
def classify(p, r):
    c, a, n, f, h = r['class'], p.area, nm(r) or '', r['num_floors'], r['height']; ce = p.centroid
    m = np.array(p.minimum_rotated_rectangle.exterior.coords); s = sorted([math.dist(m[0], m[1]), math.dist(m[1], m[2])]); lat = LAT0 - ce.y / KY; lon = LON0 + ce.x / KX
    if n == 'Focus Mall': return 'mall', 13.5, 2
    if c == 'hangar' or c == 'transportation' and a > 150: return 'retail', 7, 1
    if abs(ce.x - 1613) < 3 and abs(ce.y - 732) < 3: return 'retail', 5.2, 1 # biały pawilon na rogu Grota-Roweckiego
    if abs(ce.x - 1611) < 3 and abs(ce.y - 834) < 3: return 'retail', 3.2, 1 # toaleta miejska
    old = 1560 < ce.x < 2900 and 700 < ce.y < 1720 # śródmieście i starówka: kamienice
    if old and s[0] > 18.5 and a / max(1, s[0] * s[1]) > .8 and c in (None, 'yes') and not f: return 'office', 7.2, 2 # szeroki pawilon, nie kamienica
    if old and 60 < a < 1100 and (c in (None, 'yes', 'residential', 'apartments', 'house', 'terrace', 'office', 'dormitory') or c in ('retail', 'commercial') and (f or 0) > 1) and not (f and f > 5) and not inuse(ce, 'industrial'):
        k = f or (3 if a > 150 else 2) - (int(ce.x * 3 + ce.y) % 5 == 0); return ('kam', k * 3.3 + .5, k) if k > 1 else ('house', 3.6, 1)
    if 'Kościół' in n or c in ('church', 'chapel'): return 'church', 14 if a > 700 else 11 if a > 300 else 7, 1
    if c in ('garage', 'garages') or inuse(ce, 'garages'): return 'garage', 2.7, 1
    if c in ('outbuilding', 'greenhouse', 'roof') or a < 32: return 'shed', 2.6, 1
    if c in ('retail', 'commercial', 'warehouse', 'industrial', 'service') or inuse(ce, 'commercial', 'retail', 'industrial') or any(k in n for k in ('JYSK', 'McDonald', 'Biedronka', 'Społem', 'Skwer')): return ('retail', 5.5 if a > 400 else 4, f or 1) if (f or 1) < 3 else ('office', f * 3.2 + .8, f)
    if c in ('office', 'public', 'university', 'school', 'kindergarten') or inuse(ce, 'school', 'kindergarten', 'university') or 'Hotel' in n or 'Szk' in n:
        f = f or (2 if a < 900 else 3 if c != 'kindergarten' else 2); return 'office', f * 3.2 + .8, f
    if f and f >= 4: return ('modern' if lat > 51.4131 and -700 < ce.x < 1210 else 'block'), f * 2.8 + 1, f
    if a > 230 and s[1] > 17 and s[0] < 21:
        if not (-700 < ce.x < 1210) or lat < 51.4128: return ('block', 5 * 2.8 + 1, 5) if c in ('apartments', 'residential') or a > 420 else ('house', 5.7, 2) if a < 300 else ('office', 7.2, 2)
        if c in ('apartments', 'residential') or a > 330: k = 4 if lon > 19.668 or lat < 51.4146 else 3; return 'modern', k * 2.9 + .8, k
    if h and h > 4 and a > 200: return ('retail', min(h, 14), 1)
    if a > 700: return 'retail', 6 if a < 4000 else 10, 1
    if a > 330: return 'office', 7.2, 2
    if f == 1 or a < 75 and not 60 < a: return 'house', 3.4, 1
    return 'house', (5.7, 5.7, 3.6)[int(ce.x * 7 + ce.y * 3) % 3] if a > 85 else 5.7, 2 if a <= 85 or int(ce.x * 7 + ce.y * 3) % 3 < 2 else 1
def opis(p, k): # kod z przeglądu -> (styl, wysokość, piętra, barwa dachu, dach spadzisty albo None)
    m = re.fullmatch(r'(.)(.?)(\d*)([_^]?)', k); t, d, f, s = m.groups(); col = KD.index(d) if d else 4; n = int(f) if f else 0; a = p.area
    if t == 'k': n = n or 2; return 'kam', n * 3.35 + .5, n, col, s == '^'
    if t == 'b': n = n or 5; return 'block', n * 2.8 + 1, n, col, s == '^'
    if t == 'm': n = n or 4; return 'modern', n * 2.9 + .8, n, col, s == '^'
    if t == 'o': n = n or 3; return 'office', n * 3.3 + .8, n, col, s == '^'
    if t == 'r': n = n or 1; return 'retail', (4.4 if a < 500 else 5.8) + (n - 1) * 3.2, n, col, s == '^'
    if t == 'i': return 'shed', (3 if a < 220 else 4.4 if a < 700 else 6.5 if a < 2500 else 9) + (3.4 if n > 1 and a < 2500 else 0), 1, col, s == '^'
    if t == 'g': return 'garage', 2.7, 1, col, False
    if t in 'tq': return 'shed', n * 3 or 1.3, 1, col, False # t: zbiornik, silos; q: komin (wysokość = liczba × 3 m)
    if t == 'c': return 'church', 13 if a > 700 else 10, 1, col, True
    if t == 'z': return 'glass', 2.3, 0, 4, True
    n = n or (1 if a < 115 and int(p.centroid.x * 7 + p.centroid.y * 3) % 3 == 0 else 2); return 'house', 3.4 if n == 1 else 2.85 * n, n, col, s != '_' # „_”: dom kostka z płaskim dachem
# wieże kościołów: x, z, bok, wysokość, hełm, barwa hełmu
WIEZE = [(2423.3, 1075, 8, 34, 14, 1), (2340.3, 1091, 6, 22, 7, 6), (2352.8, 1091, 6, 22, 7, 6), (2269.5, 923, 5, 22, 10, 6), (2106.7, 975, 3.5, 19, 7, 6), (2261.7, 819, 2.6, 17, 6, 1), (1879.3, 893, 8, 14, 7, 4), (1879.3, 906.5, 5, 18, 6, 4), (841.5, -688.5, 4.5, 24, 8, 0), (2396.5, 1697, 1.8, 11, 5, 1), (5388.5, 715, 4, 13, 5, 1), (-25, 1088, 9, 24, 5, 0)]
STY = ['block', 'house', 'modern', 'retail', 'office', 'garage', 'shed', 'church', 'mall', 'roofTile', 'roofFlat', 'roofMetal', 'plain', 'glass', 'kam']
BAY = dict(kam=(2.7, 3.3), block=(3.0, 2.8), house=(2.9, 2.8), modern=(3.2, 2.9), retail=(4.5, 5), office=(3.0, 3.2), garage=(2.8, 2.7), shed=(3, 2.6), church=(4.5, 12), mall=(6, 6.75))
PAL = 24
tb = {}
def out(x, z): return tb.setdefault(0, dict(P=[], N=[], U=[], F=[], I=[], n=0)), CX, CZ
def quad(o, pts, nrm, uv, info):
    t, cx, cz = o; k = len(pts)
    for (x, y, z), (u, v) in zip(pts, uv): t['P'].append((x - cx, y, z - cz)); t['N'].append(nrm); t['U'].append((u, v)); t['F'].append(info)
    a, b, c = (np.array(pts[i]) for i in (0, 1, 2)); fl = np.dot(np.cross(b - a, c - a), nrm) < 0
    for i in range(1, k - 1): t['I'].append((t['n'], t['n'] + (i + 1 if fl else i), t['n'] + (i if fl else i + 1)))
    t['n'] += k
def nrm3(a, b, c):
    n = np.cross(np.subtract(b, a), np.subtract(c, a)); n = n / (np.linalg.norm(n) or 1); return tuple(n if n[1] >= 0 else -n)
def walls(o, ring, y0, y1, st, col, seed, fl, bayh=None, plain=False, inside=False):
    q = list(ring.coords); 
    if ring.is_ccw: q = q[::-1]
    # układ x,z: zgodnie z ruchem wskazówek => normalna na zewnątrz = (-dz, dx)
    bw, bh = BAY.get(st, (3, 3)); 
    for (x0, z0), (x1, z1) in zip(q, q[1:]):
        L = math.hypot(x1 - x0, z1 - z0)
        if L < .05: continue
        nx, nz = (z1 - z0) / L, -(x1 - x0) / L; nb = round(L / bw); pl = plain or nb < 1 or L < bw * .75; nb = max(nb, 1)
        U1 = L / bw if pl else nb; V = (y1 - y0) / bh if pl else fl
        quad(o, [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], (nx, 0, nz) if inside else (-nx, 0, -nz), [(0, 0), (U1, 0), (U1, V), (0, V)], (STY.index(st), col, seed, 0 if pl else fl))
def flat(o, p, y, st, col, seed):
    v, ix = tri(p); t, cx, cz = o; b = t['n']
    for x, z in v: t['P'].append((x - cx, y, z - cz)); t['N'].append((0, 1, 0)); t['U'].append(((x - cx) / 3, (z - cz) / 3)); t['F'].append((STY.index(st), col, seed, 0))
    for a, c, e in ix:
        A, C, E_ = v[a], v[c], v[e]; cr = (C[0] - A[0]) * (E_[1] - A[1]) - (C[1] - A[1]) * (E_[0] - A[0]); t['I'].append((b + a, b + e, b + c) if cr > 0 else (b + a, b + c, b + e))
    t['n'] += len(v)
def gable(o, rect, y, col, wst, wcol, seed, slope=.7, hip=False, ov=.45, along=None):
    q = [np.array(c) for c in list(rect.exterior.coords)[:4]]
    sw = math.dist(q[0], q[1]) < math.dist(q[1], q[2])
    if along is not None: sw = abs(np.dot((q[1] - q[0]) / math.dist(q[0], q[1]), along)) < .7
    if sw: q = q[1:] + q[:1]
    a, b, c, d_ = q; W = math.dist(b, c); L = math.dist(a, b); ux = (b - a) / L; uz = (c - b) / W; h = W / 2 * slope; ou = 0 if along is not None else ov
    a2, b2, c2, d2 = a - ux * ou - uz * ov, b + ux * ou - uz * ov, c + ux * ou + uz * ov, d_ - ux * ou + uz * ov; dr = ov * slope
    ins = W / 2 * .9 if hip else -ov * 0
    r0 = (a + d_) / 2 + ux * (ins if hip else -ou); r1 = (b + c) / 2 - ux * (ins if hip else -ou); P = lambda p, yy: (p[0], yy, p[1])
    yl, yh = y - dr, y + h; sl = math.hypot(W / 2 + ov, h + dr); tb_ = lambda s: s / 1.6
    def pan(p, q_, r, s):
        pts = [P(p, yl), P(q_, yl), P(r, yh), P(s, yh)]; n = nrm3(*pts[:3]); f = (STY.index('roofMetal' if col in (4, 5, 6, 7, 8) else 'roofTile'), col, seed, 0); w = lambda k: float(np.dot(k - a2, ux)) / 1.6
        for lift, nn in ((0.12, n), (0, (0, -1, 0))): quad(o, [(x, yy + lift, z) for x, yy, z in pts], nn, [(w(p), 0), (w(q_), 0), (w(r), sl / 1.6), (w(s), sl / 1.6)], f if lift else (STY.index('plain'), 2, seed, 0))
    pan(a2, b2, r1, r0); pan(c2, d2, r0, r1)
    for s, (p, q_) in enumerate(((a2, b2), (c2, d2))): # rynny i czoło okapu
        n = -uz if s == 0 else uz; quad(o, [P(p, yl - .02), P(q_, yl - .02), P(q_, yl + .12), P(p, yl + .12)], (n[0], 0, n[1]), [(0, 0), (1, 0), (1, .1), (0, .1)], (STY.index('plain'), 23, seed, 0))
    if hip:
        for p, q_, r in ((b2, c2, r1), (d2, a2, r0)):
            pts = [P(p, yl + .12), P(q_, yl + .12), P(r, yh + .12)]; quad(o, pts, nrm3(*pts), [(0, 0), (W / 1.6, 0), (W / 3.2, sl / 1.6)], (STY.index('roofMetal' if col in (4, 5, 6, 7, 8) else 'roofTile'), col, seed, 0))
    else:
        for p, q_, e, n in ((b, c, (b + c) / 2, ux), (d_, a, (a + d_) / 2, -ux)): quad(o, [P(p, y), P(q_, y), P(e, yh)], (n[0], 0, n[1]), [(0, 0), (W / 3, 0), (W / 6, h / 3)], (STY.index(wst), wcol, seed, 0))
        for e0, e1, r, n in ((a2, d2, r0, -ux), (b2, c2, r1, ux)):
            for e in (e0, e1): quad(o, [P(e, yl), P(r, yh), P(r, yh + .12), P(e, yl + .12)], (n[0], 0, n[1]), [(0, 0), (1, 0), (1, .1), (0, .1)], (STY.index('plain'), 23, seed, 0))
    return yh, (r0 + r1) / 2, ux, uz
def kopert(o, p, y, col, seed, slope=.5, dmax=5): # dach czterospadowy nad dowolnym obrysem: pas połaci od okapu do kalenicy
    e = polys(p.simplify(.4).buffer(.35, join_style='mitre')); st = STY.index('roofMetal' if col in (4, 5, 6, 7, 8) else 'roofTile')
    lv = [(q, 0) for q in e]
    while lv: # kolejne odsunięcia: wąskie skrzydła kończą się niżej niż środek bryły
        q, d = lv.pop(); s0 = 1.7 if dmax < 7 else 2.4; inn = q.buffer(-s0, join_style='mitre') if d < dmax else Polygon(); B_ = q.boundary; ps = [r_ for r_ in polys(inn) if r_.area > 1.5]; inn = unary_union(ps) if ps else Polygon(); y0 = y - .12 + slope * d
        if not ps: flat(o, q, y0, 'roofTile' if st == 9 else 'roofMetal', col, seed); continue
        lv += [(r_, d + s0) for r_ in ps]
        for r_ in polys(q.difference(inn)):
            v, ix = tri(r_); t, cx, cz = o
            for f_ in ix:
                P_ = [(v[i][0], y0 + slope * min(s0, B_.distance(Point(*v[i][:2]))), v[i][1]) for i in f_]; n_ = nrm3(*P_); s_ = (-n_[2], n_[0]); l_ = math.hypot(*s_)
                u_ = [((a[0] * s_[0] + a[2] * s_[1]) / l_ / 1.6, a[1] / 1.6 * 2) if l_ > .05 else (a[0] / 1.6, a[2] / 1.6) for a in P_]
                b_ = t['n']; [t['P'].append((a[0] - cx, a[1], a[2] - cz)) for a in P_]; [t['N'].append(n_) for _ in P_]; [t['U'].append(a) for a in u_]; [t['F'].append((st, col, seed, 0)) for _ in P_]
                A_, B2, C_ = P_; cr = (B2[0] - A_[0]) * (C_[2] - A_[2]) - (B2[2] - A_[2]) * (C_[0] - A_[0]); t['I'].append((b_, b_ + 2, b_ + 1) if cr > 0 else (b_, b_ + 1, b_ + 2)); t['n'] += 3
def boxm(o, x, z, y0, y1, w, d_, ang, st, col, seed=0):
    r = rotate(box(x - w / 2, z - d_ / 2, x + w / 2, z + d_ / 2), ang, use_radians=True); walls(o, r.exterior, y0, y1, st, col, seed, 0, plain=True); flat(o, r, y1, 'plain', col, seed)
def rects(p, depth=0): # podział obrysu na prostokąty
    m = p.minimum_rotated_rectangle
    if m.area and p.area / m.area > .86: return [m]
    if depth > 2 or p.interiors: return None
    s = p.simplify(.35); q = np.array(s.exterior.coords)[:-1]
    if Polygon(q).exterior.is_ccw: q = q[::-1]
    best = None
    for i in range(len(q)):
        a, b, c = q[i - 1], q[i], q[(i + 1) % len(q)]; cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
        if cr <= .5: continue
        for v in (b - a, c - b):
            v = v / np.linalg.norm(v); v = v if v is not None else v
            for sg in (1, -1):
                from shapely.ops import split
                ln = LineString([b - v * sg * .01, b + v * sg * 60]); 
                try: ps = [x for x in split(p, LineString([b - v * 60, b + v * 60])).geoms if x.area > 3]
                except Exception: continue
                if len(ps) < 2: continue
                sc = sum(x.area / x.minimum_rotated_rectangle.area * x.area for x in ps) / p.area - .03 * len(ps)
                if best is None or sc > best[0]: best = (sc, ps)
    if not best: return None
    o = []
    for x in best[1]:
        k = rects(x, depth + 1)
        if k is None: return None
        o += k
    return o
# Płaskie dachy bloków z pomiaru GUGiK 09.04.2024, tools/lidar_2024.csv.
from dachy import DACHY_LIDAR
ELEW = [(float(q[0]), float(q[1]), int(q[2]), q[3]) for q in (l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'elewacje.txt'), encoding='utf8') if l[0] != '#')]; elew = lambda c: next((q for q in ELEW if abs(q[0] - c.x) < 1.5 and abs(q[1] - c.y) < 1.5), None)
colliders = []; labels = []; balc = []; doors = []; fronts = []; cnt = {}
roadlines = STRtree([e['g'] for e in edges] or [LineString([(CX, CZ), (CX + 1, CZ)])]); 
btree2 = STRtree([p for p, _ in bl])
import obiekty as OBJ, osiedle as OSI
TARASY = []
OS = OBJ.S(); OS.napisy = []; MOD = []
for bi, (p, r) in enumerate(bl):
    if not inC(p.centroid.x, p.centroid.y): continue
    random.seed(int(p.centroid.x * 13 + p.centroid.y * 71))
    if 'Dworzec kolejowy' in (nm(r) or '') or r['class'] == 'roof' and p.distance(Point(1550, 742)) < 5: 
        if 'Dworzec' in (nm(r) or ''): colliders.append([[R2(v) for v in c] for c in list(p.simplify(.1).exterior.coords)[:-1]] + [[12]])
        continue
    if p.distance(Point(1622.6, 858.4)) < 2: continue
    if r['class'] == 'roof': # wiata: płyta na słupach, bez ścian i kolizji
        o = out(p.centroid.x, p.centroid.y); q = p.simplify(.2); y = 4.6 if p.area > 250 else 3.5; walls(o, q.exterior, y, y + .3, 'plain', 23, 0, 0, plain=True); flat(o, q, y + .3, 'roofFlat', 0, 0); flat(o, q, y, 'plain', 23, 0); inn = q.buffer(-.5)
        for ring in [t.exterior for t in polys(inn)]:
            n_ = max(4, int(ring.length // 6))
            for k in range(n_): c_ = ring.interpolate((k + .5) / n_, normalized=True); boxm(o, c_.x, c_.y, 0, y, .16, .16, 0, 'plain', 23)
        continue
    ko = code(r['g'].centroid) if abs(r['g'].area - p.area) < 5 else None; srod = SRODEK(p.centroid); p = p.simplify(.12); st, h, fl, dk, sp = opis(p, ko) if ko else (*classify(p, r), None, None); ce = p.centroid; el_ = elew(ce)
    if el_ and el_[3] != '-': h, fl = (float(el_[3][1:]), fl) if el_[3][0] == 'h' else (h / max(fl, 1) * int(el_[3]) if fl else h, int(el_[3]))
    if st in ('block', 'modern') and h == 15 and fl == 5 and not sp and not el_:
        h = DACHY_LIDAR.get((round(ce.x, 1), round(ce.y, 1)), h)
    cnt[st] = cnt.get(st, 0) + 1; o = out(ce.x, ce.y); seed = random.randrange(256)
    if bi in fr and LIS(ce) and p.area > 80:
        m, n, L, s_ = fr[bi]; dd_, par_, nr_ = frd[bi]
        if ce.x <= (-ce.y * .27 + 3): _, k_, t_ = OSI.dom_zach(OS, m, n, L, p.area / L, dd_, par_ < 0, abs(nr_)); OS.kol += k_; MOD.append(p); continue
        _, k_, t_ = OSI.dom(OS, m, n, L, p.area / L, dd_, ce.x > (-ce.y * .27 + 3), par_ < 0, abs(nr_)); OS.kol += k_; TARASY.append(t_); MOD.append(p); continue
    if bi in fr and not ko and not LIS(ce) and not (1150 < ce.x < 2950 and 700 < ce.y < 1720) and not hard.intersects(LineString([fr[bi][0], (fr[bi][0][0] + fr[bi][1][0] * min(frd[bi][0], 9), fr[bi][0][1] + fr[bi][1][1] * min(frd[bi][0], 9))]).buffer(fr[bi][2] / 2 - .2, cap_style='flat')) and 5.4 < fr[bi][2] < 8.2 and 7.5 < p.area / fr[bi][2] < 14 and frd[bi][0] > 3.2 and int(abs(float(fr[bi][1] @ fr[bi][0])) // 40 * 7 + abs(float(fr[bi][1][0])) * 9) % 5 < 2 and not OBJ.znajdz(p): # ten sam typ segmentów w części innych szeregów
        m, n, L, s_ = fr[bi]; dd_, par_, nr_ = frd[bi]; _, k_, t_ = OSI.dom_zach(OS, m, n, L, p.area / L, dd_, par_ < 0, abs(nr_), dd_ > 5.5); OS.kol += k_; MOD.append(p); continue
    ob_ = OBJ.znajdz(p)
    if ob_: # charakterystyczny budynek: własny model zamiast ogólnej elewacji
        f_, z_ = ob_; big_ = not z_ or p.area >= max(q.area for q, _ in bl if (OBJ.znajdz(q) or (0,))[0] is f_) - 1; n_ = len(OS.napisy); (f_(OS, p, h, fl, dk, sp) if z_ else f_(OS, p, h, fl))
        if not big_: del OS.napisy[n_:]
        MOD.append(p); colliders.append([[R2(v) for v in c] for c in list(p.exterior.coords)[:-1]] + [[R2(max(h, 6))]]); continue
    colliders.append([[R2(v) for v in c] for c in list(p.exterior.coords)[:-1]] + [[R2(h)]])
    nb = int((ce.x + 4000) // 60 + (ce.y + 4000) // 60 * 7)
    wc = {'block': nb % 6, 'house': 6 + seed % 7, 'modern': 13 + nb % 3, 'office': 16 + seed % 3, 'retail': 19 + seed % 2, 'garage': 21, 'shed': 21 + seed % 2, 'church': 17, 'mall': 16, 'glass': 19, 'kam': (0, 3, 6, 5, 7, 9, 10, 12, 1, 16, 18)[int(ce.x // 9 + ce.y // 9 * 3) % 11]}[st]
    if ko and ko[0] in 'it' and dk in (3, 4, 5, 7, 8): wc = {3: 18, 4: 19, 5: 13, 7: 20, 8: 17}[dk] # hale z blachy
    if el_: wc = el_[2]
    if el_ and st in ('kam', 'house'): # wariant elewacji (vr w shaderze) zgodny ze zdjęciem: cegła tylko tam, gdzie jest naprawdę
        while ((seed * 5 + 3) % 16 < 3) != (el_[2] == 25 and st == 'kam') or st == 'house' and (seed * 5 + 3) % 16 > 12: seed = (seed + 1) % 256
    if ko == 'cw': # kościół NSJ: dach z białych załamanych płyt
        g = p.minimum_rotated_rectangle; q = np.array(g.exterior.coords); a_, b_ = (q[0], q[1]) if math.dist(q[0], q[1]) > math.dist(q[1], q[2]) else (q[1], q[2]); v_ = (b_ - a_); L_ = np.linalg.norm(v_); an = math.atan2(v_[1], v_[0]); n_ = 9
        walls(o, p.exterior, 0, 7.5, 'church', 13, seed, 1); flat(o, p, 7.5, 'roofFlat', 5, seed)
        for t_ in range(n_):
            s_ = rotate(box(ce.x + ((t_ + .5) / n_ - .5) * L_ - L_ / n_ / 2, ce.y - 40, ce.x + ((t_ + .5) / n_ - .5) * L_ + L_ / n_ / 2, ce.y + 40), an, origin=(ce.x, ce.y), use_radians=True).intersection(p)
            for g_ in polys(s_):
                if g_.area > 8: gable(o, g_.minimum_rotated_rectangle, 7.5 + 3.2 * math.sin(math.pi * (t_ + .6) / n_), 5, 'plain', 13, seed, .9, False, .05, (-math.sin(an), math.cos(an))); walls(o, g_.minimum_rotated_rectangle.exterior, 7.4, 7.5 + 3.2 * math.sin(math.pi * (t_ + .6) / n_), 'plain', 13, seed, 0, plain=True)
        continue
    if st == 'mall':
        walls(o, p.exterior, 0, 13.5, 'mall', wc, seed, 2); flat(o, p.buffer(-.4), 12.7, 'roofFlat', 0, seed); inn = p.buffer(-.4, join_style='mitre')
        for q in polys(inn): walls(o, q.exterior, 12.7, 13.5, 'plain', 16, seed, 0, plain=True, inside=True)
        flat(o, p.difference(inn), 13.5, 'plain', 23, seed)
        fz = lambda q: [(190 + a / 3, 490 + b / 3) for a, b in q] # punkty odczytane z porównania z widokiem z góry
        for q in ([(204, 266), (296, 270), (284, 600), (274, 700), (262, 850), (162, 836), (176, 684), (194, 684), (198, 424), (196, 420)], [(304, 292), (522, 296), (518, 414), (298, 402)]): flat(o, Polygon(fz(q)).buffer(0).intersection(inn), 12.82, 'roofFlat', 10, seed)
        for a0, b0, a1, b1 in ((382, 447, 436, 470), (533, 458, 586, 483), (375, 480, 416, 548), (546, 495, 583, 562), (370, 560, 410, 622), (540, 572, 578, 634), (362, 632, 402, 700), (532, 645, 574, 712), (360, 712, 416, 738), (512, 722, 572, 748), (460, 450, 508, 492), (440, 706, 490, 752)):
            (xa, za), (xb, zb) = fz(((a0, b0), (a1, b1))); boxm(o, (xa + xb) / 2, (za + zb) / 2, 12.7, 14, xb - xa, zb - za, .08, 'roofMetal', 7); boxm(o, (xa + xb) / 2, (za + zb) / 2, 12.7, 13.3, xb - xa + 1, zb - za + 1, .08, 'plain', 19)
        boxm(o, *fz([(475, 570)])[0], 12.7, 16.5, 17, 23, .08, 'plain', 16)
        for k in range(20):
            x, z = random.uniform(*p.bounds[::2]), random.uniform(*p.bounds[1::2])
            if inn.buffer(-6).contains(Point(x, z)): boxm(o, x, z, 12.7, 12.7 + random.uniform(1, 2.6), random.uniform(2, 6), random.uniform(1.6, 3), .1, 'plain', 23)
        continue
    if ko and ko[0] == 'q': # komin: zwężany trzon, pasy ostrzegawcze przy barwie czerwonej
        k_ = max(1, round(h / 6))
        for q_ in range(k_):
            r_ = p.buffer(-1.1 * q_ / k_); red = dk == 0 and q_ >= k_ // 2; walls(o, r_.exterior, h * q_ / k_, h * (q_ + 1) / k_, 'roofMetal' if red and q_ % 2 else 'plain', (0 if red and q_ % 2 else 13 if red else 17), seed, 0, plain=True); flat(o, r_, h * (q_ + 1) / k_, 'plain', 22, seed)
        continue
    pend = 1
    for ho in p.interiors: walls(o, ho, 0, h, st, wc, seed, fl, inside=True)
    rc = (0 if seed % 5 < 2 else 1 if seed % 5 < 4 else 2) if st != 'kam' else (1, 1, 2, 1, 0, 1, 1)[seed % 7]
    pitched = st in ('house', 'church', 'kam') or (st == 'shed' and p.area > 14)
    if ko: rc, pitched = dk, sp
    elif srod and st in ('house', 'shed'): rc = dachy(ce, seed); pitched = pitched and not (st == 'house' and p.area > 50 and seed % 5 == 1 and not any(bl[j][0] is not p and bl[j][0].area > 50 for j in btree2.query(p.buffer(.3), 'intersects') if j != bi))
    elif srod: dk = 1 if st != 'house' else None
    if pitched:
        rs = rects(p); along = None
        if st == 'house' and 60 < p.area < 200:
            nb_ = [bl[j][0] for j in btree2.query(p.buffer(.3), 'intersects') if j != bi and 60 < bl[j][0].area < 200]
            if len(nb_) >= 1:
                q_ = max(nb_, key=lambda t: t.buffer(.3).intersection(p).area); v_ = np.array([q_.centroid.x - ce.x, q_.centroid.y - ce.y]); along = v_ / (np.linalg.norm(v_) or 1); rs = [p.minimum_rotated_rectangle]
                rwi = int((ce.x * along[1] - ce.y * along[0]) // 25) % 3; rc = (2 if ce.x < 0 or bi % 4 else 0) if LIS(ce) else ((1, 0, 2)[(rwi + bi // 3) % 3] if srod and not ko else rc if ko else rwi); wc = 6 + (rwi * 2 + bi % 2) % 7; h, fl = 5.7, 2
        if rs:
            slope = (1.25 if st == 'church' else .28 if st in ('shed', 'office', 'block', 'modern', 'retail') else .45 if st == 'glass' else (.62, .5, .72)[seed % 3] if st == 'house' else (.34, .42, .28)[seed % 3]) if ko else 1.3 if st == 'church' else .32 if st == 'shed' else (.62, .75, .5)[seed % 3] if st != 'kam' else (.3, .36, .24)[seed % 3]; slope = (.11, .15, .09)[seed % 3] if st == 'kam' and rc not in (0, 1, 2) else slope; hp = st == 'house' and seed % 4 == 0 and len(rs) == 1
            for k, q in enumerate(sorted(rs, key=lambda q: -q.area)):
                sh = min(math.dist(*[q.exterior.coords[i] for i in (0, 1)]), math.dist(*[q.exterior.coords[i] for i in (1, 2)]))
                if sh < .8: continue
                yh, m, ux, uz = gable(o, q, h, rc, st, wc, seed, (.5 if along is not None else slope), hp and along is None, .2 if st == 'shed' else .45, along)
                if k == 0 and st in ('house', 'kam'): c_ = m + ux * (seed % 5 - 2) * .6 + uz * .7; boxm(o, c_[0], c_[1], h, yh + .7, .9, .5, math.atan2(ux[1], ux[0]), 'plain', 22)
                if k == 0 and st == 'kam': # kominy ceglane z czapami, lukarny, wyłazy, anteny
                    lg_ = max(math.dist(*[q.exterior.coords[i] for i in (0, 1)]), math.dist(*[q.exterior.coords[i] for i in (1, 2)])); a_ = math.atan2(ux[1], ux[0]); nk_ = max(1, int(lg_ // 7)); sl_ = (yh - h) / (sh / 2)
                    for i_ in range(nk_):
                        t_ = ((i_ + .5) / nk_ - .5) * lg_ * .9 + (seed * (i_ + 3) % 7 - 3) * .25; sg_ = 1 if (seed + i_) % 2 else -1; c_ = m + ux * t_ + uz * sg_ * min(1.1, sh * .12); w_ = .8 + (seed * (i_ + 1) % 4) * .28; boxm(o, *c_, yh - .9, yh + .95, w_, .55, a_, 'plain', 25 if (seed + i_) % 3 else 27); boxm(o, *c_, yh + .95, yh + 1.05, w_ + .16, .71, a_, 'plain', 16)
                        for e_ in range(int(w_ / .4)): boxm(o, *(c_ + ux * ((e_ + .5) * .4 - w_ / 2)), yh + 1.05, yh + 1.3, .2, .2, a_, 'plain', 25)
                    if sl_ > .2 and sh > 7:
                        for sg_ in (1, -1):
                            nd_ = int(lg_ // 6.5)
                            for i_ in range(nd_):
                                if (seed + i_ * 5) % 4 == 0: continue
                                d_ = sh * .27; c_ = m + ux * ((i_ + .5) / nd_ - .5) * lg_ * .9 + uz * sg_ * d_; y_ = yh - d_ * sl_; boxm(o, *c_, y_ - .5, y_ + .95, 1.25, 1.5, a_, 'plain', wc); boxm(o, *(c_ + uz * sg_ * .74), y_ - .12, y_ + .82, .95, .08, a_, 'glass', 0); boxm(o, *(c_ + uz * sg_ * .08), y_ + .95, y_ + 1.05, 1.55, 1.85, a_, 'plain', 22 if rc else 25)
                    c_ = m + ux * lg_ * .22; boxm(o, *c_, yh, yh + 1.9, .04, .04, a_, 'plain', 23)
                    for e_ in range(4): boxm(o, *c_, yh + 1.1 + e_ * .22, yh + 1.13 + e_ * .22, .03, .9 - e_ * .15, a_, 'plain', 23)
                if along is not None and LIS(ce) and ce.x > 0: # lukarna od strony ulicy
                    s_ = uz if uz[0] < 0 else -uz; m_ = m + s_ * sh * .24; y_ = yh - sh * .24 * .5; a_ = math.atan2(ux[1], ux[0]); boxm(o, *m_, y_ - 1.2, y_ + .95, 2.3, 2.0, a_, 'plain', 22); boxm(o, *(m_ + s_ * 1.02), y_ - .35, y_ + .7, 1.7, .06, a_, 'glass', 0); boxm(o, *(m_ + s_ * 1.0), y_ + .95, y_ + 1.07, 2.7, 2.4, a_, 'roofTile', 2)
            if st == 'church' and p.area > 300 and not srod:
                b0 = min(p.exterior.coords, key=lambda c: c[1] * .3 + c[0]); boxm(o, b0[0], b0[1], 0, 26, 5, 5, .2, 'plain', 17); gable(o, rotate(box(b0[0] - 2.5, b0[1] - 2.5, b0[0] + 2.5, b0[1] + 2.51), .2, use_radians=True), 26, 2, 'plain', 17, 0, 2.6, True, .2)
            flat(o, p, h - .05, 'plain', 2, seed); pitched = 'ok'
        elif ko:
            kopert(o, p, h, dk, seed, 1.1 if st == 'church' else .5, 8 if st == 'church' else 5); flat(o, p.buffer(.35, join_style='mitre'), h - .13, 'plain', 2, seed); pitched = 'ok'
    if st == 'church':
        for x_, z_, b_, h_, c_, k_ in WIEZE:
            if p.buffer(4).contains(Point(x_, z_)):
                q_ = p.minimum_rotated_rectangle.exterior.coords; a_ = math.atan2(q_[1][1] - q_[0][1], q_[1][0] - q_[0][0]); g_ = rotate(box(x_ - b_ / 2, z_ - b_ / 2, x_ + b_ / 2, z_ + b_ / 2.001), a_, use_radians=True); walls(o, g_.exterior, 0, h_, 'church', wc, seed, 2 if h_ > 20 else 1)
                boxm(o, x_, z_, h_, h_ + .4, b_ + .7, b_ + .7, a_, 'plain', 13); gable(o, g_, h_ + .4, k_, 'plain', wc, 0, c_ / (b_ / 2), True, .15); boxm(o, x_, z_, h_ + c_ - .2, h_ + c_ + 2, .12, .12, a_, 'plain', 23); boxm(o, x_, z_, h_ + c_ + 1.2, h_ + c_ + 1.35, .8, .12, a_, 'plain', 23)
    walls(o, p.exterior, 0, h, st, wc, seed, fl)
    if bi in fr and st == 'house':
        m, n, L, s_ = fr[bi]; k = L / 6.5; R_ = np.array([n[1], -n[0]]); fronts.append([R2(m[0]), R2(m[1]), round(math.atan2(n[0], n[1]), 3), R2(L), s_, wc, seed % 5]); g = m - R_ * s_ * 1.45 * k
        colliders.append([[R2(v) for v in g + R_ * i * 1.55 * k + n * j] for i, j in ((-1, 0), (1, 0), (1, 1.1), (-1, 1.1))] + [[2.8]])
    if pitched != 'ok':
        par = .5 if st in ('block', 'modern', 'office', 'retail') else .15; inn = p.buffer(-.3, join_style='mitre'); y = h + par
        walls(o, p.exterior, h, y, 'plain', wc if st != 'garage' else 23, seed, 0, plain=True); flat(o, p, h + .02, 'roofFlat', {None: 0, 9: 0, 0: 3}.get(dk, dk), seed)
        for q in polys(inn): walls(o, q.exterior, h, y, 'plain', wc, seed, 0, plain=True, inside=True)
        rim = p.difference(inn)
        for q in polys(rim): flat(o, q, y, 'plain', 23, seed)
        if st in ('block', 'modern', 'office') and p.area > 150:
            g = p.minimum_rotated_rectangle; co = np.array(g.exterior.coords); L = [co[1] - co[0], co[2] - co[1]]; L = max(L, key=np.linalg.norm); an = math.atan2(L[1], L[0]); u = L / np.linalg.norm(L); n_ = max(1, int(np.linalg.norm(L) // 14))
            for k in range(n_):
                c_ = np.array([ce.x, ce.y]) + u * ((k + .5) / n_ - .5) * np.linalg.norm(L)
                if p.buffer(-1.5).contains(Point(*c_)): boxm(o, c_[0], c_[1], h, h + (2.6 if fl > 6 else 1.3), 3 if fl > 6 else 1.4, 2.4 if fl > 6 else .8, an, 'plain', 17); boxm(o, c_[0], c_[1], h + (2.6 if fl > 6 else 1.3), h + (2.75 if fl > 6 else 1.42), 3.3 if fl > 6 else 1.7, 2.7 if fl > 6 else 1.1, an, 'plain', 23)
                v_ = np.array([-u[1], u[0]]); t_ = c_ + u * 3.4 # wywietrzniki, wyłaz i antena zbiorcza przy każdej klatce
                if p.buffer(-1.5).contains(Point(*t_)):
                    for e_ in range(3): boxm(o, *(t_ + u * e_ * .75), h, h + .85, .28, .28, an, 'plain', 19); boxm(o, *(t_ + u * e_ * .75), h + .85, h + .95, .42, .42, an, 'plain', 23)
                    boxm(o, *(t_ + v_ * 2.2), h, h + .5, 1, .8, an, 'plain', 19)
                    if (k + seed) % 2 == 0:
                        b_ = t_ - v_ * 1.8; boxm(o, *b_, h, h + 3.4, .06, .06, an, 'plain', 23)
                        for e_ in range(4): boxm(o, *b_, h + 2.1 + e_ * .34, h + 2.14 + e_ * .34, .04, 1.3 - e_ * .2, an, 'plain', 23)
        if st in ('retail', 'office') and p.area > 260: # centrale, klimatyzatory i świetliki na halach i urzędach
            g = p.minimum_rotated_rectangle; co = np.array(g.exterior.coords); L = [co[1] - co[0], co[2] - co[1]]; L = sorted(L, key=np.linalg.norm); an = math.atan2(L[1][1], L[1][0]); u = L[1] / np.linalg.norm(L[1]); v_ = L[0] / np.linalg.norm(L[0]); A_, B_ = np.linalg.norm(L[1]), np.linalg.norm(L[0]); in_ = p.buffer(-1.8)
            for k in range(min(9, max(1, int(A_ // 11)))):
                for q_ in range(min(4, max(1, int(B_ // 12)))):
                    c_ = np.array([ce.x, ce.y]) + u * ((k + .5) / max(1, min(9, int(A_ // 11))) - .5) * A_ + v_ * ((q_ + .5) / max(1, min(4, int(B_ // 12))) - .5) * B_; t_ = (seed + k * 7 + q_ * 5) % 6
                    if not in_.contains(Point(*c_)) or t_ == 5: continue
                    if t_ < 2: boxm(o, *c_, h, h + 1.25, 2.1, 1.1, an, 'plain', 19); boxm(o, *c_, h + 1.25, h + 1.34, 1.7, .9, an, 'plain', 23); boxm(o, *(c_ + u * 1.6), h + .3, h + .7, 1.2, .5, an, 'plain', 20)
                    elif t_ < 4 and st == 'retail': boxm(o, *c_, h, h + .38, 1.5, 1.5, an, 'plain', 16); boxm(o, *c_, h + .38, h + .56, 1.25, 1.25, an, 'glass', 0)
                    else: boxm(o, *c_, h, h + .8, .9, .9, an, 'plain', 16); boxm(o, *c_, h + .8, h + .9, 1.05, 1.05, an, 'plain', 23)
    # balkony i wejścia: dłuższa ściana
    if st in ('block', 'modern') and fl > 1:
        q = list(p.exterior.coords); q = q[::-1] if p.exterior.is_ccw else q; W = sorted(((math.dist(a, b), a, b) for a, b in zip(q, q[1:])), key=lambda t: -t[0])
        dst = lambda t: roadlines.geometries[roadlines.nearest(Point((t[1][0] + t[2][0]) / 2, (t[1][1] + t[2][1]) / 2))].distance(Point((t[1][0] + t[2][0]) / 2, (t[1][1] + t[2][1]) / 2)); lg = [t for t in W if t[0] > max(9, W[0][0] * .55)][:4]; bw, bh = BAY[st]; bh = h / fl if False else (h / fl)
        if lg:
            ent = min(lg, key=dst)
            for t in lg:
                L, a, b = t; nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; nb = max(1, round(L / bw)); w = L / nb; ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
                for k in range(nb):
                    cx_, cz_ = a[0] + ux * (k + .5) * w, a[1] + uz * (k + .5) * w
                    if t is ent and len(lg) > 1:
                        if nb < 4 and k == nb // 2 or nb >= 4 and k % 6 == 2: doors.append([R2(cx_), R2(cz_), round(math.atan2(nx, nz), 3), 0 if st == 'block' else 1])
                    elif k % 3 != 1 and nb > 2:
                        for f in range(1, fl): balc.append([R2(cx_), R2(f * bh), R2(cz_), round(math.atan2(nx, nz), 3), R2(w * .94), 0 if st == 'block' else 1, nb % 1 + (int(ce.x // 90) + int(ce.y // 90)) % 5])
    if nm(r): labels.append([nm(r), R2(ce.x), R2(ce.y), R2(h), st])
for mur in ([(-110.3, 3012.3), (-138.5, 2996.3), (-166, 3044.3), (-220.4, 3159.5), (-263.3, 3242.7), (-98.8, 3261.9), (-23.3, 3105.1), (2.3, 3060.3), (-47.6, 3037.9)],): # mur Zakładu Karnego
    for (x0, z0), (x1, z1) in zip(mur, mur[1:]):
        L_ = math.dist((x0, z0), (x1, z1)); n_ = max(1, round(L_ / 16)); an_ = math.atan2(z1 - z0, x1 - x0)
        for k in range(n_):
            x_, z_ = x0 + (x1 - x0) * (k + .5) / n_, z0 + (z1 - z0) * (k + .5) / n_
            if not inC(x_, z_): continue
            boxm(out(x_, z_), x_, z_, 0, 5, L_ / n_ + .1, .4, an_, 'plain', 13); boxm(out(x_, z_), x_, z_, 5, 5.2, L_ / n_ + .1, .7, an_, 'plain', 23)
            colliders.append([[R2(v) for v in c] for c in list(rotate(box(x_ - L_ / n_ / 2, z_ - .2, x_ + L_ / n_ / 2, z_ + .2), an_, use_radians=True).exterior.coords)[:-1]] + [[5]])
ob_dr = unary_union([road, svc, trk, BU]).buffer(.7); ob_dr = pr0(ob_dr); inne = STRtree([e['g'] for e in edges]) if edges else None
for e in drive: # drogi szybkiego ruchu: stalowe bariery z odblaskami i słupki prowadzące
    if e['cl'] not in ('motorway', 'trunk') or e['tun']: continue
    lc_ = e['w'] < 6 # łącznica: bariera zaraz za wąskim poboczem, w krótszych odcinkach, bo idzie po łuku
    n_ = max(1, round(e['g'].length / (4 if lc_ else 8))); P_ = [e['g'].interpolate(i / n_, normalized=True) for i in range(n_ + 1)]
    for i in range(n_):
        a, b = P_[i], P_[i + 1]; L_ = math.dist((a.x, a.y), (b.x, b.y)); mx, mz = (a.x + b.x) / 2, (a.y + b.y) / 2
        if L_ < 2 or not inC(mx, mz): continue
        ux_, uz_ = (b.x - a.x) / L_, (b.y - a.y) / L_; an_ = math.atan2(uz_, ux_)
        for sd in (1, -1):
            o_ = sd * (e['w'] / 2 + (1.45 if lc_ else 3.45)); x_, z_ = mx - uz_ * o_, mz + ux_ * o_; q_ = LineString([(x_ - ux_ * L_ / 2, z_ - uz_ * L_ / 2), (x_ + ux_ * L_ / 2, z_ + uz_ * L_ / 2)])
            if ob_dr.intersects(q_): continue
            OS.pud(x_, z_, .45, .78, L_, .07, an_, '#b4babd'); OS.pud(x_ + uz_ * sd * -.06, z_ + ux_ * sd * .06, 0, .7, .1, .12, an_, '#8f979b'); OS.kol.append((list(q_.buffer(.1, cap_style='flat').exterior.coords)[:4], .8))
            if i % 6 == 0: k_ = sd * .5; OS.pud(x_ - uz_ * k_, z_ + ux_ * k_, 0, 1.05, .12, .1, an_, '#f0f0ec'); OS.pud(x_ - uz_ * k_, z_ + ux_ * k_, .78, .92, .125, .105, an_, '#d8322c')
# bariery w pasie między jezdniami tam, gdzie widać je na zdjęciach ulicznych: [ulica, x od, z od, x do, z do]
BARY = [('Aleje Generała Władysława Sikorskiego', -2800, 400, -930, 1400), ('Miast Partnerskich', 3550, -560, 4420, 1185), ('Rakowska', 4000, -3100, 4400, -2530), ('Sulejowska', 4880, 1500, 7000, 2600)]
def bar_(x_, z_, L_, an_, ux_, uz_): # stalowa prowadnica na słupkach, z obu stron
    q_ = LineString([(x_ - ux_ * L_ / 2, z_ - uz_ * L_ / 2), (x_ + ux_ * L_ / 2, z_ + uz_ * L_ / 2)]); OS.pud(x_, z_, .45, .78, L_, .16, an_, '#b4babd'); OS.pud(x_, z_, 0, .7, .1, .1, an_, '#8f979b'); OS.kol.append((list(q_.buffer(.12, cap_style='flat').exterior.coords)[:4], .8))
bard_ = pr0(unary_union([road, svc, BU]).buffer(.15))
for nz_, ax_, az_, bx_, bz_ in BARY:
    pas = [e for e in drive if e['n'] == nz_ and e['ow'] and not e['rb'] and e['w'] >= 5 and ax_ < e['g'].centroid.x < bx_ and az_ < e['g'].centroid.y < bz_]
    for e in pas:
        n_ = max(1, round(e['g'].length / 4)); P_ = [e['g'].interpolate(i / n_, normalized=True) for i in range(n_ + 1)]
        for a, b in zip(P_, P_[1:]):
            L_ = math.dist((a.x, a.y), (b.x, b.y)); mx, mz = (a.x + b.x) / 2, (a.y + b.y) / 2
            if L_ < 1.5 or not inC(mx, mz): continue
            ux_, uz_ = (b.x - a.x) / L_, (b.y - a.y) / L_; an_ = math.atan2(uz_, ux_); r_ = LineString([(mx, mz), (mx + uz_ * 24, mz - ux_ * 24)]); best = None
            for f in pas: # jezdnia przeciwna po lewej stronie
                if f is e or not f['g'].intersects(r_): continue
                h_ = f['g'].intersection(r_); h_ = h_ if h_.geom_type == 'Point' else h_.centroid; k_ = f['g'].project(h_); c_, d_ = f['g'].interpolate(max(0, k_ - 2)), f['g'].interpolate(k_ + 2)
                if (d_.x - c_.x) * ux_ + (d_.y - c_.y) * uz_ < 0: t_ = (h_.distance(Point(mx, mz)), f); best = t_ if best is None or t_[0] < best[0] else best
            if not best: continue
            pusto = best[0] - e['w'] / 2 - best[1]['w'] / 2
            if pusto < .7: continue
            if pusto < 6: # wąski pas: jedna bariera pośrodku, rysuje ją jezdnia o wyższym kierunku
                if ux_ * .6 + uz_ * .8 < 0: continue
                o_ = e['w'] / 2 + pusto / 2
            else: o_ = e['w'] / 2 + 1.1
            x_, z_ = mx + uz_ * o_, mz - ux_ * o_
            q_ = LineString([(x_ - ux_ * L_ / 2, z_ - uz_ * L_ / 2), (x_ + ux_ * L_ / 2, z_ + uz_ * L_ / 2)]).buffer(.15)
            if bard_.intersects(q_) or pav.intersects(q_): continue
            bar_(x_, z_, L_ + .05, an_, ux_, uz_)
for x_, z_, f_ in OBJ.WOLNE + MJ.WOLNE:
    if inC(x_, z_): f_(OS)
for q_, h_ in OS.kol: colliders.append([[R2(v) for v in c[:2]] for c in q_] + [[R2(h_)]])
DH = OS.zapis(gb, CX, CZ)
BH = {}
if tb:
    t = tb[0]; small = t['n'] < 65536
    BH = dict(n=t['n'], c=len(t['I']) * 3, w=int(not small), p=gb.add(np.round(np.column_stack([np.array(t['P']), np.zeros(t['n'])]) * 50).astype('<i2')), q=gb.add(np.round(np.column_stack([np.array(t['N']), np.zeros(t['n'])]) * 127).astype('i1')),
        u=gb.add(np.clip(np.round(np.array(t['U']) * 200), -32768, 32767).astype('<i2')), f=gb.add(np.array(t['F']).astype('u1')), i=gb.add(np.array(t['I']).astype('<u2' if small else '<u4')))

# ---------------------------------------------------------------- parkingi
slots = []
from zatoki import przedluz_rzad
svl = unary_union([e['g'].buffer(2.3) for e in serv] + [road.buffer(.3)]); from shapely import prepare as _pp; _pp(svl); _pp(BUb)
for p in parkp:
    if not DOM.contains(p) or p.area < 25: continue
    m = np.array(p.minimum_rotated_rectangle.exterior.coords); L = [m[1] - m[0], m[2] - m[1]]; k = int(np.linalg.norm(L[1]) > np.linalg.norm(L[0])); u = L[k] / np.linalg.norm(L[k]); v = np.array([-u[1], u[0]]); W, H = np.linalg.norm(L[k]), np.linalg.norm(L[1 - k]); c0 = np.array(p.minimum_rotated_rectangle.centroid.coords[0])
    if p.buffer(-3.6).is_empty: # wąska zatoka przy drodze, często po łuku: miejsca układa się wzdłuż drogi, a nie w prostokącie
        rzedy_ = []
        for e in serv + drive:
            if e['tun'] or e['cl'] in ('motorway', 'trunk') or e['g'].distance(p) > e['w'] / 2 + 3.5: continue
            for sd in (-1, 1):
                l_ = []; s_ = .6; Lg = e['g'].length
                while s_ < Lg - .4:
                    q = e['g'].interpolate(s_); d_ = dirat(e['g'], min(s_, Lg - .6)); nx, nz = -math.sin(d_) * sd, math.cos(d_) * sd; pr_ = LineString([(q.x + nx, q.y + nz), (q.x + nx * 13, q.y + nz * 13)]).intersection(p); k_ = 1.3
                    if not pr_.is_empty and pr_.length > 1.7:
                        r0 = Point(q).distance(pr_); dl_ = pr_.length; r0 = max(r0, e['w'] / 2 + .15); dl_ = min(dl_, Point(q).hausdorff_distance(pr_) - r0)
                        if r0 < e['w'] / 2 + 4.5 and dl_ > 1.5:
                            par = dl_ < 3.5; ds_ = r0 + (max(1.05, dl_ / 2) if par else max(2.35, dl_ / 2)); c = (q.x + nx * ds_, q.y + nz * ds_); a = d_ if par else d_ + math.pi / 2
                            if not l_ or math.dist(c, l_[-1][:2]) >= (5.6 if par or l_[-1][3] else 2.45): l_.append((c[0], c[1], a, par))
                            else: k_ = .2
                    s_ += k_
                if l_: rzedy_.append(l_)
        naj_ = przedluz_rzad(rzedy_, p, svl)
        if len(naj_) >= 2:
            for x_, z_, a, _ in naj_:
                if inC(x_, z_) and not rotate(box(x_ - 2.1, z_ - .9, x_ + 2.1, z_ + .9), a, use_radians=True).intersects(BUb) and not any(math.hypot(x_ - q[0], z_ - q[1]) < 2.3 for q in slots): slots.append([R2(x_), R2(z_), round(a, 3)])
            continue
    rows = []; 
    if H < 3.6: rows = [(0, 1)]
    elif H < 9: rows = [(0, 0)]
    elif H < 15: rows = [(-H / 2 + 2.5, 0), (H / 2 - 2.5, 0)]
    else:
        y = -H / 2 + 2.5
        while y < H / 2 - 2: rows.append((y, 0)); y += 5 if len(rows) % 2 == 0 else 11.2
    for y, par in rows:
        step = 5.6 if par else 2.5; n = int(W // step)
        for i in range(n):
            c = c0 + u * ((i + .5) * step - n * step / 2) + v * y; a = math.atan2(u[1], u[0]) + (0 if par else math.pi / 2)
            s = rotate(box(c[0] - 2.2, c[1] - .9, c[0] + 2.2, c[1] + .9), a, use_radians=True)
            if p.buffer(.8).contains(s) and inC(c[0], c[1]) and not s.intersects(svl) and not s.intersects(BUb): slots.append([R2(c[0]), R2(c[1]), round(a, 3)])
for p in parkp:
    if p.area < 260 or not p.intersects(CELL): continue
    ma_ = sum(1 for q in slots if p.contains(Point(q[0], q[1]))); cel_ = p.intersection(CELL).area / 34
    if ma_ > cel_ * .45: continue
    m_ = p.minimum_rotated_rectangle; k_ = list(m_.exterior.coords); a_, b_ = sorted((np.subtract(k_[1], k_[0]), np.subtract(k_[2], k_[1])), key=lambda v: -np.hypot(*v)); LA, LB = np.hypot(*a_), np.hypot(*b_); u_, v_ = a_ / LA, b_ / LB; c_ = np.array([m_.centroid.x, m_.centroid.y]); nowe_ = []; pw_ = p.buffer(.6)
    y_ = -LB / 2 + 2.6; nr_ = 0
    while y_ < LB / 2 - 2.2:
        for i_ in range(int(LA // 2.5)):
            q_ = c_ + u_ * ((i_ + .5) * 2.5 - LA // 2.5 * 1.25) + v_ * y_; r_ = rotate(box(q_[0] - 2.3, q_[1] - 1, q_[0] + 2.3, q_[1] + 1), math.atan2(v_[1], v_[0]), use_radians=True)
            if inC(q_[0], q_[1]) and pw_.contains(r_) and not r_.intersects(svl) and not r_.intersects(BUb): nowe_.append([R2(q_[0]), R2(q_[1]), round(math.atan2(v_[1], v_[0]), 3)])
        y_ += 5.0 if nr_ % 2 else 10.8; nr_ += 1
    if len(nowe_) > ma_: slots = [q for q in slots if not p.contains(Point(q[0], q[1]))] + nowe_
for c, a in PSL:
    if inC(*c) and not any(abs(c[0] - q[0]) < 2.4 and abs(c[1] - q[1]) < 2.4 and math.hypot(c[0] - q[0], c[1] - q[1]) < 2.35 for q in slots): slots.append([R2(c[0]), R2(c[1]), round(a, 3)])
SPEC_ = unary_union([Point(1622.6, 858.4).buffer(34)]) # skwer z wieżą ciśnień
# auta z chwili zrobienia zdjęcia lotniczego na wysepkach, pasach dzielących i przy samych skrzyżowaniach głównych ulic to nie miejsca postojowe
WYS_ = unary_union([med.buffer(1.2), closed.intersection(near).buffer(2)] + [Point(nodes[n]).buffer(24) for n, es in deg.items() if len(es) >= 3 and DOM.contains(Point(nodes[n])) and sum(1 for e in drive if e['cl'] in ('primary', 'secondary', 'trunk') and n in (e['a'], e['b'])) >= 2])
WYS_ = WYS_.union(unary_union([SPEC_.buffer(2), NASY])).union(unary_union([e['g'].buffer(e['w'] / 2 + 6.5) for e in drive if e['cl'] in ('primary', 'secondary', 'trunk', 'motorway') and (e['ow'] or e['sub'] == 'link') and not e['rb']] or [Polygon()]))
PKO_ = unary_union([q for q in parkp if q.area > 60] or [Polygon()]); slots = [q for q in slots if not WYS_.contains(Point(q[0], q[1])) or PKO_.contains(Point(q[0], q[1])) and not SPEC_.contains(Point(q[0], q[1])) and not med.contains(Point(q[0], q[1]))]
AUTO_ = unary_union([e['g'].buffer(e['w'] / 2 + 34) for e in drive if e['cl'] in ('motorway', 'trunk') or e['w'] > 10.5 and e['ow'] and not e['n']] or [Polygon()])
if not AUTO_.is_empty:
    PK_ = unary_union([q for q in parkp if q.area > 60] or [Polygon()]); slots = [q for q in slots if not AUTO_.contains(Point(q[0], q[1])) or PK_.contains(Point(q[0], q[1])) and road.distance(Point(q[0], q[1])) > 6]
# poprawki zaznaczone w grze: miejsca, w których nie ma parkingu
BEZP_ = [tuple(map(float, l.split()[1:4])) for l in open(os.path.join(HERE, 'poprawki.txt'), encoding='utf8') if l.startswith('BEZ ')]
slots = [q for q in slots if not MJ.SADD.contains(Point(q[0], q[1])) and not any(math.hypot(q[0] - x_, q[1] - z_) < r_ for x_, z_, r_ in BEZP_)]
slots = [q for q in slots if not MAGP.contains(Point(q[0], q[1]))]; n0 = len(slots)
from shapely import prepare
zp = MultiPoint([(z[0], z[1]) for z in zebra if DOM.contains(Point(z[0], z[1]))]).buffer(9); jn = unary_union([Point(nodes[n]).buffer(11) for n, es in deg.items() if len(es) > 2 and DOM.contains(Point(nodes[n]))])
prepare(zp); prepare(jn); svc3 = svc.buffer(3); prepare(svc3)
street = []
for e in resid:
    if e['cl'] not in ('residential',) or e['ow'] or e['g'].length < 25 or not AUTO_.is_empty and e['g'].intersects(AUTO_): continue
    for s in np.arange(8, e['g'].length - 8, 7):
        if random.random() > .13: continue
        p = e['g'].interpolate(s); a = dirat(e['g'], s); sd = random.choice((1, -1)); x, z = p.x - math.sin(a) * sd * (e['w'] / 2 + .35), p.y + math.cos(a) * sd * (e['w'] / 2 + .35)
        if not inC(x, z) or DOWN.contains(Point(x, z)) or UPC.contains(Point(x, z)) or jn.contains(Point(x, z)) or zp.contains(Point(x, z)) or svc3.contains(Point(x, z)) or abs(x) < 25 and abs(z) < 40 and random.random() < .5: continue
        if BU.distance(Point(x, z)) > 16 or fpoly.distance(Point(x, z)) < .7: continue # pod domami, nie przy drodze przez pola ani na ścieżce rowerowej
        street.append([R2(x), R2(z), round(a + (math.pi if sd < 0 else 0), 3)])

for e in drive: # zatoka postojowa po południowej stronie Słowackiego
    if e['n'] != 'Juliusza Słowackiego' or e['ow'] or not (1250 < e['g'].centroid.x < 1500 or 1590 < e['g'].centroid.x < 1810): continue
    for s in np.arange(3.2, e['g'].length - 2.5, 6.1):
        p = e['g'].interpolate(s); a = dirat(e['g'], s); k_ = 1 if math.cos(a) > 0 else -1; x, z = p.x - math.sin(a) * k_ * (e['w'] / 2 + 1.15), p.y + math.cos(a) * k_ * (e['w'] / 2 + 1.15)
        if random.random() < .8 and 1606 < x < 1785 and inC(x, z) and not zp.contains(Point(x, z)) and not jn.contains(Point(x, z)): street.append([R2(x), R2(z), round(a if k_ > 0 else a + math.pi, 3)])


# ---------------------------------------------------------------- ogrodzenia
fences = []; NAJ = unary_union([hard.buffer(.4), MJ.BETONY.buffer(3).intersection(DOM), box(5085, 1712, 5170, 1768).intersection(DOM)]) # brzeg Bugaju i plac przed karczmą są otwarte
def addf(g, kind):
    for ln in lines(g.difference(NAJ)): # żaden płot nie przecina jezdni
        c = list(ln.simplify(.25).coords)
        for a, b in zip(c, c[1:]):
            l = math.dist(a, b)
            if l > .5 and inC((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) and not DOWN.intersects(Point(a[0], a[1])) and not NASY.contains(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) and not UPC.intersects(Point(a[0], a[1])): fences.append([R2(a[0]), R2(a[1]), R2(b[0]), R2(b[1]), kind])
noF = unary_union([unary_union(MJ.PUSTE).intersection(BIG), hard.buffer(.6), pav.buffer(.05), cyc, BU.buffer(.6), U(lambda r: r['class'] == 'playground')])
for r in infra:
    if r['class'] in ('fence', 'hedge', 'wall'):
        g = r['g'].boundary if r['g'].geom_type == 'Polygon' else r['g']; addf(g.intersection(DOM).difference(hard.buffer(.4)).difference(BU), 4 if 'noise' in str(r.get('source_tags')) else {'fence': 1, 'hedge': 3, 'wall': 2}[r['class']])
dx0, dz0 = DOM.bounds[:2]; tl = [box(dx0 + i * 60, dz0 + j * 60, dx0 + i * 60 + 60, dz0 + j * 60 + 60) for i in range(10) for j in range(10)]
nfb = noF.buffer(.3); prepare(nfb); ntl = [t.intersection(nfb) for t in tl]; ntt = STRtree(tl)
def cut(g):
    for k in ntt.query(g): g = g.difference(ntl[k])
    return g
houses = [p for (p, r) in bl if p.area < 330 and 40 < p.area and classify(p, r)[0] == 'house']; ht = STRtree(houses); hb = unary_union([h.buffer(17) for h in houses])
for i, g in enumerate(frf):
    if not any(math.hypot(g.centroid.x - q.centroid.x, g.centroid.y - q.centroid.y) < 1.2 for q in frf[max(0, i - 6):i]): addf(g.difference(BU), 3 if i % 3 == 0 else 1)
# działki: każdy dom (z garażem) dostaje swój kawałek ziemi do połowy odległości od sąsiadów; front wzdłuż chodnika, boki i tył wspólne z sąsiadem
HASZ = lambda x, z, n: int(abs(math.sin(round(x) * 12.9898 + round(z) * 78.233 + n * 37.719) * 43758.5453) * 1e4)
gr_ = sorted([q for q in polys(unary_union([h.buffer(3.4) for h in houses])) if q.area > 95], key=lambda q: (round(q.centroid.x), round(q.centroid.y))) if houses else []
KOR = unary_union([road.buffer(.9), fpoly.buffer(.25), side.buffer(.25), cyc.buffer(.3), park.buffer(.3)]); ZAK_ = unary_union([noF.difference(unary_union([KOR, BU.buffer(1), hard.buffer(1), pav.buffer(.3)])), layers['water'].buffer(1.5), unary_union([r['g'].buffer(1.2) for r in use if r['class'] in ('pitch', 'cemetery') and r['g'].geom_type in ('Polygon', 'MultiPolygon')] or [Polygon()])]); MAPA_ = unary_union([(r['g'].boundary if r['g'].geom_type == 'Polygon' else r['g']).buffer(3) for r in infra if r['class'] in ('fence', 'hedge', 'wall')] or [Polygon()])
if STRZ.intersects(DOM): # płot strzelnicy z bramą
    c_ = list(STRZ.exterior.coords); [addf(LineString([a, b]), 6 if a == (5180, -138) else 1) for a, b in zip(c_, c_[1:])]
for pl_, kd_ in (([(711, 191), (751, 197)], 1), ([(752.6, 203), (745, 294), (742, 300), (738, 329), (700, 320), (706, 296), (709, 252), (711, 191)], 3), ([(752.6, 203), (751, 197)], 6), # hotel Agat: żywopłot dookoła i brama od północy
        ([(1508, 3478), (1823, 3492), (1861, 3377), (1935, 3290), (2038, 3223), (2177, 3223), (2207, 3346), (2200, 3477), (2007, 3731), (1946, 4023), (1930, 4200), (1650, 4335), (1400, 4335), (1338, 4200), (1361, 3992), (1469, 3838), (1472, 3600), (1470, 3545)], 1), ([(1470, 3545), (1470, 3535)], 6), ([(1470, 3535), (1508, 3478)], 1)): # lotnisko: siatka dookoła, brama od strony ulicy
    if LineString(pl_).intersects(DOM): [addf(LineString([a, b]), kd_) for a, b in zip(pl_, pl_[1:])]
for r in use: # ogródki działkowe: siatka dookoła całego ogrodu, z przerwami na wjazdy
    if r['class'] == 'allotments' and r['g'].area > 900 and r['g'].intersects(DOM):
        for q in polys(make_valid(r['g'])): addf(q.buffer(-1.2).simplify(.6).boundary.difference(MAPA_), 1)
DZI = []
if gr_:
    pp_ = []; pi_ = []
    for i, q in enumerate(gr_):
        for t in np.arange(0, q.exterior.length, 4.): w_ = q.exterior.interpolate(t); pp_.append(w_); pi_.append(i)
    kom_ = collections.defaultdict(list); pt_ = STRtree(pp_)
    for c_ in shapely.voronoi_polygons(MultiPoint(pp_), extend_to=DOM.buffer(60)).geoms:
        k = pt_.query(c_, 'contains')
        if len(k): kom_[pi_[int(k[0])]].append(c_)
    for i, q in enumerate(gr_):
        m_ = q.minimum_rotated_rectangle; b_ = m_.buffer(13 if q.area < 420 else 9, join_style='mitre').intersection(unary_union(kom_[i]).buffer(.01).simplify(2.2)).difference(KOR).difference(ZAK_).buffer(-1.6, join_style='mitre').buffer(1.6, join_style='mitre').simplify(.8)
        b_ = max(polys(b_), key=lambda t: t.intersection(q).area, default=None)
        if b_ is not None and b_.area > 150: DZI.append((i, q, Polygon(b_.exterior)))
dt_ = STRtree([t[2] for t in DZI]) if DZI else None; OTW = drvU.buffer(.25); furtki = []
for n_, (i, q, b_) in enumerate(DZI):
    c = q.centroid; obw = b_.exterior.difference(MAPA_); fr_ = obw.intersection(KOR.buffer(.9)); bok = obw.difference(KOR.buffer(1.1))
    for j in dt_.query(b_.buffer(1)):
        if j < n_: bok = bok.difference(DZI[j][2].buffer(2.3))
    if OLD.contains(c) or q.distance(KOR) < 2.6: fr_ = LineString() # w śródmieściu i przy domach stojących w linii chodnika nie ma płotu od ulicy
    H_ = HASZ(c.x, c.y, 1); fl_ = [t for t in lines(linemerge(fr_) if fr_.geom_type.startswith('Multi') else fr_) if t.length > 1]
    kf = (5, 5, 0, 7, 1, 5, 7, 3, 2)[H_ % 9]; kb = (1, 1, 3, 1, 7, 3)[H_ // 9 % 6]
    if fl_ and not NAJ.intersects(LineString(b_.exterior.coords)) and not OTW.intersects(b_.exterior): # bez podjazdu: brama i furtka na wprost domu
        g = min(fl_, key=lambda t: t.distance(q)); s = min(max(g.project(c) + 3, 2.2), max(2.2, g.length - 2.2)); a_, e_ = max(0, s - 1.9), min(g.length, s + 1.9); w_ = substring(g, a_, e_)
        if g.length > 6 and w_.length > 2: br = LineString([w_.coords[0], w_.coords[-1]]); addf(br, 6); furtki.append(br.buffer(.12, cap_style='flat')); fl_ = [t.difference(br.buffer(.12, cap_style='flat')) for t in fl_]
    for t in fl_: addf(t.difference(OTW), kf)
    for t in lines(bok): addf(t.difference(OTW), kb) if t.length > 1.2 else 0

# ---------------------------------------------------------------- zieleń
SPEC = unary_union([box(1540, 690, 1592, 905), Point(1622.6, 858.4).buffer(11)]) # plac dworcowy i wieża: zieleń ustawiona ręcznie
wood, scrub = wood.intersection(CELL.buffer(8)), scrub.intersection(CELL.buffer(8)); trees = [] # x,z,gatunek,skala  gatunki: 0 lipa/jesion 1 dąb 2 brzoza 3 sosna 4 tuja 5 krzew
grid = {}
MJ_ = unary_union(list(MJ.PUSTE) + [ZATW_.buffer(1)]).intersection(BIG); RAILB = union([g.buffer(4) for g, _ in railc]); AERO = unary_union([RWY.buffer(16), APR.buffer(6)]) if not RWY.is_empty or not APR.is_empty else Polygon(); noT = unary_union([AERO, NASY, OSIE, DOWN.intersection(DOM), UPC.intersection(DOM), RAILB, SPEC, hard.buffer(1.3), pav.buffer(.8), cyc.buffer(.8), BU.buffer(2.6), layers['water'].buffer(.5), layers['trzcina'], layers['tartan'].buffer(1), BO_, MJ_]); from shapely.prepared import prep as pr
pT = pr(noT); pS = pr(unary_union([AERO, NASY, OSIE, DOWN.intersection(DOM), UPC.intersection(DOM), RAILB, SPEC, hard.buffer(.7), pav.buffer(.4), BU.buffer(.9), layers['water'], layers['trzcina'], layers['tartan'], BO_, MJ_])); lt = [(a[0], a[1]) for a in lamps]
hb3, bb1 = hard.buffer(.3), BU.buffer(1); prepare(hb3); prepare(bb1)
def tree(x, z, k, s, dmin=4, force=False):
    p = Point(x, z)
    if not inC(x, z) or (pS if k in (4, 5, 6, 10) else pT).contains(p) and not force: return
    if force and (hb3.contains(p) or bb1.contains(p)): return
    c = (int(x // 5), int(z // 5))
    for i in range(c[0] - 1, c[0] + 2):
        for j in range(c[1] - 1, c[1] + 2):
            for q in grid.get((i, j), ()): 
                if math.hypot(q[0] - x, q[1] - z) < dmin: return
    grid.setdefault(c, []).append((x, z)); trees.append([R2(x), R2(z), k, round(s, 2)])
rnd = random.random
if PRok: # aleja klonów i brzóz, krzewy przy rowie i ściana lasu w głębi; gatunki 7 klon 8 brzoza 9 sosna 10 krzew
    pr_ = random.Random(7); g_ = PRB; L_ = g_.length; prb_ = []
    for sd in (1, -1):
        t = 6.
        while t < L_ - 4:
            q = g_.interpolate(t); a = dirat(g_, t); d_ = pr_.uniform(5.2, 7.2) * sd; prb_.append((q.x - math.sin(a) * d_, q.y + math.cos(a) * d_, 7 if pr_.random() < .55 else 8, pr_.uniform(.8, 1.2))); t += pr_.choice((9, 12, 14, 19, 31))
        for _ in range(int(L_ / 7)):
            t = pr_.uniform(3, L_ - 3); q = g_.interpolate(t); a = dirat(g_, t); d_ = (5.6 + pr_.random() ** 2 * 26) * sd; prb_.append((q.x - math.sin(a) * d_, q.y + math.cos(a) * d_, 10, pr_.uniform(.6, 1.5)))
        for _ in range(int(L_ * 34 / 26)):
            t = pr_.uniform(-30, L_ + 30); q = g_.interpolate(max(0, min(L_, t))); a = dirat(g_, max(1, min(L_ - 1, t))); d_ = (pr_.uniform(88, 122) + 9 * math.sin(t / 47)) * sd; prb_.append((q.x - math.sin(a) * d_ + math.cos(a) * (t - max(0, min(L_, t))), q.y + math.cos(a) * d_, 9 if pr_.random() < .72 else 8, pr_.uniform(.8, 1.15)))
    for x, z, k, s_ in prb_: tree(x, z, k, s_, 2.4 if k < 10 else 1)
for r in land:
    if r['class'] == 'tree' and r['g'].geom_type == 'Point': tree(r['g'].x, r['g'].y, random.choice((0, 0, 1, 2)), .75 + rnd() * .5, 2, True)
    if r['class'] == 'tree_row':
        k = random.choice((0, 0, 1, 2))
        for g in lines(r['g']):
            for s in np.arange(2, g.length, 8): p = g.interpolate(s); tree(p.x, p.y, k, .75 + rnd() * .35, 3, True)
def scatter(g, per, f):
    for p in polys(g):
        b = p.bounds; q = pr(p)
        for _ in range(int(p.area / per) + (rnd() < p.area / per % 1)):
            for _ in range(12):
                x, z = random.uniform(b[0], b[2]), random.uniform(b[1], b[3])
                if q.contains(Point(x, z)): f(x, z); break
las = pr(wood) # drzewa tam, gdzie stoją naprawdę: w lesie głównie sosny, poza nim liściaste
for x, z, h_ in DRZ[(DRZ[:, 0] >= X0_) & (DRZ[:, 0] < X0_ + CS) & (DRZ[:, 1] >= Y0_) & (DRZ[:, 1] < Y0_ + CS)].tolist():
    k = random.choice((3, 3, 3, 3, 2, 1) if wood.area > 40000 else (0, 1, 2, 2, 3)) if las.contains(Point(x, z)) else random.choice((0, 0, 7, 1, 2, 11) if h_ > 6 else (7, 2, 2, 11, 4)); s_ = h_ / (3.2 if k == 4 else 14 if k in (3, 11) else 10.6)
    tree(round(x, 1), round(z, 1), k, max(.45, min(1.9, s_ * (.92 + rnd() * .2))), 3)
for e in RUR: # przy innych drogach za miastem: krzewy w rowach i pojedyncze drzewa
    if e['g'] is PRB: continue
    pr_ = random.Random(round(e['g'].length * 77)); g_ = e['g']; h_ = e['w'] / 2; al_ = pr_.random() < .45
    for sd in (1, -1):
        t = pr_.uniform(4, 30)
        while t < g_.length - 6:
            q = g_.interpolate(t); a = dirat(g_, t); d_ = (h_ + pr_.uniform(2.6, 4.6)) * sd; tree(q.x - math.sin(a) * d_, q.y + math.cos(a) * d_, 7 if pr_.random() < .55 else 8, pr_.uniform(.75, 1.15), 6); t += pr_.choice((11, 16, 22, 40) if al_ else (45, 70, 110))
        for _ in range(int(g_.length / 13)):
            t = pr_.uniform(3, g_.length - 3); q = g_.interpolate(t); a = dirat(g_, t); d_ = (h_ + 3 + pr_.random() ** 2 * 18) * sd; tree(q.x - math.sin(a) * d_, q.y + math.cos(a) * d_, 10, pr_.uniform(.55, 1.3), 2)
scatter(wood, 130, lambda x, z: tree(x, z, random.choice((0, 1, 2, 2, 3, 3)), .8 + rnd() * .5, 4)); scatter(scrub, 40, lambda x, z: tree(x, z, random.choice((5, 5, 2)), .6 + rnd() * .6, 2))
for i, q, b_ in DZI: # ogródek: szpaler tui albo krzewów wzdłuż płotu, drzewka owocowe, świerk, krzewy pod oknami
    c = q.centroid; pr_ = random.Random(HASZ(c.x, c.y, 5)); wn = b_.buffer(-1.05); ob_ = max(polys(wn), key=lambda t: t.area, default=None)
    if ob_ is None or not CELL.buffer(20).contains(c): continue
    L_ = ob_.exterior.length; t0 = pr_.random() * L_; ty = pr_.random()
    if ty < .62:
        k_, st_ = (4, 1.5) if ty < .36 else (5, 1.9)
        for t in np.arange(0, L_ * pr_.uniform(.22, .5), st_): w_ = ob_.exterior.interpolate((t0 + t) % L_); tree(round(w_.x, 1), round(w_.y, 1), k_, (.62 if k_ == 4 else .8) * pr_.uniform(.9, 1.1), 1.2)
    f_ = lambda od: next((w for w in (Point(pr_.uniform(*b_.bounds[::2]), pr_.uniform(*b_.bounds[1::2])) for _ in range(14)) if ob_.contains(w) and w.distance(q) > od), None)
    for _ in range(pr_.randint(1, 3)):
        w_ = f_(2.4)
        if w_: tree(round(w_.x, 1), round(w_.y, 1), pr_.choice((0, 7, 11, 11)), pr_.uniform(.36, .58), 4)
    if pr_.random() < .4:
        w_ = f_(3)
        if w_: tree(round(w_.x, 1), round(w_.y, 1), 3, pr_.uniform(.5, .85), 4)
    kr_ = q.buffer(-1.7).exterior if not q.buffer(-1.7).is_empty and q.buffer(-1.7).geom_type == 'Polygon' else None
    for _ in range(pr_.randint(3, 6)):
        w_ = kr_.interpolate(pr_.random() * kr_.length) if kr_ else f_(0)
        if w_: tree(round(w_.x, 1), round(w_.y, 1), 5, pr_.uniform(.45, .8), 1.1)

gard = hb.difference(noT); gest = .58 if CEN else 1; scatter(gard, 210, lambda x, z: tree(x, z, random.choice((0, 7, 1, 2, 11, 11)), .35 + rnd() * .35, 5)); scatter(gard, 110 * gest, lambda x, z: tree(x, z, random.choice((4, 4, 5, 5)), .6 + rnd() * .7, 2))
blk = unary_union([p.buffer(22) for p, r in bl if classify(p, r)[0] in ('block', 'modern')]).difference(noT); scatter(blk, 1000, lambda x, z: tree(x, z, random.choice((0, 0, 1, 2)), .6 + rnd() * .5, 6)); scatter(blk, 230, lambda x, z: tree(x, z, 5, .5 + rnd() * .6, 2))
opn = layers['grass'].difference(unary_union([hb, blk])); scatter(opn, 1500, lambda x, z: tree(x, z, random.choice((5, 5, 5, 5, 2)), .5 + rnd() * .6, 6))
for r in use: # działki: drzewka owocowe, krzewy i żywopłoty
    if r['class'] == 'allotments': dz_ = make_valid(r['g']).intersection(CELL).difference(BU.buffer(1)); scatter(dz_, 95, lambda x, z: tree(x, z, random.choice((0, 2, 4, 1)), .32 + rnd() * .3, 3)); scatter(dz_, 130, lambda x, z: tree(x, z, 5, .7 + rnd() * .6, 2))
graves = [] # kwatery cmentarza: bloki po 4 groby
if not cem.is_empty:
    scatter(cem.difference(noT), 420, lambda x, z: tree(x, z, random.choice((0, 0, 1, 4, 4)), .7 + rnd() * .6, 6))
    gp = pr(cem.buffer(-2).difference(unary_union([hard.buffer(1), pav.buffer(1), BU.buffer(1.5)])).buffer(-1.6)); ca, sa = math.cos(.19), math.sin(.19); b = cem.intersection(CELL).bounds
    if len(b) == 4 and b[0] == b[0]:
        for u in np.arange(-900, 900, 4.1):
            for v in np.arange(-900, 900, 6.6):
                x, z = CX + u * ca - v * sa, CZ + u * sa + v * ca
                if inC(x, z) and gp.contains(Point(x, z)) and rnd() < .96: graves.append([R2(x), R2(z)])
# ---------------------------------------------------------------- zapis kafla
C_ = CELL; ctr = lambda g: inC(g.centroid.x, g.centroid.y)
def cl2(l): return [v for v in l if inC(v[0], v[1])]
power = []
for r in infra:
    if r['class'] == 'power_line':
        for l in lines(r['g']):
            q = list(l.coords)
            for a, b in zip(q, q[1:]):
                if inC((a[0] + b[0]) / 2, (a[1] + b[1]) / 2): power.append([[R2(v) for v in a], [R2(v) for v in b]])
for x, z, n in SZYLDY: # szyldy sklepów, szkół, stacji: na ścianie najbliższego budynku
    if not inC(x, z): continue
    c = sorted((p.distance(Point(x, z)), i) for i, (p, r) in enumerate(bl) if p.area > 45 and r['class'] != 'roof' and p.distance(Point(x, z)) < 25)
    if c and bl[c[0][1]][0].buffer(.5).intersects(unary_union(MOD)) and any(bl[c[0][1]][0].representative_point().within(m_.buffer(.5)) for m_ in MOD): continue
    if c: p, r = bl[c[0][1]]; ko = code(r['g'].centroid); s_ = opis(p, ko)[1] if ko else classify(p, r)[1]; labels.append([n, R2(p.representative_point().x), R2(p.representative_point().y), R2(s_), 's', x, z])
firmy = [] # stacje i pylony: wiata z kątem, pylon zwrócony ku najbliższej większej ulicy, odsunięty od jezdni i ścian
for q in FIRMY:
    x, z = float(q[2]), float(q[3])
    if not inC(x, z): continue
    if q[0] == 'W': firmy.append(['W', q[1], x, z, float(q[4]), float(q[5]), round(math.radians(float(q[6])), 3), q[7] if len(q) > 7 else '']); continue
    P0 = Point(x, z); e_ = min((e for e in drive if e['cl'] not in ('living_street',)), key=lambda e: e['g'].distance(P0) + (0 if e['cl'] in ('primary', 'secondary', 'tertiary', 'trunk', 'motorway') else 12), default=None)
    for t in range(40):
        if not (road.buffer(.9).contains(Point(x, z)) or BU.buffer(1).contains(Point(x, z)) or svc.contains(Point(x, z))): break
        k_ = .7 + t * .35; x, z = float(q[2]) + math.cos(t * 2.4) * k_, float(q[3]) + math.sin(t * 2.4) * k_
    a_ = dirat(e_['g'], e_['g'].project(P0)) if e_ else 0; firmy.append([q[0], q[1], R2(x), R2(z), float(q[4]), round(a_, 3)])
    trees = [t_ for t_ in trees if math.hypot(t_[0] - x, t_[1] - z) > 4]
lok = [] # szyldy lokali na ścianie parteru od ulicy, najbliżej adresu; kolejne na tej samej ścianie odsuwają się od siebie
for x, z, k_, n in LOKALE:
    if not inC(x, z): continue
    P0 = Point(x, z); c = sorted((p.distance(P0), i) for i, (p, r) in enumerate(bl) if p.area > 30 and r['class'] not in ('roof', 'church') and p.distance(P0) < 18)
    if not c: continue
    p, r = bl[c[0][1]]
    if any(p.representative_point().within(m_.buffer(.5)) for m_ in MOD): continue
    ko = code(r['g'].centroid); os_ = opis(p, ko) if ko else classify(p, r); s_ = os_[1]; kam_ = os_[0] == 'kam'; naj = None;
    if kam_ and k_ != 'g': continue # witryny kamienic mają już swoje szyldy; lokale dostają neon na wysięgniku
    pc = list(p.simplify(.2).exterior.coords); zn = 1 if p.exterior.is_ccw else -1; w = min(4.2, 1 + len(n) * .24)
    for a, b in zip(pc, pc[1:]):
        L_ = math.dist(a, b)
        if L_ < w + .6: continue
        ux, uz = (b[0] - a[0]) / L_, (b[1] - a[1]) / L_; nx, nz = uz * zn, -ux * zn; s0 = min(L_ - w / 2 - .3, max(w / 2 + .3, (x - a[0]) * ux + (z - a[1]) * uz))
        for d_ in (0, 3.4, -3.4, 6.8, -6.8):
            s1 = s0 + d_; X, Z = a[0] + ux * s1 + nx * .1, a[1] + uz * s1 + nz * .1
            if w / 2 <= s1 <= L_ - w / 2 and not any(math.hypot(X - q[0], Z - q[1]) < 3.6 for q in lok): break
        else: continue
        if BU.intersects(LineString([(X + nx, Z + nz), (X + nx * 7, Z + nz * 7)])): continue
        ul = min([t for t in (3, 6, 9, 13, 18) if road.contains(Point(X + nx * t, Z + nz * t))] or [30]); oc = math.hypot(X - x, Z - z) + ul * .5
        if naj is None or oc < naj[0]: naj = (oc, X, Z, math.atan2(nx, nz))
    if naj: lok.append([R2(naj[1]), R2(naj[2]), round(naj[3], 3), k_, n, R2(s_), int(kam_)])
swiat = [] # nocne podświetlenie kościołów: reflektory w ziemi wokół murów
for p, r in bl:
    if inC(p.centroid.x, p.centroid.y) and p.area > 120 and (r['class'] in ('church', 'chapel', 'cathedral') or 'Kości' in (nm(r) or '') or 'Cerkiew' in (nm(r) or '')):
        for q_ in polys(p.buffer(2.2)):
            e_ = q_.exterior; n_ = max(6, int(e_.length // 8)); swiat += [[R2(c_.x), R2(c_.y)] for c_ in (e_.interpolate(i / n_, normalized=True) for i in range(n_)) if not BU.contains(c_)]
trees = [t_ for t_ in trees if not any(w_.buffer(1.5).contains(Point(t_[0], t_[1])) for w_ in WIATY)]
trees += [[R2(x), R2(z), k, round(s, 2)] for x, z, k, s in OSI.KRZEWY if inC(x, z)]
trees = [t_ for t_ in trees if not MAGP.contains(Point(t_[0], t_[1]))]
KULE_ = [(2061, 944), (2069.8, 945), (2078.6, 946), (2087, 947), (2095.7, 948), (2007.6, 952.4), (2045.7, 956.4), (2054.5, 957.2), (2062.4, 957.9), (2070.2, 958.6), (2079, 959.4), (2087.4, 960.3), (2095.8, 961.2)] # Słowackiego przy sądzie: klony kuliste między ławkami
trees = [t_ for t_ in trees if min(math.hypot(t_[0] - x, t_[1] - z) for x, z in KULE_) > 3.6 or t_[1] > 963] + [[R2(x), R2(z), 0, .46] for x, z in KULE_ if inC(x, z)]
wies = [] # słupki drogowe (0) i słupy z drutami (1) przy drogach za miastem: x, z, kąt, rodzaj, numer w ciągu, numer drogi
for ei, e in enumerate(RUR):
    if e['g'] is PRB or e['g'].length < 90: continue
    g_ = e['g']; h_ = e['w'] / 2; zaj_ = lambda x, z: hard.distance(Point(x, z)) < .55 or BU.distance(Point(x, z)) < 2.5; rid = round(g_.length * 100) % 9973
    for i, t in enumerate(np.arange(14, g_.length - 10, 50)):
        for sd in (1, -1):
            q = g_.interpolate(t); a = dirat(g_, t); d_ = (h_ + .95) * sd; x, z = q.x - math.sin(a) * d_, q.y + math.cos(a) * d_
            if inC(x, z) and not zaj_(x, z): wies.append([R2(x), R2(z), round(-a, 2), 0, i, rid])
    if rid % 5 < 2 and e['cl'] != 'secondary':
        for i, t in enumerate(np.arange(20, g_.length - 6, 44)):
            q = g_.interpolate(t); a = dirat(g_, t); d_ = (h_ + 6.4) * (1 if rid % 2 else -1); x, z = q.x - math.sin(a) * d_, q.y + math.cos(a) * d_
            if CELL.buffer(50).contains(Point(x, z)) and not zaj_(x, z): wies.append([R2(x), R2(z), round(-a, 2), 1, i, rid])
# mapa łąk: odległość od krawędzi asfaltu drogi wiejskiej (-3,5..12,4 m) i bujność trawy (0 trawnik, 255 dzika łąka), 512 na 512
import shapely as sh_
gx_ = X0_ + (np.arange(512) + .5) * CS / 512; gz_ = Y0_ + (np.arange(512) + .5) * CS / 512; Dr_ = np.full((512, 512), 12.4)
for e in RUR:
    b = e['g'].buffer(e['w'] / 2 + 13).bounds; i0, i1 = np.searchsorted(gx_, (b[0], b[2])); j0, j1 = np.searchsorted(gz_, (b[1], b[3]))
    if i0 >= i1 or j0 >= j1: continue
    XX, ZZ = np.meshgrid(gx_[i0:i1], gz_[j0:j1]); Dr_[j0:j1, i0:i1] = np.minimum(Dr_[j0:j1, i0:i1], sh_.distance(e['g'], sh_.points(XX, ZZ)) - e['w'] / 2)
# krawędź i piach tylko tam, gdzie droga za miastem styka się z poboczem: na innej jezdni, wjeździe i placu pole przeskakuje na skraj skali, a cieniowanie pomija przeskoki
if RUR:
    RB_ = unary_union([e['g'].buffer(e['w'] / 2 + 14) for e in RUR]); zw_ = unary_union([buf(e) for e in drive if not e.get('prb') and e['g'].intersects(RB_) and not e['tun']] or [Polygon()]).buffer(.05); tw_ = pg(hard.intersection(RB_).difference(unary_union([buf(e) for e in RUR]).buffer(.6)).buffer(-.3))
    XX, ZZ = np.meshgrid(gx_, gz_); m_ = Dr_ < 12.3; P_ = sh_.points(XX[m_], ZZ[m_]); D1 = Dr_[m_]
    if len(P_): sh_.prepare(zw_); sh_.prepare(tw_); w_ = sh_.contains(zw_, P_); t_ = sh_.contains(tw_, P_); Dr_[m_] = np.where(w_, np.where(D1 < 0, -3.5, 12.4), np.where(t_, 12.4, D1))
kos_ = unary_union([p for r in use if r['class'] in ('park', 'garden', 'grass', 'village_green', 'flowerbed', 'cemetery', 'recreation_ground', 'pitch', 'playground', 'school', 'residential', 'allotments', 'hospital', 'golf_course', 'stadium', 'college', 'university', 'kindergarten', 'commercial', 'retail', 'religious') for p in polys(make_valid(r['g']))] or [Polygon()]).intersection(DOM).union(WEZLY.intersection(DOM))
dzi_ = unary_union([p for r in use if r['class'] in ('farmland', 'meadow', 'orchard', 'brownfield') for p in polys(make_valid(r['g']))] + [p for r in land if r['class'] in ('scrub', 'grassland', 'heath', 'wetland') for p in polys(make_valid(r['g']))] or [Polygon()]).intersection(DOM)
g4x, g4z = np.meshgrid(X0_ + (np.arange(-8, 136) + .5) * CS / 128, Y0_ + (np.arange(-8, 136) + .5) * CS / 128); P4 = sh_.points(g4x, g4z); in4 = lambda g: np.zeros(g4x.shape, bool) if g.is_empty else sh_.contains(g, P4) if not sh_.prepare(g) else None
dB_ = np.minimum(60, sh_.distance(BU, P4)) if not BU.is_empty else np.full(g4x.shape, 60.); w4 = np.clip((dB_ - 20) / 22, 0, 1) * np.where(in4(kos_), .0, 1); zb_ = np.array([[sum(BAR[k] for k in _bt.query(Point(X0_ + u * 50, Y0_ + v * 50).buffer(170), 'intersects')) for u in range(-1, 10)] for v in range(-1, 10)], np.float32) / 90800 # gęstość zabudowy: w mieście trawniki są koszone
w4 *= np.clip((.105 - np.array(Image.fromarray(zb_).transform((144, 144), Image.AFFINE, (.0625, 0, 1, 0, .0625, 1), Image.BILINEAR))) / .06, 0, 1)
w4 = np.where(in4(dzi_), np.maximum(w4, np.clip((dB_ - 5) / 9, 0, 1)), w4); w4 = np.where(in4(wood), .45, w4)
if not AERO.is_empty: w4 = np.where(in4(AERO.buffer(25)), 0, w4)
if WEZLY.intersects(BIG): w4 = np.where(sh_.contains(WEZLY.buffer(-2), P4), 0, w4) # węzły autostrad są koszone
w4 = gaussian_filter(w4.astype(np.float32), 1.0); w5 = np.array(Image.fromarray((w4 * 255).astype('u1')).resize((144 * 4, 144 * 4), Image.BILINEAR))[32:-32, 32:-32].astype(np.float32) / 255
zi_ = ids[::2, ::2]; ziel = ((zi_ >= 11) & (zi_ <= 19)); od_ = distance_transform_edt(np.pad(ziel, 1, mode='edge'))[1:-1, 1:-1] * CS / 512; w5 *= np.clip((od_ - .4) / 4.2, .12, 1); w5 = np.where((Dr_ < 12.3) & ~(sh_.contains(WEZLY, sh_.points(*np.meshgrid(gx_, gz_))) if WEZLY.intersects(BIG) else np.zeros((512, 512), bool)), np.maximum(w5, np.clip((Dr_ - 1.2) / 5, 0, 1) * np.clip((np.array(Image.fromarray(dB_.astype('f4')).resize((576, 576), Image.BILINEAR))[32:-32, 32:-32] - 5) / 9, .15, 1)), w5)
lk = gzip.compress((np.round((np.clip(Dr_, -3.5, 12.4) + 3.5) * 16).astype('u1')).tobytes() + (np.round(np.clip(w5, 0, 1) * 15) * 17).astype('u1').tobytes(), 6)
LAWT_ = STRtree([e['g'] for e in edges]); FOOT_ = [e['g'] for e in foots]; LAWF_ = STRtree(FOOT_) if FOOT_ else None
def lawki(): # ławka stoi równolegle do ulicy albo ścieżki, przodem do przejścia, nigdy na krawężniku
    o = []
    for r in infra:
        if r['class'] != 'bench' or r['g'].geom_type != 'Point' or not ctr(r['g']): continue
        x, z = r['g'].x, r['g'].y; p = r['g']; d = road.distance(p) if not road.is_empty else 99
        if d < 6: # przy ulicy: tyłem do jezdni, przodem do chodnika
            e = edges[int(LAWT_.nearest(p))]; q = e['g'].interpolate(e['g'].project(p)); a = dirat(e['g'], e['g'].project(p)); nx, nz = -math.sin(a), math.cos(a)
            if (x - q.x) * nx + (z - q.y) * nz < 0: nx, nz = -nx, -nz
            h = (x - q.x) * nx + (z - q.y) * nz; m = max(0, e['w'] / 2 + .95 - h) if h < e['w'] / 2 + .95 else 0
            for _ in range(8):
                if not road.is_empty and road.distance(Point(x + nx * m, z + nz * m)) < .7: m += .2
            if BU.distance(Point(x + nx * m, z + nz * m)) > .5: x, z = x + nx * m, z + nz * m
            f = math.atan2(nx, nz)
        else: # na skwerze i w parku: przodem do najbliższej ścieżki
            g = FOOT_[int(LAWF_.nearest(p))] if LAWF_ is not None else None; g = g if g is not None and g.distance(p) < 14 else edges[int(LAWT_.nearest(p))]['g']; t = g.project(p); q = g.interpolate(t); dx, dz = q.x - x, q.y - z; a = dirat(g, t); nx, nz = -math.sin(a), math.cos(a)
            if dx * nx + dz * nz < 0: nx, nz = -nx, -nz
            f = math.atan2(nx, nz)
        o.append([R2(x), R2(z), round(f, 2)])
    return o
W = dict(firmy=firmy, lok=lok, swiat=swiat, graves=graves, marks=[m for m in cl2(marks) if not PRok or PRB.distance(Point(m[0], m[1])) > 4], wies=wies, slots=slots, street=street, fences=fences, trees=trees, lamps=lamps, stops=cl2(stops), buildings=colliders, balconies=[b for b in balc], doors=doors, fronts=fronts, labels=labels,
    rails=[[a, XY(l, .03)] for g, a in railc for l in lines(g.intersection(CELL))], benches=lawki(),
    pylons=[[R2(r['g'].centroid.x), R2(r['g'].centroid.y)] for r in infra if r['class'] == 'power_tower' and ctr(r['g'])], power=power,
    bins=[[R2(r['g'].x), R2(r['g'].y)] for r in infra if r['class'] in ('waste_basket', 'recycling', 'waste_disposal') and r['g'].geom_type == 'Point' and ctr(r['g'])],
    pitches=[[[R2(v) for v in c] for c in p.minimum_rotated_rectangle.exterior.coords][:4] for p in polys(layers['tartan']) + polys(BO_) if p.area > 150 and p.area > .6 * p.minimum_rotated_rectangle.area and ctr(p)], plays=[[R2(p.centroid.x), R2(p.centroid.y)] for p in polys(U(lambda r: r['class'] == 'playground')) if p.area > 40 and ctr(p) and not MJ.PLAZA.intersects(p)])
if not mall.is_empty and ctr(mall): W['mall'] = [[R2(v) for v in c] for c in mall.simplify(.3).exterior.coords]
if OS.napisy: W['napisy'] = OS.napisy
if TARASY: W['tarasy'] = TARASY
W = {k_: v for k_, v in W.items() if v}
hd = dict(W=W, g=GH, b=BH, d=DH, light=[gb.add(lb), len(lb)], surf=[gb.add(sb), len(sb)], lak=[gb.add(lk), len(lk)]); h_ = json.dumps(hd, ensure_ascii=False, separators=(',', ':')).encode(); h_ += b' ' * (-len(h_) % 4)
raw = gzip.compress(struct.pack('<I', len(h_)) + h_ + bytes(gb.b), 7, mtime=0); open(OUT + f'c/{CI}_{CJ}.bin', 'wb').write(raw); SIZE = len(raw); INFO = dict(bud=len(colliders), drz=len(trees), tris=sum(q['c'] for q in GH) // 3 + BH.get('c', 0) // 3)
