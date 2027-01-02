"""Buduje pliki świata (../data) z danych Overture Maps. Użycie: python3 world.py <katalog z plikami parquet> [i,j i,j ...]
Układ: x = wschód, z = południe, metry; początek układu na ul. Liściastej. Część globalna (graf ulic, tory, tunele, linie MZK,
daleki plan) powstaje raz, a szczegółowe kafle 400 m (kafel.py) równolegle, każdy do osobnego pliku data/c/i_j.bin."""
import time, sys, json, gzip, math, collections, random, struct, os, re, io, unicodedata, heapq, pickle
import numpy as np, pyarrow.parquet as pq, mapbox_earcut as earcut, shapely
from shapely import wkb, STRtree, make_valid, prepare, transform
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box, MultiPoint
from shapely.ops import unary_union, substring, polygonize, linemerge
from shapely.affinity import rotate, translate
from PIL import Image
SRC = sys.argv[1]; OUT = os.environ.get('WYNIK') or __file__.rsplit('/', 2)[0] + '/data/'; REGION = [int(v) for v in os.environ['REGION'].split(',')] if os.environ.get('REGION') else None; HERE = os.path.dirname(os.path.abspath(__file__)); T0 = time.time()
random.seed(7); np.random.seed(7)
LON0, LAT0 = 19.66259, 51.41733
KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
CS = 400; I0, I1, J0, J1 = REGION or (-7, 25, -10, 12) # zakres kafli (włącznie)
B0, Z0, B1, Z1 = I0 * CS, J0 * CS, (I1 + 1) * CS, (J1 + 1) * CS; DOM = box(B0, Z0, B1, Z1)
MIASTO = Polygon(json.load(open(os.path.join(HERE, 'granice.json')))) # granice administracyjne miasta
JEST = lambda i, j: REGION or i <= 16 and j >= -6 or MIASTO.intersects(box(i * CS - 90, j * CS - 90, (i + 1) * CS + 90, (j + 1) * CS + 90)) # kafle, które powstają
proj = lambda g: transform(g, lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY]))
nm = lambda r: (r.get('names') or {}).get('primary')
tag = lambda r: dict(r.get('source_tags') or [])
def load(t):
    out = []; w = B0 / KX + LON0 - .002; e = B1 / KX + LON0 + .002; n = LAT0 - Z0 / KY + .002; s = LAT0 - Z1 / KY - .002
    for r in pq.read_table(f'{SRC}/{t}.parquet').to_pylist():
        b = r['bbox']
        if b['xmin'] < e and b['xmax'] > w and b['ymin'] < n and b['ymax'] > s:
            r['g'] = proj(wkb.loads(r['geometry'])); r.pop('geometry'); r.pop('sources', None); out.append(r)
            if t == 'building': c = r['g'].centroid; r['num_floors'] = obok(PIETRA, c) or r['num_floors']
    if t == 'building': # budynki z ewidencji, których nie ma w danych mapy
        for q in json.load(open(os.path.join(HERE, 'dodane.json'))):
            g = Polygon(q); b = g.bounds
            if b[0] < B1 and b[2] > B0 and b[1] < Z1 and b[3] > Z0: r = collections.defaultdict(lambda: None); r.update(g=g, num_floors=obok(PIETRA, g.centroid)); out.append(r)
    return out
def spis(f): # plik „x z wartość” -> słownik po zaokrąglonym środku budynku
    d = {}
    for q in open(os.path.join(HERE, f), encoding='utf8'):
        if q[0] != '#': q = q.split(); d.setdefault((round(float(q[0])), round(float(q[1]))), []).append((float(q[0]), float(q[1]), int(q[2]) if q[2].isdigit() else q[2]))
    return d
def obok(d, c):
    for i in (0, -1, 1):
        for j in (0, -1, 1):
            for x, z, k in d.get((round(c.x) + i, round(c.y) + j), ()):
                if abs(x - c.x) < .25 and abs(z - c.y) < .25: return k
PIETRA = spis('pietra.txt') # kondygnacje nadziemne z EGiB i BDOT10k (GUGiK)
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def lines(g):
    if g is None or g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [LineString(g.coords)]
    return [p for q in getattr(g, 'geoms', []) for p in lines(q)]
R2 = lambda v: round(float(v), 2)
# ręczny przegląd centrum: typ budynku, liczba pięter, kolor i kształt dachu (opis kodów w pierwszej linii pliku)
CENTRUM = spis('centrum.txt'); CENTRUM.update({k: v + CENTRUM.get(k, []) for k, v in spis('miasto.txt').items()} if os.path.exists(os.path.join(HERE, 'miasto.txt')) else {})
code = lambda c: obok(CENTRUM, c) # kod budynku o danym środku albo None
KD = 'rgboswnuya' # kolejność barw dachów jak uRf w world.js
SRODEK = lambda c: True # reguły z przeglądu obowiązują w całym mieście
def dachy(c, seed): return (1, 2, 1, 0, 1, 2, 3, 1, 4, 0, 1, 2, 6)[seed % 13] # domy bez opisu: rozkład barw jak na zdjęciu
import miejsca as MJ
seg = load('segment'); infra = load('infrastructure'); land = load('land'); use = load('land_use'); water = load('water'); bld = [r for r in load('building') if r['g'].area > 8 and code(r['g'].centroid) != 'x']
# stacje paliw, pylony i maszty; budynek z danych leżący pod wiatą stacji to właśnie ta wiata, więc znika i rysuje ją src/firmy.js
FIRMY = [l.split() for l in open(os.path.join(HERE, 'firmy.txt'), encoding='utf8') if l[0] in 'WCTM']; WIATY = []
if REGION: import lokale_regionu as LR; R_SZY, R_LOK, FIRMY, R_SLU = LR.zbierz(load('place'), bld); print('szyldy', len(R_SZY), 'lokale', len(R_LOK), 'stacje', len(FIRMY))
for q in FIRMY:
    if q[0] == 'W': x_, z_, a_, b_ = map(float, q[2:6]); WIATY.append(rotate(box(x_ - a_ / 2, z_ - b_ / 2, x_ + a_ / 2, z_ + b_ / 2), float(q[6])))
LOKALE = [(float(q[0]), float(q[1]), q[2], q[3].strip()) for q in (l.split(' ', 3) for l in open(os.path.join(HERE, 'lokale.txt'), encoding='utf8') if l[0] != '#')]
if REGION: LOKALE = R_LOK
wiaty_ = unary_union(WIATY).buffer(1.2); n_b = len(bld); bld = [r for r in bld if not (r['g'].centroid.within(wiaty_) and r['g'].intersection(wiaty_).area > .6 * r['g'].area)]; print('wiaty stacji zastąpiły budynki:', n_b - len(bld))
seg = [r for r in seg if not MJ.bez(r['g']) or r['class'] not in ('service', 'footway', 'path', 'pedestrian', 'steps', 'cycleway')]; land, water = [[r for r in l if not MJ.bez(r['g'])] for l in (land, water)]; use, infra = [[r for r in l if not MJ.bez(r['g'], 1)] for l in (use, infra)] # miejsca, których już nie ma
print('wczytano', len(bld), 'budynków', round(time.time() - T0))

# ---------------------------------------------------------------- drogi
FOOT = {'footway', 'path', 'pedestrian', 'steps', 'cycleway'}
MAIN = {'motorway', 'trunk', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'primary', 'unknown'}
def width(r, oneway):
    c, s = r['class'], r['subclass']
    if r['width_rules'] and c not in FOOT: return max(4.5, r['width_rules'][0]['value'])
    if s == 'link': return 5 if c in ('motorway', 'trunk') else 4.6
    if c in ('motorway', 'trunk'): return 11
    if c in ('primary', 'secondary'): return 7.2 if oneway else 8.4
    if c == 'tertiary': return 5.6 if oneway else 7
    if c in ('residential', 'unclassified', 'unknown'): return 4 if oneway else 5.6
    if c == 'living_street': return 5
    if c == 'service': return {'parking_aisle': 5.4, 'driveway': 3.2, 'alley': 3}.get(s, 4)
    return 3
# szerokości jezdni odczytane z porównania ze zdjęciem lotniczym (nazwa, jednokierunkowa): metry
SZER = {(n, o): w for o, l in ((True, {'Miast Partnerskich': 8.6, 'Rakowska': 8.2, 'Łódzka': 10.4, 'Aleje Generała Władysława Sikorskiego': 8, 'Aleje Armii Krajowej': 8.4, 'Żelazna': 7.2, 'Sulejowska': 9, 'Aleje Mikołaja Kopernika': 8.8, 'Aleje Marszałka Józefa Piłsudskiego': 10.2, 'Aleja Concordii': 8, 'Wojska Polskiego': 9, 'Aleje 800-lecia Miasta Piotrkowa Trybunalskiego': 7.4, 'Śląska': 8, 'Kostromska': 6, 'Polskiej Organizacji Wojskowej': 5, 'Henryka Sienkiewicza': 6, 'Ludwika Zamenhofa': 6, 'Hugona Kołłątaja': 5, 'Leona Pereca': 5, 'Jarosława Dąbrowskiego': 5, 'Mikołaja Reja': 6.4, 'Mieczysława Kobyłeckiego': 6, 'Plac Stefana Czarnieckiego': 5, 'Plac Tadeusza Kościuszki': 8}),
    (False, {'Rakowska': 7.6, 'Wolborska': 7.6, 'Krakowskie Przedmieście': 7.4, 'Łódzka': 9.4, 'Życzliwa': 6.4, 'Gliniana': 7, 'Wronia': 10, 'Podole': 7, 'Morsów': 7, '18 Stycznia': 6.4, 'Skrajna': 3.4, 'Szkolna': 7, 'Twardosławicka': 7, 'Stodolniana': 7, 'Świerczów': 5.2, 'Logistyczna': 6, 'Juliusza Słowackiego': 9.4, 'Michałowska': 6, 'Sulejowska': 9.4, 'Aleja 3 Maja': 10.5, 'Śląska': 10.4, 'Wyzwolenia': 8.6, 'Generała Stefana Grota-Roweckiego': 8, 'Polskiej Organizacji Wojskowej': 8.6, 'Wojska Polskiego': 9, 'Gabriela Narutowicza': 8, 'Adama Mickiewicza': 7.4, 'Partyzantów': 6, 'Budki': 3.8, 'Sadowa': 6.6, 'Joachima Lelewela': 6, 'Cmentarna': 7.4, 'Jerozolimska': 6.4, 'Jarosława Daniłowskiego': 6, 'Stanisława Wyspiańskiego': 8, 'Wysoka': 6.4, 'Biała': 7, 'Garncarska': 8.4, 'Zamkowa': 7.2, 'Starowarszawska': 7, 'Czysta': 7, 'Jana Matejki': 6.4, 'Marii Konopnickiej': 6.4, 'Jaworowa': 7.6})) for n, w in l.items()}
