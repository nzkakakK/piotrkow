"""Łączy spisy wiaduktów regionów (<wynik>/cor/a_b.json z tools/gotowe.py) w data/w/wiadukty.json.gz dla src/siec.js. Użycie: python3 tools/wiadukty.py <wynik>"""
import sys, os, json, gzip; W = sys.argv[1]; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); M = json.loads(gzip.open(K + '/data/miasto.json.gz').read())['cor']; o = []
sr = lambda c: c['p'][len(c['p']) // 2]
for f in sorted(os.listdir(W + '/cor')):
    for c in json.load(open(f'{W}/cor/{f}')):
        x, z = sr(c)
        if c['H'] < 0 or -2800 < x < 10400 and -4000 < z < 5200 or any(abs(sr(q)[0] - x) + abs(sr(q)[1] - z) < 25 for q in M + o): continue # tunele i wiadukty miasta pomijane, powtórki z sąsiednich regionów też
        o.append(c)
open(K + '/data/w/wiadukty.json.gz', 'wb').write(gzip.compress(json.dumps(o, separators=(',', ':')).encode(), 9, mtime=0)); print('wiadukty', len(o))
