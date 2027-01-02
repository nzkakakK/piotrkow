"""Zielone mosty nad A1 i S8: odcinki autostrady oznaczone w Overture jako tunel. Dopisuje je (ziel: 1) do data/w/wiadukty.json.gz w miejsce poprzednich. Użycie: python3 tools/zielone_mosty.py <segment.parquet>"""
import sys, os, json, gzip, math, pyarrow.parquet as pq; from shapely import wkb; from shapely.geometry import LineString
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); KX = 111320 * math.cos(math.radians(51.41733)); O = []
for r in pq.read_table(sys.argv[1], columns=['geometry', 'class', 'road_flags']).to_pylist():
    if r['class'] not in ('motorway', 'trunk'): continue
    g = LineString([((x - 19.66259) * KX, (51.41733 - y) * 111250) for x, y in wkb.loads(r['geometry']).coords])
    for f in r['road_flags'] or []:
        if 'is_tunnel' in (f['values'] or []): a, b = f.get('between') or [0, 1]; p, q, m = (g.interpolate(t, normalized=True) for t in (a, b, (a + b) / 2)); O.append([m.x, m.y, (q.x - p.x), (q.y - p.y), (b - a) * g.length])
W = [c for c in json.loads(gzip.open(K + '/data/w/wiadukty.json.gz').read()) if not c.get('ziel')]; uz = set(); n = 0
for i, o in enumerate(O):
    if i in uz: continue
    gr = [j for j, q in enumerate(O) if j not in uz and math.hypot(q[0] - o[0], q[1] - o[1]) < 75]; uz |= set(gr); l = math.hypot(o[2], o[3]); ux, uz_ = o[2] / l, o[3] / l; nx, nz = -uz_, ux
    d = [(O[j][0] - o[0]) * nx + (O[j][1] - o[1]) * nz for j in gr]; s = sum((O[j][0] - o[0]) * ux + (O[j][1] - o[1]) * uz_ for j in gr) / len(gr); sz = min(66, max(24, sum(O[j][4] for j in gr) / len(gr)))
    x, z = o[0] + ux * s + nx * (min(d) + max(d)) / 2, o[1] + uz_ * s + nz * (min(d) + max(d)) / 2
    if not (-59800 < x < 42200 and -27800 < z < 48600) or -2800 < x < 10400 and -4000 < z < 5200: continue
    if any(math.hypot(c['p'][len(c['p']) // 2][0] - x, c['p'][len(c['p']) // 2][1] - z) < 45 for c in W): print('wiadukt już stoi', round(x), round(z)); continue
    sp = (max(d) - min(d)) / 2 + 9.5; R = 46; W.append(dict(p=[[round(x + nx * t, 2), round(z + nz * t, 2)] for t in (-sp - R, 0, sp + R)], f0=R, f1=round(R + 2 * sp, 2), H=6.8, h=round(sz / 2, 1), w=round(sz, 1), mw=0, ziel=1)); n += 1; print('zielony most', round(x), round(z), 'szer', round(sz), 'nad', len(gr), 'jezdniami, przęsło', round(2 * sp))
open(K + '/data/w/wiadukty.json.gz', 'wb').write(gzip.compress(json.dumps(W, separators=(',', ':')).encode(), 9, mtime=0)); print('zielone', n, 'razem', len(W))
