"""Buduje pliki świata (../data) z danych Overture Maps. Użycie: python3 world.py <katalog z plikami parquet>
Układ: x = wschód, z = południe, metry; początek układu na ul. Liściastej."""
import time, sys, json, gzip, math, random, struct
import numpy as np, pyarrow.parquet as pq, mapbox_earcut as earcut
from shapely import wkb, STRtree, make_valid
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box, MultiPoint
from shapely.ops import unary_union, substring, polygonize
from shapely.affinity import rotate, translate
from PIL import Image
SRC = sys.argv[1]; OUT = __file__.rsplit('/', 2)[0] + '/data/'
random.seed(7); np.random.seed(7)
LON0, LAT0 = 19.66259, 51.41733
KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
X0, X1, Y0, Y1 = 19.6525, 19.6800, 51.4070, 51.4225
from shapely import transform
proj = lambda g: transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY]))
B0, B1 = (X0 - LON0) * KX, (X1 - LON0) * KX; Z0, Z1 = -(Y1 - LAT0) * KY, -(Y0 - LAT0) * KY
DOM = box(B0, Z0, B1, Z1)
nm = lambda r: (r.get('names') or {}).get('primary')
tag = lambda r: dict(r.get('source_tags') or [])
def load(t):
    out = []
    for r in pq.read_table(f'{SRC}/{t}.parquet').to_pylist():
        b = r['bbox']
        if b['xmin'] < X1 and b['xmax'] > X0 and b['ymin'] < Y1 and b['ymax'] > Y0:
            r['g'] = proj(wkb.loads(r['geometry'])); out.append(r)
    return out
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
R2 = lambda v: round(float(v), 2)

# ---------------------------------------------------------------- drogi
seg = load('segment'); infra = load('infrastructure'); land = load('land'); use = load('land_use')
FOOT = {'footway', 'path', 'pedestrian', 'steps', 'cycleway'}
MAIN = {'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'primary', 'unknown'}
def width(r, oneway):
    c, s = r['class'], r['subclass']
    if r['width_rules'] and c not in FOOT: return max(4.5, r['width_rules'][0]['value'])
    if s == 'link': return 4.6
    if c in ('primary', 'secondary'): return 7.2 if oneway else 8.4
    if c == 'tertiary': return 5.6 if oneway else 7
    if c in ('residential', 'unclassified', 'unknown'): return 4 if oneway else 5.6
    if c == 'living_street': return 5
    if c == 'service': return {'parking_aisle': 5.4, 'driveway': 3.2, 'alley': 3}.get(s, 4)
    return 3
nodes, nid, edges, foots = [], {}, [], []
def node(cid, p):
    if cid not in nid: nid[cid] = len(nodes); nodes.append([p.x, p.y])
    return nid[cid]
for r in seg:
    if r['subtype'] != 'road': continue
    g = r['g']; L = g.length
    ow = any(q['access_type'] == 'denied' and (q['when'] or {}).get('heading') == 'backward' for q in r['access_restrictions'] or [])
    deny = any(q['access_type'] == 'denied' and not any((q['when'] or {}).values()) for q in r['access_restrictions'] or [])
    tun = [(q['between'] or [0, 1]) for q in r['road_flags'] or [] if 'is_tunnel' in q['values']]
    cs = sorted({(round(c['at'], 7), c['connector_id']) for c in r['connectors']})
    surf = [q['value'] for q in r['road_surface'] or []]
    for (a, ca), (b, cb) in zip(cs, cs[1:]):
        if (b - a) * L < .3: continue
        s = substring(g, a * L, b * L)
        if not s.intersects(DOM) or s.geom_type != 'LineString': continue
        m = (a + b) / 2; cl = r['class']; n = nm(r)
        e = dict(a=node(ca, Point(s.coords[0])), b=node(cb, Point(s.coords[-1])), cl=cl, sub=r['subclass'], w=width(r, ow), ow=ow, n=n, g=s, rb=bool(n and n.startswith('Rondo')), deny=deny, surf=surf, tun=any(t[0] <= m <= t[1] for t in tun))
        (foots if cl in FOOT else edges).append(e)
drive = [e for e in edges if e['cl'] in MAIN]; serv = [e for e in edges if e['cl'] == 'service']; track = [e for e in edges if e['cl'] == 'track']
# małe zamknięte pętle jednokierunkowe bez nazwy też są rondami
for p in polygonize([e['g'] for e in drive if e['ow']]):
    if p.area < 2500 and 4 * math.pi * p.area / p.length ** 2 > .8:
        for e in drive:
            if e['ow'] and e['g'].distance(p.exterior) < .01 and e['g'].hausdorff_distance(p.exterior) < 60 and p.exterior.buffer(.2).contains(e['g']): e['rb'] = True
for e in drive:
    if e['rb']: e['w'] = 6.4
deg = {}
for e in drive: deg.setdefault(e['a'], []).append(e); deg.setdefault(e['b'], []).append(e)
print('krawędzie', len(drive), len(serv), len(foots), 'węzły', len(nodes), 'ronda', len({e['n'] for e in drive if e['rb']}))

buf = lambda e, d=0: e['g'].buffer(e['w'] / 2 + d, cap_style='round', join_style='round', quad_segs=6)
road = unary_union([buf(e) for e in drive])
near = unary_union([Point(nodes[n]).buffer(17) for n, es in deg.items() if len(es) >= 3])
closed = road.buffer(5, quad_segs=6).buffer(-5, quad_segs=6)
road = road.union(closed.intersection(near)).buffer(.02)
road = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 6]) for p in polys(road)])
svc = unary_union([buf(e) for e in serv]); svc = svc.union(road).buffer(2, quad_segs=4).buffer(-2, quad_segs=4).difference(road)
trk = unary_union([buf(e) for e in track]) if track else Polygon()

# ---------------------------------------------------------------- budynki
B = [r for r in load('building') if r['g'].area > 8]
bl = []
for r in B:
    for p in polys(make_valid(r['g'])):
        if p.area > 8 and DOM.contains(p.centroid): bl.append((p, r))
bl.sort(key=lambda t: -t[0].area)
btree = STRtree([p for p, _ in bl]); drop = set()
for i, (p, r) in enumerate(bl): # obrysy powielone przez różne źródła
    for j in btree.query(p):
        if j > i and i not in drop and bl[j][0].intersection(p).area > .5 * bl[j][0].area: drop.add(int(j))