SZEROK = {}
for l in open(os.path.join(HERE, 'szerokosci.txt'), encoding='utf8'):
    if l[0] != '#': q = l.split(';'); SZEROK.setdefault(q[0], []).append(tuple(map(float, q[1:])))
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
        e = dict(a=node(ca, Point(s.coords[0])), b=node(cb, Point(s.coords[-1])), cl=cl, sub=r['subclass'], w=width(r, ow), ow=ow, n=n, g=s, rb=bool(n and n.startswith('Rondo')), deny=deny, sid=r['id'], lim=next((int(q['max_speed']['value']) for q in r['speed_limits'] or [] if q['max_speed'] and not q['when'] and (q['between'] or [0, 1])[0] <= m <= (q['between'] or [0, 1])[1]), 0), surf=surf, tun=any(t[0] <= m <= t[1] for t in tun))
        (foots if cl in FOOT else edges).append(e)
# węzły autostrad: wszystko, co leży między łącznicami, jest czyste i koszone; znikają resztki dawnej wsi, płoty, pola i stare drogi przecinające jezdnie
WEZ_ = [(-1400, -2010, 560), (-1930, 830, 520), (4170, -2900, 430)]; WEZLY = []
for wx, wz, wr in WEZ_:
    K_ = Point(wx, wz).buffer(wr); m_ = unary_union([e['g'].intersection(K_).buffer(e['w'] / 2 + 10, cap_style='flat') for e in edges if e['g'].intersects(K_) and (e['cl'] in ('motorway', 'trunk') or e['n'] in ('Aleje Generała Władysława Sikorskiego', 'Rakowska'))]).buffer(12).buffer(-12)
    WEZLY += [Polygon(q.exterior) for q in polys(m_) if q.area > 3000]
WEZLY = unary_union(WEZLY); wez_t = unary_union([e['g'].buffer(e['w'] / 2) for e in edges if e['cl'] == 'motorway' and e['g'].intersects(WEZLY)]); n_e, n_f, n_d = len(edges), len(foots), len(bld)
wez_z = lambda e: not e['tun'] and e['g'].intersects(WEZLY) and (e['g'].intersection(WEZLY).length > .5 * e['g'].length or e['g'].intersects(wez_t))
edges = [e for e in edges if not (e['cl'] in ('service', 'track') and wez_z(e) or not e['n'] and not e['tun'] and e['cl'] in ('residential', 'unclassified', 'living_street', 'unknown') and e['g'].intersects(WEZLY) and (e['g'].intersects(wez_t) or e['g'].intersection(WEZLY).length > .8 * e['g'].length))]; foots = [e for e in foots if not wez_z(e)]; bld = [r for r in bld if not (r['g'].centroid.within(WEZLY))]
for l_ in (use, land):
    for r in l_:
        if r['g'].intersects(WEZLY): r['g'] = r['g'].buffer(0).difference(WEZLY)
for r in water: # rowy i strumyki idą pod węzłem przepustem
    if r['g'].geom_type.endswith('LineString') and r['g'].intersects(WEZLY): r['g'] = r['g'].difference(WEZLY.buffer(12))
water = [r for r in water if not r['g'].is_empty]
use = [r for r in use if not r['g'].is_empty]; land = [r for r in land if not r['g'].is_empty]; MJ.PUSTE.append(WEZLY.buffer(-1)) if isinstance(MJ.PUSTE, list) else setattr(MJ, 'PUSTE', list(MJ.PUSTE) + [WEZLY.buffer(-1)])
# place magazynów: przejazdy szerokie na ciągnik z naczepą, bez domków z błędnych danych na placach
MAGJ = json.load(open(os.path.join(HERE, '..', 'src', 'magazyny.json'))); MAGL = unary_union([LineString(t['p']) for t in MAGJ['tory'].values()]); MAGB = [(p[1], p[2]) for p in MAGJ['bramy']]
MAGP = unary_union([MAGL.buffer(6)] + [Polygon([d['a'], d['b'], (d['b'][0] + 24 * nx_, d['b'][1] + 24 * nz_), (d['a'][0] + 24 * nx_, d['a'][1] + 24 * nz_)]) for d in MAGJ['docki'] for L_ in [math.dist(d['a'], d['b'])] for nx_, nz_ in [(-(d['b'][1] - d['a'][1]) / L_, (d['b'][0] - d['a'][0]) / L_)]])
for e in edges:
    if e['cl'] == 'service' and e['g'].intersection(MAGL.buffer(3)).length > .6 * e['g'].length: e['w'] = 4.8 if min(math.hypot(e['g'].centroid.x - x_, e['g'].centroid.y - z_) for x_, z_ in MAGB) < 16 and e['g'].length < 60 else 7
n_m = len(bld); bld = [r for r in bld if not (r['g'].area < 400 and r['g'].centroid.within(MAGP))]; print('magazyny: usunięte domki z placów', n_m - len(bld))
print('węzły: usunięte drogi', n_e - len(edges), 'ścieżki', n_f - len(foots), 'budynki', n_d - len(bld), 'pow. ha', round(WEZLY.area / 1e4))
# drogi wewnętrzne wchodzące w budynki: wjazd do garażu kończy się na ścianie, przejazd między budynkami dostaje przerwę, a przebieg sprzed budowy znika
zb_bg = [r['g'] for r in bld]; zb_bt = STRtree(zb_bg); zb_ub = zb_pr = zb_zw = 0
for e in list(edges):
    if e['tun'] and (e['cl'] != 'living_street' or e['n']) or e['cl'] != 'service' and not (e['cl'] in ('residential', 'living_street', 'unclassified', 'unknown') and not e['n']): continue
    J = [int(j) for j in zb_bt.query(e['g'], 'intersects') if e['g'].intersection(zb_bg[j]).length > 1.2]
    if not J: # wzdłuż ściany: tyle szerokości, ile jest miejsca
        if e['cl'] != 'service':
            q = min((e['g'].distance(zb_bg[int(j)]) for j in zb_bt.query(e['g'], 'dwithin', e['w'] / 2 + .3)), default=99)
            if q < e['w'] / 2 + .3: e['w'] = max(2.8, round(2 * q - .6, 1)); zb_zw += 1
        continue
    zb_U = unary_union([zb_bg[j] for j in J]); wew = e['g'].intersection(zb_U).length; k0, k1 = (zb_U.contains(Point(e['g'].coords[q])) for q in (0, -1))
    if not k0 and not k1 and wew < 18: # przejazd na wylot
        for j in J:
            zb_c = zb_bg[j].difference(e['g'].buffer(e['w'] / 2 + .25, cap_style='flat')); zb_cz = [q for q in polys(zb_c) if q.area > 25]
            if zb_cz: zb_bg[j] = bld[j]['g'] = zb_cz[0] if len(zb_cz) == 1 else __import__('shapely').MultiPolygon(zb_cz); zb_pr += 1
        continue
    zew = [q for q in getattr(e['g'].difference(zb_U.buffer(.6)), 'geoms', [e['g'].difference(zb_U.buffer(.6))]) if q.length > 6]
    edges.remove(e); zb_ub += 1
    for q, od in ([(zew[0], 1)] if zew and not k0 else []) + ([(zew[-1], 0)] if zew and not k1 and (k0 or len(zew) > 1) else []): # zostają dojazdy z obu stron
        if e['cl'] != 'service' and q.length < 10: continue
        zb_n = dict(e); zb_n['g'] = q; zb_n['sid'] = e['sid'] + ('x' if od else 'y'); k = q.coords[-1 if od else 0]; zb_m = node(zb_n['sid'] + '%.2f' % k[0], Point(k)); zb_n['b' if od else 'a'] = zb_m; edges.append(zb_n)
print('drogi w budynkach: skrócone lub usunięte', zb_ub, 'przejazdy', zb_pr, 'zwężone', zb_zw)
# łącznice do prawoskrętu bez oznaczonego kierunku: jednokierunkowe tam, gdzie oba końce leżą na jezdniach jednokierunkowych; kierunek zgodny z ruchem na nich
for sid in {e['sid'] for e in edges if e['sub'] == 'link' and not e['ow']}:
    C_ = [e for e in edges if e['sid'] == sid]; g_ = next(r['g'] for r in seg if r['id'] == sid); K_ = g_.coords
    def kat(n_, d_, wjazd): # najlepsza zgodność kierunku z jezdnią, z której (na którą) się zjeżdża
        w_ = [-2]
        for e in edges:
            if not e['ow'] or e['sid'] == sid or (e['b'] if wjazd else e['a']) != n_: continue
            q_ = e['g'].coords; u_ = np.subtract(q_[-1], q_[-2]) if wjazd else np.subtract(q_[1], q_[0]); w_.append(float(u_ @ d_ / np.linalg.norm(u_) / np.linalg.norm(d_)))
        return max(w_)
    na, nb_ = min(((e[k], math.dist(nodes[e[k]], K_[0])) for e in C_ for k in 'ab'), key=lambda q: q[1])[0], min(((e[k], math.dist(nodes[e[k]], K_[-1])) for e in C_ for k in 'ab'), key=lambda q: q[1])[0]
    d0, d1 = np.subtract(K_[1], K_[0]), np.subtract(K_[-1], K_[-2]); wp, ws = kat(na, d0, True) + kat(nb_, d1, False), kat(nb_, -d1, True) + kat(na, -d0, False)
    print('łącznica', C_[0]['cl'], [round(v) for v in K_[0]], 'zgodnie %.2f wstecz %.2f' % (wp, ws))
    if max(wp, ws) < .8 or abs(wp - ws) < .3: continue
    for e in C_:
        e['ow'] = True; e['w'] = min(e['w'], 5)
        if ws > wp: e['a'], e['b'], e['g'] = e['b'], e['a'], LineString(list(e['g'].coords)[::-1])
