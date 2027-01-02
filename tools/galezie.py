"""Ulice odchodzące z węzła, który leży na rampie wiaduktu: dostają własny zjazd do poziomu terenu (gal: 1, odg: 1 w data/w/wiadukty.json.gz).
Użycie: python3 tools/galezie.py <wynik audytu> <sieć.json>  (sh tools/audyt.sh wynik.json siec.json)"""
import sys, os, json, gzip, math
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A, E = (json.load(open(f)) for f in sys.argv[1:3]); adj = {}; [adj.setdefault(n, []).append(e) for e in E for n in (e[1], e[2])]; F = K + '/data/w/wiadukty.json.gz'; W = [c for c in json.loads(gzip.open(F).read())]; n = 0
for o in A.get('uskok', []):
    es = [E[i] for i in o['e']]; nn = set(es[0][1:3]).intersection(*[set(e[1:3]) for e in es[1:]]); nn = min(nn, key=lambda q: math.dist(E[o['e'][0]][3][0 if E[o['e'][0]][1] == q else -1], o['at'])); yk = lambda e: (e[8][0] if e[1] == nn else e[8][-1]) if e[8] else 0; y0 = max(yk(e) for e in es)
    for e in es:
        if yk(e) > y0 - .4: continue
        P, cur, k, L, cel = [], e, nn, 0, max(26, y0 * 9) # średnio 11%
        while L < cel:
            q = cur[3] if cur[1] == k else cur[3][::-1]; k = cur[2] if cur[1] == k else cur[1]
            for a, b in zip(q, q[1:]):
                l = math.dist(a, b)
                if not P: P.append(a)
                if L + l >= cel: t = (cel - L) / l; P.append([round(a[0] + (b[0] - a[0]) * t, 2), round(a[1] + (b[1] - a[1]) * t, 2)]); L = cel; break
                L += l; P.append(b)
            d = [x for x in adj[k] if x is not cur]
            if L >= cel or len(d) != 1: break
            cur = d[0]
        W.append(dict(p=P, f0=0, f1=0, H=round(y0, 2), h=round(e[4] / 2 + 2, 1), w=e[4], mw=0, gal=1, odg=1)); n += 1; print('zjazd', o['at'], 'z', round(y0, 1), 'm na', round(L))
open(F, 'wb').write(gzip.compress(json.dumps(W, separators=(',', ':')).encode(), 9, mtime=0)); print('zjazdy', n)
