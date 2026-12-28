# Usuwa z kafli to, co stoi na jezdni: odcinki płotów i żywopłotów oraz cienkie murki przecinające ulicę.
# Użycie: python3 czysc_jezdnie.py [--zapisz]
import gzip, json, os, struct, math, collections, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', ''); D = json.load(gzip.open(R + 'miasto.json.gz')); G = collections.defaultdict(list)
for e in D['edges']:
    for a, b in zip(e[2], e[2][1:]):
        n = int(math.hypot(b[0] - a[0], b[1] - a[1]) / 40) + 1
        for k in {(int((a[0] + (b[0] - a[0]) * i / n) // 50), int((a[1] + (b[1] - a[1]) * i / n) // 50)) for i in range(n + 1)}: G[k].append((*a, *b, e[3] / 2))
def w_jezdni(x, z, m):  # m: o ile głębiej niż krawędź
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for s in G.get((int(x // 50) + i, int(z // 50) + j), ()):
                dx, dz = s[2] - s[0], s[3] - s[1]; t = max(0, min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz or 1)))
                if math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < s[4] - m: return True
    return False
ile = collections.Counter()
for f in sorted(os.listdir(R + 'c')):
    raw = open(R + 'c/' + f, 'rb').read(); gz = raw[:2] == b'\x1f\x8b'; b = gzip.decompress(raw) if gz else raw; hl = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + hl]); W = H['W']; zm = 0; F = []
    for q in W.get('fences', []):
        L = math.hypot(q[2] - q[0], q[3] - q[1]); n = max(2, round(L / .4)); zle = [w_jezdni(q[0] + (q[2] - q[0]) * (i + .5) / n, q[1] + (q[3] - q[1]) * (i + .5) / n, .3) for i in range(n)]
        if not any(zle): F.append(q); continue
        zle2 = [any(zle[max(0, i - 3):i + 4]) for i in range(n)]; zm = 1; ile['płoty'] += 1; i = 0  # zapas ok. metra: szerokość krawężnika i chodnika przy jezdni
        while i < n:
            if zle2[i]: i += 1; continue
            j = i
            while j < n and not zle2[j]: j += 1
            if (j - i) / n * L > 1: F.append([round(q[0] + (q[2] - q[0]) * i / n, 2), round(q[1] + (q[3] - q[1]) * i / n, 2), round(q[0] + (q[2] - q[0]) * j / n, 2), round(q[1] + (q[3] - q[1]) * j / n, 2), *q[4:]])
            i = j
    if zm: W['fences'] = F
    for i, p in enumerate(W.get('buildings', [])):
        P = [v for v in p if isinstance(v, list) and len(v) == 2]
        if len(P) < 3: continue
        A = abs(sum(P[k][0] * P[(k + 1) % len(P)][1] - P[(k + 1) % len(P)][0] * P[k][1] for k in range(len(P)))) / 2; O = sum(math.dist(P[k], P[(k + 1) % len(P)]) for k in range(len(P)))
        gl = [k for k in range(len(P)) if w_jezdni((P[k][0] + P[(k + 1) % len(P)][0]) / 2, (P[k][1] + P[(k + 1) % len(P)][1]) / 2, .8)]
        if gl: ile['murek na jezdni' if A / O < .5 else 'budynek na jezdni'] += 1; print(f, i, 'murek' if A / O < .5 else 'budynek', round(A), [round(v) for v in P[0]], 'ścian w jezdni', len(gl))
    if zm and '--zapisz' in sys.argv:
        h = json.dumps(H, ensure_ascii=False, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4); b2 = struct.pack('<I', len(h)) + h + b[4 + hl:]; open(R + 'c/' + f, 'wb').write(gzip.compress(b2, 9, mtime=0) if gz else b2)
print(dict(ile))