drive = [e for e in edges if e['cl'] in MAIN]; serv = [e for e in edges if e['cl'] == 'service']; track = [e for e in edges if e['cl'] == 'track']
# ronda, których mapa nie oznacza jako ronda: zamknięty, okrągły pierścień dwukierunkowych odcinków staje się jednokierunkowy, przeciwnie do ruchu wskazówek zegara
_ln = [e['g'] for e in edges]; _pt = STRtree(_ln)
for p in polygonize(_ln):
    if not (150 < p.area < 3000 and 4 * math.pi * p.area / p.length ** 2 > .93): continue
    on = [edges[int(i)] for i in _pt.query(p.exterior.buffer(.3), 'contains') if edges[int(i)]['cl'] != 'service']
    if len(on) < 3 or any(e['rb'] for e in on) or sum(e['g'].length for e in on) < p.length * .97: continue
    c = p.centroid; print('rondo z kształtu', round(c.x), round(c.y), len(on))
    for e in on:
        q = list(e['g'].coords); s = sum((a[0] - c.x) * (b[1] - c.y) - (b[0] - c.x) * (a[1] - c.y) for a, b in zip(q, q[1:]))
        if s > 0: e['g'] = LineString(q[::-1]); e['a'], e['b'] = e['b'], e['a']
        e['ow'], e['rb'] = True, True
# małe zamknięte pętle jednokierunkowe bez nazwy też są rondami
for p in polygonize([e['g'] for e in drive if e['ow']]):
    if p.area < 2500 and 4 * math.pi * p.area / p.length ** 2 > .8:
        for e in drive:
            if e['ow'] and e['g'].distance(p.exterior) < .01 and e['g'].hausdorff_distance(p.exterior) < 60 and p.exterior.buffer(.2).contains(e['g']): e['rb'] = True
for e in drive:
    if e['rb']: e['w'] = 6.4
    elif (e['n'], e['ow']) in SZER and e['sub'] != 'link': e['w'] = SZER[e['n'], e['ow']]
    if e['n'] == 'Juliusza Słowackiego' and not e['ow'] and e['g'].centroid.x < -304 and not -470 < e['g'].centroid.x < -372: e['w'] = 7 # za pętlą autobusową zwykła jezdnia, dwa pasy
    if e['n'] == 'Sulejowska' and e['ow'] and e['g'].centroid.x > 4600: e['w'] = 7.6 # przy wylocie szerszy pas dzielący, z barierą
    if e['n'] in SZEROK and not e['ow'] and e['cl'] in ('tertiary', 'residential', 'unclassified', 'unknown'):
        c_ = e['g'].centroid; d_, w_ = min((math.dist((c_.x, c_.y), q[:2]), q[2]) for q in SZEROK[e['n']]); e['w'] = min(e['w'], w_) if d_ < 420 else e['w']
    if e['n'] == 'Juliusza Słowackiego' and not e['ow'] and 1545 < e['g'].centroid.x < 1597: e['w'] = 11.6; e['lewo'] = 1565 < e['g'].centroid.x < 1592 # przy dworcu trzy pasy: środkowy do skrętu w lewo w POW
deg = {}
for e in drive: deg.setdefault(e['a'], []).append(e); deg.setdefault(e['b'], []).append(e)
print('krawędzie', len(drive), len(serv), len(foots), 'węzły', len(nodes), 'ronda', len({e['n'] for e in drive if e['rb']}))
# chodnik dorysowywany przy ulicy tylko po tej stronie, po której dane nie mają osobnego chodnika; dwie jezdnie jednej ulicy bez chodnika od środka
_ft = STRtree([e['g'] for e in foots]); _dt = STRtree([e['g'] for e in drive])
def sides(e):
    o = []; L = e['g'].length
    for sd in (1, -1): # 1: na prawo od kierunku krawędzi
        hit = n = 0
        for s in np.arange(min(4, L / 2), L, 6):
            p, q = e['g'].interpolate(s), e['g'].interpolate(min(L, s + .3)); q = q if s + .3 < L else e['g'].interpolate(L); l = math.hypot(q.x - p.x, q.y - p.y)
            if l < 1e-6: continue
            nx, nz = -(q.y - p.y) / l * sd, (q.x - p.x) / l * sd; h = e['w'] / 2; ray = LineString([(p.x + nx * (h - .3), p.y + nz * (h - .3)), (p.x + nx * (h + 8), p.y + nz * (h + 8))]); n += 1
            hit += any(True for _ in _ft.query(ray, 'intersects')) or (e['ow'] and any(drive[j] is not e and drive[j]['ow'] and drive[j]['n'] == e['n'] for j in _dt.query(ray, 'intersects')))
        o.append(not n or hit / n < .5)
    return o
for e in drive: e['sd'] = sides(e) if e['cl'] in ('residential', 'unclassified') else [False, False]
# odcinek próbny w stylu wiejskiej drogi: bez chodników, krawężników i latarni, z piaszczystym poboczem i pasem łąki
PRB = next((e['g'] for e in drive if e['cl'] == 'unclassified' and e['g'].length > 700 and e['g'].distance(Point(-2178, -1807.1)) < .5), LineString([(1e6, 1e6), (1e6, 1e6 + 1)]))
# drogi za miastem: mało domów tuż przy jezdni i brak prawdziwego chodnika; dostają piaszczyste pobocze zamiast krawężnika
_bt = STRtree([r['g'] for r in bld if r['g'].area > 40])
BAR = [r['g'].area for r in bld if r['g'].area > 40]
def wiejska(e):
    if e['g'] is PRB: return True
    if e['cl'] in ('motorway', 'trunk', 'living_street') or e['rb'] or e['sub'] == 'link' or e['ow'] or e['g'].length < 45: return False
    P_ = [e['g'].interpolate(s) for s in np.arange(5, e['g'].length, 15)]
    return sum(len(_bt.query(p.buffer(27), 'intersects')) > 0 for p in P_) < .34 * len(P_) and e['g'].buffer(e['w'] / 2 + 6).intersection(unary_union([foots[k]['g'] for k in _ft.query(e['g'].buffer(e['w'] / 2 + 6), 'intersects')])).length < .3 * e['g'].length
for e in drive:
    if wiejska(e): e['sd'] = [False, False]; e['prb'] = 1
RURE = [e for e in drive if e.get('prb')]; RURT = STRtree([e['g'] for e in RURE]); print('drogi wiejskie', len(RURE), 'km', round(sum(e['g'].length for e in RURE) / 1000, 1))
print('ulice z chodnikiem z danych', sum(e['cl'] == 'residential' and not any(e['sd']) for e in drive), 'dorysowane', sum(any(e['sd']) for e in drive))
btG = STRtree([r['g'] for r in bld]); mt = STRtree([e['g'] for e in drive]); st_all = STRtree([e['g'] for e in edges + foots])
def dirat(g, s):
    a, b = g.interpolate(max(0, s - .5)), g.interpolate(min(g.length, s + .5)); return math.atan2(b.y - a.y, b.x - a.x)
def flags(r, k, f): return [(q['between'] or [0, 1]) for q in r.get(k) or [] if f in q['values']]

# ---------------------------------------------------------------- tory
rails = []; wied = []
for r in seg:
    if r['subtype'] != 'rail' or not r['g'].intersects(DOM): continue
    ab = bool(flags(r, 'rail_flags', 'is_abandoned')); dis = bool(flags(r, 'rail_flags', 'is_disused'))
    if ab: continue
    for g in lines(r['g'].intersection(DOM.buffer(30))): rails.append((g, 0 if dis or r['class'] == 'unknown' else 1))
    if r['class'] == 'standard_gauge': wied.append(r)
RN, RE = {}, {}
for r in wied:
    g = r['g']; L = g.length; cs = sorted({(c['at'], c['connector_id']) for c in r['connectors']})
    for (a, ca), (b, cb) in zip(cs, cs[1:]):
        s = substring(g, a * L, b * L)
        if s.geom_type != 'LineString' or not s.intersects(DOM.buffer(400)): continue
        k = 1 if nm(r) == 'Wiedenka' else 3
        for u, v, q in ((ca, cb, list(s.coords)), (cb, ca, list(s.coords)[::-1])): RE.setdefault(u, []).append((v, s.length * k, q)); RN[u] = q[0]
def rpath(a, b, via=None, ban=()):
    H, D, P = [(0, a)], {a: 0}, {}
    while H:
        d, u = heapq.heappop(H)
        if u == b: break
        if d > D[u]: continue
        for v, w, q in RE.get(u, []):
            if u in P and len(q) > 1: # bez zawracania na rozjazdach
                p = P[u][1]; ax, ay = p[-1][0] - p[-2][0], p[-1][1] - p[-2][1]; bx, by = q[1][0] - q[0][0], q[1][1] - q[0][1]
                if ax * bx + ay * by < 0: continue
            n = d + w * (6 if (u, v) in ban or (v, u) in ban else 1)
            if n < D.get(v, 1e18): D[v] = n; P[v] = (u, q); heapq.heappush(H, (n, v))
    if b not in P: return None, set()
    o, us, c = [], set(), b
    while c != a: u, q = P[c]; us.add((u, c)); o = list(q) + o[1:] if o else list(q); c = u
    return o, us
ends = [u for u, l in RE.items() if len(l) == 1 or not DOM.contains(Point(RN[u]))]
mainr = [r for r in wied if nm(r) == 'Wiedenka']; NP = sorted({u for r in mainr for c in r['connectors'] for u in [c['connector_id']] if u in RN}, key=lambda u: RN[u][1])
trk = []; ban = set()
def far_ends(top): # skrajne węzły linii głównej po obu stronach miasta
    c = NP[:12] if top else NP[-12:]; return c
for A in far_ends(True)[:6]:
    for Bq in far_ends(False)[::-1][:6]:
        o, us = rpath(A, Bq, ban=ban)
        if o and len(trk) < 2 and not any(len(us & u2) > .5 * len(us) for _, u2 in trk) and LineString(o).length > 6000: trk.append((o, us)); ban |= us
trk = [LineString(o).simplify(.05) for o, _ in trk]; print('tory główne', [(round(t.length), [round(v) for v in t.coords[0]], [round(v) for v in t.coords[-1]]) for t in trk], 'torów', len(rails))

