"""Zamienia bryłę Laguny z aplikacji (data/laguna_pc.bin.gz) na GLB, żeby przeszła przez ten sam proces co reszta aut: python3 tools/laguna_glb.py <katalog>/laguna"""
import gzip, json, os, struct, sys, numpy as np
z = gzip.open(os.path.dirname(os.path.abspath(__file__)) + '/../data/laguna_pc.bin.gz').read(); n = struct.unpack('<I', z[:4])[0]; H = json.loads(z[4:4 + n]); at = 4 + n; B = b''; acc = []; bv = []; mesh = []; nodes = []; mats = []; ML = {}
HIN = {}
# sylwetka fazy 2 zmierzona na zdjęciach z boku: [x, y w bryle z aplikacji, x, y docelowe], metry od osi tylnego koła, y od ziemi
PKT = np.array([[0, 0, 0, 0], [2.756, 0, 2.756, 0], [0, .33, 0, .33], [2.756, .33, 2.756, .33], [0, .68, 0, .69], [2.756, .68, 2.756, .69], [.42, .33, .42, .33], [2.33, .33, 2.33, .33], [1.4, .17, 1.4, .19], [1.4, .55, 1.4, .56],
  [1.1, 1.332, 1.02, 1.432], [1.23, 1.317, 1.37, 1.415], [1.96, 1.014, 2.33, 1.055], [1.80, .95, 2.01, .962], [1.135, .967, 1.20, .985], [.992, 1.30, 1.10, 1.392], [.18, 1.03, .183, 1.035], [-.19, 1.062, -.227, 1.075], [.086, 1.27, .14, 1.328], [-.23, 1.317, -.283, 1.372], [.45, 1.335, .42, 1.43], [-.39, 1.30, -.36, 1.352], [-.55, 1.11, -.735, 1.085],
  [-.42, .871, -.40, .90], [-.80, .951, -.785, 1.03], [-.836, .76, -.835, .70], [-.88, .60, -.90, .60], [-.87, .283, -.875, .33], [-.37, .156, -.37, .25], [2.60, .903, 2.76, .995], [3.137, .792, 3.19, .875], [3.12, .75, 3.08, .838], [3.52, .665, 3.545, .712], [3.33, .68, 3.33, .742], [3.487, .697, 3.50, .765], [3.55, .506, 3.575, .50], [3.39, .188, 3.52, .285], [3.15, .16, 3.15, .25]])
def _tps():
    S, D = PKT[:, :2], PKT[:, 2:] - PKT[:, :2]; n = len(S); r = np.linalg.norm(S[:, None] - S[None], axis=2); Kk = np.where(r > 0, r * r * np.log(np.maximum(r, 1e-9)), 0) + np.eye(n) * .004; Pp = np.c_[np.ones(n), S]; A = np.block([[Kk, Pp], [Pp.T, np.zeros((3, 3))]]); return S, np.linalg.solve(A, np.r_[D, np.zeros((3, 2))])
_S, _W = _tps()
def ksztalt(P):
    q = P[:, :2] + [1.378, 0]; r = np.linalg.norm(q[:, None] - _S[None], axis=2); Kk = np.where(r > 0, r * r * np.log(np.maximum(r, 1e-9)), 0); d = Kk @ _W[:-3] + np.c_[np.ones(len(q)), q] @ _W[-3:]; R = P.copy(); R[:, :2] += d; return R
def dod(a, typ, ct, cel):
    global B
    b = a.tobytes(); bv.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), target=cel)); d = dict(bufferView=len(bv) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=typ)
    if a.ndim > 1: d.update(min=[float(v) for v in a.min(0)], max=[float(v) for v in a.max(0)])
    B += b + b'\0' * (-len(b) % 4); acc.append(d); return len(acc) - 1
licz = {}
for h in H:
    p = np.frombuffer(z, '<i2', h['n'] * 3, at + h['p']).reshape(-1, 3) / 1e4; q = np.frombuffer(z, '<i2', h['n'] * 3, at + h['q']).reshape(-1, 3) / 32767; i = np.frombuffer(z, '<u4' if h['w'] == 4 else '<u2', h['c'], at + h['i']).astype('<u4'); licz[h['mat'], h['group']] = h['c'] // 3
    if h['mat'] not in ML: ML[h['mat']] = len(mats); mats.append(dict(name=h['mat'], pbrMetallicRoughness=dict(baseColorFactor=[.5, .5, .5, 1])))
    kopie = [(0, 0, 0, 1)] if h['group'] not in ('wheel', 'disc', 'caliper') else [(x, .331, s * .78, s) for x in (1.378, -1.378) for s in (1, -1)]
    for dx, dy, dz, s in kopie:
        P = p.copy(); N = q.copy(); I = i
        if h['group'] in ('wheel', 'disc', 'caliper') and s < 0: P[:, 2] *= -1; N[:, 2] *= -1; I = i.reshape(-1, 3)[:, ::-1].ravel()
        P = P + [dx, dy, dz]
        if h['group'] not in ('wheel', 'disc', 'caliper'): P = ksztalt(P)
        if h['mat'] in ('black', 'chrome', 'fog', 'grille', 'satin', 'trim') and h['group'] == 'body': w = np.clip((P[:, 0] - 1.75) / .25, 0, 1) * np.clip((.70 - P[:, 1]) / .06, 0, 1); P[:, 2] *= 1 - .035 * w * np.clip((abs(P[:, 2]) - .55) / .2, 0, 1)
        P = P.astype('<f4'); mesh.append(dict(primitives=[dict(attributes=dict(POSITION=dod(P, 'VEC3', 5126, 34962), NORMAL=dod(N.astype('<f4'), 'VEC3', 5126, 34962)), indices=dod(I.copy(), 'SCALAR', 5125, 34963), material=ML[h['mat']])])); nodes.append(dict(name=h['group'], children=[len(nodes) + 1])); nodes.append(dict(name='m', mesh=len(mesh) - 1))
print({k: v for k, v in sorted(licz.items(), key=lambda q: -q[1])})
j = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[len(nodes)])], nodes=nodes + [dict(name='root', children=list(range(0, len(nodes), 2)))], meshes=mesh, materials=mats, accessors=acc, bufferViews=bv, buffers=[dict(byteLength=len(B))])).encode(); j += b' ' * (-len(j) % 4)
os.makedirs(sys.argv[1], exist_ok=True); open(sys.argv[1] + '/m.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