bl = [b for i, b in enumerate(bl) if i not in drop]
BU = unary_union([p for p, _ in bl]); BUb = BU.buffer(.4)
print('budynki', len(bl))

# ---------------------------------------------------------------- powierzchnie
U = lambda f: unary_union([p for r in use if f(r) for p in polys(make_valid(r['g']))] or [Polygon()]).intersection(DOM)
parkp = [p for r in infra if r['class'] == 'parking' for p in polys(make_valid(r['g'])) if p.intersection(BU).area < .3 * p.area]
park = unary_union(parkp).difference(road)
mall = next(p for p, r in bl if nm(r) == 'Focus Mall')
resid = [e for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified') and not e['rb']]
def synth(e): return e['cl'] in ('residential', 'unclassified')
fw = [e for e in foots if not e['tun']]
fpoly = unary_union([e['g'].buffer({'pedestrian': 2, 'path': .9, 'steps': 1}.get(e['cl'], 1.15), cap_style='round') for e in fw if e['cl'] != 'cycleway' and not (e['cl'] == 'path' and not e['surf'])])
dirt = unary_union([e['g'].buffer(.6) for e in fw if e['cl'] == 'path' and not e['surf']])
side = unary_union([buf(e, 1.9) for e in resid if synth(e)]).difference(unary_union([buf(e, 3) for e in drive if e['cl'] in ('secondary', 'tertiary')]))
plat = unary_union([p for r in infra if r['class'] == 'platform' for p in polys(r['g'])] + [r['g'].buffer(1.5) for r in infra if r['class'] == 'platform' and r['g'].geom_type == 'Point'])
plaza = U(lambda r: r['class'] in ('plaza', 'pedestrian')).union(mall.buffer(7).difference(mall))
hard = road.union(svc).union(park)
cyc = unary_union([e['g'].buffer(1.2, cap_style='round') for e in fw if e['cl'] == 'cycleway']).difference(hard)
pav = unary_union([fpoly, side, plat, plaza]).buffer(.35, quad_segs=2).buffer(-.35, quad_segs=2).difference(hard).difference(cyc)
kerbA = road.union(svc).union(park).buffer(.14, quad_segs=3, join_style='mitre').difference(hard)
pav = pav.difference(kerbA); cyc = cyc.difference(kerbA)
# fronty segmentów w zabudowie szeregowej i bliźniaczej: podjazd do garażu, ścieżka do drzwi, płotek między ogródkami
fr = {}; drv = []; frf = []; BUi = BU.buffer(-.3); __import__('shapely').prepare(BUi); _t = STRtree([p for p, _ in bl]); _r = STRtree([e['g'] for e in resid])
for bi, (p, r) in enumerate(bl):
    if not 60 < p.area < 200 or (r['num_floors'] or 0) > 3 or (r['class'] or 'house') not in ('house', 'terrace', 'residential', 'semidetached_house', 'detached', 'yes'): continue
    nb = [bl[j][0] for j in _t.query(p.buffer(.3), 'intersects') if j != bi and 60 < bl[j][0].area < 200]
    if not nb: continue
    q = max(nb, key=lambda t: t.buffer(.3).intersection(p).area); v = np.array([q.centroid.x - p.centroid.x, q.centroid.y - p.centroid.y]); v /= np.linalg.norm(v) or 1
    c = np.array(p.minimum_rotated_rectangle.exterior.coords); best = None
    for a, b in zip(c, c[1:]):
        L = math.dist(a, b); u = (b - a) / L
        if abs(u @ v) < .8 or not 4.8 < L < 13: continue
        m = (a + b) / 2; n = np.array([-u[1], u[0]]); n = n if n @ (m - [p.centroid.x, p.centroid.y]) > 0 else -n; k = _r.nearest(Point(*m)); d = resid[k]['g'].distance(Point(*m)) - resid[k]['w'] / 2
        if best is None or d < best[0]: best = (d, m, n, u, L)
    if not best or not 2.6 < best[0] < 22: continue
    d, m, n, u, L = best
    if BUi.intersects(LineString([m + n * .6, m + n * (d - .3)])): continue
    R_ = np.array([n[1], -n[0]]); s_ = -1 if int((m @ R_) // L) % 2 else 1; k = L / 6.5 # oś +x elewacji patrząc z ulicy
    fr[bi] = (m, n, L, s_); g = m - R_ * s_ * 1.45 * k; e = m + R_ * s_ * 1.3 * k
    drv += [LineString([g + n * .8, g + n * (d + .5)]).buffer(1.45, cap_style='flat'), LineString([e, e + n * (d + .5)]).buffer(.6, cap_style='flat')]
    for q in (1, -1):
        if d > 4: frf.append(LineString([m + R_ * q * L / 2 + n * .3, m + R_ * q * L / 2 + n * max(1, d - 2.4)]))
print('fronty szeregowców', len(fr)); drvU = unary_union(drv).difference(unary_union([hard, kerbA, cyc, BU])); pav = pav.union(drvU)
occ = unary_union([hard, kerbA, pav, cyc])
apron = BU.buffer(.5, join_style='mitre').difference(BU).difference(occ)
layers = {}
def lay(name, g):
    global occ
    layers[name] = g.intersection(DOM); 
lay('asphalt', road); lay('svc', svc); lay('parking', park.difference(svc)); lay('kerb', kerbA); lay('paving', pav); lay('cycle', cyc)
def rest(name, g):
    global occ
    g = g.difference(occ); lay(name, g); occ = occ.union(g)
rest('concrete', apron); rest('gravel', trk.union(U(lambda r: r['class'] in ('brownfield', 'construction')).buffer(0))); rest('water', unary_union([p for r in load('water') for p in polys(r['g'])] + [r['g'].buffer(1.3) for r in load('water') if r['g'].geom_type.endswith('LineString') and not r.get('is_intermittent')]))
rest('sand', U(lambda r: r['class'] == 'playground')); rest('tartan', U(lambda r: r['class'] == 'pitch')); rest('soil', dirt.union(U(lambda r: r['class'] == 'allotments').intersection(Polygon())))
wood = unary_union([p for r in land if r['class'] in ('wood', 'forest') for p in polys(r['g'])]).intersection(DOM); scrub = unary_union([p for r in land if r['class'] == 'scrub' for p in polys(r['g'])]).intersection(DOM)
rest('forest', wood); layers['grass'] = DOM.difference(occ)
LN = ['asphalt', 'svc', 'parking', 'kerb', 'paving', 'cycle', 'concrete', 'gravel', 'water', 'sand', 'tartan', 'soil', 'forest', 'grass']
HY = dict(kerb=.12, paving=.1, cycle=.1, concrete=.09, grass=.07, forest=.07, soil=.07, sand=.07, tartan=.08, water=-.25)

# ---------------------------------------------------------------- zapis siatek w kaflach
T = 220; NX = math.ceil((B1 - B0) / T); NZ = math.ceil((Z1 - Z0) / T)
tiles = [[box(B0 + i * T, Z0 + j * T, B0 + (i + 1) * T, Z0 + (j + 1) * T) for i in range(NX)] for j in range(NZ)]
def tri(p):
    rings = [np.array(p.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in p.interiors]
    v = np.vstack(rings); ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
    return v, earcut.triangulate_float64(v, ends).reshape(-1, 3)
class Bin:
    def __init__(s): s.b = bytearray(); s.h = []
    def add(s, a):
        o = len(s.b); s.b += a.tobytes(); s.b += b'\0' * (-len(s.b) % 4); return o
    def save(s, f, extra={}):
        h = json.dumps({'chunks': s.h, **extra}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        raw = struct.pack('<I', len(h)) + h + bytes(s.b); open(OUT + f, 'wb').write(gzip.compress(raw, 9)); print(f, len(raw) // 1024, 'KB')
gb = Bin(); prep = {}
for j in range(NZ):
    for i in range(NX):
        t = tiles[j][i]; cx, cz = B0 + (i + .5) * T, Z0 + (j + .5) * T; P, A, I = [], [], []; base = 0
        for li, n in enumerate(LN):
            y = HY.get(n, 0)
            for p in polys(layers[n].intersection(t)):
                p = p.simplify(.03)
                if p.is_empty or p.area < .02 or p.geom_type != 'Polygon': continue
                v, ix = tri(p)
                a, b, c = v[ix[:, 0]], v[ix[:, 1]], v[ix[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
                ix = np.where((cr > 0)[:, None], ix[:, [0, 2, 1]], ix)
                P.append(np.column_stack([v[:, 0] - cx, np.full(len(v), y), v[:, 1] - cz])); A.append(np.column_stack([np.full(len(v), li), np.full(len(v), 255)])); I.append(ix + base); base += len(v)
        # pionowe ścianki krawężnika
        for ln in lines(layers['kerb'].intersection(t).boundary if not layers['kerb'].intersection(t).is_empty else Polygon()):
            q = np.array(ln.simplify(.03).coords)
            for (x0, z0), (x1, z1) in zip(q, q[1:]):
                P.append(np.array([[x0 - cx, -.05, z0 - cz], [x1 - cx, -.05, z1 - cz], [x1 - cx, .12, z1 - cz], [x0 - cx, .12, z0 - cz]])); A.append(np.array([[3, 0]] * 4)); I.append(np.array([[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) + base); base += 4
        P, A, I = np.vstack(P), np.vstack(A), np.vstack(I)
        gb.h.append(dict(x=R2(cx), z=R2(cz), n=len(P), c=int(I.size), p=gb.add(np.round(np.column_stack([P, np.zeros(len(P))]) * 100).astype('<i2')), a=gb.add(np.column_stack([A, A * 0]).astype('u1')), i=gb.add(I.astype('<u4'))))
gb.save('ground.bin.gz', dict(layers=LN))

# ---------------------------------------------------------------- mapa powierzchni i światła z góry
S = 4096; WX, WZ = B1 - B0, Z1 - Z0
from PIL import ImageDraw
idm = Image.new('L', (S, S), LN.index('grass')); d = ImageDraw.Draw(idm)
px = lambda c: [((x - B0) / WX * S, (z - Z0) / WZ * S) for x, z in c]
for n in ['forest', 'soil', 'sand', 'tartan', 'gravel', 'water', 'concrete', 'paving', 'cycle', 'kerb', 'parking', 'svc', 'asphalt']:
    for p in polys(layers[n]):
        if not p.interiors: d.polygon(px(p.exterior.coords), fill=LN.index(n))
        else:
            m = Image.new('1', (S, S)); q = ImageDraw.Draw(m); q.polygon(px(p.exterior.coords), fill=1)
            for h in p.interiors: q.polygon(px(h.coords), fill=0)
            idm.paste(LN.index(n), mask=m)
for p, _ in bl: d.polygon(px(p.exterior.coords), fill=15)

# ---------------------------------------------------------------- latarnie
lamps = []; sidx = STRtree([Point(0, 0)])
free = BU.buffer(1.2); from shapely import prepare as _pr; _pr(free); _pr(DOM); hard25 = hard.buffer(.25); _pr(hard25)
def place(g, w, step, h, both=False, off=1.1):
    L = g.length; n = int(L // step)
    for k in range(n):
        s = (k + .5) * L / max(n, 1); p, q = g.interpolate(s), g.interpolate(min(L, s + .5)); dx, dz = q.x - p.x, q.y - p.y; l = math.hypot(dx, dz) or 1
        for sd in ([1, -1] if both else [1 if (k % 2 == 0 or h < 8) else -1]):
            x, z = p.x - dz / l * sd * (w / 2 + off), p.y + dx / l * sd * (w / 2 + off); q_ = Point(x, z)
            if hard25.contains(q_) or free.contains(q_) or not DOM.contains(q_) or any(abs(a[0] - x) < 14 and math.hypot(a[0] - x, a[1] - z) < 14 for a in lamps): continue
            lamps.append([R2(x), R2(z), round(math.atan2(-(p.y - z), p.x - x), 2), h])
names = {}
for e in drive: names.setdefault((e['n'], e['cl'], e['w']), []).append(e['g'])
from shapely.ops import linemerge
for (n, cl, w), gs in sorted(names.items(), key=lambda t: -t[0][2]):
    for g in lines(linemerge(gs) if len(gs) > 1 else gs[0]):
        place(g, w, 33 if w > 6 else 36, 9 if cl in ('secondary', 'tertiary') else 6.5)
mfoot = [g for g in lines(linemerge([e['g'] for e in fw if e['cl'] != 'path']))]
for g in mfoot:
    if g.length > 30: place(g, 2.2, 38, 4, off=.7)
print('latarnie', len(lamps))
S2 = 2048; lm = np.zeros((S2, S2), np.float32); yy, xx = np.mgrid[0:S2, 0:S2].astype(np.float32); sx, sz = WX / S2, WZ / S2
for x, z, a, h in lamps:
    x += math.cos(a) * (1.6 if h > 8 else .8 if h > 5 else 0); z -= math.sin(a) * (1.6 if h > 8 else .8 if h > 5 else 0)
    r = h * 4; i0, i1 = int((x - r - B0) / sx), int((x + r - B0) / sx) + 1; j0, j1 = int((z - r - Z0) / sz), int((z + r - Z0) / sz) + 1; i0, j0 = max(i0, 0), max(j0, 0)
    X = B0 + (xx[j0:j1, i0:i1] + .5) * sx - x; Z = Z0 + (yy[j0:j1, i0:i1] + .5) * sz - z; d2 = X * X + Z * Z
    lm[j0:j1, i0:i1] += (h / np.sqrt(d2 + h * h)) ** 3.2 * np.clip(1 - np.sqrt(d2) / r, 0, 1) * (1. if h > 8 else .8 if h > 5 else .65)
bm = np.array(idm.resize((S2, S2), 0)) == 15
from scipy.ndimage import gaussian_filter, distance_transform_edt
ao = np.exp(-distance_transform_edt(~bm) * sx / 2.2); ao2 = gaussian_filter(bm.astype(np.float32), 6)
Image.fromarray(np.dstack([np.clip(lm * 190, 0, 255), np.clip(np.maximum(ao * .75, ao2) * 255, 0, 255), np.zeros_like(lm)]).astype('u1')).save(OUT + 'light.webp', quality=88, method=6)
idm.save(OUT + 'surface.png', optimize=True)

# ---------------------------------------------------------------- budynki: typ, wysokość, siatka
def inuse(p, *cl): return any(r['class'] in cl and r['g'].contains(p) for r in use if r['g'].geom_type.endswith('Polygon'))
def classify(p, r):
    c, a, n, f, h = r['class'], p.area, nm(r) or '', r['num_floors'], r['height']; ce = p.centroid
    m = np.array(p.minimum_rotated_rectangle.exterior.coords); s = sorted([math.dist(m[0], m[1]), math.dist(m[1], m[2])]); lat = LAT0 - ce.y / KY; lon = LON0 + ce.x / KX
    if n == 'Focus Mall': return 'mall', 13.5, 2
    if 'Kościół' in n or c in ('church', 'chapel'): return 'church', 14 if a > 700 else 11 if a > 300 else 7, 1
    if c in ('garage', 'garages') or inuse(ce, 'garages'): return 'garage', 2.7, 1
    if c in ('outbuilding', 'greenhouse', 'roof') or a < 32: return 'shed', 2.6, 1
    if c in ('retail', 'commercial', 'warehouse', 'industrial', 'service') or inuse(ce, 'commercial', 'retail', 'industrial') or any(k in n for k in ('JYSK', 'McDonald', 'Biedronka', 'Społem', 'Skwer')): return ('retail', 5.5 if a > 400 else 4, f or 1) if (f or 1) < 3 else ('office', f * 3.2 + .8, f)
    if c in ('office', 'public', 'university', 'school', 'kindergarten') or inuse(ce, 'school', 'kindergarten', 'university') or 'Hotel' in n or 'Szk' in n:
        f = f or (2 if a < 900 else 3 if c != 'kindergarten' else 2); return 'office', f * 3.2 + .8, f
    if f and f >= 4: return ('modern' if lat > 51.4131 else 'block'), f * 2.8 + 1, f
    if a > 230 and s[1] > 17 and s[0] < 21:
        if lat < 51.4128: return 'block', 5 * 2.8 + 1, 5
        if c in ('apartments', 'residential') or a > 330: k = 4 if lon > 19.668 or lat < 51.4146 else 3; return 'modern', k * 2.9 + .8, k
    if a > 700: return 'retail', 6, 1
    if a > 330: return 'office', 7.2, 2
    if f == 1 or a < 75 and not 60 < a: return 'house', 3.4, 1
    return 'house', (5.7, 5.7, 3.6)[int(ce.x * 7 + ce.y * 3) % 3] if a > 85 else 5.7, 2 if a <= 85 or int(ce.x * 7 + ce.y * 3) % 3 < 2 else 1
STY = ['block', 'house', 'modern', 'retail', 'office', 'garage', 'shed', 'church', 'mall', 'roofTile', 'roofFlat', 'roofMetal', 'plain', 'glass']
BAY = dict(block=(3.0, 2.8), house=(2.9, 2.8), modern=(3.2, 2.9), retail=(4.5, 5), office=(3.0, 3.2), garage=(2.8, 2.7), shed=(3, 2.6), church=(4.5, 12), mall=(6, 6.75))
PAL = 24
tb = {}
def out(x, z): 
    i = min(NX - 1, max(0, int((x - B0) // T))); j = min(NZ - 1, max(0, int((z - Z0) // T))); return tb.setdefault((i, j), dict(P=[], N=[], U=[], F=[], I=[], n=0)), B0 + (i + .5) * T, Z0 + (j + .5) * T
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
        pts = [P(p, yl), P(q_, yl), P(r, yh), P(s, yh)]; n = nrm3(*pts[:3]); f = (STY.index('roofTile'), col, seed, 0); w = lambda k: float(np.dot(k - a2, ux)) / 1.6
        for lift, nn in ((0.12, n), (0, (0, -1, 0))): quad(o, [(x, yy + lift, z) for x, yy, z in pts], nn, [(w(p), 0), (w(q_), 0), (w(r), sl / 1.6), (w(s), sl / 1.6)], f if lift else (STY.index('plain'), 2, seed, 0))
    pan(a2, b2, r1, r0); pan(c2, d2, r0, r1)
    for s, (p, q_) in enumerate(((a2, b2), (c2, d2))): # rynny i czoło okapu
        n = -uz if s == 0 else uz; quad(o, [P(p, yl - .02), P(q_, yl - .02), P(q_, yl + .12), P(p, yl + .12)], (n[0], 0, n[1]), [(0, 0), (1, 0), (1, .1), (0, .1)], (STY.index('plain'), 23, seed, 0))
    if hip:
        for p, q_, r in ((b2, c2, r1), (d2, a2, r0)):
            pts = [P(p, yl + .12), P(q_, yl + .12), P(r, yh + .12)]; quad(o, pts, nrm3(*pts), [(0, 0), (W / 1.6, 0), (W / 3.2, sl / 1.6)], (STY.index('roofTile'), col, seed, 0))
    else:
        for p, q_, e, n in ((b, c, (b + c) / 2, ux), (d_, a, (a + d_) / 2, -ux)): quad(o, [P(p, y), P(q_, y), P(e, yh)], (n[0], 0, n[1]), [(0, 0), (W / 3, 0), (W / 6, h / 3)], (STY.index(wst), wcol, seed, 0))
        for e0, e1, r, n in ((a2, d2, r0, -ux), (b2, c2, r1, ux)):
            for e in (e0, e1): quad(o, [P(e, yl), P(r, yh), P(r, yh + .12), P(e, yl + .12)], (n[0], 0, n[1]), [(0, 0), (1, 0), (1, .1), (0, .1)], (STY.index('plain'), 23, seed, 0))
    return yh, (r0 + r1) / 2, ux, uz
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
colliders = []; labels = []; balc = []; doors = []; fronts = []; cnt = {}
roadlines = STRtree([e['g'] for e in edges]); 
btree2 = STRtree([p for p, _ in bl])
for bi, (p, r) in enumerate(bl):
    p = p.simplify(.12); st, h, fl = classify(p, r); cnt[st] = cnt.get(st, 0) + 1; ce = p.centroid; o = out(ce.x, ce.y); seed = random.randrange(256)
    colliders.append([[R2(v) for v in c] for c in list(p.exterior.coords)[:-1]] + [[R2(h)]])
    nb = int((ce.x + 4000) // 60 + (ce.y + 4000) // 60 * 7)
    wc = {'block': nb % 6, 'house': 6 + seed % 7, 'modern': 13 + nb % 3, 'office': 16 + seed % 3, 'retail': 19 + seed % 2, 'garage': 21, 'shed': 21 + seed % 2, 'church': 17, 'mall': 16}[st]
    if st == 'mall':
        walls(o, p.exterior, 0, 13.5, 'mall', wc, seed, 2); flat(o, p.buffer(-.4), 12.7, 'roofFlat', 0, seed); inn = p.buffer(-.4, join_style='mitre')
        for q in polys(inn): walls(o, q.exterior, 12.7, 13.5, 'plain', 16, seed, 0, plain=True, inside=True)
        flat(o, p.difference(inn), 13.5, 'plain', 23, seed)
        for k in range(46):
            x, z = random.uniform(*p.bounds[::2]), random.uniform(*p.bounds[1::2])
            if inn.buffer(-6).contains(Point(x, z)): boxm(o, x, z, 12.7, 12.7 + random.uniform(1, 2.6), random.uniform(2, 6), random.uniform(1.6, 3), .1, 'plain', 23)
        continue
    pend = 1
    for ho in p.interiors: walls(o, ho, 0, h, st, wc, seed, fl, inside=True)
    rc = 0 if seed % 5 < 2 else 1 if seed % 5 < 4 else 2
    pitched = st in ('house', 'church') or (st == 'shed' and p.area > 14)
    if pitched:
        rs = rects(p); along = None
        if st == 'house' and 60 < p.area < 200:
            nb_ = [bl[j][0] for j in btree2.query(p.buffer(.3), 'intersects') if j != bi and 60 < bl[j][0].area < 200]
            if len(nb_) >= 1:
                q_ = max(nb_, key=lambda t: t.buffer(.3).intersection(p).area); v_ = np.array([q_.centroid.x - ce.x, q_.centroid.y - ce.y]); along = v_ / (np.linalg.norm(v_) or 1); rs = [p.minimum_rotated_rectangle]
                rw = int((ce.x * along[1] - ce.y * along[0]) // 25) % 3; rc = rw; wc = 6 + (rw * 2 + bi % 2) % 7; h, fl = 5.7, 2
        if rs:
            slope = 1.3 if st == 'church' else .32 if st == 'shed' else (.62, .75, .5)[seed % 3]; hp = st == 'house' and seed % 4 == 0 and len(rs) == 1
            for k, q in enumerate(sorted(rs, key=lambda q: -q.area)):
                sh = min(math.dist(*[q.exterior.coords[i] for i in (0, 1)]), math.dist(*[q.exterior.coords[i] for i in (1, 2)]))
                if sh < .8: continue
                yh, m, ux, uz = gable(o, q, h, rc, st, wc, seed, (.5 if along is not None else slope), hp and along is None, .2 if st == 'shed' else .45, along)
                if k == 0 and st == 'house': c_ = m + ux * (seed % 5 - 2) * .6 + uz * .7; boxm(o, c_[0], c_[1], h, yh + .7, .9, .5, math.atan2(ux[1], ux[0]), 'plain', 22)
            if st == 'church' and p.area > 300:
                b0 = min(p.exterior.coords, key=lambda c: c[1] * .3 + c[0]); boxm(o, b0[0], b0[1], 0, 26, 5, 5, .2, 'plain', 17); gable(o, rotate(box(b0[0] - 2.5, b0[1] - 2.5, b0[0] + 2.5, b0[1] + 2.51), .2, use_radians=True), 26, 2, 'plain', 17, 0, 2.6, True, .2)
            flat(o, p, h - .05, 'plain', 2, seed); pitched = 'ok'
    walls(o, p.exterior, 0, h, st, wc, seed, fl)
    if bi in fr and st == 'house':
        m, n, L, s_ = fr[bi]; k = L / 6.5; R_ = np.array([n[1], -n[0]]); fronts.append([R2(m[0]), R2(m[1]), round(math.atan2(n[0], n[1]), 3), R2(L), s_, wc, seed % 5]); g = m - R_ * s_ * 1.45 * k
        colliders.append([[R2(v) for v in g + R_ * i * 1.55 * k + n * j] for i, j in ((-1, 0), (1, 0), (1, 1.1), (-1, 1.1))] + [[2.8]])
    if pitched != 'ok':
        par = .5 if st in ('block', 'modern', 'office', 'retail') else .15; inn = p.buffer(-.3, join_style='mitre'); y = h + par
        walls(o, p.exterior, h, y, 'plain', wc if st != 'garage' else 23, seed, 0, plain=True); flat(o, p, h + .02, 'roofFlat', 0, seed)
        for q in polys(inn): walls(o, q.exterior, h, y, 'plain', wc, seed, 0, plain=True, inside=True)
        rim = p.difference(inn)
        for q in polys(rim): flat(o, q, y, 'plain', 23, seed)
        if st in ('block', 'modern', 'office') and p.area > 150:
            g = p.minimum_rotated_rectangle; co = np.array(g.exterior.coords); L = [co[1] - co[0], co[2] - co[1]]; L = max(L, key=np.linalg.norm); an = math.atan2(L[1], L[0]); u = L / np.linalg.norm(L); n_ = max(1, int(np.linalg.norm(L) // 14))
            for k in range(n_):
                c_ = np.array([ce.x, ce.y]) + u * ((k + .5) / n_ - .5) * np.linalg.norm(L)
                if p.buffer(-1.5).contains(Point(*c_)): boxm(o, c_[0], c_[1], h, h + (2.6 if fl > 6 else 1.3), 3 if fl > 6 else 1.4, 2.4 if fl > 6 else .8, an, 'plain', 23)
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
print(cnt, 'balkony', len(balc), 'wejścia', len(doors))
bb = Bin()
for (i, j), t in sorted(tb.items()):
    bb.h.append(dict(x=R2(B0 + (i + .5) * T), z=R2(Z0 + (j + .5) * T), n=t['n'], c=len(t['I']) * 3,
        p=bb.add(np.round(np.column_stack([np.array(t['P']), np.zeros(t['n'])]) * 100).astype('<i2')), q=bb.add(np.round(np.column_stack([np.array(t['N']), np.zeros(t['n'])]) * 127).astype('i1')),
        u=bb.add(np.clip(np.round(np.array(t['U']) * 200), -32768, 32767).astype('<i2')), f=bb.add(np.array(t['F']).astype('u1')), i=bb.add(np.array(t['I']).astype('<u4'))))
bb.save('buildings.bin.gz', dict(styles=STY))

# ---------------------------------------------------------------- przejścia, znaki poziome
main = [e for e in drive]; mt = STRtree([e['g'] for e in main]); marks = [] # [x,z,kąt,dł,szer,typ]
zebra = []
def dirat(g, s):
    a, b = g.interpolate(max(0, s - .5)), g.interpolate(min(g.length, s + .5)); return math.atan2(b.y - a.y, b.x - a.x)
for r in infra:
    if r['class'] != 'crossing' or not DOM.contains(r['g']): continue
    k = int(mt.nearest(r['g'])); e = main[k]
    if e['g'].distance(r['g']) > 2 or e['cl'] in ('living_street',): continue
    s = e['g'].project(r['g'])
    if any(math.hypot(z[0] - r['g'].x, z[1] - r['g'].y) < 4 for z in zebra): continue
    zebra.append([R2(r['g'].x), R2(r['g'].y), round(dirat(e['g'], s), 3), R2(e['w']), k, R2(s)])
for k, e in enumerate(main):
    g = e['g']; L = g.length
    if e['cl'] not in ('secondary', 'tertiary') or e['sub'] == 'link' or e['rb']: continue
    t0 = 9 if len(deg[e['a']]) > 2 else 0; t1 = 9 if len(deg[e['b']]) > 2 else 0; s = t0
    zs = [z[5] for z in zebra if z[4] == k]
    while s < L - t1 - 1:
        if not any(abs(s + 1 - q) < 5 for q in zs) and not (e['ow'] and e['cl'] == 'tertiary'): p = g.interpolate(s + 1); marks.append([R2(p.x), R2(p.y), round(dirat(g, s + 1), 3), 2.6, .13])
        s += 6
    for sd in (1, -1):
        for ln in lines(g.offset_curve(sd * (e['w'] / 2 - .25))):
            ln = lines(substring(ln, t0, max(t0 + .1, ln.length - t1)))
            for q in ln:
                c = list(q.simplify(.1).coords)
                for a, b in zip(c, c[1:]):
                    l = math.dist(a, b); n = max(1, int(l // 12))
                    for i in range(n):
                        m = (i + .5) / n; x, z = a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m
                        if not any(math.hypot(x - zz[0], z - zz[1]) < 6 for zz in zebra if zz[4] == k): marks.append([R2(x), R2(z), round(math.atan2(b[1] - a[1], b[0] - a[0]), 3), R2(l / n + .03), .12])
print('przejścia', len(zebra), 'linie', len(marks))

# ---------------------------------------------------------------- parkingi
slots = []
svl = unary_union([e['g'].buffer(2.3) for e in serv] + [road.buffer(.3)]); from shapely import prepare as _pp; _pp(svl); _pp(BUb)
for p in parkp:
    if not DOM.contains(p) or p.area < 25: continue
    m = np.array(p.minimum_rotated_rectangle.exterior.coords); L = [m[1] - m[0], m[2] - m[1]]; k = int(np.linalg.norm(L[1]) > np.linalg.norm(L[0])); u = L[k] / np.linalg.norm(L[k]); v = np.array([-u[1], u[0]]); W, H = np.linalg.norm(L[k]), np.linalg.norm(L[1 - k]); c0 = np.array(p.minimum_rotated_rectangle.centroid.coords[0])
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
            if p.buffer(.8).contains(s) and not s.intersects(svl) and not s.intersects(BUb): slots.append([R2(c[0]), R2(c[1]), round(a, 3)])
n0 = len(slots)
from shapely import prepare
zp = MultiPoint([(z[0], z[1]) for z in zebra]).buffer(9); jn = unary_union([Point(nodes[n]).buffer(11) for n, es in deg.items() if len(es) > 2])
prepare(zp); prepare(jn); svc3 = svc.buffer(3); prepare(svc3)
street = []
for e in resid:
    if e['cl'] not in ('residential',) or e['ow'] or e['g'].length < 25: continue
    for s in np.arange(8, e['g'].length - 8, 7):
        if random.random() > .13: continue
        p = e['g'].interpolate(s); a = dirat(e['g'], s); sd = random.choice((1, -1)); x, z = p.x - math.sin(a) * sd * (e['w'] / 2 + .35), p.y + math.cos(a) * sd * (e['w'] / 2 + .35)
        if jn.contains(Point(x, z)) or zp.contains(Point(x, z)) or svc3.contains(Point(x, z)) or abs(x) < 25 and abs(z) < 40 and random.random() < .5: continue
        street.append([R2(x), R2(z), round(a + (math.pi if sd < 0 else 0), 3)])
print('miejsca parkingowe', n0, 'przy ulicy', len(street))

# ---------------------------------------------------------------- ogrodzenia
fences = []
def addf(g, kind):
    for ln in lines(g):
        c = list(ln.simplify(.25).coords)
        for a, b in zip(c, c[1:]):
            l = math.dist(a, b)
            if l > .5: fences.append([R2(a[0]), R2(a[1]), R2(b[0]), R2(b[1]), kind])
noF = unary_union([hard.buffer(.6), pav.buffer(.05), cyc, BU.buffer(.6), U(lambda r: r['class'] == 'playground')])
for r in infra:
    if r['class'] in ('fence', 'hedge', 'wall'):
        g = r['g'].boundary if r['g'].geom_type == 'Polygon' else r['g']; addf(g.intersection(DOM).difference(hard.buffer(.4)).difference(BU), {'fence': 1, 'hedge': 3, 'wall': 2}[r['class']])
tl = [box(B0 + i * 60, Z0 + j * 60, B0 + i * 60 + 60, Z0 + j * 60 + 60) for i in range(int((B1 - B0) // 60) + 1) for j in range(int((Z1 - Z0) // 60) + 1)]
nfb = noF.buffer(.3); prepare(nfb); ntl = [t.intersection(nfb) for t in tl]; ntt = STRtree(tl)
def cut(g):
    for k in ntt.query(g): g = g.difference(ntl[k])
    return g
houses = [p for (p, r) in bl if p.area < 330 and 40 < p.area and classify(p, r)[0] == 'house']; ht = STRtree(houses); hb = unary_union([h.buffer(17) for h in houses])
fl_ = unary_union([buf(e, 2.05) for e in resid]).union(hard.buffer(.4)).boundary.intersection(hb).difference(noF).intersection(DOM)
for ln in lines(linemerge(fl_) if fl_.geom_type.startswith('Multi') else fl_):
    L = ln.length; s = 0
    while s < L - 1:
        p = ln.interpolate(min(L, s + 6)); h = int(ht.nearest(p)); kd = (0, 1, 0, 3, 2, 0, 3)[h % 7]; e = min(L, s + 13); addf(substring(ln, s + (1.5 if h % 2 else .0), max(s + .2, e - 1.6)), kd); s = e
for i, g in enumerate(frf):
    if not any(math.hypot(g.centroid.x - q.centroid.x, g.centroid.y - q.centroid.y) < 1.2 for q in frf[max(0, i - 6):i]): addf(g.difference(BU), 3 if i % 3 == 0 else 1)
# granice działek między domami (symetralne sąsiadów)
for i, h in enumerate(houses):
    for j in ht.query(h.centroid.buffer(26)):
        if j <= i: continue
        a, b = h.centroid, houses[j].centroid; d_ = a.distance(b)
        if d_ > 27 or h.distance(houses[j]) < 3: continue
        m = np.array([(a.x + b.x) / 2, (a.y + b.y) / 2]); v = np.array([-(b.y - a.y), b.x - a.x]) / d_; g = cut(LineString([m - v * 13, m + v * 13]))
        if not lines(g): continue
        g = max(lines(g), key=lambda q: q.length)
        if g.length > 6: addf(g, 3 if (i + j) % 3 == 0 else 1)
print(time.process_time()); print('ogrodzenia', len(fences), 'domy', len(houses))

# ---------------------------------------------------------------- zieleń
trees = [] # x,z,gatunek,skala  gatunki: 0 lipa/jesion 1 dąb 2 brzoza 3 sosna 4 tuja 5 krzew
grid = {}
noT = unary_union([hard.buffer(1.3), pav.buffer(.8), cyc.buffer(.8), BU.buffer(2.6), layers['water'].buffer(.5), layers['tartan'].buffer(1)]); from shapely.prepared import prep as pr
pT = pr(noT); pS = pr(unary_union([hard.buffer(.7), pav.buffer(.4), BU.buffer(.9), layers['water'], layers['tartan']])); lt = [(a[0], a[1]) for a in lamps]
hb3, bb1 = hard.buffer(.3), BU.buffer(1); prepare(hb3); prepare(bb1)
def tree(x, z, k, s, dmin=4, force=False):
    p = Point(x, z)
    if not DOM.contains(p) or (pS if k >= 4 else pT).contains(p) and not force: return
    if force and (hb3.contains(p) or bb1.contains(p)): return
    c = (int(x // 5), int(z // 5))
    for i in range(c[0] - 1, c[0] + 2):
        for j in range(c[1] - 1, c[1] + 2):
            for q in grid.get((i, j), ()): 
                if math.hypot(q[0] - x, q[1] - z) < dmin: return
    grid.setdefault(c, []).append((x, z)); trees.append([R2(x), R2(z), k, round(s, 2)])
rnd = random.random
for r in land:
    if r['class'] == 'tree': tree(r['g'].x, r['g'].y, random.choice((0, 0, 1, 2)), .75 + rnd() * .5, 2, True)
    if r['class'] == 'tree_row':
        g = r['g']; k = random.choice((0, 0, 1, 2))
        for s in np.arange(2, g.length, 8): p = g.interpolate(s); tree(p.x, p.y, k, .75 + rnd() * .35, 3, True)
def scatter(g, per, f):
    for p in polys(g):
        b = p.bounds; q = pr(p)
        for _ in range(int(p.area / per) + (rnd() < p.area / per % 1)):
            for _ in range(12):
                x, z = random.uniform(b[0], b[2]), random.uniform(b[1], b[3])
                if q.contains(Point(x, z)): f(x, z); break
scatter(wood, 55, lambda x, z: tree(x, z, random.choice((0, 1, 2, 2, 3, 3)), .8 + rnd() * .5, 4)); scatter(scrub, 40, lambda x, z: tree(x, z, random.choice((5, 5, 2)), .6 + rnd() * .6, 2))
gard = hb.difference(noT); scatter(gard, 170, lambda x, z: tree(x, z, random.choice((0, 0, 1, 2, 3, 3)), .35 + rnd() * .35, 5)); scatter(gard, 110, lambda x, z: tree(x, z, random.choice((4, 4, 5, 5)), .6 + rnd() * .7, 2))
blk = unary_union([p.buffer(22) for p, r in bl if classify(p, r)[0] in ('block', 'modern')]).difference(noT); scatter(blk, 260, lambda x, z: tree(x, z, random.choice((0, 0, 1, 2)), .6 + rnd() * .5, 6)); scatter(blk, 230, lambda x, z: tree(x, z, 5, .5 + rnd() * .6, 2))
opn = layers['grass'].difference(unary_union([hb, blk])); scatter(opn, 1100, lambda x, z: tree(x, z, random.choice((0, 1, 2, 5, 5)), .5 + rnd() * .6, 6))
rim = DOM.difference(DOM.buffer(-28)); scatter(rim, 60, lambda x, z: tree(x, z, random.choice((0, 1, 2, 3)), .8 + rnd() * .5, 4))
print('drzewa', len(trees))

# ---------------------------------------------------------------- sygnalizacja, przystanki, graf pieszy
sig = [r['g'] for r in infra if r['class'] == 'traffic_signals' and DOM.contains(r['g'])]
cl = []
for p in sig:
    for c in cl:
        if min(p.distance(q) for q in c) < 45: c.append(p); break
    else: cl.append([p])
signals = []
for ci, c in enumerate(cl):
    if len(c) < 3: continue
    cc = MultiPoint(c).centroid
    hit = set()
    for k, e in enumerate(main): # wlot = krawędź wchodząca w okolicę skrzyżowania
        for rev in ([0] if e['ow'] else [0, 1]):
            A, Bn = (nodes[e['a']], nodes[e['b']]) if not rev else (nodes[e['b']], nodes[e['a']])
            da, db = math.dist(A, cc.coords[0]), math.dist(Bn, cc.coords[0]); Rr = max(q.distance(cc) for q in c) + 6
            if da > Rr >= db and e['cl'] in ('secondary', 'tertiary'):
                a = math.atan2(Bn[1] - A[1], Bn[0] - A[0]); inter = e['g'].intersection(cc.buffer(max(12, Rr - 6)).boundary); s = e['g'].project(inter if inter.geom_type == 'Point' else inter.geoms[0]) if not inter.is_empty else (e['g'].length if not rev else 0)
                signals.append([k, rev, R2(s), ci, int(abs(math.sin(a)) > .7)])
print('sygnalizacja: skrzyżowania', len({s[3] for s in signals}), 'wloty', len(signals))
stops = []
for r in infra:
    if r['class'] in ('platform', 'bus_stop') and DOM.contains(r['g'].centroid):
        p = r['g'].centroid; k = int(mt.nearest(p)); g = main[k]['g']; q = g.interpolate(g.project(p)); a = math.atan2(q.y - p.y, q.x - p.x); w = main[k]['w'] / 2 + 2.6
        if q.distance(p) > 14 or q.distance(p) < 2.5 or main[k]['cl'] not in ('secondary', 'tertiary'): continue
        x, z = q.x - math.cos(a) * w, q.y - math.sin(a) * w
        if BU.distance(Point(x, z)) < 2 or any(math.hypot(s[0] - x, s[1] - z) < 20 for s in stops): continue
        stops.append([R2(x), R2(z), round(a, 3), nm(r) or ''])
pn, pe = {}, []
def pnode(n): return pn.setdefault(n, len(pn))
for e in foots:
    if e['tun'] or e['cl'] == 'cycleway': continue
    cr = []
    for k in mt.query(e['g'], 'intersects'):
        q = e['g'].intersection(main[k]['g'])
        for p in ([q] if q.geom_type == 'Point' else getattr(q, 'geoms', [])):
            if p.geom_type == 'Point' and main[k]['cl'] != 'living_street': cr.append([R2(e['g'].project(p)), R2(main[k]['w'] / 2 + .6), int(k), R2(main[k]['g'].project(p))])
    pe.append([pnode(e['a']), pnode(e['b']), [[R2(v) for v in c] for c in e['g'].simplify(.15).coords], cr, 0])
for e in resid: # chodniki przy ulicach osiedlowych
    if e['g'].length > 6: pe.append([pnode(e['a']), pnode(e['b']), [[R2(v) for v in c] for c in e['g'].simplify(.15).coords], [], R2(e['w'] / 2 + (1 if synth(e) else -.6))])
used = sorted({n for e in main for n in (e['a'], e['b'])}); mp = {n: i for i, n in enumerate(used)}; nms = sorted({e['n'] or '' for e in main})
sp = {'secondary': 50, 'tertiary': 50, 'residential': 30, 'living_street': 20, 'unclassified': 40, 'unknown': 30}
W = dict(bounds=[R2(B0), R2(Z0), R2(B1), R2(Z1)], names=nms, nodes=[[R2(v) for v in nodes[n]] for n in used],
    edges=[[mp[e['a']], mp[e['b']], [[R2(v) for v in c] for c in e['g'].simplify(.08).coords], R2(e['w']), int(e['ow']), ['living_street', 'unknown', 'residential', 'unclassified', 'tertiary', 'secondary'].index(e['cl']) if e['cl'] != 'primary' else 5, int(e['rb']), nms.index(e['n'] or ''), 25 if e['rb'] or e['sub'] == 'link' else sp.get(e['cl'], 50)] for e in main],
    peds=[len(pn), pe], zebra=zebra, marks=marks, slots=slots, street=street, fences=fences, trees=trees, lamps=lamps, signals=signals, stops=stops, buildings=colliders, balconies=balc, doors=doors, fronts=fronts, labels=labels,
    benches=[[R2(r['g'].x), R2(r['g'].y)] for r in infra if r['class'] == 'bench' and DOM.contains(r['g'])], pylons=[[R2(r['g'].x), R2(r['g'].y)] for r in infra if r['class'] == 'power_tower' and DOM.contains(r['g'])],
    power=[[[R2(v) for v in c] for c in l.coords] for r in infra if r['class'] == 'power_line' for l in lines(r['g'].intersection(DOM))], pitches=[[[R2(v) for v in c] for c in p.minimum_rotated_rectangle.exterior.coords][:4] for p in polys(layers['tartan']) if p.area > 150], plays=[[R2(p.centroid.x), R2(p.centroid.y)] for p in polys(layers['sand']) if p.area > 40],
    mall=[[R2(v) for v in c] for c in mall.simplify(.3).exterior.coords])
raw = json.dumps(W, ensure_ascii=False, separators=(',', ':')).encode(); open(OUT + 'world.json.gz', 'wb').write(gzip.compress(raw, 9)); print('world.json', len(raw) // 1024, 'KB', 'przystanki', len(stops))
