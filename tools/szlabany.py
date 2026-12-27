"""Szlabany z mapy (OpenStreetMap przez Overture Maps): położenie, kierunek i szerokość drogi, którą zamykają.
Użycie: python3 tools/szlabany.py <katalog parquet> -> src/szlabany.json: [x, z, kąt drogi, szerokość]"""
import sys, os, math, json, pyarrow.parquet as pq
from shapely import wkb, STRtree
from shapely.geometry import Point, LineString
SRC = sys.argv[1]; KX = 111320 * math.cos(math.radians(51.41733)); B = (-2800, -4000, 10400, 5200); xz = lambda p: ((p[0] - 19.66259) * KX, -(p[1] - 51.41733) * 111250)
P = [xz(wkb.loads(r['geometry']).centroid.coords[0]) for r in pq.read_table(SRC + '/infrastructure.parquet', columns=['geometry', 'class']).to_pylist() if r['class'] == 'lift_gate']
P = [p for p in P if B[0] < p[0] < B[2] and B[1] < p[1] < B[3]]
S = [(LineString([xz(c) for c in wkb.loads(r['geometry']).coords]), r['class']) for r in pq.read_table(SRC + '/segment.parquet', columns=['geometry', 'class', 'subtype']).to_pylist() if r['subtype'] == 'road' and r['class'] not in ('footway', 'steps', 'path', 'cycleway', 'pedestrian')]
T = STRtree([s[0] for s in S]); out = []
for p in P:
    q = Point(p); l, k = S[T.nearest(q)]
    if l.distance(q) > 6 or any(math.dist(p, o[:2]) < 2 for o in out): continue
    d = l.project(q); a, b = l.interpolate(max(0, d - 1.5)), l.interpolate(min(l.length, d + 1.5)); c = l.interpolate(d)
    out.append([round(c.x, 1), round(c.y, 1), round(math.atan2(b.y - a.y, b.x - a.x), 3), 6 if k in ('residential', 'tertiary', 'secondary', 'primary', 'unclassified') else 4.4])
json.dump(out, open(os.path.dirname(os.path.abspath(__file__)) + '/../src/szlabany.json', 'w')); print(len(P), 'na mapie,', len(out), 'zapisanych')
