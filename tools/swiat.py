"""Świat za miastem w standardzie miasta: lekkie kafle wektorowe (3,2 x 3,2 km), z których gra sama buduje kafle 400 x 400 m w tym samym układzie co tools/kafel.py.
Wejście: katalog z building, segment, land_use, water, place, division .parquet (Overture, wycinek jak w tools/okolice.py). Wynik: data/w/i_j.bin.gz
Użycie: python3 tools/swiat.py <katalog> [TYLKO=i,j w środowisku]. Odczyt: src/swiatDane.js, budowa kafla: src/swiatKafel.js"""
import sys, os, math, gzip, json, struct, re, numpy as np, shapely, shapely.affinity, shapely.ops, multiprocessing as mp
from shapely import box, STRtree; from scipy.ndimage import gaussian_filter
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = sys.argv[1]; X0, Z0, NI, NJ, TS, CS = -60000, -28000, 32, 24, 3200, 400; MI = (-2800, -4000, 10400, 5200)
LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250; J = 20 # jednostek na metr
SZ = dict(motorway=10.5, trunk=10, primary=8, secondary=7, tertiary=6.2, unclassified=5.2, residential=5.4, living_street=5, unknown=4.6, service=3.6, track=2.8, footway=1.8, pedestrian=4, steps=1.6, cycleway=2.2, path=1.1, bridleway=1.4)
KL = dict(motorway=0, trunk=1, primary=2, secondary=3, tertiary=4, unclassified=5, residential=5, living_street=5, unknown=5, service=6, track=7, footway=8, pedestrian=8, steps=8, cycleway=8, path=8, bridleway=8)
STY = ['block', 'house', 'modern', 'retail', 'office', 'garage', 'shed', 'church', 'mall', 'roofTile', 'roofFlat', 'roofMetal', 'plain', 'glass', 'kam', 'komin']
MARKI = re.compile(r'biedronk|lidl|aldi|dino|żabka|zabka|kaufland|carrefour|rossmann|pepco|netto|stokrotka|lewiatan|orlen|bp$|^bp |shell|circle k|moya|amic|mcdonald|kfc|jysk|media expert|action|hebe|castorama|leroy|obi$|mrówka|poczta polska|pko|intermarch|polomarket|delikatesy centrum|topaz|społem|abc$|avia|lotos|euro rtv|neonet|ccc|deichmann|kik$|sinsay|apteka', re.I)
def polys(g): return [p for p in (getattr(g, 'geoms', None) or [g]) if p.geom_type == 'Polygon' and p.area > .05] if g is not None and not g.is_empty else []
def wsp(t): return shapely.transform(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)), lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY]))
def typ(a, kr, dl, cl, f, h, uz, cen, n, x, z): # te same zasady co classify() w kafel.py, bez wyjątków dla konkretnych miejsc
    c = cl; d = int(x * 7 + z * 3) % 3
    if c in ('church', 'chapel', 'cathedral') or 'Kościół' in n or 'Parafia' in n and a > 150: return 'church', 14 if a > 700 else 11 if a > 300 else 7, 1
    if c in ('garage', 'garages', 'carport') or uz == 'g': return 'garage', 2.7, 1
    if c in ('outbuilding', 'greenhouse', 'roof', 'barn', 'farm_auxiliary', 'shed', 'sty', 'stable', 'cowshed') : return 'shed', 2.6 if a < 60 else 4.2 if a < 400 else 5.5, 1
    if a < 32: return 'shed', 2.6, 1
    if c in ('silo', 'storage_tank', 'water_tower'): return 'shed', min(h or 8, 14), 1
    if cen and 60 < a < 900 and c in (None, 'yes', 'residential', 'apartments', 'house', 'terrace', 'office', 'retail', 'commercial') and not (f and f > 4) and (cen > 1 or a > 120): k = f or (3 if a > (190 if cen > 1 else 480) else 2) - (d == 0); return ('kam', k * 3.3 + .5, k) if k > 1 else ('house', 3.6, 1)
    if c in ('hangar', 'warehouse', 'industrial', 'manufacture') or uz == 'i' and c in (None, 'yes') and a > 120: return 'retail', h if h and h > 3 else 4.2 if a < 300 else 6 if a < 2500 else 9, 1
    if c in ('retail', 'commercial', 'service', 'supermarket') or uz == 'h' and a > 90: return ('retail', 5.5 if a > 400 else 4, f or 1) if (f or 1) < 3 else ('office', f * 3.2 + .8, f)
    if c in ('office', 'public', 'university', 'school', 'kindergarten', 'hospital', 'college', 'hotel', 'civic', 'dormitory') or uz == 's' and a > 140: f = f or (2 if a < 900 else 3 if c != 'kindergarten' else 2); return 'office', f * 3.2 + .8, f
    if f and f >= 4: return 'block' if f > 4 or d else 'modern', f * 2.8 + 1, f
    if (c == 'apartments' or c == 'residential' and a > 330) and a > 200 and kr < 22: k = f or (5 if a > 420 else 4 if d else 3); return ('block' if k > 4 else 'modern'), k * 2.85 + .9, k
    if uz == 'f' and a > 170 and c in (None, 'yes') and dl > 1.7 * kr: return 'shed', 5, 1
    if h and h > 4 and a > 260: return 'retail', min(h, 16), 1
    if a > 700: return 'retail', 6 if a < 4000 else 10, 1
    if a > 330: return ('shed', 5.2, 1) if uz in 'f-' else ('office', 7.2, 2)
    if uz in 'f-' and c in (None, 'yes') and (a < 60 or dl > 2.1 * kr): return 'shed', 3 if a < 60 else 4.2, 1
    if f == 1 or a < 62: return 'house', 3.4, 1
    return 'house', (5.7, 5.7, 3.6)[d] if a > 85 else 5.7, 2 if a <= 85 or d < 2 else 1