# ---------------------------------------------------------------- wiadukty i tunele: korytarze o innym poziomie
cor = []; rmain = [g for g, a in rails if a]; rtree = STRtree(rmain)
def chain(k, s, R): # linia ulicy po R metrów w obie strony od punktu na krawędzi, po najprostszych przedłużeniach
    e = drive[k]; g = e['g']; pts = list(g.coords); out_ = []
    def go(k, end, need):
        res = []; cur = k; n = drive[k]['b'] if end else drive[k]['a']; d = None; used = {k}; q = list(drive[k]['g'].coords); q = q if end else q[::-1]; d = np.subtract(q[-1], q[-2]) / math.dist(q[-1], q[-2]); have = 0
        while have < need:
            best = None
            for f in deg[n]:
                i = f['i']
                if i in used: continue
                c = list(f['g'].coords); c = c if f['a'] == n else c[::-1]; u = np.subtract(c[1], c[0]) / (math.dist(c[1], c[0]) or 1); v = float(u @ d) + (.3 if f['n'] == drive[k]['n'] and f['n'] else 0) - abs(f['w'] - drive[k]['w']) * .05
                if v > .6 and (best is None or v > best[0]): best = (v, f, c)
            if not best: break
            _, f, c = best; used.add(f['i']); res += c[1:]; have += f['g'].length; n = f['b'] if f['a'] == n else f['a']; d = np.subtract(c[-1], c[-2]) / (math.dist(c[-1], c[-2]) or 1)
        return res
    a = go(k, False, max(0, R - s)); b = go(k, True, max(0, R - (g.length - s))); line = LineString(a[::-1] + pts + b); return line
for i, e in enumerate(drive): e['i'] = i
wzdl = lambda g, ln, p: max(ln.distance(g.interpolate(max(0, g.project(Point(p)) + o))) for o in (-12, 12)) < 2 # ta sama ulica, a nie poprzeczna
def corridor(k, p, up, flat, why):
    e = drive[k]
    for c in cor:
        if c['up'] == up and c['ln'].distance(Point(p)) < 1.5 and c['e'] != k and wzdl(e['g'], c['ln'], p) or c['e'] == k and math.dist(c['p'], p) < 90:
            s = c['ln'].project(Point(p)); c['s0'] = min(c['s0'], s - flat); c['s1'] = max(c['s1'], s + flat); return
    ln = chain(k, e['g'].project(Point(p)), 170); s = ln.project(Point(p)); cor.append(dict(e=k, p=p, up=up, ln=ln, s0=s - flat, s1=s + flat, w=e['w'], why=why, mw=e['cl'] in ('motorway', 'trunk')))
for i, e in enumerate(drive): # tory nad ulicami oznaczonymi jako tunel
    for j in rtree.query(e['g'], 'intersects'):
        x = e['g'].intersection(rmain[j])
        for p in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])):
            q = (p.x, p.y)
            if e['n'] in ('Wojska Polskiego', 'Graniczna'): corridor(i, q, False, 4, 'tor')
# nasyp kolejowy na południe od dworca: Narutowicza i Piłsudskiego idą pod nim w poziomie terenu (bryła w src/nasyp.js)
NASY = Polygon([(1495, 985), (1490, 1040), (1488, 1100), (1481, 1165), (1475, 1220), (1474, 1300), (1512, 1300), (1509, 1220), (1516, 1165), (1523, 1100), (1529, 1040), (1530, 985)])
# strzelnica na Wierzejach: teren ogrodzony siatką, brama od Wierzejskiej; osie i wały w src/wierzeje.js
STRZ = Polygon([(5160, -192), (5201, -296), (5262, -302), (5314, -380), (5364, -374), (5426, -463), (5492, -452), (5394, -300), (5354, -254), (5287, -138), (5232, -126), (5180, -138), (5172, -143)]); OSIE = unary_union([LineString([(5284, -262), (5326, -346)]).buffer(17, cap_style='flat'), LineString([(5376, -314), (5442, -446)]).buffer(15, cap_style='flat'), LineString([(5214, -196), (5236, -262)]).buffer(24, cap_style='flat')])
BR = [] # odcinki mostów z danych
for r in seg:
    if r['subtype'] == 'road' and r['class'] in MAIN:
        for a, b in flags(r, 'road_flags', 'is_bridge'): BR.append((substring(r['g'], a * r['g'].length, b * r['g'].length), r['class']))
bt = STRtree([b[0] for b in BR])
TU = [substring(r['g'], a * r['g'].length, b * r['g'].length) for r in seg if REGION and r['subtype'] == 'road' and r['class'] not in ('motorway', 'trunk') for a, b in flags(r, 'road_flags', 'is_tunnel')]; tut = STRtree(TU)
dolem = lambda d, p: any(TU[z].distance(p) < 3 and d['g'].distance(TU[z].interpolate(.5, normalized=True)) < 3 for z in tut.query(p.buffer(5))) # ulica idzie tu pod autostradą
for i, e in enumerate(drive):
    for j in mt.query(e['g'], 'intersects'):
        if j <= i or {e['a'], e['b']} & {drive[j]['a'], drive[j]['b']}: continue
        x = e['g'].intersection(drive[j]['g'])
        for p in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])):
            if p.geom_type != 'Point' or not DOM.contains(p): continue
            q = (p.x, p.y); fl = [any(b[0].distance(p) < 6 and b[1] == d['cl'] and d['g'].distance(b[0].interpolate(.5, normalized=True)) < 40 for b in (BR[z] for z in bt.query(p.buffer(6)))) for d in (e, drive[j])]
            mw = [d['cl'] in ('motorway', 'trunk') for d in (e, drive[j])]
            if mw[0] and mw[1]: # górą idzie łącznica, nie autostrada; przy dwóch łącznicach ta węższa, czyli pętla
                lk = [d['sub'] == 'link' or not d['n'] for d in (e, drive[j])]; k = (i if lk[0] else j) if lk[0] != lk[1] else (i if e['w'] < drive[j]['w'] else j) if abs(e['w'] - drive[j]['w']) > .5 else i if fl[0] and not fl[1] else j; corridor(k, q, True, 9, 'łącznica')
            elif mw[0] or mw[1]:
                lo = j if mw[0] else i # droga miejska nad autostradą albo pod nią
                if REGION and (dolem(drive[lo], p) or not (fl[1] if mw[0] else fl[0])): corridor(i if mw[0] else j, q, True, drive[lo]['w'] / 2 + 5, 'autostrada') # poza miastem autostrada idzie nad drogą na nasypie
                else: corridor(lo, q, fl[1] if mw[0] else fl[0], 9 if drive[lo]['cl'] != 'residential' or fl[1] else 9, 'autostrada')
            else: k = i if fl[0] and not fl[1] else j; corridor(k, q, True, 7, 'wiadukt')
gal = []
def wzdl2(f, n, ln): # krawędź wychodząca z węzła biegnie po osi korytarza
    g = f['g']; d = min(14, g.length * .8); return ln.distance(g.interpolate(d if f['a'] == n else g.length - d)) < 1.2
for c in cor:
    L = c['ln'].length; H = (5.4 if c['why'] == 'autostrada' else 6.2) if c['up'] else -4.9; c['s0'] = max(4, c['s0']); c['s1'] = min(L - 4, c['s1']); grade = .085 if not c['mw'] else .055; R = []
    for sgn, s in ((-1, c['s0']), (1, c['s1'])):
        mx = s if sgn < 0 else L - s; lim = min(mx - 1, abs(H) * 1.5 / grade); lo_ = 1e9
        for n, es in deg.items():
            if len(es) > 2:
                p = Point(nodes[n])
                if c['ln'].distance(p) < c['w'] / 2 + 2:
                    t = c['ln'].project(p); d = (s - t) if sgn < 0 else (t - s); od = [f for f in es if not wzdl2(f, n, c['ln'])]
                    if d > 0 and c['up'] and len(es) == 3 and len(od) == 1 and (od[0]['n'] and od[0]['n'] == drive[c['e']]['n'] or od[0]['cl'] in ('motorway', 'trunk')): # jezdnia się rozdziela na rampie: druga gałąź schodzi razem z nią
                        if d < mx - 1: gal.append((c, sgn, n, od[0], t))
                        continue
                    if d > 0: lo_ = min(lo_, d - 3)
        R.append(max(24, min(lim, lo_)))
    a, b = max(0, c['s0'] - R[0]), min(L, c['s1'] + R[1]); g = substring(c['ln'], a, b); c['g'] = g; c['f0'], c['f1'] = c['s0'] - a, c['s1'] - a; c['H'] = H; c['h'] = c['w'] / 2 + (1.2 if c['mw'] else 2.6)
    if not c['up']: # szerokość z chodnikami biegnącymi obok
        for j in st_all.query(g.buffer(9)):
            f = (edges + foots)[j]
            if f['cl'] in FOOT and f['g'].intersects(Point(c['p']).buffer(16)):
                d = max([f['g'].distance(Point(c['p']))]); 
                if d < 8: c['h'] = max(c['h'], d + 1.6)
    c['poly'] = g.buffer(c['h'], cap_style='flat', join_style='mitre')
for c, sgn, n, f, t in gal: # gałęzie: ten sam spadek co na głównej rampie, liczony od węzła
    lr = c['f0'] if sgn < 0 else c['g'].length - c['f1']; d = (c['s0'] - t) if sgn < 0 else (t - c['s1']); zost = lr - d
    if zost < 6: continue
    co = list(f['g'].coords); co = co if f['a'] == n else co[::-1]; ln = LineString(co); m = f; kon = f['b'] if f['a'] == n else f['a']
    while ln.length < zost: # dalszy ciąg po najprostszym przedłużeniu
        u = np.subtract(co[-1], co[-2]) / (math.dist(co[-1], co[-2]) or 1); best = None
        for q in deg[kon]:
            if q is m: continue
            k_ = list(q['g'].coords); k_ = k_ if q['a'] == kon else k_[::-1]; w_ = float((np.subtract(k_[1], k_[0]) / (math.dist(k_[1], k_[0]) or 1)) @ u)
            if w_ > .6 and (best is None or w_ > best[0]): best = (w_, q, k_)
        if not best: break
        m = best[1]; co += best[2][1:]; kon = m['b'] if m['a'] == kon else m['a']; ln = LineString(co)
    g = substring(ln, 0, min(zost, ln.length)); h = f['w'] / 2 + (1.2 if f['cl'] in ('motorway', 'trunk') else 2.6); cor.append(dict(e=f['i'], p=nodes[n], up=True, ln=ln, s0=0, s1=0, w=f['w'], why='gałąź', mw=f['cl'] in ('motorway', 'trunk'), g=g, f0=-d, f1=-d, H=c['H'], h=h, poly=g.buffer(h, cap_style='flat', join_style='mitre'), gal=1))
