"""Punkty adresowe miasta (GUGiK przez Overture Maps) -> data/adresy.json.gz: {ulica: [numer, x, z, …]}. Użycie: python3 tools/adresy.py <katalog parquet>"""
import sys, os, json, gzip, math, re, collections, pyarrow.parquet as pq, shapely
R = os.path.dirname(os.path.abspath(__file__)) + '/'; KX, KY = 111320 * math.cos(math.radians(51.41733)), 111250
M = shapely.Polygon(json.load(open(R + 'granice.json'))).buffer(60); D = collections.defaultdict(dict)
for r in pq.read_table(sys.argv[1] + '/address.parquet').to_pylist():
    g = shapely.from_wkb(r['geometry']); x, z = (g.x - 19.66259) * KX, -(g.y - 51.41733) * KY
    if r['number'] and M.contains(shapely.Point(x, z)): D[r['street'] or r['address_levels'][-1]['value']][r['number']] = (round(x), round(z))
key = lambda n: (int(re.match(r'\d*', n)[0] or 0), n)
o = {s: [v for n in sorted(d, key=key) for v in (n, *d[n])] for s, d in sorted(D.items())}
b = gzip.compress(json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode(), 9); open(R + '../data/adresy.json.gz', 'wb').write(b); print(len(o), 'ulic', sum(map(len, o.values())) // 3, 'adresów', len(b) // 1024, 'KB')