class Pas: # strumienie liczb; młodsze i starsze bajty osobno, bo tak lepiej się pakują
    def __init__(s): s.u8, s.i16 = {}, {}
    def a(s, k, *v): s.u8.setdefault(k, []).extend(v)
    def b(s, k, *v): s.i16.setdefault(k, []).extend(v)
    def zapis(s, glowa, f):
        o, h = bytearray(), dict(glowa, t={})
        for k, v in s.u8.items(): h['t'][k] = [8, len(o), len(v)]; o += np.array(v, 'u1').tobytes()
        for k, v in s.i16.items(): q = np.clip(np.array(v), -32768, 32767).astype('<i2').view('u1').reshape(-1, 2); h['t'][k] = [16, len(o), len(v)]; o += q[:, 0].tobytes() + q[:, 1].tobytes()
        j = json.dumps(h, ensure_ascii=False, separators=(',', ':')).encode(); b = gzip.compress(struct.pack('<I', len(j)) + j + bytes(o), 9, mtime=0); open(f, 'wb').write(b); return len(b)
def delty(P, k, c, x0, z0, m=J): q = np.round((c - (x0, z0)) * m).astype(int); d = np.diff(q, axis=0, prepend=[[0, 0]]); P.b(k + 'x', *d[:, 0].tolist()); P.b(k + 'z', *d[:, 1].tolist())
def kafel(w):
    i, j = w; x0, z0 = X0 + i * TS, Z0 + j * TS; ra = box(x0 - 40, z0 - 40, x0 + TS + 40, z0 + TS + 40); P = Pas(); S = SEG; ix = S['t'].query(ra); ix = ix[~S['tun'][ix]]; kl, sz, ge, mi, zi = S['kl'][ix], S['sz'][ix], S['g'][ix], S['mi'], S['zi'][ix]
    U = lambda l: shapely.union_all(l) if len(l) else shapely.Polygon()
    pol = lambda m, d=0, **o: U(shapely.buffer(ge[m], sz[m] / 2 + d, quad_segs=4, **o))
    asf = (kl <= 5) & ~zi; BUD = BU['g'][BU['t'].query(ra)]
    jez = pol(asf); ser = pol((kl == 6) & ~zi); zwi = pol((kl == 7) | (kl <= 6) & zi).union(pol(kl == 9, 1.3, cap_style='flat'))
    wok = np.flatnonzero((kl >= 2) & (kl <= 5) & ~zi); gest = mi.query(ra); MIA = U(mi.geometries[gest]) if len(gest) else shapely.Polygon()
    cho = U([pol(wok, 2.0, cap_style='flat').intersection(MIA), pol((kl == 8) & S['miejski'][ix])]) if not MIA.is_empty and len(wok) else pol((kl == 8) & S['miejski'][ix]); sci = pol((kl == 8) & ~S['miejski'][ix])
    WO = U(shapely.make_valid(WOD['g'][WOD['t'].query(ra)])).simplify(.5)
    ser = ser.difference(jez); hard = U([jez, ser]); kr = hard.buffer(.14, quad_segs=2).difference(hard); kr = kr.intersection(MIA.buffer(1)) if not MIA.is_empty else shapely.Polygon()
    pk = PAR['t'].query(ra); par = U(PAR['g'][pk]).difference(hard) if len(pk) else shapely.Polygon(); bq = BU['t'].query(ra); ty_ = BU['ty'][bq]; ha = BU['a'][bq]
    plac = U(shapely.buffer(BU['g'][bq[(ty_ == 3) & (ha > 260) | (ty_ == 5) & (ha > 60)]], 7, join_style='mitre')).buffer(4, join_style='mitre').buffer(-6, join_style='mitre').union(U(shapely.buffer(BU['g'][bq[np.isin(ty_, (0, 2, 4, 7)) & (ha > 130)]], 1.6, join_style='mitre')))
    kr = kr.union(par.buffer(.14, quad_segs=2).difference(par).difference(hard)) if not par.is_empty else kr; twar = U([hard, par, kr]); plac = U([p for p in polys(plac.difference(twar)) if p.area > 3]); cho = cho.difference(twar); cho = U([p for p in polys(cho) if p.area > .8]); twar = U([twar, cho]); plac = plac.difference(cho); twar = U([twar, plac]); zwi = zwi.difference(twar); sci = sci.difference(U([twar, zwi])); W_ = WO.difference(U([twar, zwi]).buffer(.6)) if not WO.is_empty else WO
    L = [(0, jez), (1, ser), (2, par), (6, plac), (3, kr), (4, cho), (7, zwi), (11, sci), (8, W_)]; L = [(n, shapely.set_precision(g, .05)) for n, g in L if not g.is_empty]; ob = U([g for _, g in L]) if L else shapely.Polygon()
    for _, g in L: shapely.prepare(g)
    bw = BU['t'].query(box(x0, z0, x0 + TS, z0 + TS)); bw = bw[(BU['c'][bw, 0] >= x0) & (BU['c'][bw, 0] < x0 + TS) & (BU['c'][bw, 1] >= z0) & (BU['c'][bw, 1] < z0 + TS)]; bk = ((BU['c'][bw] - (x0, z0)) // CS).astype(int); bk = bk[:, 1] * 8 + bk[:, 0]; sx = []
    for n in range(64):
        cx, cz = x0 + n % 8 * CS, z0 + n // 8 * CS
        if cx >= MI[0] and cx + CS <= MI[2] and cz >= MI[1] and cz + CS <= MI[3]: P.b('ng', -1); P.b('nb', 0); P.b('nr', 0); continue
        ce = box(cx, cz, cx + CS, cz + CS); ile = 0
        for li, g in L + [(13, None)]:
            g = ce.difference(ob) if g is None else g.intersection(ce) if g.intersects(ce) else None
            for p in polys(g):
                if li != 13: p = p.simplify(.06)
                if p.is_empty or p.geom_type != 'Polygon' or p.area < .1: continue
                ile += 1; r = [p.exterior, *p.interiors]; P.a('gl', li); P.b('gr', len(r))
                for q in r: c = np.array(q.coords)[:-1]; P.b('gn', len(c)); delty(P, 'g', c, cx, cz)
        P.b('ng', ile); bi = bw[bk == n]; bi = bi[np.argsort(-BU['a'][bi])]; P.b('nb', len(bi))
        for b in bi:
            c = np.array(BU['s'][b].exterior.coords)[:-1][:40]; P.a('bn', len(c)); delty(P, 'b', c, cx - 100, cz - 100); t, h, f = BU['y'][b]; P.a('bt', STY.index(t)); P.a('bh', min(255, round(h * 5))); P.a('bf', min(f, 30)); sx.append(0)
        ile = 0
        for q in np.flatnonzero(shapely.intersects(ge, ce)):
            if S['szyna'][ix[q]] is False and kl[q] == 8: continue
            for l in (lambda g: getattr(g, 'geoms', [g]))(shapely.intersection(ge[q], ce)):
                if l.geom_type != 'LineString' or l.length < 1: continue
                c = np.array(l.coords); ile += 1; P.a('rk', 9 if S['szyna'][ix[q]] else kl[q]); P.a('rw', round(sz[q] * 10)); P.a('rf', int(MIA.intersects(l.centroid)) | 2 * int(S['link'][ix[q]]) | 4 * int(zi[q]) | 8 * int(S['most'][ix[q]]) | 16 * int(S['jed'][ix[q]])); P.a('rn', min(255, len(c))); delty(P, 'r', c[:255], cx, cz)
        P.b('nr', ile)
    from PIL import Image, ImageDraw; im = Image.new('1', (320, 320)); dr = ImageDraw.Draw(im) # las: 10 m na punkt, po bicie
    for g in LAS['g'][LAS['t'].query(ra)]:
        for p in polys(g):
            dr.polygon([((x - x0) / 10, (z - z0) / 10) for x, z in p.exterior.coords], fill=1)
            for h in p.interiors: dr.polygon([((x - x0) / 10, (z - z0) / 10) for x, z in h.coords], fill=0)
    for p in PAR['g'][pk]: # miejsca parkingowe: rzędy co 2,5 m jak w kafel.py
        m = np.array(p.minimum_rotated_rectangle.exterior.coords)
        if len(m) < 5 or p.area < 25: continue
        L_ = [m[1] - m[0], m[2] - m[1]]; k = int(np.linalg.norm(L_[1]) > np.linalg.norm(L_[0])); W1, H1 = np.linalg.norm(L_[k]), np.linalg.norm(L_[1 - k]); u = L_[k] / W1; v = np.array([-u[1], u[0]]); c0 = m[:4].mean(0); rz = [(0, 1)] if H1 < 3.6 else [(0, 0)] if H1 < 9 else [(-H1 / 2 + 2.5, 0), (H1 / 2 - 2.5, 0)] if H1 < 15 else []; y = -H1 / 2 + 2.5
        while H1 >= 15 and y < H1 / 2 - 2: rz.append((y, 0)); y += 5 if len(rz) % 2 == 0 else 11.2
        sv = ser.union(jez).buffer(.4).intersection(p.buffer(3)); wp = p.buffer(.8)
        for y, r in rz:
            st = 5.6 if r else 2.5; n = int(W1 // st); a = math.atan2(u[1], u[0]) + (0 if r else math.pi / 2)
            for q in range(n):
                c = c0 + u * ((q + .5) * st - n * st / 2) + v * y
                if not (x0 <= c[0] < x0 + TS and z0 <= c[1] < z0 + TS): continue
                s = shapely.affinity.rotate(box(c[0] - 2.2, c[1] - .9, c[0] + 2.2, c[1] + .9), a, use_radians=True)
                if wp.contains(s) and not s.intersects(sv): P.b('px', round((c[0] - x0) * 10)); P.b('pz', round((c[1] - z0) * 10)); P.a('pa', round(a % math.pi / math.pi * 255) % 256)
    pu = {k: [[round(x - x0, 1), round(z - z0, 1)] for x, z in PUN[k][(PUN[k][:, 0] >= x0) & (PUN[k][:, 0] < x0 + TS) & (PUN[k][:, 1] >= z0) & (PUN[k][:, 1] < z0 + TS)].tolist()] for k in PUN if k != 'y'}; pl = [np.round(np.array(l.coords) - (x0, z0), 1).tolist() for l in LIN[LINT.query(ra, 'intersects')]]
    P.a('las', *np.packbits(np.asarray(im)).tolist())
    et = [[n, round(x - x0, 1), round(z - z0, 1)] for n, x, z in MIEJ if x0 <= x < x0 + TS and z0 <= z < z0 + TS]
    return P.zapis(dict(x=x0, z=z0, m=et, p=pu, e=pl), f'{K}/data/w/{i}_{j}.bin.gz')
def dane():
    import pyarrow.parquet as pq; global SEG, BU, WOD, MIEJ, LAS, PAR, PUN, LIN, LINT; rd = lambda n, c=None: pq.read_table(f'{D}/{n}.parquet', columns=c)
    nz = lambda t: [((q or {}).get('primary') or '') if isinstance(q, dict) else '' for q in t['names'].to_pylist()]
    t = rd('land_use'); g = wsp(t); c = t['class'].to_pylist(); M = dict(garages='g', industrial='i', quarry='i', works='i', commercial='h', retail='h', school='s', kindergarten='s', university='s', college='s', hospital='s', residential='r', farmyard='f', farmland='f', meadow='f'); ku = np.array([M.get(a, '-') for a in c]); q = np.flatnonzero((ku != '-') & (shapely.get_dimensions(g) == 2)); ku, gu = ku[q], shapely.make_valid(g[q]); tu = STRtree(gu); au = shapely.area(gu)
    t = rd('division'); g = wsp(t); cent = [(shapely.get_x(p), shapely.get_y(p), 2 if k == 'city' else 1) for p, k, s in zip(shapely.centroid(g), t['class'].to_pylist(), t['subtype'].to_pylist()) if k in ('city', 'town')]; print('ośrodki', len(cent))
    t = rd('building', ['geometry', 'height', 'num_floors', 'class', 'names']); g = shapely.make_valid(wsp(t)); g = np.array([max(polys(p), key=lambda q: q.area, default=None) for p in g], object); ok = np.array([p is not None for p in g]); a = np.where(ok, shapely.area(g), 0); ce = np.nan_to_num(shapely.get_coordinates(shapely.centroid(np.where(ok, g, shapely.Point(1e7, 1e7)))))
    ok &= (a >= 9) & ~((ce[:, 0] > MI[0]) & (ce[:, 0] < MI[2]) & (ce[:, 1] > MI[1]) & (ce[:, 1] < MI[3])); hh, ff, cc, nn = t['height'].to_pylist(), t['num_floors'].to_pylist(), t['class'].to_pylist(), nz(t); ix = np.flatnonzero(ok); g, a, ce = g[ix], a[ix], ce[ix]
    tr = STRtree(g); p, q = tr.query(g, 'intersects'); m = (a[p] > a[q]) | (a[p] == a[q]) & (p < q); p, q = p[m], q[m]; zle = np.zeros(len(g), bool); zle[q[shapely.area(shapely.intersection(g[p], g[q])) > .5 * a[q]]] = True; k = np.flatnonzero(~zle); ix, g, a, ce = ix[k], g[k], a[k], ce[k]; print('budynki', len(g), 'powielone', zle.sum(), flush=True)
    s = shapely.simplify(shapely.polygons(shapely.get_exterior_ring(g)), .22); r = shapely.get_coordinates(shapely.oriented_envelope(g)); nr = shapely.get_num_coordinates(shapely.oriented_envelope(g)); d = np.zeros((len(g), 2)); o = np.r_[0, np.cumsum(nr)]; z5 = nr == 5; i5 = o[:-1][z5]; d[z5] = np.sort(np.column_stack([np.hypot(*(r[i5 + 1] - r[i5]).T), np.hypot(*(r[i5 + 2] - r[i5 + 1]).T)]), 1)
    uz = np.full(len(g), '-'); pp, qq = tu.query(shapely.points(ce), 'within'); kol = np.argsort(-au[qq], kind='stable'); uz[pp[kol]] = ku[qq[kol]]; cn = np.zeros(len(g), int)
    for x, z, k in cent: cn = np.maximum(cn, np.where(np.hypot(ce[:, 0] - x, ce[:, 1] - z) < (480 if k == 2 else 260), k, 0))
    y = [typ(a[k], *d[k], cc[n], ff[n], hh[n], uz[k], cn[k], nn[n], *ce[k]) for k, n in enumerate(ix)]; BU = dict(g=g, s=s, a=a, c=ce, y=y, ty=np.array([STY.index(q[0]) for q in y]), t=STRtree(g)); import collections; print(collections.Counter(q[0] for q in y))
    H = np.zeros((NJ * 64 + 8, NI * 64 + 8), np.float32); m = a > 40; np.add.at(H, (np.clip((ce[m, 1] - Z0) // 50, 0, H.shape[0] - 1).astype(int), np.clip((ce[m, 0] - X0) // 50, 0, H.shape[1] - 1).astype(int)), 4); H = gaussian_filter(H, 2) > 6.5; yy, xx = np.nonzero(H); kw = shapely.union_all(shapely.box(X0 + xx * 50, Z0 + yy * 50, X0 + xx * 50 + 50, Z0 + yy * 50 + 50)).buffer(20).buffer(-20); MIA = np.array([b.simplify(20) for b in kw.geoms if b.area > 40000]); print('obszary zabudowane', len(MIA), flush=True)
    t = rd('segment'); g = wsp(t); su, cl = t['subtype'].to_pylist(), t['class'].to_pylist(); fl = t['road_flags'].to_pylist(); rs = t['road_surface'].to_pylist(); fv = [set(v for r in (q or []) if not r.get('between') or r['between'][1] - r['between'][0] > .5 for v in (r.get('values') or [])) for q in fl]; sv = [(q or [{}])[0].get('value') for q in rs]; ow = t['access_restrictions'].to_pylist() if 'access_restrictions' in t.column_names else [None] * len(g)
    ok = np.array([s == 'rail' or c in KL for s, c in zip(su, cl)]); q = np.flatnonzero(ok); szy = np.array([su[n] == 'rail' for n in q]); G = shapely.simplify(g[q], .12); ce = shapely.centroid(G); tm = STRtree(MIA); mj = np.zeros(len(q), bool); mj[tm.query(ce, 'intersects')[0]] = True
    k_ = np.array([9 if s else KL[cl[n]] for n, s in zip(q, szy)]); SEG = dict(g=G, t=STRtree(G), kl=k_, szyna=szy.astype(object), sz=np.array([1.4 if s else SZ[cl[n]] if 'is_link' not in fv[n] else 5 for n, s in zip(q, szy)]), tun=np.array(['is_tunnel' in fv[n] for n in q]), most=np.array(['is_bridge' in fv[n] for n in q]), link=np.array(['is_link' in fv[n] for n in q]), jed=np.array([cl[n] in ('motorway', 'trunk') or 'is_link' in fv[n] for n in q]), zi=np.array([sv[n] in ('unpaved', 'gravel', 'dirt', 'sand') and k > 3 for n, k in zip(q, k_)]), mi=tm, miejski=mj & np.array([cl[n] != 'path' for n in q])); print('drogi', len(q), 'nieutwardzone', SEG['zi'].sum(), flush=True)
    t = rd('water'); g = wsp(t); wc = t['class'].to_pylist(); dm = shapely.get_dimensions(g); SR = dict(river=5, canal=3, stream=1.1); g = [shapely.make_valid(p) if d == 2 else p.buffer(SR[c], quad_segs=2) for p, d, c in zip(g, dm, wc) if d == 2 and p.area > 60 or d == 1 and c in SR]; g = np.array(g); WOD = dict(g=g, t=STRtree(g))
    l = []
    for n, k in (('land', ('wood', 'forest')), ('land_use', ('forest',))): t = rd(n); g = wsp(t); m = np.isin(np.array([str(c) for c in t['class'].to_pylist()]), k) & (shapely.get_dimensions(g) == 2); l += list(g[m])
    LAS = dict(g=np.array(l), t=STRtree(l)); print('lasy', len(l), flush=True)
    t = rd('infrastructure'); g = wsp(t); ic = np.array([str(c) for c in t['class'].to_pylist()]); q = [p.simplify(.3) for p in shapely.make_valid(g[(ic == 'parking') & (shapely.get_dimensions(g) == 2)]) for p in polys(p) if p.area > 24]; PAR = dict(g=np.array(q), t=STRtree(q)); PUN = {k: shapely.get_coordinates(shapely.centroid(g[ic == c])) for k, c in (('s', 'bus_stop'), ('z', 'crossing'), ('w', 'power_tower'), ('y', 'traffic_signals'))}; LIN = np.array([l for l in g[ic == 'power_line'] if l.geom_type == 'LineString']); LINT = STRtree(LIN); print('parkingi', len(q), flush=True)
    t = rd('place'); g = wsp(t); MIEJ = [(n, shapely.get_x(p), shapely.get_y(p)) for n, p in zip(nz(t), g) if n and MARKI.search(n)]; print('szyldy', len(MIEJ), flush=True)
def mapa(): # mapa okolicy w jasnym stylu mapy miasta (25 m na punkt) i nazwy miejscowości
    import pyarrow.parquet as pq; from PIL import Image, ImageDraw; S = 2; W, H = 4096, 3072; k = W * S / (NI * TS); im = Image.new('RGB', (W * S, H * S), (238, 244, 232)); d = ImageDraw.Draw(im); px = lambda c: [((x - X0) * k, (z - Z0) * k) for x, z in c]
    for g, kol in ((LAS['g'], (190, 226, 198)), (SEG['mi'].geometries, (228, 231, 236)), (WOD['g'], (157, 214, 240))):
        for q in g:
            for p in polys(q):
                if p.area < 1500: continue
                d.polygon(px(p.exterior.coords), fill=kol)
                if kol[0] == 190: [d.polygon(px(h.coords), fill=(238, 244, 232)) for h in p.interiors if h.length > 300]
    for kl, w, kol in ((9, 2, (154, 160, 166)), (5, 1, (255, 255, 255)), (4, 2, (255, 255, 255)), (3, 3, (253, 226, 147)), (2, 4, (253, 226, 147)), (1, 5, (249, 200, 102)), (0, 6, (249, 200, 102))):
        for g in SEG['g'][SEG['kl'] == kl]:
            if w > 1 and kl < 9: d.line(px(g.coords), fill=(176, 184, 194) if kl == 4 else (214, 160, 50), width=w + 2)
        for g in SEG['g'][SEG['kl'] == kl]: d.line(px(g.coords), fill=kol, width=w)
    im.resize((W, H), Image.LANCZOS).save(f'{K}/data/w/mapa.webp', quality=80, method=6); t = pq.read_table(f'{D}/division.parquet'); g = shapely.centroid(wsp(t)); o = {}
    for n, c, s, p in zip(t['names'].to_pylist(), t['class'].to_pylist(), t['subtype'].to_pylist(), g):
        if c in ('city', 'town', 'village', 'hamlet') and n and X0 < p.x < X0 + NI * TS and Z0 < p.y < Z0 + NJ * TS and not (MI[0] < p.x < MI[2] and MI[1] < p.y < MI[3] and c != 'city'): o[n['primary'], round(p.x, -3), round(p.y, -3)] = [n['primary'], round(p.x), round(p.y), dict(city=0, town=1, village=2, hamlet=3)[c]]
    open(f'{K}/data/w/nazwy.json.gz', 'wb').write(gzip.compress(json.dumps(sorted(o.values(), key=lambda q: q[3]), ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)); print('mapa', os.path.getsize(f'{K}/data/w/mapa.webp'), 'nazwy', len(o))
def bezCofek(C): # w danych autostrady trafiają się odcinki, które wracają po własnym śladzie: zostaje sam przejazd do przodu
    C = [list(map(float, p)) for p in C]; i = 1
    while i < len(C) - 1:
        a, p, b = C[i - 1], C[i], C[i + 1]; u, v = (p[0] - a[0], p[1] - a[1]), (b[0] - p[0], b[1] - p[1]); l1, l2 = math.hypot(*u), math.hypot(*v)
        if l1 > .3 and l2 > .3 and (u[0] * v[0] + u[1] * v[1]) < -.5 * l1 * l2:
            ok = 0
            for j in range(i + 2, len(C) - 1):
                q, r = C[j], C[j + 1]; w = (r[0] - q[0], r[1] - q[1]); L = w[0] ** 2 + w[1] ** 2 or 1; t = ((p[0] - q[0]) * w[0] + (p[1] - q[1]) * w[1]) / L
                if -.05 <= t <= 1.05 and math.hypot(q[0] + w[0] * t - p[0], q[1] + w[1] * t - p[1]) < 16 and w[0] * u[0] + w[1] * u[1] > 0: C = C[:i + 1] + C[j + 1:]; ok = 1; break
            if not ok and min(l1, l2) < 30: del C[i]; i = max(1, i - 1); continue
        i += 1
    return C
def siec(): # sieć ulic poza miastem dla ruchu aut, pieszych, znaków i nawigacji: węzły i odcinki jak GW.nodes i GW.edges, połączone z siecią miasta
    import pyarrow.parquet as pq; from collections import defaultdict
    M = json.loads(gzip.open(K + '/data/miasto.json.gz').read()); mw = M['nodes']; md = STRtree([shapely.LineString(e[2]) for e in M['edges']]); mt = STRtree(shapely.points(mw)); tu = set()
    for e in M['edges']: tu |= {e[0], e[1]}
    t = pq.read_table(f'{D}/segment.parquet', columns=['geometry', 'subtype', 'class', 'names', 'connectors', 'access_restrictions', 'speed_limits', 'road_flags', 'road_surface']); CLS = dict(motorway=6, trunk=6, primary=5, secondary=5, tertiary=4, unclassified=3, residential=2, unknown=1, living_street=0); VD = {6: (110, 140), 5: (50, 90), 4: (50, 70), 3: (40, 60), 2: (30, 50), 1: (30, 30), 0: (20, 20)}
    DOD = dict(service=1, living_street=1, track=3, pedestrian=4) # drogi dojazdowe: wchodzą tylko tam, gdzie bez nich ulica nie ma wyjazdu (MOP-y, zajezdnie, osiedla)
    c = np.array([str(a) for a in t['class'].to_pylist()]); q = np.flatnonzero(np.isin(c, [*CLS, *DOD])); t = t.take(q); c = c[q]; g = wsp(t); kn, ar, sl, fl, nn, su = (t[a].to_pylist() for a in ('connectors', 'access_restrictions', 'speed_limits', 'road_flags', 'names', 'road_surface'))
    OB = shapely.box(X0 - 900, Z0 - 900, X0 + NI * TS + 900, Z0 + NJ * TS + 900); gl, jd = {}, {}
    for n in range(len(g)):
        F = set(v for r in fl[n] or [] if not r.get('between') or r['between'][1] - r['between'][0] > .5 for v in r['values']); im = (nn[n] or {}).get('primary') or ''
        if F & {'is_under_construction', 'is_abandoned'} or im.startswith(('LK ', 'KDP')) or not g[n].intersects(OB): continue # LK, KDP: planowane linie kolejowe
        gl[n] = F; h_ = 0
        for r in ar[n] or []:
            h = (r.get('when') or {})
            if r['access_type'] == 'denied' and h.get('heading') and not h.get('mode') and not h.get('using') and not r.get('between'): h_ = 1 if h['heading'] == 'backward' else 2
        jd[n] = h_ or (1 if c[n] in ('motorway', 'trunk') and 'is_link' in F else 0)
    # drogi nieznanej klasy biegnące przez domy są dopiero planowane
    nz_ = [n for n in gl if c[n] == 'unknown']; pud = wsp(pq.read_table(f'{D}/building.parquet', columns=['geometry'])); ix, jx = STRtree(pud).query([g[n] for n in nz_], 'intersects'); plan = {nz_[i] for i, j in zip(ix.tolist(), jx.tolist()) if g[nz_[i]].intersection(pud[j]).length > 2.5}
    for n in plan: del gl[n]
    print('planowane drogi przez domy', len(plan))
    # graf z drogami dojazdowymi: których z nich potrzeba, żeby z każdej ulicy dało się wyjechać i na nią wjechać
    import heapq; wsz = defaultdict(int)
    for n in gl:
        for a in kn[n]: wsz[a['connector_id']] += 1
    NA, DO, glowne, KA = defaultdict(list), defaultdict(list), set(), []
    for n in gl:
        pr = [a for a in kn[n] if wsz[a['connector_id']] > 1 or a['at'] in (0, 1)]; gw = c[n] in CLS and c[n] != 'living_street' or c[n] == 'living_street'
        for a, b in zip(pr, pr[1:]):
            u, v = a['connector_id'], b['connector_id']; d = (b['at'] - a['at']) * g[n].length; k = len(KA); KA.append((n, a, b)); ko = .001 * d if gw else d * DOD[c[n]]
            if gw: glowne |= {u, v}
            for x, y, ok in ((u, v, jd[n] != 2), (v, u, jd[n] != 1)):
                if ok: NA[x].append((y, ko, k, gw)); DO[y].append((x, ko, k, gw))
    def zasieg(G, st):
        w, q = set(st), list(st)
        while q:
            for y, _, _, gw in G[q.pop()]:
                if gw and y not in w: w.add(y); q.append(y)
        return w
    sw = max((n for n in gl if c[n] == 'secondary' and not jd[n]), key=lambda n: g[n].length); r0 = [kn[sw][0]['connector_id']]; GA, GB = zasieg(NA, r0), zasieg(DO, r0); RD = GA & GB; print('ulice w głównej części', len(RD & glowne), 'z', len(glowne))
    def droga(G, brak): # najkrótsze dojścia od części głównej, potem cofanie po drogach dojazdowych
        D_, O_, q = {x: 0 for x in RD}, {}, [(0, x) for x in RD]; heapq.heapify(q); wy = set()
        while q:
            d, x = heapq.heappop(q)
            if d > D_[x]: continue
            for y, ko, k, gw in G[x]:
                if d + ko < D_.get(y, 2500): D_[y] = d + ko; O_[y] = (x, k); heapq.heappush(q, (d + ko, y))
        for x in brak:
            while x in O_: x, k = O_[x]; wy.add(k)
        return wy
    DB = {k for k in droga(NA, glowne - GA) | droga(DO, glowne - GB) if c[KA[k][0]] not in CLS}; print('dołączone drogi dojazdowe', len(DB), 'bez dojazdu było', len(glowne - GA), 'bez wyjazdu', len(glowne - GB))
    ile = defaultdict(int)
    for n in gl:
        if c[n] in CLS:
            for a in kn[n]: ile[a['connector_id']] += 1
    for k in DB:
        for a in KA[k][1:]: ile[a['connector_id']] += 1
    dod = defaultdict(list)
    for k in DB: dod[KA[k][0]].append(KA[k][1:])
    W, WI, E, NZ, mia = [], {}, [], {'': 0}, SEG['mi']; CLS.update(service=0, track=0, pedestrian=0); SZ.setdefault('service', 3.6); SZ.setdefault('track', 3); SZ.setdefault('pedestrian', 3.6); mbuf = shapely.union_all([shapely.LineString(e[2]).buffer(3.5) for e in M['edges']]); stm = defaultdict(int)
    for e in M['edges']: stm[e[0]] += 1; stm[e[1]] += 1
    def wezel(k, x, z):
        if k not in WI:
            j = mt.query(shapely.Point(x, z).buffer(1.5), 'intersects')
            if len(j): WI[k] = -1 - int(j[0])
            else: WI[k] = len(W); W.append((x, z))
        return WI[k]
    xz = lambda u: W[u] if u >= 0 else mw[-1 - u]
    for n in gl:
        if c[n] not in ('service', 'track', 'pedestrian') or n in dod: pass
        else: continue
        F = gl[n]; L = g[n]; dl = L.length; link = 'is_link' in F; cl = CLS[c[n]]; w = 5 if link else SZ[c[n]]; jed = jd[n]
        pr = [a for a in kn[n] if ile[a['connector_id']] > 1 or a['at'] in (0, 1)]; v = next((int(r['max_speed']['value']) for r in sl[n] or [] if r.get('max_speed') and not r.get('when')), 0); nm_ = (nn[n] or {}).get('primary') or ''; NZ.setdefault(nm_, len(NZ)); grunt = c[n] == 'track' or (su[n] or [{}])[0].get('value') in ('unpaved', 'gravel', 'dirt', 'sand')
        for a, b in (zip(pr, pr[1:]) if n not in dod else dod[n]):
            s = shapely.ops.substring(L, a['at'] * dl, b['at'] * dl); ka, kb = a['connector_id'], b['connector_id']
            if s.geom_type != 'LineString' or s.length < .6: continue
            if cl == 6: s = shapely.LineString(bezCofek(s.coords))
            m = s.interpolate(.5, normalized=True)
            if MI[0] + 4 < m.x < MI[2] - 4 and MI[1] + 4 < m.y < MI[3] - 4 and s.length < 900: continue
            if mbuf.intersects(s): # część pokryta ulicą miejską odpada, a reszta łączy się z jej końcem
                r_ = s.difference(mbuf); r_ = max(r_.geoms, key=lambda q: q.length) if r_.geom_type == 'MultiLineString' else r_
                if r_.is_empty or r_.length < 5: continue
                if s.length - r_.length > 12:
                    nk = {}
                    for kon, zn in ((0, 'a'), (-1, 'b')):
                        if shapely.Point(r_.coords[kon]).distance(shapely.Point(s.coords[kon])) > 6:
                            j = [int(q) for q in mt.query(shapely.Point(r_.coords[kon]).buffer(9), 'intersects')]; nk[zn] = min(j, key=lambda q: math.dist(mw[q], r_.coords[kon])) if j else None
                    if nk and None not in nk.values(): # wspólny przebieg z ulicą miejską; gdy końca miejskiego nie ma, to tylko skrzyżowanie na różnych poziomach
                        for zn, j in nk.items():
                            k_ = f'miasto{j}'; WI[k_] = -1 - j
                            if zn == 'a': ka = k_
                            else: kb = k_
                        s = r_
                elif len(md.query(m.buffer(3), 'intersects')): continue
            C = np.array(s.simplify(.25).coords)
            C = np.array(bezCofek(C))
            ua, ub = wezel(ka, *C[0]), wezel(kb, *C[-1])
            if ua == ub and s.length < 40: continue
            C[0], C[-1] = xz(ua), xz(ub); rb = 0
            if jed and 8 < s.length < 170 and len(s.coords) > 3: # łuk o stałym promieniu 6-38 m: rondo
                Q = np.array(s.coords); A_ = np.column_stack([2 * Q, np.ones(len(Q))]); sol, *_ = np.linalg.lstsq(A_, (Q ** 2).sum(1), rcond=None); r_ = math.sqrt(max(0, sol[2] + sol[0] ** 2 + sol[1] ** 2)); rb = int(6 < r_ < 38 and np.abs(np.hypot(*(Q - sol[:2]).T) - r_).max() < .7 and s.length / r_ > .5)
            if jed == 2: C = C[::-1]; ua, ub = ub, ua
            mi_ = int(len(mia.query(m, 'intersects')) > 0); E.append((ua, ub, cl, w, 1 if jed else 0, rb, v or VD[cl][0 if mi_ else 1], NZ[nm_], mi_, int(grunt), C))
    # oderwane kawałki dróg nieznanej klasy (bez połączenia z resztą) nie wchodzą do sieci
    sk = {}
    def kor(u):
        while sk.setdefault(u, u) != u: sk[u] = sk[sk[u]]; u = sk[u]
        return u
    for e in E: sk[kor(e[0])] = kor(e[1])
    for u in [u for u in sk if u < 0]: sk[kor(u)] = kor(min(sk)) # węzły miasta są jedną całością
    dlu = defaultdict(float)
    for e in E: dlu[kor(e[0])] += shapely.LineString(e[10]).length
    naj = max(dlu, key=dlu.get); o = len(E); E = [e for e in E if kor(e[0]) == naj or max(x[2] for x in (e,)) > 1]; uz = sorted({u for e in E for u in e[:2] if u >= 0}); nowy = {u: k for k, u in enumerate(uz)}; W = [W[u] for u in uz]; E = [(nowy.get(e[0], e[0]), nowy.get(e[1], e[1]), *e[2:]) for e in E]; WI = {k: v for k, v in WI.items()}; print('odrzucone oderwane odcinki', o - len(E))
    P = Pas()
    for x, z in W: a, b = math.floor(x / 400), math.floor(z / 400); P.b('wi', a, b); P.b('wx', round((x - a * 400) * 20)); P.b('wz', round((z - b * 400) * 20))
    for ua, ub, cl, w, jed, rb, v, nz, mi_, gr, C in sorted(E, key=lambda e: (round(e[10][0][0] / 1600), round(e[10][0][1] / 1600))):
        for k, u in (('a', ua), ('b', ub)): P.b(k + 'h', u >> 12); P.b(k + 'l', u & 4095)
        P.a('cl', cl); P.a('w', round(w * 10)); P.a('f', jed | rb << 1 | mi_ << 2 | gr << 3); P.a('v', v); P.b('nz', nz); R = [C[0]]
        for q in C[1:]: d = np.hypot(*(q - R[-1])); m = int(d // 1500) + 1; o = R[-1]; R += [o + (q - o) * i / m for i in range(1, m + 1)]
        R = np.array(R); i = np.round((R - R[0]) * 20).astype(int); d = np.diff(i, axis=0); P.b('n', len(d)); P.b('x', *d[:, 0].tolist()); P.b('z', *d[:, 1].tolist()); a = C[0]; u, k = math.floor(a[0] / 400), math.floor(a[1] / 400); P.b('pi', u, k); P.b('px', round((a[0] - u * 400) * 20)); P.b('pz', round((a[1] - k * 400) * 20))
    print('sieć: węzły', len(W), 'odcinki', len(E), 'ronda', sum(e[5] for e in E), 'złączone z miastem', sum(1 for v in WI.values() if v < 0), 'bajty', P.zapis(dict(nz=list(NZ), sg=[[round(x, 1), round(z, 1)] for x, z in PUN['y'].tolist() if not (MI[0] - 60 < x < MI[2] + 60 and MI[1] - 60 < z < MI[3] + 60)]), K + '/data/w/siec.bin.gz'))
if __name__ == '__main__':
    dane(); os.makedirs(K + '/data/w', exist_ok=True); mapa() if not os.environ.get('SIEC') else None; siec()
    if os.environ.get('MAPA') or os.environ.get('SIEC'): sys.exit()
    tu = [tuple(map(int, t.split(','))) for t in os.environ['TYLKO'].split()] if os.environ.get('TYLKO') else [(i, j) for i in range(NI) for j in range(NJ) if not (X0 + i * TS >= MI[0] and X0 + (i + 1) * TS <= MI[2] and Z0 + j * TS >= MI[1] and Z0 + (j + 1) * TS <= MI[3])]
    with mp.get_context('fork').Pool(4) as P:
        s = []
        for k, a in enumerate(P.imap_unordered(kafel, tu)): s.append(a); k % 60 == 59 and print(k + 1, round(sum(s) / 1e6, 1), 'MB', flush=True)
    print('kafle', len(s), 'MB', round(sum(s) / 1e6, 2), 'największy kB', round(max(s) / 1e3))