def lift(x, z, up=None):
    for c in cor:
        if up is not None and c['up'] != up: continue
        p = Point(x, z)
        if c['g'].distance(p) > c['h'] + .05: continue
        s = c['g'].project(p); t = min(1, max(0, s / max(1, c['f0']))) if s < c['f0'] else min(1, max(0, (c['g'].length - s) / max(1, c['g'].length - c['f1']))) if s > c['f1'] else 1
        return c['H'] * t * t * (3 - 2 * t)
    return 0
for c in cor: print('korytarz', 'góra' if c['up'] else 'dół', drive[c['e']]['n'] or drive[c['e']]['cl'], [round(v) for v in c['p']], 'dł', round(c['g'].length), 'rampy', round(c['f0']), round(c['g'].length - c['f1']), 'pół szer', round(c['h'], 1), c['why'])
if REGION: cor = [c for c in cor if c['up']]
if REGION: # wiadukty okolicy idą do osobnego spisu; gra dołącza je razem z siecią ulic (src/siec.js)
    json.dump([dict(p=[[R2(x), R2(z)] for x, z in c['g'].simplify(.05).coords], f0=R2(c['f0']), f1=R2(c['f1']), H=R2(c['H']), h=R2(c['h']), w=R2(c['w']), mw=int(c['mw']), **({'gal': 1} if c.get('gal') else {})) for c in cor], open(OUT + 'cor.json', 'w'))
    if os.environ.get('SAME_WIADUKTY'): sys.exit()
DOWN = unary_union([c['poly'] for c in cor if not c['up']]) if cor else Polygon(); UPC = unary_union([c['poly'] for c in cor if c['up']]) if cor else Polygon()

# przejazdy kolejowe w poziomie
cross = []
for i, e in enumerate(drive):
    if e['cl'] == 'unknown': continue
    for t in trk + [g for g, a in rails if a]:
        if not e['g'].intersects(t): continue
        x = e['g'].intersection(t)
        for p in ([x] if x.geom_type == 'Point' else getattr(x, 'geoms', [])):
            if p.geom_type != 'Point' or DOWN.buffer(3).contains(p) or UPC.contains(p) or NASY.buffer(3).contains(p): continue
            on = any(t is q for q in trk) or any(q.distance(p) < 12 for q in trk); s = e['g'].project(p)
            for c in cross:
                if c[0] == i and abs(c[1] - s) < 40: c[2] = min(c[2], s); c[3] = max(c[3], s); c[4] = max(c[4], int(on)); break
            else: cross.append([i, s, s, s, int(on)])
cross = [[c[0], R2(c[2]), R2(c[3]), c[4]] for c in cross]; print('przejazdy', [(drive[c[0]]['n'], c[1:]) for c in cross])

# ---------------------------------------------------------------- przejścia, znaki poziome
main = drive; marks = []; zebra = []
for r in infra:
    if r['class'] != 'crossing' or not DOM.contains(r['g']): continue
    k = int(mt.nearest(r['g'])); e = main[k]
    if e['g'].distance(r['g']) > 2 or e['cl'] in ('living_street', 'motorway'): continue
    s = e['g'].project(r['g'])
    if any(math.hypot(z[0] - r['g'].x, z[1] - r['g'].y) < 4 for z in zebra[-60:]) or any(c[0] == k and abs(s - c[1]) < 9 for c in cross): continue
    zebra.append([R2(r['g'].x), R2(r['g'].y), round(dirat(e['g'], s), 3), R2(e['w']), k, R2(s), int(tag(r).get('crossing') == 'traffic_signals' or tag(r).get('crossing:signals') == 'yes')])
zby = {}
for z in zebra: zby.setdefault(z[4], []).append(z)
for k, e in enumerate(main): # pas do lewoskrętu przy dworcu: znaki wpisane ręcznie z nagrania
    g = e['g']; L = g.length
    if e.get('lewo'): # znaki pasa do lewoskrętu: podwójna ciągła od północy, wyłączone z ruchu na początku, przerywana między pasami, strzałki
        k_ = 1 if g.coords[-1][0] > g.coords[0][0] else -1; xs = lambda x: (x - g.coords[0][0]) / (g.coords[-1][0] - g.coords[0][0]) * L; kr = lambda x, o, l, w, da=0: (lambda p, a: marks.append([R2(p.x - math.sin(a) * o), R2(p.y + math.cos(a) * o), round(a + da, 3), l, w]))(g.interpolate(xs(x)), dirat(g, xs(x)) + (0 if k_ > 0 else math.pi))
        for x in np.arange(1562, 1587, 3): kr(x, -1.85, 3.05, .12); kr(x, -1.6, 3.05, .12)
        for i, x in enumerate((1561.4, 1563.2, 1565, 1566.8)): kr(x, -.1, 2.9 - i * .15, .32, 1.15) # skośne pasy
        kr(1564.4, 1.4, 7, .14)
        for x in (1570.5, 1575, 1579.5, 1584): kr(x, 1.4, 2.2, .14)
        for x in (1572.5, 1582):
            kr(x, -.2, 2.2, .16); kr(x + 1.1, -.65, 1, .16, math.pi / 2); kr(x + .85, -1.15, .75, .14, .8); kr(x + 1.35, -1.15, .75, .14, -.8)
            kr(x, 3.6, 3, .16); kr(x + 1.3, 3.4, .8, .15, .5); kr(x + 1.3, 3.8, .8, .15, -.5)
# linie rysuje się na całych ciągach ulic, a nie na odcinkach danych: bez przerw w przypadkowych miejscach i bez wchodzenia w skrzyżowania.
# dwukierunkowe: oś przerywana, przed skrzyżowaniem i przejściem podwójna ciągła; jednokierunkowe o dwóch pasach: linia między pasami, przed skrzyżowaniem ciągła.
# linie krawędziowe tylko poza zabudową i na drogach szybkich, bo w mieście jezdnię kończy krawężnik
RANGA = {'motorway': 6, 'trunk': 5, 'primary': 4, 'secondary': 3, 'tertiary': 2}; mtree = STRtree([e['g'] for e in main]); ztree = STRtree([Point(z[0], z[1]) for z in zebra] or [Point(1e9, 1e9)]); btr = STRtree([r['g'] for r in bld]); swiatla = STRtree([r['g'] for r in infra if r['class'] == 'traffic_signals'] or [Point(1e9, 1e9)])
grupy = {}
for k, e in enumerate(main):
    if e['cl'] in RANGA and not e['rb'] and not e.get('lewo') and not (e['sub'] == 'link' and e['cl'] != 'motorway'): grupy.setdefault((e['n'], e['cl'], round(e['w'], 1), bool(e['ow']), e['sub'] == 'link'), []).append(k)
def linia(g, s0, s1, o, w=.12, krok=4): # ciągła wzdłuż osi, podzielona tak, by trzymała się łuku
    n = max(1, int(math.ceil((s1 - s0) / krok))); d = (s1 - s0) / n
    for i in range(n): m = s0 + (i + .5) * d; p, a = g.interpolate(m), dirat(g, min(m, g.length - .3)); marks.append([R2(p.x - math.sin(a) * o), R2(p.y + math.cos(a) * o), round(a, 3), R2(d + .05), w])
for (n_, cl, w, ow, lk), ks in grupy.items():
    zb = set(ks); gg = [main[k]['g'] for k in ks]; mw = cl == 'motorway'; srodek = [-1.85, 1.85] if mw and not lk and w > 9 else [0] if (ow and w > 6.5 or not ow and w > 5.8) and not lk else []
    for g in lines(linemerge(gg) if len(gg) > 1 else gg[0]):
        L = g.length
        if L < 8: continue
        ciecia = []; boczne = []
        for q in mtree.query(g.buffer(.5), 'intersects'):
            o = main[int(q)]
            if int(q) in zb: continue
            if o['rb']: ciecia.append(o['g'].buffer(o['w'] / 2 + 1)); continue
            if o['sub'] == 'link' or mw: continue
            # przedłużenie tej samej drogi pod inną nazwą albo o innej szerokości nie jest skrzyżowaniem
            kon = [Point(c) for c in (g.coords[0], g.coords[-1])]; ok_ = False
            for c, s_ in ((kon[0], 0), (kon[1], L)):
                for c2, t_ in ((Point(o['g'].coords[0]), 0), (Point(o['g'].coords[-1]), o['g'].length)):
                    if c.distance(c2) < .1:
                        a1 = dirat(g, .5) + math.pi if s_ == 0 else dirat(g, L - .5); a2 = dirat(o['g'], .3) if t_ == 0 else dirat(o['g'], max(0, o['g'].length - .5)) + math.pi
                        if math.cos(a1 - a2) > .8: ok_ = True
            if ok_: continue
            x = o['g'].intersection(g.buffer(.5)); rowne = RANGA.get(o['cl'], 1) >= RANGA[cl] or len(swiatla.query(x.buffer(28), 'intersects')); bf = o['g'].buffer(o['w'] / 2 + (2.2 if rowne else .5), cap_style='flat')
            (ciecia if rowne else boczne).append(bf)
        wol = g.difference(unary_union(ciecia)) if ciecia else g; bz = unary_union(boczne) if boczne else None
        kier = None
        if ow: e0 = main[ks[0]]; mid = e0['g'].interpolate(.5, normalized=True); kier = 1 if g.distance(mid) > 1 or math.cos(dirat(g, g.project(mid)) - dirat(e0['g'], e0['g'].length / 2)) > 0 else -1
        zs = sorted(g.project(ztree.geometries[int(q)]) for q in ztree.query(g.buffer(1.5), 'intersects')); poza = mw or cl == 'trunk' or max(main[k]['lim'] for k in ks) >= 80
        for f in lines(wol):
            if f.length < 7: continue
            s0, s1 = sorted((g.project(Point(f.coords[0])), g.project(Point(f.coords[-1])))); c0, c1 = s0 > .5, s1 < L - .5 # czy koniec kawałka to skrzyżowanie
            z0 = not mw and c0 and (not ow or kier < 0); z1 = not mw and c1 and (not ow or kier > 0); D = 26 if ow else 30; bs = []
            if bz is not None:
                for h in lines(substring(g, s0, s1).intersection(bz)): u = sorted((g.project(Point(h.coords[0])), g.project(Point(h.coords[-1])))); bs.append((u[0] - 1, u[1] + 1))
            def stan(m): # 0 nic, 1 ciągła, 2 przerywana
                if any(abs(m - q) < 3.4 for q in zs): return 0
                if any(a_ < m < b_ for a_, b_ in bs): return 2
                if z0 and m < s0 + D or z1 and m > s1 - D or not mw and any(abs(m - q) < 14 for q in zs): return 1
                return 1 if n_ == 'Juliusza Słowackiego' and 1395 < g.interpolate(m).x < 1930 else 2
            m, st0, p0 = s0 + .5, None, s0; odc = []
            while m <= s1:
                t = stan(m)
                if t != st0:
                    if st0 is not None: odc.append((st0, p0, m - .5))
                    st0, p0 = t, m - .5
                m += 1
            odc.append((st0, p0, s1)); on, off = (4, 8) if poza else (2, 4)
            for t, a_, b_ in odc:
                if t == 1 and b_ - a_ > 1.5:
                    for o in srodek:
                        if ow: linia(g, a_, b_, o)
                        else: linia(g, a_, b_, o - .13); linia(g, a_, b_, o + .13)
                elif t == 2:
                    m = a_ + (off / 2 if b_ - a_ > on + off else .3)
                    while m + on <= b_:
                        for o in srodek: linia(g, m, m + on, o, .13)
                        m += on + off
            if poza or not len(btr.query(f.buffer(55), 'intersects')):
                for o in (-w / 2 + .25, w / 2 - .25):
                    for t, a_, b_ in odc:
                        if t: linia(g, a_, b_, o, .12, 4 if mw or lk else 9)
            if n_ == 'Juliusza Słowackiego' and not ow: # przerywana linia oddzielająca zatokę postojową po południowej stronie
                m = s0
                while m < s1 - 1:
                    q = g.interpolate(m); a = dirat(g, m); sg = 1 if math.cos(a) > 0 else -1
                    if 1606 < q.x < 1785 and stan(m): linia(g, m, m + 1, sg * (w / 2 - .15))
                    m += 2
