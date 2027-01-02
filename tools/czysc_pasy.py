"""Zdejmuje z gotowych kafli płoty, latarnie, słupy i drzewa stojące na pasach ruchu oraz budynki, przez których środek biegnie pas. Użycie: python3 tools/czysc_pasy.py <wynik audyt_pasy.py> <katalog kafli okolicy>"""
import sys, os, json, gzip, struct, math, numpy as np, shapely
from collections import defaultdict
O = json.load(open(sys.argv[1])); KA = sys.argv[2]; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); D = defaultdict(lambda: defaultdict(list)); P = dict(plot='fences', latarnia='lamps', drzewo='trees', slup='wies'); R = dict(plot=.85, latarnia=.95, drzewo=.85, slup=.95); n = defaultdict(int)
for k in [*P, 'dom']:
    for x, z, e, cl, i in O.get(k, []): D[(math.floor(x / 400), math.floor(z / 400))][k].append((x, z))
def odl(x, z, f):
    u, v = f[2] - f[0], f[3] - f[1]; t = max(0, min(1, ((x - f[0]) * u + (z - f[1]) * v) / (u * u + v * v or 1))); return math.hypot(f[0] + u * t - x, f[1] + v * t - z)
for (i, j), L in D.items():
    f = f'{K}/data/c/{i}_{j}.bin'; f = f if os.path.exists(f) else f'{KA}/{(i + 150) // 8}_{(j + 70) // 8}/{i}_{j}.bin'; B = gzip.open(f).read(); m = struct.unpack('<I', B[:4])[0]; H = json.loads(B[4:4 + m]); W = H['W']
    B = bytearray(B); at = 4 + m
    for k, pk in L.items():
        if k == 'dom':
            pt = shapely.points(pk); zn = [b for b in W['buildings'] if len(b) > 3 and shapely.Polygon(b[:-1]).is_valid and shapely.Polygon(b[:-1]).contains(pt).any()]
            if not zn: continue
            W['buildings'] = [b for b in W['buildings'] if b not in zn]; ob = shapely.union_all([shapely.Polygon(b[:-1]).buffer(.9) for b in zn]); inne = shapely.union_all([shapely.Polygon(b[:-1]).buffer(.02) for b in W['buildings'] if len(b) > 3 and shapely.Polygon(b[:-1]).is_valid and shapely.Polygon(b[:-1]).distance(ob) < 2]); b = H['b']
            v = np.frombuffer(bytes(B), '<i2', b['n'] * 4, at + b['p']).reshape(-1, 4)[:, [0, 2]] / 50. + [i * 400 + 200, j * 400 + 200]; t = np.frombuffer(bytes(B), '<u4' if b['w'] else '<u2', b['c'], at + b['i']).copy().reshape(-1, 3); c = shapely.points(v[t].mean(1)); u = shapely.contains(ob, c) & ~shapely.contains(inne, c); t[u] = 0; B[at + b['i']:at + b['i'] + t.nbytes] = t.tobytes() # usunięte trójkąty stają się puste, układ pliku zostaje
            for a_, zi in (('balconies', 2), ('doors', 1), ('fronts', 1)): W[a_] = [q for q in W.get(a_) or [] if not ob.contains(shapely.Point(q[0], q[zi]))]
            if W.get('labels'): W['labels'] = [q for q in W['labels'] if not ob.contains(shapely.Point(q[1], q[2]))]
            n['dom'] += len(zn); continue
        q = W.get(P[k], [])
        if k != 'plot': N = [o for o in q if not any(math.hypot(o[0] - x, o[1] - z) < R[k] for x, z in pk)]
        else: # z płotu znika tylko kawałek na jezdni
            N = []
            for o in q:
                h = [p for p in pk if odl(*p, o) < R[k]]
                if not h: N.append(o); continue
                l = math.hypot(o[2] - o[0], o[3] - o[1]) or 1; t = [((x - o[0]) * (o[2] - o[0]) + (z - o[1]) * (o[3] - o[1])) / l for x, z in h]; a, b = min(t) - 2.2, max(t) + 2.2; g = lambda s: [round(o[0] + (o[2] - o[0]) * s / l, 2), round(o[1] + (o[3] - o[1]) * s / l, 2)]
                if a > .8: N.append([*o[:2], *g(a), *o[4:]])
                if b < l - .8: N.append([*g(b), *o[2:]])
        n[k] += len(q) - len(N) if k != 'plot' else 1; W[P[k]] = N
    h = json.dumps(H, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-len(h) % 4); open(f, 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + bytes(B[4 + m:]), 9, mtime=0))
print('kafle', len(D), dict(n))
