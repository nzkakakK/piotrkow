"""Prawdziwe obiekty na A1 z OSM (Overture): co autostradę przecina, na jakim poziomie i jak się nazywa. Zapis: tools/paczki/a1_osm.json. Użycie: python3 tools/paczki/a1_dane.py <katalog z segment i infrastructure .parquet pasa A1>"""
import sys, os, json, math, collections, numpy as np, pyarrow.parquet as pq, shapely
from shapely.ops import substring
D = sys.argv[1]; LON0, LAT0 = 19.66259, 51.41733; KX = 111320 * math.cos(math.radians(LAT0)); KY = 111250
def rd(n, c): t = pq.read_table(f'{D}/{n}.parquet', columns=c); g = shapely.transform(shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False)), lambda a: np.column_stack([(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY])); return t.drop(['geometry']).to_pylist(), g
R, G = rd('segment', ['geometry', 'id', 'subtype', 'class', 'subclass', 'names', 'road_flags', 'rail_flags', 'level_rules', 'routes', 'destinations', 'speed_limits'])
nm = lambda r: (r['names'] or {}).get('primary') or ''; a1 = [i for i, r in enumerate(R) if r['class'] == 'motorway' and (any((q.get('ref') or '').replace(' ', '') == 'A1' for q in r['routes'] or []) or nm(r) == 'Autostrada Bursztynowa') and r['subclass'] != 'link']
fl = lambda r, t: next((v for k in ('road_flags', 'rail_flags') for q in r[k] or [] for v in q['values'] or [] if v in ('is_bridge', 'is_tunnel') and (q.get('between') or [0, 1])[0] - .0005 <= t <= (q.get('between') or [0, 1])[1] + .0005), '')
lv = lambda r, t: next((q['value'] for q in r['level_rules'] or [] if (q.get('between') or [0, 1])[0] - .0005 <= t <= (q.get('between') or [0, 1])[1] + .0005), 0)
T = shapely.STRtree(G); O = []; PO = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'unknown'}
for i in a1:
    for j in T.query(G[i], 'intersects').tolist():
        r = R[j]
        if j in a1 or r['subtype'] == 'water': continue
        for p in shapely.get_parts(shapely.intersection(G[i], G[j])):
            p = p.centroid; ti, tj = shapely.line_locate_point(G[i], p, normalized=True), shapely.line_locate_point(G[j], p, normalized=True); la, lb, fa, fb = lv(R[i], ti), lv(r, tj), fl(R[i], ti), fl(r, tj)
            if la == lb and not fa and not fb: continue # zwykłe połączenie, nie przejazd
            pod = la > lb or fa == 'is_bridge' and fb != 'is_bridge'; a, b = (substring(G[j], max(0, tj - 12 / G[j].length), min(1, tj + 12 / G[j].length), normalized=True).coords[k] for k in (0, -1)); rodz = 'tory' if r['subtype'] == 'rail' else 'droga' if r['class'] in PO else 'sciezka' if r['class'] in ('footway', 'path', 'cycleway', 'pedestrian', 'steps', 'bridleway') else 'gruntowa'
            O.append(dict(x=round(p.x, 1), z=round(p.y, 1), kat=round(math.atan2(b[1] - a[1], b[0] - a[0]), 3), a1='gora' if pod else 'dol', r=rodz, k=r['class'] or r['subtype'], n=nm(r), lacz=int(r['subclass'] == 'link'), ref='/'.join(sorted({q['ref'] for q in r['routes'] or [] if q.get('ref')}))[:20]))
# odcinki A1 oznaczone jako tunel (przejścia dla zwierząt) albo most bez przecięcia z drogą (rzeka, przepust, przejście dolne)
for i in a1:
    for q in R[i]['road_flags'] or []:
        a, b = q.get('between') or [0, 1]; m = G[i].interpolate((a + b) / 2, normalized=True); L = (b - a) * G[i].length
        if 'is_tunnel' in q['values']: O.append(dict(x=round(m.x, 1), z=round(m.y, 1), a1='dol', r='zielony', k='tunnel', n='', dl=round(L)))
        elif 'is_bridge' in q['values'] and not any(o['a1'] == 'gora' and math.hypot(o['x'] - m.x, o['z'] - m.y) < L / 2 + 20 for o in O): O.append(dict(x=round(m.x, 1), z=round(m.y, 1), a1='gora', r='most', k='bridge', n='', dl=round(L)))
ZJ = []
for i, r in enumerate(R):
    for d in r['destinations'] or []:
        if i in a1:
            l = [q['value'] for q in d['labels'] or [] if q.get('value')]; p = shapely.get_point(G[i], -1 if (d.get('when') or {}).get('heading') != 'backward' else 0); ZJ.append([round(p.x), round(p.y), ' '.join(dict.fromkeys(l))])
I, GI = rd('infrastructure', ['geometry', 'class', 'subtype', 'names', 'source_tags']); pas = shapely.union_all(G[a1]).buffer(28); shapely.prepare(pas); INF = []
for r, g in zip(I, GI):
    if r['class'] in ('guard_rail', 'fence', 'power_line', 'minor_line', 'hedge', 'wall', 'cable') or not shapely.intersects(pas, g): continue
    c = g.centroid; INF.append([r['class'], round(c.x), round(c.y), nm(r) or str(dict(r['source_tags'] or []))[:110]])
s = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'a1_osm.json'); json.dump(dict(zrodlo='OpenStreetMap, ODbL', obiekty=O, zjazdy=ZJ, inne=INF), open(s, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('jezdnie A1', len(a1), round(sum(G[i].length for i in a1) / 1000, 1), 'km; obiekty', len(O), collections.Counter((o['a1'], o['r']) for o in O).most_common(), 'kB', os.path.getsize(s) >> 10); print(collections.Counter(q[0] for q in INF).most_common(30)); print(ZJ[:6]); print([q for q in INF if q[0] in ('milestone', 'gantry')][:5])