# w miejscu włączenia i zjazdu linie jednej jezdni nie wchodzą na drugą
SZER = [(e, e['g'].buffer(e['w'] / 2 - .55, cap_style='flat')) for e in main if e['cl'] in ('motorway', 'trunk') or e['sub'] == 'link']; sztr = STRtree([q[1] for q in SZER]); przed = len(marks); zost = []
for m_ in marks:
    q_ = Point(m_[0], m_[1]); obce = 0
    for k_ in sztr.query(q_, 'intersects'):
        e_ = SZER[int(k_)][0]; d_ = e_['g'].distance(q_)
        if m_[3] > 5 or abs(d_ - e_['w'] / 2 + .25) > .12 and abs(d_ - 1.85) > .12 and d_ > .3: obce = 1; break
    if not obce or not any(abs(e2['g'].distance(q_) - e2['w'] / 2 + .25) < .15 for e2 in [main[int(i)] for i in mtree.query(q_.buffer(12), 'intersects')]): zost.append(m_)
marks[:] = zost; print('linie krzyżujące się przy łącznicach', przed - len(marks))
print('przejścia', len(zebra), 'linie', len(marks), round(time.time() - T0))

# ---------------------------------------------------------------- latarnie (kandydaci), sygnalizacja, przystanki
lampc = []
def place(g, w, step, h, off=1.1):
    L = g.length; n = int(L // step)
    for k in range(n):
        s = (k + .5) * L / max(n, 1); p, q = g.interpolate(s), g.interpolate(min(L, s + .5)); dx, dz = q.x - p.x, q.y - p.y; l = math.hypot(dx, dz) or 1; sd = 1 if (k % 2 == 0 or h < 8) else -1
        x, z = p.x - dz / l * sd * (w / 2 + off), p.y + dx / l * sd * (w / 2 + off); lampc.append((R2(x), R2(z), round(math.atan2(-(p.y - z), p.x - x), 2), h))
names = {}
for e in drive:
    if e['cl'] != 'motorway': names.setdefault((e['n'], e['cl'], e['w']), []).append(e['g'])
urban = STRtree([r['g'] for r in bld])
for (n, cl, w), gs in sorted(names.items(), key=lambda t: -t[0][2]):
    for g in lines(linemerge(gs) if len(gs) > 1 else gs[0]): place(g, w, 33 if w > 6 else 36, 9 if cl in ('secondary', 'tertiary', 'primary') else 6.5)
for g in lines(linemerge([e['g'] for e in foots if e['cl'] != 'path' and not e['tun']])):
    if g.length > 30: place(g, 2.2, 38, 4, off=.7)
lampc = [l for l in lampc if PRB.distance(Point(l[0], l[1])) > 14 and len(urban.query(Point(l[0], l[1]).buffer(70), 'intersects'))] # za miastem ciemno
for e in drive: # oświetlone węzły: latarnie po zewnętrznej stronie każdej łącznicy i przy jezdniach w obrębie węzła
    if e['cl'] != 'motorway' or e['tun'] or not e['g'].intersects(WEZLY): continue
    wl_ = e['w'] < 6
    for t in np.arange(14, e['g'].length - 4, 36 if wl_ else 44):
        p = e['g'].interpolate(t)
        if not wl_ and min(math.hypot(p.x - q[0], p.y - q[1]) - q[2] for q in WEZ_) > -180: continue
        q0, q1 = e['g'].interpolate(max(0, t - 9)), e['g'].interpolate(min(e['g'].length, t + 9)); l = math.dist((q0.x, q0.y), (q1.x, q1.y)) or 1; dx, dz = (q1.x - q0.x) / l, (q1.y - q0.y) / l; o_ = (e['w'] / 2 + (2.7 if wl_ else 4.6)); x, z = p.x - dz * o_, p.y + dx * o_; P_ = Point(x, z)
        if any(drive[k]['g'].distance(P_) < drive[k]['w'] / 2 + 1.4 for k in mt.query(P_.buffer(9))) or any(math.hypot(x - c[0], z - c[1]) < 22 for c in lampc[-60:]): continue
        lampc.append((R2(x), R2(z), round(math.atan2(-(p.y - z), p.x - x), 2), 9))
# organizacja ruchu z danych mapy: punkty sygnalizatorów, znaki „ustąp” i STOP, zakazy skrętu; resztę wylicza src/drogi.js
signals = [[R2(r['g'].x), R2(r['g'].y)] for r in infra if r['class'] == 'traffic_signals' and DOM.contains(r['g'])]; prio = []
for r in infra:
    if r['class'] not in ('give_way', 'stop') or not DOM.contains(r['g']): continue
    k = int(mt.nearest(r['g'])); e = main[k]
    if e['g'].distance(r['g']) > 2.5: continue
    t = tag(r); d = t.get('direction') or t.get('traffic_signals:direction'); q = e['g'].project(r['g']); rev = 1 if d == 'backward' else 0 if d == 'forward' or e['ow'] else int(q < e['g'].length / 2)
    prio.append([k, 0 if e['ow'] else rev, 2 if r['class'] == 'stop' else 1])
bys = {}
for k, e in enumerate(main): bys.setdefault(e['sid'], []).append(k)
zakaz = []
for r in seg:
    for q in r.get('prohibited_transitions') or []:
        if len(q['sequence']) != 1 or any((q['when'] or {}).get(z) for z in ('during', 'using', 'recognized', 'mode', 'vehicle')): continue
        c = nid.get(q['sequence'][0]['connector_id']); hd = (q['when'] or {}).get('heading')
        for a in bys.get(r['id'], []):
            for b in bys.get(q['sequence'][0]['segment_id'], []):
                if a != b and c in (main[a]['b'] if hd == 'forward' else main[a]['a'], ) and c == (main[b]['a'] if q['final_heading'] == 'forward' else main[b]['b']): zakaz.append([a, b])
print('sygnalizatory', len(signals), 'znaki pierwszeństwa', len(prio), 'zakazy skrętu', len(zakaz), 'odcinki z limitem', sum(e['lim'] > 0 for e in drive)); stops = []
for r in infra:
    if r['class'] in ('platform', 'bus_stop') and DOM.contains(r['g'].centroid) and 'peron' not in (nm(r) or ''):
        p = r['g'].centroid; k = int(mt.nearest(p)); g = main[k]['g']; q = g.interpolate(g.project(p)); a = math.atan2(q.y - p.y, q.x - p.x); w = main[k]['w'] / 2 + 2.6
        if q.distance(p) > 14 or q.distance(p) < 2.5 or main[k]['cl'] in ('motorway', 'living_street'): continue
        x, z = q.x - math.cos(a) * w, q.y - math.sin(a) * w; P_ = Point(x, z)
        if any(bld[i]['g'].distance(P_) < 2 for i in btG.query(P_.buffer(2))) or any(math.hypot(s[0] - x, s[1] - z) < 20 and math.cos(s[2] - a) > .2 for s in stops) or DOWN.buffer(2).contains(P_) or UPC.buffer(2).contains(P_): continue
        stops.append([R2(x), R2(z), round(a, 3), re.sub(r' 0\d$', '', nm(r) or '')])

# ---------------------------------------------------------------- linie MZK: przystanki z rozkładu na grafie ulic
def norm(s):
    s = s.lower().replace('ł', 'l'); s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode(); s = re.sub(r'granica strefy|\(.*?\)|/.*?/|/.*$', ' ', s); s = re.sub(r'[^a-z0-9]+', ' ', s)
    for a, b in ((r'armii kraj\w*|a krajowej', 'akrajowej'), (r'wojska polskiego|woj polskiego|w polskiego', 'wpolskiego'), (r'krakowskie przedm\w*|krak przedm\w*', 'krakprzedm'), ('zrodlana', 'zrodlana'), ('centrum handl\\w*', 'centrum'), ('wyzwolenia leonarda', 'wyzwolenia os'), ('^daleka( 0\\d)?$', 'daleka wierzeje'), ('dworska belzacka', 'dworska park'), ('sikorskiego majkow', 'sikorskiego'), ('bujny nr 73', 'bujny petla'), ('lesna', 'wolborska lesna'), ('wolborska wolborska|wolborska osiedle wolborska', 'wolborska'), ('belzacka park', 'dworska park')): s = re.sub(a, b, s)
    return ' '.join(sorted(set(re.sub(r'\b(al|aleje|os|osiedle|koniec|petla|ul|pl|plac|0\d|nr|kier)\b', ' ', s).split())))
SP = {}
for r in infra:
    if r['class'] in ('bus_stop', 'stop_position') and nm(r) and r['g'].geom_type == 'Point': SP.setdefault(norm(nm(r)), []).append((r['g'], nm(r), r['class']))
SP[norm('Michałów-Rodzinna')] = SP.get(norm('Michałowska - Rodzinna'), [])
for n, x, z in (('Aleje Sikorskiego - Kostromska', 330, 1408), ('Twardosławicka-Diamentowa', -820, 64), ('Jeziorna - Regatowa', 5437, 128)): SP.setdefault(norm(n), []).append((Point(x, z), n, 'stop_position')) # brak w danych mapy: przy skrzyżowaniu z nazwy
okb = [i for i, e in enumerate(drive) if e['cl'] not in ('motorway', 'trunk')]; okt = STRtree([drive[i]['g'] for i in okb])
def cand(p, on):
    o = []
    for j in okt.query(p.buffer(18), 'intersects'):
        k = okb[j]; e = drive[k]; s = e['g'].project(p); q = e['g'].interpolate(s); d = q.distance(p)
        if e['rb'] or e['g'].length < 6: continue
        a = dirat(e['g'], s); side = -(p.x - q.x) * math.sin(a) + (p.y - q.y) * math.cos(a) # >0: po prawej jadąc zgodnie z krawędzią
        for rev in ([0] if e['ow'] else [0, 1]):
            pen = d * 3 + (0 if on or d < 1 or (side > 0) == (not rev) else 260) + (60 if e['cl'] in ('residential', 'unknown', 'living_street') else 0); o.append((k, rev, s, pen))
    if not o: # pętle poza jezdnią: najbliższa ulica
        j = okt.nearest(p)
        if j is None: return o
        j = int(j); k = okb[j]; e = drive[k]; d = e['g'].distance(p)
        if d < 110: o = [(k, r_, min(max(e['g'].project(p), .5), e['g'].length - .5), d + 60) for r_ in ([0] if e['ow'] else [0, 1])]
    return sorted(o, key=lambda t: t[3])[:4]
FC = dict(secondary=1, tertiary=1, primary=1, residential=1.35, unclassified=1.15, living_street=2.5, unknown=2)
def dij(src, tg): # src/tg: (krawędź, zwrot, s, kara)
    k, rev, s, _ = src; e = drive[k]; best = {}; H = []; D = {}; P = {}
    for t in tg:
        if t[0] == k and t[1] == rev and (t[2] > s + 1 if not rev else t[2] < s - 1): best[t] = (abs(t[2] - s), None)
    st = (k, rev); D[st] = (s if rev else e['g'].length - s) * FC[e['cl']]; H = [(D[st], k, rev)]; want = {}
    for t in tg: want.setdefault((t[0], t[1]), []).append(t)
    left = len(want)
    while H and left:
        d, k_, r_ = heapq.heappop(H)
        if d > D[(k_, r_)] or d > 9000: continue
        n = drive[k_]['a'] if r_ else drive[k_]['b']; opts = [f for f in deg[n] if f['cl'] != 'motorway']
        for f in opts:
            for rv in ([0] if f['ow'] or f['rb'] else [0, 1]): # rondo tylko zgodnie z ruchem
                if (f['b'] if rv else f['a']) != n: continue
                uturn = f['i'] == k_ and rv != r_; key = (f['i'], rv); nd = d + (700 if uturn and len(opts) > 1 else 40 if uturn else 0)
                for t in want.get(key, []):
                    c = nd + (f['g'].length - t[2] if rv else t[2]) * FC[f['cl']]
                    if t not in best or c < best[t][0]: best[t] = (c, (k_, r_))
                nd += f['g'].length * FC[f['cl']]
                if nd < D.get(key, 1e18): D[key] = nd; P[key] = (k_, r_); heapq.heappush(H, (nd, f['i'], rv))
        if all(t in best and best[t][0] < d for t in tg): break
    def trace(t):
        if t not in best: return None
        q = best[t][1]; o = [(t[0], t[1])]
        if q is None: return o
        while q != st or False: 
            o.append(q); q = P.get(q)
            if q is None: break
        o.append(st); return o[::-1]
    return {t: (best[t][0], trace(t)) for t in best}
buses = []; missing = set()
for l in json.load(open(HERE + '/mzk.json', encoding='utf8'))['linie']:
    C = []
    for n in l['stops']:
        q = SP.get(norm(n)); c = []
        if q:
            m = re.search(r'\b0(\d)\b', n); suf = m and m[1]
            for p, on, kl in q:
                m2 = re.search(r' 0(\d)$', on); c += [(a, b, s, pen + (90 if suf and m2 and m2[1] != suf else 0)) for a, b, s, pen in cand(p, kl == 'stop_position')]
        if c: C.append((re.sub(r'\s*(\b0\d\b|/.*|\(.*?\)|koniec|GRANICA STREFY)', '', n).strip().replace('Żródlana', 'Źródlana'), sorted(set(c), key=lambda t: t[3])[:6]))
        else: missing.add(n)
    if len(C) < 5: print('linia', l['line'], 'za mało przystanków'); continue
    V = [{t: (t[3], None, None) for t in C[0][1]}]
    for (n0, c0), (n1, c1) in zip(C, C[1:]):
        nx = {}
        for t in c0:
            if t not in V[-1]: continue
            for u, (d, path) in dij(t, c1).items():
                c = V[-1][t][0] + d + u[3]
                if path and (u not in nx or c < nx[u][0]): nx[u] = (c, t, path)
        V.append(nx)
        if not nx: break
    if not V[-1]: print('linia', l['line'], l['dir'], 'przerwana za', C[len(V) - 2][0]); V.pop(); C = C[:len(V)]
    t = min(V[-1], key=lambda u: V[-1][u][0]); seq = []; chosen = [t]
    for v in V[:0:-1]: seq.append(v[t][2]); t = v[t][1]; chosen.append(t)
    seq = seq[::-1]; chosen = chosen[::-1]; path = [list(seq[0][0])]
    idx = [0]
    for q in seq:
        for x in q[1:]: path.append(list(x))
        idx.append(len(path) - 1)
    ln = sum(drive[k]['g'].length for k, _ in path); buses.append(dict(l=l['line'], d=l['dir'], n=l['name'], p=[k * 2 + r for k, r in path], s=[[i, R2(c[2]), n] for i, c, (n, _) in zip(idx, chosen, C)])); print('linia', l['line'], l['dir'], l['name'], 'przystanki', len(C), '/', len(l['stops']), 'km', round(ln / 1000, 1))
print('nieznane przystanki', sorted(missing), round(time.time() - T0))
# słupki: każdy przystanek z rozkładu dostaje swój, po prawej stronie jezdni; wiata tylko tam, gdzie jest naprawdę
WIATY = [r['g'].centroid for r in infra if r['class'] in ('platform', 'bus_stop', 'shelter') and tag(r).get('shelter') == 'yes']; linie_p = {}; dod = 0
for b in buses:
    for i, s, n in b['s']:
        k, rv = b['p'][i] >> 1, b['p'][i] & 1; e = drive[k]; q = e['g'].interpolate(s); d = dirat(e['g'], s) + (math.pi if rv else 0); rx, rz = -math.sin(d), math.cos(d); w = e['w'] / 2 + 2.6; x, z = q.x + rx * w, q.y + rz * w; a = math.atan2(-rz, -rx)
        j = min((j for j in range(len(stops)) if math.cos(stops[j][2] - a) > .2), key=lambda j: math.hypot(stops[j][0] - x, stops[j][1] - z))
        if math.hypot(stops[j][0] - x, stops[j][1] - z) > 32:
            P_ = Point(x, z)
            if any(bld[t]['g'].distance(P_) < 1 for t in btG.query(P_.buffer(1))) or not DOM.contains(P_): continue
            stops.append([R2(x), R2(z), round(a, 3), n]); j = len(stops) - 1; dod += 1
        stops[j][3] = stops[j][3] or n; linie_p.setdefault(j, set()).add(b['l'])
MWIA = [r['g'] for r in bld if 6 < r['g'].area < 32] # murowana wiata narysowana jako mały budynek: wtedy bez drugiej, szklanej
for s in stops: s.append(int((any(math.hypot(g.x - s[0], g.y - s[1]) < 11 for g in WIATY) or s[0] > 4950 and 300 < s[1] < 1500) and not any(g.distance(Point(s[0], s[1])) < 11 for g in MWIA)))
przyst = [s + [' '.join(sorted(linie_p.get(j, ()), key=int))] for j, s in enumerate(stops)]; print('przystanki', len(stops), 'dodane', dod, 'z wiatą', sum(s[4] for s in stops), 'bez linii MZK', sum(not s[5] for s in przyst))

CHOD = {}
for l in open(os.path.join(HERE, 'chodniki.txt'), encoding='utf8'):
    if l[0] != '#': q = l.rstrip().split(';'); CHOD[q[0], q[1]] = float(q[2])
for e in foots: e['sw'] = CHOD.get(('f', e['sid']))
for e in drive: e['sk'] = CHOD.get(('r', e['n']), 1.9)
# ---------------------------------------------------------------- graf pieszy i plik globalny
def synth(e): return any(e['sd'])
resid = [e for e in drive if e['cl'] in ('residential', 'living_street', 'unclassified') and not e['rb']]
pn, pe = {}, []
def pnode(n): return pn.setdefault(n, len(pn))
for e in foots:
    if e['tun'] or e['cl'] == 'cycleway' or e['g'].length < .4: continue
    # przejście = każdy kawałek ścieżki leżący na jezdni, także gdy w danych jest pocięte na jej środku; bez tego pieszy szedł nim jak chodnikiem
    cr = []; zp_ = []
    for k in mt.query(e['g'], 'dwithin', 9):
        d_ = drive[k]
        if d_['cl'] in ('living_street', 'motorway') or d_['g'].distance(e['g']) > d_['w'] / 2 - .9: continue
        q_ = e['g'].intersection(d_['g'].buffer(d_['w'] / 2, cap_style='flat'))
        for q in getattr(q_, 'geoms', [q_]):
            if q.geom_type != 'LineString' or q.length < .5 or q.length > d_['w'] * 2.2 + 4 or q.distance(d_['g']) > d_['w'] / 2 - .9: continue
            zp_.append([*sorted((e['g'].project(Point(q.coords[0])), e['g'].project(Point(q.coords[-1])))), int(k)])
    for z_ in sorted(zp_):
        if cr and z_[0] < cr[-1][1] + .4: cr[-1][1] = max(cr[-1][1], z_[1])
        else: cr.append(z_)
    cr = [[R2((z_[0] + z_[1]) / 2), R2((z_[1] - z_[0]) / 2 + .3), z_[2], R2(drive[z_[2]]['g'].project(e['g'].interpolate((z_[0] + z_[1]) / 2)))] for z_ in cr]
    pe.append([pnode(e['a']), pnode(e['b']), [[R2(v) for v in c] for c in e['g'].simplify(.2).coords], cr, 0, R2(e['sw'] / 2 if e.get('sw') else {'pedestrian': 2, 'path': .9, 'steps': 1}.get(e['cl'], 1.15))]) # ostatnie: pół szerokości
for e in resid: # chodniki przy ulicach osiedlowych
    if e['g'].length > 6 and not e.get('prb'): pe.append([pnode(e['a']), pnode(e['b']), [[R2(v) for v in c] for c in e['g'].simplify(.2).coords], [], R2(e['w'] / 2 + (e['sk'] / 2 if synth(e) else -.6))])
used = sorted({n for e in drive for n in (e['a'], e['b'])}); mp = {n: i for i, n in enumerate(used)}; nms = sorted({e['n'] or '' for e in drive})
sp = {'motorway': 130, 'trunk': 100, 'primary': 60, 'secondary': 50, 'tertiary': 50, 'residential': 30, 'living_street': 20, 'unclassified': 40, 'unknown': 30}
CLS = ['living_street', 'unknown', 'residential', 'unclassified', 'tertiary', 'secondary', 'motorway']; ci_ = lambda c: CLS.index({'primary': 'secondary', 'trunk': 'motorway'}.get(c, c))
place_ = [[nm(r), R2(r['g'].centroid.x), R2(r['g'].centroid.y)] for r in bld if nm(r) and r['g'].area > 120]
XY = lambda g, t=.08: [[R2(v) for v in c] for c in g.simplify(t).coords]
GW = dict(bounds=[B0, Z0, B1, Z1], cell=CS, i0=I0, j0=J0, ni=I1 - I0 + 1, nj=J1 - J0 + 1, brak=[[i, j] for i in range(I0, I1 + 1) for j in range(J0, J1 + 1) if not JEST(i, j)], names=nms, nodes=[[R2(v) for v in nodes[n]] for n in used],
    edges=[[mp[e['a']], mp[e['b']], XY(e['g']), R2(e['w']), int(e['ow']), ci_(e['cl']), int(e['rb']), nms.index(e['n'] or ''), 70 if e['cl'] == 'motorway' and e['sub'] == 'link' else 25 if e['rb'] or e['sub'] == 'link' else min(130, e['lim'] or sp.get(e['cl'], 50))] for e in drive],
    proba=XY(PRB, .02) if PRB.length > 10 else [], peds=[len(pn), pe], zebra=zebra, znaki=[[float(q) for q in l.split()[:2]] + [int(q) for q in l.split()[2:]] for l in open(os.path.join(HERE, 'znaki.txt'), encoding='utf8') if l[0] != '#'], signals=signals, prio=prio, zakaz=zakaz, lewo=[[k, int(e['g'].coords[-1][0] < e['g'].coords[0][0])] for k, e in enumerate(main) if e.get('lewo')], places=place_, tracks=[XY(t, .05) for t in trk], cross=cross, buses=buses, przyst=przyst,
    cor=[dict(p=[[R2(x), R2(z)] for x, z in c['g'].simplify(.05).coords], f0=R2(c['f0']), f1=R2(c['f1']), H=R2(c['H']), h=R2(c['h']), w=R2(c['w']), mw=int(c['mw']), **({'gal': 1} if c.get('gal') else {})) for c in cor])
# małe narożniki budynków wystające na jezdnię: przycięte do jej krawędzi
zb_bg = [r['g'] for r in bld]; zb_bt = STRtree(zb_bg); zb_na = 0
for e in edges:
    if e['tun'] or e['cl'] == 'track': continue
    zb_g = e['g'].buffer(e['w'] / 2 + .15, cap_style='flat')
    for j in zb_bt.query(zb_g, 'intersects'):
        zb_a = zb_bg[j].intersection(zb_g).area
        if .5 < zb_a < .16 * zb_bg[j].area:
            zb_cz = [q for q in polys(zb_bg[j].difference(zb_g)) if q.area > 12]
            if zb_cz: zb_bg[j] = bld[j]['g'] = zb_cz[0] if len(zb_cz) == 1 else __import__('shapely').MultiPolygon(zb_cz); zb_na += 1; print('narożnik', round(zb_cz[0].centroid.x), round(zb_cz[0].centroid.y))
print('narożniki przycięte', zb_na)
if os.environ.get('ZRZUT'):
    json.dump(dict(f=[[e['sid'], e['cl'], list(e['g'].coords)] for e in foots if not e['tun']], r=[[e['n'], e['w'], [bool(v) for v in e['sd']], list(e['g'].coords)] for e in drive if any(e.get('sd') or ())]), open(os.environ['ZRZUT'], 'w')); sys.exit()
if len(sys.argv) < 3 or sys.argv[2] == 'g':
    raw = json.dumps(GW, ensure_ascii=False, separators=(',', ':')).encode(); z = gzip.compress(raw, 9); open(OUT + 'miasto.json.gz', 'wb').write(z); print('miasto.json', len(raw) // 1024, 'KB', len(z) // 1024, 'KB gz', {k: len(json.dumps(v)) // 1024 for k, v in GW.items()})
    if len(sys.argv) > 2: sys.exit()

# ---------------------------------------------------------------- kafle
Tlamp = None
SZYLDY = [(float(x), float(z), n.strip()) for x, z, n in (q.split(' ', 2) for q in open(HERE + '/szyldy.txt', encoding='utf8') if q[0] != '#')]
if REGION: # pylony i tablice stają przy najbliższej drodze, po stronie sklepu
    SZYLDY = R_SZY
    for t_, m_, x_, z_, h_ in R_SLU:
        e_ = drive[int(mt.nearest(Point(x_, z_)))]; q_ = e_['g'].interpolate(e_['g'].project(Point(x_, z_))); d_ = math.hypot(x_ - q_.x, z_ - q_.y)
        if 5 < d_ < 120: k_ = (e_['w'] / 2 + 4.2) / d_; FIRMY.append([t_, m_, f'{q_.x + (x_ - q_.x) * k_:.1f}', f'{q_.y + (z_ - q_.y) * k_:.1f}', str(h_)])
DRZ = np.load(SRC + '/drzewa.npy') # drzewa z mapy wysokości koron (tools/drzewa.py)
class T_: # indeks przestrzenny listy rekordów
    def __init__(s, l, g=lambda r: r['g']): s.l = l; s.t = STRtree([g(r) for r in l])
    def __call__(s, b): return [s.l[i] for i in sorted(s.t.query(b, 'intersects'))]
Tinf, Tland, Tuse, Twat, Tbld, Tdr, Tsv, Tft, Ttk, Trl = T_(infra), T_(land), T_(use), T_(water), T_(bld), T_(drive), T_(serv), T_(foots), T_(track), T_(rails, lambda r: r[0])
Tlamp = T_(lampc, lambda l: Point(l[0], l[1])); os.makedirs(OUT + 'c', exist_ok=True); CODE = compile(open(HERE + '/kafel.py', encoding='utf8').read(), 'kafel.py', 'exec')
def odporne(): # rzadkie błędy GEOS na stykających się krawędziach: druga próba na siatce 1 cm
    import shapely.geometry.base as gb
    for n in ('difference', 'intersection', 'union'):
        f = getattr(gb.BaseGeometry, n)
        def w(a, b, grid_size=None, f=f, n=n):
            try: return f(a, b, grid_size=grid_size)
            except shapely.errors.GEOSException:
                k = lambda g: shapely.union_all([q for q in shapely.get_parts(shapely.set_precision(g if g.is_valid else shapely.make_valid(g), .01)) if q.geom_type == 'Polygon'], grid_size=.01) if g.geom_type in ('Polygon', 'MultiPolygon', 'GeometryCollection') else g
                return getattr(shapely, n)(k(a), k(b), grid_size=.01)
        setattr(gb.BaseGeometry, n, w)
odporne()
def cell(ij):
    t = time.time(); random.seed(ij[0] * 1009 + ij[1] * 9176 + 7); np.random.seed(abs(ij[0] * 1009 + ij[1] * 9176) + 7); ns = dict(globals()); ns['CI'], ns['CJ'] = ij
    try: exec(CODE, ns)
    except Exception as e: import traceback; return ij, 0, time.time() - t, traceback.format_exc()[-900:]
    return ij, ns['SIZE'], time.time() - t, ns['INFO']
if __name__ == '__main__':
    import multiprocessing as mpr
    todo = [tuple(map(int, a.split(','))) for a in sys.argv[2:] if a != '--'] or [(i, j) for i in range(I0, I1 + 1) for j in range(J0, J1 + 1) if JEST(i, j) and not (REGION and -7 <= i <= 25 and -10 <= j <= 12)] # kafli miasta nie liczy się drugi raz
    with mpr.get_context('fork').Pool(int(os.environ.get('PROCESY', 4)), maxtasksperchild=12) as pool:
        res = []
        for r in pool.imap_unordered(cell, todo):
            res.append(r)
            if isinstance(r[3], str) or len(todo) < 12 or len(res) % 20 == 0: print(len(res), '/', len(todo), r[0], r[1] // 1024, 'KB', round(r[2], 1), 's', r[3], flush=True)
    print('kafle', len(res), 'MB', round(sum(r[1] for r in res) / 1e6, 1), 'czas', round(time.time() - T0))
