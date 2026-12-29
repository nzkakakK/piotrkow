"""Jednorazowa poprawka modelu 'niro': kawałki tylnej szyby i wycieraczki, które przez zbyt wysoki zakres tyl w auta2.py trafiły do lamp, wracają do szyby i czerni.
Po ponownym zbudowaniu auta z auta2.py (tam zakres jest już poprawiony) skrypt nie jest potrzebny. Użycie: python3 tools/niro_lampy.py <wejście.bin.gz> <wyjście.bin.gz>"""
import gzip, json, struct, sys, numpy as np
d = bytearray(gzip.open(sys.argv[1]).read()); n = struct.unpack('<I', d[:4])[0]; h = json.loads(bytes(d[4:4 + n])); at = 4 + n
for L in h['lods']:
    a = np.frombuffer(d, np.uint8, L['n'] * 20, at + L['v']).reshape(-1, 20).copy(); P = a[:, :6].copy().view('<i2') / 5000.; I = np.frombuffer(d, '<u2' if L['w'] == 2 else '<u4', L['c'], at + L['i']).reshape(-1, 3); A = a[:, 6].copy()
    c = P[I].mean(1); s = np.where((A[I] == 6).all(1) & (c[:, 0] < -1.4) & (c[:, 1] > .85))[0]; key = {}; ids = np.array([key.setdefault(tuple(np.round(p, 3)), len(key)) for p in P[I[s]].reshape(-1, 3)]).reshape(-1, 3); par = list(range(len(key)))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in ids: par[f(t[1])] = f(t[0]); par[f(t[2])] = f(t[0])
    r = np.array([f(t[0]) for t in ids]); wz = a[np.where(A == 1)[0][0]]; ile = 0
    for q in set(r):
        v = np.unique(I[s[r == q]]); y = P[v, 1]
        if y.min() < 1.06 or P[v, 0].min() > -1.75: continue
        czarne = np.ptp(P[v, 2]) < .09 and np.ptp(y) < .03; a[v, 6] = 3 if czarne else 1; a[v, 7] = 0; a[v, 16:20] = wz[16:20]; ile += (r == q).sum()
        if not czarne: a[v, 11:16] = wz[11:16]
    v = np.where((a[:, 6] == 6) & (P[:, 0] < -1.4) & (P[:, 1] > .85))[0]; uv = a[v, 18:20].copy().view('<u2').astype(float); a[v, 18:20] = np.clip(uv / .655, 0, 65000).astype('<u2').view(np.uint8).reshape(-1, 2); d[at + L['v']:at + L['v'] + L['n'] * 20] = a.tobytes(); print('szyba', ile, 'lampy', len(v))
h['klo'][3] = round(h['klo'][3] * .655, 3); H = json.dumps(h, separators=(',', ':')).encode(); H += b' ' * ((-len(H)) % 4); out = struct.pack('<I', len(H)) + H + bytes(d[at:]); open(sys.argv[2], 'wb').write(gzip.compress(out, 9))
