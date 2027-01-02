"""Zamienia modele aut (GLB, licencja CC BY, lista autorów w AUTA) na lekki format gry: ../data/auta.bin.gz i ../assets/auta/*.webp.
Użycie: python3 tools/auta.py <katalog z podkatalogami nazwa/m.glb> [nazwa ...] (bez nazw: wszystkie). Wymaga numpy, Pillow, meshoptimizer.
Części: 0 lakier 1 szyba 2 tworzywo 3 czerń 4 chrom 5 reflektor 6 tylna 7 stop 8 kierunkowskaz przód 9 tył 11 opona 12 felga 13 wnętrze 14 klosz przezroczysty"""
import ctypes, sys, os, re, json, gzip, struct, time, numpy as np, meshoptimizer as mo
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import G, Image
from PIL import ImageDraw, ImageFont
# biblioteka nie podaje typów argumentów, bez nich wywołanie trafia w śmieci na stosie
from meshoptimizer import simplifier as _s
_p, _z = ctypes.c_void_p, ctypes.c_size_t; _s.lib.meshopt_simplifyWithAttributes.argtypes = [_p, _p, _z, _p, _z, _z, _p, _z, _p, _z, _p, _z, ctypes.c_float, ctypes.c_uint, _p]; _s.lib.meshopt_simplifyWithAttributes.restype = _z
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
K = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
# f: plik, os: kierunek przodu, L: długość [m], kolo: węzły kół, r: reguły (wzorzec na „węzeł|materiał”, część, barwa), lak: barwa lakieru na teksturze
AUTA = {
 'miejski': dict(f='corsa', os='+z', L=3.99, kolo='@pas', rk=.081, zk=.312, lak=(0, 150, 255), r=[('unutra', 13), ('spolja', 0)]),
 'kompakt': dict(f='r32', os='+z', L=4.15, op='tyre', kolo='tyre|wheel|chrome.001', r=[('badge2_front.077|badge_back|badger32|license|exhaust|seat|heater|brake|^[^|]*\\|paint$', '-'), ('paint2', 0), ('glassheadlight', 14), ('glasstaillightamber|taillightamber', 9), ('glasstaillight|taillight|redstripes', 6), ('glass', 1), ('chromeamber', 8), ('mirror|chrome', 4, '#c8cace'), ('.', 3)]),
 'liftback': dict(f='octavia', os='-x', L=4.69, gladko=1, op='material_4', kolo=r'^[23][._]', r=[('material_6', 1), ('material_7', 14), ('material_9', 6), ('material_8', 9), ('material_2', 0), ('material_3', 4, '#c8cace'), ('material_5', 4), ('.', 3)]),
 'sedan': dict(f='a4b5', os='+z', L=4.48, kolo='caliper|brake-disc|metal.001|tire|metal-dark', r=[('internals|plastic_int|leather|wiper|rubber_-_black|metal_-_black|stainless', '-'), ('car_paint', 0), ('glass_ext', 1), ('headligth|glass_-_clear$', 14), ('bulb|rough_0.003|rough-dark', 4, '#d5d8dc'), ('glass_-_red|red', 6), ('white|bumps', 2, '#d8d4d0'), ('chrome|alu', 4), ('.', 3)]),
 'kombi': dict(f='a4avant', os='+z', L=4.55, kolo='^(rear )?(left|right)\\|', lak=(14, 22, 48), r=[(r'\|interior|steering', 13), (r'\|glass', 1), ('.', 0)]),
 'limuzyna': dict(f='sedan', os='+z', L=4.77, kolo='tire|stainless', op='tire', r=[('engine|interior|suspension|wiper|rubber_-_black|metal_-_black|bottom', '-'), ('car_paint', 0), ('glass_ext', 1), ('glass_-_clear', 14), ('glass_-_red', 6), ('chrome|headlight', 4, '#c8cace'), ('.', 3)]),
 'kombi2': dict(f='v60', os='-z', L=4.63, kolo='^wheel', r=[('logo|plate_tex|frame_tex', '-'), ('body_paint', 0), ('win_glass', 1), ('hl_goback|hl_front', 14), ('backglass|dso', 6), ('signalglass', 9), ('chrome|mirror', 4), ('.', 3)]),
 'suv': dict(f='duster', os='+x', L=4.34, kolo='@pas', lak=(214, 130, 48), r=[('glass_clear', 1), ('uv_int', 13), ('taillight|glass_red', 6), ('reverse', 2), ('headlight|foglight', 5), ('.', 0)]),
 'hatch3': dict(f='ibiza', os='+z', L=3.85, kolo='material_268', r=[('material_27|aluminium|plane', '-'), ('carpaint', 0), ('amber', 1), ('265', 6), ('269', 5), ('mirror|mrr', 4), ('.', 3)]),
 'coupe': dict(f='astra', os='+z', L=4.47, kolo='object051|object_56|plane019|calipers|brake_disk', r=[('base|logo|text|wiper', '-'), ('bodypaint', 0), ('windshild', 1), ('red_', 6), ('glass', 14), ('chrome|aluminum', 4), ('.', 3)]),
 'sedan2': dict(f='corolla', os='+z', L=4.62, kolo='wheels\\|', r=[('interior|furniture|dashboard|steering|cube.00|carpet|fabric|grainy', '-'), ('main_paint.001', 0), ('windows', 1), ('front.*main_paint', 4, '#d5d8dc'), ('front.*014', 8), ('front.*klosz', 14), ('material.005', 6), ('material.003', 2, '#c8c4c0'), ('main_paint', 4), ('miror', 4), ('.', 3)]),
 'elektryk': dict(f='tesla', os='+z', L=4.69, kolo='^[fr][lr]w', r=[('plate', '-'), ('.', 0)], pal=1),
 'maluch': dict(f='maluch', os='+z', L=3.05, op='tire', kolo='wheel', r=[('scene|shadow|emblem|license|exhaust', '-'), ('car_paint', 0), ('windows', 1), ('brake_l|reflector_brake', 6), ('headlight', 5), ('turnsignal', 8), ('metal|mirror', 4, '#c8cace'), ('.', 3)]),
 'dostawczy': dict(f='ducato', os='+z', L=5.41, op='rubber', kolo='[fb][lr]_wheel', r=[('interior|driving|metal$', 13), ('varnish', 0), ('brakelight|rearlights', 6), ('back_blink', 9), ('blinker', 8), ('front_lamps', 5), ('lights.*glass', 14), ('glass', 1), ('chrome|mirror', 4), ('.', 3)]),
 'radiowoz': dict(f='i30', os='+z', L=4.28, op='tyre|tire|black_1', kolo=r'\|(black_1|tyre_side|tire_1|disc|volk_.*|color_b06|wheel1)$', gladko=1, ostro=1, r=[('edit|material_3|muffler', '-'), ('paint', 0), ('window', 1), (r'\|mirror|color_a07|color_b0|color_a08$', 3, '#1b1b1f'), ('r-lamp|rearlight|lamp-red', 6), ('turn_signal|color_a04', 8), ('headlight-0|glass', 14), ('headlight', 4, '#d5d8dc'), ('.', 3, '#1b1b1f')]),
 'klasyk': dict(f='pakiet', n='Sedan Body', os='?', L=4.48, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
 'van': dict(f='pakiet', n='minivan body', os='?', L=4.75, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
 'pikap': dict(f='pakiet', n='Pickup Body', odw=1, os='?', L=5.2, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
 'mini': dict(f='pakiet', n='Compact Body', odw=1, os='?', L=3.6, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
 'hatch5': dict(f='pakiet', n='Hatchback Body', os='?', L=4.2, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
 'kombi3': dict(f='pakiet', n='Wagon Body', os='?', L=4.6, lak='auto', r=[('glass', 1), ('optics', 5), ('.', 0)]),
}
ZNAKI = {
 'miejski': [(1, .61, .76, -.1, .1), (1, .36, .55, -.32, .32), (-1, .8, .96, -.12, .12), (-1, .4, .58, -.32, .32)],
 'kompakt': [(1, .5, .68, -.32, .32), (-1, .74, .88, -.1, .1)],
 'liftback': [(1, .68, .8, -.1, .1), (1, .31, .49, -.27, .27), (-1, .9, 1.02, -.32, .32), (-1, .7, .88, -.27, .27)],
 'sedan': [(1, .54, .7, -.16, .16)],
 'kombi': [(1, .56, .72, -.17, .17), (1, .35, .53, -.27, .27), (-1, .86, 1, -.14, .14), (-1, .68, .86, -.27, .27)],
 'kombi2': [(1, .44, .7, -.32, .32), (-1, .91, 1.01, -.35, .35)],
 'suv': [(1, .77, .94, -.11, .11), (1, .49, .69, -.32, .32), (-1, 1.02, 1.18, -.11, .11), (-1, .91, 1.04, -.32, .32), (-1, .78, .96, -.32, .32)],
 'sedan2': [(1, .56, .79, -.16, .16), (-1, .92, 1.04, -.12, .12), (-1, .92, 1.05, -.7, -.34)],
 'dostawczy': [(1, .8, 1.04, -.13, .13), (-1, 1.2, 1.42, -.58, -.3)],
 'radiowoz': [(1, .49, .69, -.13, .13), (-1, .76, .94, -.13, .13)],
}
TAB = dict(miejski=(.455, .49), kompakt=(.42, .42), liftback=(.4, .79), sedan=(.44, .77), kombi=(.44, .77), limuzyna=(.46, .5), kombi2=(.4, .77), suv=(.59, .875), hatch3=(.43, .46), coupe=(.4, .73), sedan2=(.475, .755), dostawczy=(.64, .945), radiowoz=(.375, .365), elektryk=(.42, .66), maluch=(.3, .52), klasyk=(.42, .72), van=(.42, .75), pikap=(.5, .55), mini=(.36, .45), hatch5=(.42, .5), kombi3=(.42, .72))
from auta2 import AUTA2
AUTA.update(AUTA2); TAB.update({k: v['t'] for k, v in AUTA2.items()})
BUD = dict(n2=900, n0=26000, n1=5200, k0=2600, k1=420, w0=9000)   # trójkąty: nadwozie blisko i daleko, koło blisko i daleko, wnętrze
srgb = lambda c: np.clip(np.where(np.asarray(c) <= .0031308, np.asarray(c) * 12.92, 1.055 * np.maximum(np.asarray(c), 0) ** (1 / 2.4) - .055), 0, 1)

def normals(p, i):
    f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, i[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

class Siatka:
    """trójkąty z rozwiniętymi wierzchołkami: pozycja, normalna, uv+warstwa, barwa, część"""
    def __init__(s): s.P = []; s.N = []; s.U = []; s.C = []; s.A = []
    def add(s, p, n, u, c, a): s.P.append(p); s.N.append(n); s.U.append(u); s.C.append(c); s.A.append(a)
    def zlacz(s): s.P, s.N, s.U, s.C, s.A = [np.concatenate(x) for x in (s.P, s.N, s.U, s.C, s.A)]; return s
    def maska(s, m):
        r = Siatka(); q = np.repeat(m, 3)
        for k in 'PNUCA': setattr(r, k, getattr(s, k)[q])
        return r

def gladkie(p, kat=.76):
    """normalne wygładzone tam, gdzie sąsiednie trójkąty stykają się pod małym kątem"""
    q = np.round(p / max(np.ptp(p, 0).max(), 1e-9) * 20000).astype(np.int64); h = (q[:, 0] + 40000) * 10 ** 10 + (q[:, 1] + 40000) * 10 ** 5 + q[:, 2] + 40000; t = p.reshape(-1, 3, 3); f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); fn = np.repeat(f / np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-20), 3, 0); fw = np.repeat(f, 3, 0)
    o = np.argsort(h, kind='stable'); st = np.flatnonzero(np.r_[True, np.diff(h[o]) != 0]); en = np.r_[st[1:], len(h)]; out = fn.copy()
    for a, b in zip(st, en):
        if b - a > 1: k = o[a:b][:64]; m = (fn[k] @ fn[k].T) > kat; v = m @ fw[k]; out[k] = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-20)
    return out

def lod(s, ile, err=.02):
    r = lod1(s, ile, err); return r if len(r[1]) < ile * 3 * 1.4 or ile > 5000 else lod1(s, ile, err, 1)

def lodn(s, ile, err):
    """jak lod, ale gdy siatka z drobnych kawałków nie daje się uprościć, wierzchołki schodzą się w coraz grubszą kratkę"""
    r = lod1(s, ile, err); k = .004
    while len(r[1]) > ile * 3 * 1.35 and k < .09:
        q = np.round(s.P / k); t = np.concatenate([q, s.A[:, None], np.round(s.N * .7)], 1).astype(np.int64); _, f, iv = np.unique(t, axis=0, return_index=True, return_inverse=True); iv = iv.ravel(); P = np.zeros((len(f), 3)); np.add.at(P, iv, s.P); P /= np.bincount(iv)[:, None]; w = iv.reshape(-1, 3); ok = (w[:, 0] != w[:, 1]) & (w[:, 1] != w[:, 2]) & (w[:, 0] != w[:, 2]); x = Siatka(); j = w[ok].ravel()
        x.P = P[j]; x.N = s.N[f][j]; x.U = s.U.reshape(-1, 3, 3)[ok].reshape(-1, 3) if k < .02 else s.U[f][j]; x.C = s.C.reshape(-1, 3, 3)[ok].reshape(-1, 3); x.A = s.A[f][j]; r = lod1(x, ile, err, 1); k *= 1.45
    return r

def kolo_wl(k, barwa, ciemne=0):
    """własne koło autora: barwa felgi, ciemna opona, zasłonięcie szczelin i dwa poziomy szczegółu"""
    from widok import cien_szczelin
    k.U[:] = 0; op = k.A == 11; cie = np.repeat((k.C.reshape(len(k.P), -1).mean(1).reshape(-1, 3).mean(1) < 40), 3) & ~op if ciemne else np.zeros(len(op), bool); k.C = np.where(op[:, None], 24., np.array(K(barwa), float)); k.C[cie] = 11; r = np.hypot(k.P[:, 0], k.P[:, 1]); t = np.repeat((r.reshape(-1, 3).max(1) < .20) & (k.P[:, 2].reshape(-1, 3).mean(1) < .02), 3) & ~op; k.C[t] = (70, 72, 75); zr = k.P.copy(); w = [lodn(k, 7000, .004), lodn(k, 1100, .02)]; return [cien_szczelin(*q, zr) for q in w]

def lod1(s, ile, err, grubo=0): # nadmiar drobnych części w dalekich siatkach zdejmuje uproszczenie bez pilnowania połączeń
    """scala wierzchołki i upraszcza, pilnując granic części, barw i tekstury"""
    n = len(s.P)
    if not n: return s, np.zeros(0, np.uint32)
    key = np.concatenate([np.round(s.P * (1000 if grubo else 5000)), np.round(s.N * (.8 if grubo else 40)), np.round(s.U * (300 if grubo else 4096)), np.round(s.C / (40 if grubo else 1)), s.A[:, None]], 1).astype(np.int32)
    hs = (key.astype(np.int64).view(np.uint64) * np.random.default_rng(1).integers(1, 2 ** 63, key.shape[1], dtype=np.uint64)[None] | np.uint64(0)).sum(1, dtype=np.uint64); _, first, inv = np.unique(hs, return_index=True, return_inverse=True); inv = inv.ravel(); i = inv.astype(np.uint32)
    v = Siatka(); 
    for k in 'PNUCA': setattr(v, k, getattr(s, k)[first])
    t = i.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; i = t.ravel().copy()
    if len(i) // 3 > ile:
        P = v.P.astype(np.float32).copy(); at = np.concatenate([v.N, v.C / 255, v.A[:, None] * 1.0], 1).astype(np.float32); w = np.array([.35] * 3 + [.6] * 3 + [2], np.float32)
        j = i
        for opt, e, wk in ((0, err, 1), (0, err * 3, 1), (0, err * 8, .5), (8, err * 2, .6)) if ile > 4000 else ((0, err, 1), (0, err * 3, 1), (32, err, 1), (32, err * 3, .6), (32 | 8, err * 3, .4), (32 | 8, max(.03, err * 5), .25), (32 | 8, .08, .15)): # 32: wolno przechodzić przez szwy, 8: wolno usuwać drobne części
            d = np.zeros(len(i), np.uint32); c = mo.simplify_with_attributes(d, i, P, at, w * wk, target_index_count=ile * 3, target_error=e, options=opt)
            if c < ile * 1.2: break # rozpadło się, zostaje poprzednie przybliżenie
            j = d[:c].copy()
            if c <= ile * 3 * 1.15: break
        i = j
    u, inv = np.unique(i, return_inverse=True); r = Siatka()
    for k in 'PNUCA': setattr(r, k, getattr(v, k)[u])
    i = inv.ravel().astype(np.uint32); d = np.zeros_like(i); mo.optimize_vertex_cache(d, i, len(i), len(u)); return r, d

def zrob(a):
    name, o = a; g = G(f"{SRC}/{o['f']}/m.glb"); parts = g.parts(); T0 = time.time()
    if o.get('n'): # auto z pakietu: układ własny nadwozia, koła dobrane po położeniu
        nz = o['n']; body = [q for q in parts if f'/{nz}/' in q['node']]; W = body[0]['W']; inv = np.linalg.inv(W); lo = np.min([q['p'].min(0) for q in body], 0); hi = np.max([q['p'].max(0) for q in body], 0); c = (lo + hi) / 2; R = np.linalg.norm(hi - lo) / 2
        kol = [q for q in parts if '/Wheel' in q['node'] and np.hypot(*(q['p'].mean(0) - c)[[0, 2]]) < R * .8]
        up = W[:3, :3] @ np.eye(3); ax = [k for k in range(3) if abs(up[1, k]) < .3 * np.linalg.norm(up[:, k])]; loc = np.concatenate([(q['p'] - c) @ np.linalg.inv(W[:3, :3]).T for q in body]); ex = np.ptp(loc, 0) * np.linalg.norm(W[:3, :3], axis=0); f = max(ax, key=lambda k: ex[k]); d = W[:3, f]; ang = np.arctan2(d[2], d[0]); parts = body + kol; ca, sa = np.cos(ang), np.sin(ang); Rm = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
        for q in parts: q['node'] = 'x/' + ('kolo' if any(q is w for w in kol) else 'body') + '/y'
        bb = np.concatenate([(q['p'] - c) @ Rm.T for q in body]); wo, wh = bb.min(0), bb.max(0); kol = [q for q in kol if (lambda v: wo[0] < v[0] < wh[0] and wo[2] - .15 < v[2] < wh[2] + .15)((q['p'].mean(0) - c) @ Rm.T)]; parts = body + kol
        # przód: tam, gdzie szyba przednia leży dalej od końca auta (maska dłuższa niż klapa) i gdzie reflektory są jasne
        o = {**o, 'kolo': '^kolo'}; gl = np.concatenate([q['p'] for q in parts if 'glass' in g.mat(q['mat'])['name'].lower()]) - c; al = np.concatenate([q['p'] for q in body]) - c; gx = (gl @ Rm.T)[:, 0]; bx = (al @ Rm.T)[:, 0]; s = 1 if bx.max() - gx.max() > gx.min() - bx.min() else -1
        if o.get('odw'): s = -s
        Rm = np.diag([s, 1, s]) @ Rm
    else:
        s = 1 if o['os'][0] == '+' else -1; Rm = np.array([[0, 0, s], [0, 1, 0], [-s, 0, 0]]) if o['os'][1] == 'z' else np.diag([s, 1, s])
    for q in parts: q['p'] = q['p'] @ Rm.T; q['n'] = q['n'] @ Rm.T if q['n'] is not None else None
    if o.get('n2p') and sum(len(q['i']) for q in parts) > 1.5e6: # bardzo gęste modele: każda duża część najpierw osobno do rozsądnej liczby trójkątów
        for q in parts:
            i = q['i'].astype(np.uint32).ravel(); n = len(i) // 3; ile = max(9000, int(n * .10))
            if n < 14000: continue
            P_ = q['p'].astype(np.float32).copy(); d = np.zeros(len(i), np.uint32); at_ = (q['n'] if q['n'] is not None else np.zeros_like(P_)).astype(np.float32).copy(); c = mo.simplify_with_attributes(d, i, P_, at_, np.array([.25] * 3, np.float32), target_index_count=ile * 3, target_error=.004, options=0)
            if c > 900: q['i'] = d[:c].copy()
        print(name, 'po odchudzeniu', sum(len(q['i']) for q in parts) // 3)
    # atlas tekstur: do 4 pól po 1024 w jednej warstwie 2048 zmniejszonej do 1024
    use = []; pas = re.compile(o.get('kolo') if o.get('kolo') != '@pas' else '^$'); B = Siatka(); Ko = Siatka(); op = []; rules = [(re.compile(r[0]), *r[1:]) for r in o['r']]; kept = []
    for q in parts:
        m = g.mat(q['mat']); nm = (q['node'].split('/')[-2] + '|' + m['name']).lower(); isk = bool(pas.search(nm)) or (o['f'] in ('r32', 'a4b5', 'sedan') and bool(pas.search(m['name'].lower())))
        r = next((r for r in rules if r[0].search(nm)), (None, 2))
        if not isk and r[1] == '-': continue
        kept.append((q, m, nm, isk, r)); 
        if m['t'] is not None and q['uv'] is not None and m['t'] not in use: use.append(m['t'])
    alf = {t: np.asarray(g.img(t).convert('RGBA'))[..., 3] for t in use}; ims = {t: g.img(t).convert('RGB') for t in use}; plask = {t: np.asarray(ims[t].resize((8, 8), Image.BOX)).reshape(-1, 3).mean(0) for t in use if np.asarray(ims[t].resize((64, 64))).std() < 7}; duze = [t for t in use if t not in plask]
    n = 1 if len(duze) < 2 else 2 if len(duze) <= 4 else 3 if len(duze) <= 9 else 4; SZ = 2048 if len(duze) > 1 else 1024; pole = SZ // n; atl = Image.new('RGB', (SZ, SZ)); gdzie = {}
    for k, t in enumerate(duze[:n * n]): gdzie[t] = (k % n, k // n); atl.paste(ims[t].resize((pole, pole), Image.LANCZOS), (k % n * pole, k // n * pole))
    lak = o.get('lak'); A = np.asarray(atl).astype(float); mask = np.zeros((SZ, SZ))
    if duze and lak is not None:
        if lak == 'auto': # najczęstsza nasycona barwa pierwszej tekstury nadwozia
            bt = next(m['t'] for q, m, nm, isk, r in kept if not isk and r[1] == 0); X = np.asarray(ims[bt].resize((256, 256))).reshape(-1, 3).astype(float); sa = X.max(1) - X.min(1); X = X[sa > max(30, np.percentile(sa, 60))]; lak = np.median(X, 0)
        lak = np.array(lak, float); lk = lak / np.linalg.norm(lak); L = np.linalg.norm(A, axis=2) + 1e-6; cs = (A @ lk) / L; proj = A @ lk / np.linalg.norm(lak); sat = np.ptp(A, 2) / (A.max(2) + 1); th = np.ptp(lak) / lak.max(); mask = np.clip((cs - .955) / .035, 0, 1) * np.clip((sat - th * .45) / (th * .25), 0, 1) * np.clip((L - 6) / 10, 0, 1)
        if o['f'] == 'pakiet': k = gdzie[bt]; keep = np.zeros_like(mask); keep[k[1] * pole:(k[1] + 1) * pole, k[0] * pole:(k[0] + 1) * pole] = 1; mask = mask * keep
        A = A * (1 - mask[..., None]) + mask[..., None] * np.clip(proj, .05, 1.15)[..., None] * 215 # pod lakierem zostaje samo cieniowanie
    for q, m, nm, isk, r in kept:
        t = q['i'].reshape(-1, 3); p = q['p'][t].reshape(-1, 3); nn = (q['n'] if q['n'] is not None else normals(q['p'], t))[t].reshape(-1, 3); part = r[1]; col = np.array(K(r[2]) if len(r) > 2 else srgb(m['c'][:3]) * 255); u = np.full((len(p), 3), 0.)
        if m['t'] in plask: col = np.clip(plask[m['t']] * srgb(m['c'][:3]), 0, 255)
        elif m['t'] in gdzie and len(r) < 3:
            uv = q['uv'][t]; uv = uv - np.floor(uv.mean(1, keepdims=True)); uv = np.clip(uv, .001, .999).reshape(-1, 2); k = gdzie[m['t']]; u = np.stack([(uv[:, 0] + k[0]) / n, (uv[:, 1] + k[1]) / n, np.ones(len(p))], 1); col = srgb(m['c'][:3]) * 255
        if isk: part = 12
        a = np.full(len(p), part); c = np.tile(col, (len(p), 1))
        if u[0, 2] and part in (5, 6): # lampy na wspólnej teksturze: rodzaj z położenia i barwy
            ce = u.reshape(-1, 3, 3).mean(1); T = A[(ce[:, 1] * SZ).astype(int) % SZ, (ce[:, 0] * SZ).astype(int) % SZ]; x = p.reshape(-1, 3, 3)[:, :, 0].mean(1); front = x > (q['p'][:, 0].min() + q['p'][:, 0].max()) / 2 if o['f'] == 'pakiet' else np.full(len(ce), part == 5); red = T[:, 0] > T[:, 1:].max(1) * 1.9; amb = (T[:, 0] > T[:, 2] * 2) & ~red; k = np.where(front, np.where(amb, 8, 5), np.where(red, 6, np.where(amb, 9, 2))); a = np.repeat(k, 3)
        if part == 0 and u[0, 2] and alf[m['t']].min() < 200: # szyby na wspólnej teksturze: przezroczyste piksele
            ce = uv.reshape(-1, 3, 2).mean(1); X = alf[m['t']]; k = X[(ce[:, 1] * X.shape[0]).astype(int), (ce[:, 0] * X.shape[1]).astype(int)] < 200; a = np.repeat(np.where(k, 1, part), 3)
        if o.get('gladko') and o['f'] != 'i30' and not o.get('dwu'): nn = gladkie(p)
        op.append(np.full(len(p), not o.get('op') or bool(re.search(o['op'], nm)))) if isk else None
        (Ko if isk else B).add(p, nn, u, c, a)
    B.zlacz(); Kn = isinstance(Ko.P, list) and len(Ko.P)
    if o['f'] == 'i30' or o.get('dwu'): # ściany podwójne (przód i tył osobno, czasem z innym materiałem): zostaje jedna, lakier przed czernią
        Ko.zlacz(); op = [np.concatenate(op)]
        for X in (B, Ko):
            if X is Ko: Ko.op_ = op[0]
            T3 = X.P.reshape(-1, 3, 3); lo3, hi3 = B.P.min(0), B.P.max(0); mid = (lo3 + hi3) / 2; dz = (T3.mean(1) - mid) / (hi3 - lo3); nr = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); pr = np.where((nr * dz).sum(1) < 0, 2, 0) + np.where(X.A.reshape(-1, 3)[:, 0] == 3, 1, 0); od = np.argsort(pr, kind='stable'); cc = np.round((X.P.reshape(-1, 3, 3).mean(1) - X.P.min(0)) / np.ptp(X.P, 0).max() * 3e4).astype(np.int64) @ np.array([10 ** 12, 10 ** 6, 1]); _, fi = np.unique(cc[od], return_index=True); mk = np.zeros(len(cc), bool); mk[od[fi]] = True; Z = X.maska(mk)
            if X is Ko: op = [np.repeat(op[0][::3][mk], 3)]
            for kk in 'PNUCA': setattr(X, kk, getattr(Z, kk))
            X.N = gladkie(X.P)
    T = B.P.reshape(-1, 3, 3)
    if o.get('pal'): # auto pomalowane paletą barw na teksturze: część z barwy i położenia
        ce = B.U.reshape(-1, 3, 3).mean(1); X = A[(ce[:, 1] * SZ).astype(int), (ce[:, 0] * SZ).astype(int)]; y = T[:, :, 1].mean(1); x = T[:, :, 0].mean(1); y0, y1 = T[..., 1].min(), T[..., 1].max(); x0, x1 = T[..., 0].min(), T[..., 0].max(); hy = (y - y0) / (y1 - y0); fx = (x - x0) / (x1 - x0); v = ce[:, 1]; bar = v > .13; gr = np.ptp(X, axis=1) < 25; dark = X.max(1) < 75
        k = np.where(bar, 0, np.where(gr & dark, np.where((hy > .52), 1, 3), np.where((X[:, 0] > 90) & (X[:, 1] < 40), 6, np.where(gr & (X.max(1) > 150), np.where((fx > .8) & (hy > .3), 5, 4), np.where(gr, 3, np.where(fx > .5, 8, 9)))))); B.A = np.repeat(k, 3); B.C = np.repeat(np.where(k[:, None] == 0, 215, X), 3, 0); B.U[:] = 0
    if o.get('lakj') and duze: A0 = np.asarray(atl).astype(float); mask = np.clip((A0.min(2) - 95) / 40, 0, 1) * np.clip((34 - np.ptp(A0, 2)) / 12, 0, 1); A = A0 * (1 - mask[..., None]) + mask[..., None] * np.clip(A0.mean(2) / np.percentile(A0.mean(2)[mask > .8], 60), .05, 1.15)[..., None] * 215
    if o.get('lakc') and duze: A0 = np.asarray(atl).astype(float); mask = np.clip((46 - A0.max(2)) / 12, 0, 1); A = A0 * (1 - mask[..., None]) + mask[..., None] * 208
    if o.get('szt'):
        A0 = np.asarray(atl).astype(float); h0, jas_, nb = o['szt']; tt = B.P.reshape(-1, 3, 3); uc = B.U.reshape(-1, 3, 3).mean(1); y0, y1 = tt[..., 1].min(), tt[..., 1].max(); X = A0[np.clip(uc[:, 1] * SZ, 0, SZ - 1).astype(int), np.clip(uc[:, 0] * SZ, 0, SZ - 1).astype(int)]; hy = (tt[..., 1].mean(1) - y0) / (y1 - y0); nr = np.cross(tt[:, 1] - tt[:, 0], tt[:, 2] - tt[:, 0]); bok = np.abs(nr[:, 1]) < .93 * np.linalg.norm(nr, axis=1)
        sz = (hy > h0) & (hy < .95) & (X.max(1) < jas_) & (X[:, 2] - X[:, 0] > nb) & bok & (B.U[::3, 2] > 0) & np.isin(B.A[::3], o.get('sztk', (2, 3))); B.A = np.repeat(np.where(sz, 1, B.A[::3]), 3); s3 = np.repeat(sz, 3); B.U[s3] = 0; B.C[s3] = 24; print(name, 'szyby z tekstury', int(sz.sum()), 'z', len(sz))
    if o.get('nl'):
        tt = B.P.reshape(-1, 3, 3).mean(1); lo_, hi_ = B.P.min(0), B.P.max(0); q_ = (tt - lo_) / (hi_ - lo_); a3 = B.A[::3]; low = (a3 == 1) & (q_[:, 1] < .56); B.A = np.repeat(np.where(low & (q_[:, 0] > .8), 5, np.where(low & (q_[:, 0] < .2), 6, a3)), 3)
    if o.get('kolo') == '@pas': # koła zlane z nadwoziem: wycina walce wokół osi
        lo, hi = T.min((0, 1)), T.max((0, 1)); L = hi[0] - lo[0]; ce = T.mean(1); xs = []
        for q in (1, -1):
            low = B.P[B.P[:, 1] < lo[1] + L * .004]; h = low[(low[:, 0] - (lo[0] + hi[0]) / 2) * q > 0]; xs.append((h[:, 0].min() + h[:, 0].max()) / 2)
        rr = o.get('rk', .0735) * L; zc = (lo[2] + hi[2]) / 2; m = np.zeros(len(T), bool)
        for x in xs:
            m |= (np.hypot(T[..., 0] - x, T[..., 1] - lo[1] - rr).max(1) < rr * 1.03) & (abs(T[..., 2] - zc).min(1) > (hi[2] - lo[2]) * o.get('zk', .27)) & (np.ptp(T[..., 2], axis=1) < (hi[2] - lo[2]) * .3)
        Ko = B.maska(m); Ko.A[:] = 12; B = B.maska(~m)
    elif isinstance(Ko.P, list): Ko.zlacz()
    if o.get('wl') and o.get('kolo') != '@pas': # bez zabłąkanych kawałków o materiale opony poza kołami
        lo, hi = B.P.min(0), B.P.max(0); L_ = hi[0] - lo[0]; ct = Ko.P.reshape(-1, 3, 3).mean(1); y0_ = np.percentile(ct[:, 1], .2); mk_ = ct[:, 1] < y0_ + L_ * .155
        for fr in (0, 1): h_ = (ct[:, 0] > (lo[0] + hi[0]) / 2) == fr; mk_ &= ~h_ | (abs(ct[:, 0] - np.median(ct[h_ & mk_, 0])) < L_ * .08)
        mk_ &= abs(ct[:, 2] - (lo[2] + hi[2]) / 2) > (hi[2] - lo[2]) * .24; Ko = Ko.maska(mk_); op = [np.concatenate(op)[np.repeat(mk_, 3)]] if o.get('op') else op
    if o.get('op'):
        op = np.concatenate(op)[::3]; kt = Ko.P.reshape(-1, 3, 3).mean(1); xm = (kt[op][:, 0].min() + kt[op][:, 0].max()) / 2; ok = op.copy()
        for fr in (0, 1):
            t = kt[op & ((kt[:, 0] > xm) == fr)]; cc = (t.min(0) + t.max(0)) / 2; ok |= np.hypot(kt[:, 0] - cc[0], kt[:, 1] - cc[1]) < np.ptp(t[:, 1]) * .42
        Ko = Ko.maska(ok); Ko.op = op[ok]
    allp = B.P; lo, hi = allp.min(0), allp.max(0); sc = o['L'] / (hi[0] - lo[0]); kp = Ko.P; gy = kp[:, 1].min(); of = np.array([(lo[0] + hi[0]) / 2, gy, (lo[2] + hi[2]) / 2 if o['f'] != 'corsa' else (kp[:, 2].min() + kp[:, 2].max()) / 2])
    for q in (B, Ko): q.P = (q.P - of) * sc
    # koła: przód/tył, prawe
    kt = Ko.P.reshape(-1, 3, 3).mean(1); xm = (Ko.P[:, 0].min() + Ko.P[:, 0].max()) / 2; ax = []; tr = []; kolo = None
    for fr in (1, 0):
        m = (kt[:, 0] > xm) == bool(fr)
        for zz in (1, -1):
            mm = m & (kt[:, 2] * zz > 0); w = Ko.maska(mm)
            if not len(w.P): continue
            lw, hw_ = w.P.min(0), w.P.max(0)
            ax.append((fr, (lw[0] + hw_[0]) / 2, (hw_[1] - lw[1]) / 2, abs(lw[2] + hw_[2]) / 2))
            if fr == 0 and zz == 1: kolo = w; opk = Ko.op[mm] if o.get('op') else None; kc = np.array([(lw[0] + hw_[0]) / 2, (lw[1] + hw_[1]) / 2, (lw[2] + hw_[2]) / 2])
    if kolo is None: raise SystemExit(name + ': brak kół')
    f = [a for a in ax if a[0]]; b = [a for a in ax if not a[0]]; xf, xr = np.mean([a[1] for a in f]), np.mean([a[1] for a in b]); rad = np.mean([a[2] for a in b]); tz = np.mean([a[3] for a in ax])
    kolo.P = (kolo.P - kc) * (.331 / rad); rr = np.hypot(kolo.P[:, 0], kolo.P[:, 1]); q3 = rr.reshape(-1, 3); tyr = (q3.mean(1) > .331 * .69) | (q3.max(1) > .331 * .93) if not o.get('op') else opk; tex = kolo.U[:, 2].reshape(-1, 3)[:, 0] > 0; kolo.A = np.repeat(np.where(tyr, 11, 12), 3); jas = kolo.C.reshape(-1, 3, 3).mean((1, 2)); 
    kc_ = np.where(tyr[:, None], np.where(tex[:, None], 255, 26), np.where((jas > 60)[:, None], np.where(tex[:, None], 205, 138), 24)); kolo.C = np.repeat(kc_, 3, 0).astype(float); print(name, 'opony', int(tyr.sum()), 'felgi', int((~tyr).sum()), 'jasne', int((jas > 60).sum()), 'tekstura', int(tex.sum()))
    if tex.any() and tyr.any():
        uu = kolo.U.reshape(-1, 3, 3)[tyr].mean(1); lum = np.median(A[(uu[:, 1] * SZ).astype(int) % SZ, (uu[:, 0] * SZ).astype(int) % SZ].mean(1)); kolo.C[np.repeat(tyr & tex, 3)] *= min(1, 48 / max(lum, 1))
    if o.get('pal'): kolo.U[np.repeat(tyr, 3)] = 0; kolo.C[np.repeat(tyr, 3)] = 26
    out = kolo.P.reshape(-1, 3, 3)[..., 2].mean(1) > -.02; kolo = kolo.maska(out | tyr) # widać tylko stronę zewnętrzną
    if o.get('n2p'): from widok import napraw, normalne, bez_znakow; B, zn_ = bez_znakow(B, o['L']) if o.get('znak', 1) else (B, 0); print(name, 'znaczki', zn_); B = napraw(B, name); print(name, 'normalne policzone na nowo: %.0f%%' % (normalne(B, gladkie) * 100))
    if o.get('n2p') and o.get('kant'): B.N = gladkie(B.P, .78)
    # lampy według położenia, znaki marek (osobne kawałki siatki w całości w wyznaczonych polach) usunięte
    xt = np.repeat(B.P.reshape(-1, 3, 3)[..., 0].mean(1), 3); B.A = np.where((xt < 0) & np.isin(B.A, (5, 14)), 6, np.where((xt > 0) & np.isin(B.A, (6, 9)), np.where(B.A == 9, 8, 2), B.A))
    if o.get('n2p'): from widok import lampy as klosze, szklane_lampy, linie_drzwi; hi_ = np.percentile(B.P[abs(B.P[:, 2]) < .5][:, 1], 99.5); print(name, 'lampy ze szkła', szklane_lampy(B, hi_, o['L'])); c_ = B.P.reshape(-1, 3, 3).mean(1); ty_ = o.get('tyl', (9, 9, 9)); B.A = np.where(np.repeat((c_[:, 0] < -o['L'] * .365) & (c_[:, 1] > ty_[0]) & (c_[:, 1] < ty_[1]) & (abs(c_[:, 2]) > ty_[2]), 3) & (np.isin(B.A, (1, 2, 3)) | ((B.U[:, 2] > 0) & np.repeat(A[(B.U.reshape(-1, 3, 3).mean(1)[:, 1] * SZ).astype(int) % SZ, (B.U.reshape(-1, 3, 3).mean(1)[:, 0] * SZ).astype(int) % SZ].max(1) < 70, 3))), 6, B.A)
    if o.get('czysto'): y0, y1, z1 = o['czysto']; w_ = np.repeat((c_[:, 0] < -o['L'] * .42) & (c_[:, 1] > y0) & (c_[:, 1] < y1) & (abs(c_[:, 2]) < z1), 3) & (B.A == 0); B.U[w_] = 0; B.C[w_] = 215
    if o.get('listwa'): z0_, y0_, y1_ = o['listwa']; t_ = B.P.reshape(-1, 3, 3); q_ = t_.mean(1); w_ = np.repeat((B.A[::3] == 4) & (q_[:, 0] > o['L'] * .36) & (abs(q_[:, 2]) > z0_) & (q_[:, 1] > y0_) & (q_[:, 1] < y1_), 3); print(name, 'listwa LED', int(w_.sum() // 3)); B.A[w_] = 5; B.U[w_] = 0; B.C[w_] = 210
    if o.get('dachcz'): t_ = B.P.reshape(-1, 3, 3); n_ = np.cross(t_[:, 1] - t_[:, 0], t_[:, 2] - t_[:, 0]); n_ /= np.linalg.norm(n_, axis=1, keepdims=True) + 1e-12; g_ = B.P[B.A == 1]; w_ = np.repeat((c_[:, 1] > hi_ * .90) & (n_[:, 1] > .6) & (c_[:, 0] > -.95) & (c_[:, 0] < .75), 3) & (B.A == 0); B.A[w_] = 4; B.C[w_] = 7; B.U[w_] = 0
    if o.get('biel'): k_ = B.U.reshape(-1, 3, 3).mean(1); X_ = A[(k_[:, 1] * SZ).astype(int) % SZ, (k_[:, 0] * SZ).astype(int) % SZ]; M_ = mask[(k_[:, 1] * SZ).astype(int) % SZ, (k_[:, 0] * SZ).astype(int) % SZ]; w_ = np.repeat((X_.min(1) > 120) & (M_ < .4), 3) & (B.A == 0); B.U[w_] = 0; B.C[w_] = 215
    if o.get('krata'): t_ = B.P.reshape(-1, 3, 3); pl_ = np.linalg.norm(np.cross(t_[:, 1] - t_[:, 0], t_[:, 2] - t_[:, 0]), axis=1) / 2; m_ = np.any([(c_[:, 0] > o['L'] * .36) & (c_[:, 1] > y0) & (c_[:, 1] < y1) & (abs(c_[:, 2]) < z1) for y0, y1, z1 in o['krata']], 0) & (pl_ < .0016); B.A = np.where(np.repeat(m_, 3) & np.isin(B.A, (0, 2, 4)), 3, B.A); B.C[np.repeat(m_, 3)] = 16; B.U[np.repeat(m_, 3)] = 0
    if o.get('n2p'): la_ = np.isin(B.A, (5, 6, 14)); B.U[la_] = 0; B = klosze(B, name, hi_, np.percentile(abs(B.P[B.A == 0][:, 2]), 96), o['L'] / 2, o.get('kl')); from widok import klosze_uv; o['wk'] = klosze_uv(B); o['li'] = linie_drzwi(B, hi_, o['lin'] == 2) if o.get('lin') else None
    if not o.get('n2p') and name not in ('dostawczy',):
        from widok import klosze_uv; la_ = np.isin(B.A, (5, 6, 14)); B.U[la_] = 0; o['wk'] = klosze_uv(B)
    if name == 'liftback': yt = np.repeat(B.P.reshape(-1, 3, 3)[..., 1].mean(1), 3); zt = np.repeat(abs(B.P.reshape(-1, 3, 3)[..., 2]).mean(1), 3); B.A = np.where((B.A == 3) & (xt > .85) & (xt < 2) & (yt > .42) & (zt > .72), 0, B.A)
    if ZNAKI.get(name):
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc_
        _, iv = np.unique(np.round(B.P * 2000).astype(np.int64) @ np.array([10 ** 10, 10 ** 5, 1]), return_inverse=True); iv = iv.ravel(); t = iv.reshape(-1, 3); nv = iv.max() + 1; e = np.concatenate([t[:, :2], t[:, 1:]]); _, lb = cc_(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (nv, nv)), directed=False); L3 = lb[iv]; nl = lb.max() + 1; mn = np.full((nl, 3), 9.); mx = np.full((nl, 3), -9.); np.minimum.at(mn, L3, B.P); np.maximum.at(mx, L3, B.P); zl = np.zeros(nl, bool)
        for sg, y0, y1, z0, z1 in ZNAKI[name]: zl |= (np.where(sg > 0, mn[:, 0], -mx[:, 0]) > o['L'] * .3) & (mn[:, 1] > y0) & (mx[:, 1] < y1) & (mn[:, 2] > z0) & (mx[:, 2] < z1)
        zlt = zl[L3].reshape(-1, 3)[:, 0]
        if o.get('ostro'):
            Q3 = B.P.reshape(-1, 3, 3)
            for sg, y0, y1, z0, z1 in ZNAKI[name]: zlt |= (Q3[..., 0].min(1) * sg > o['L'] * .3 if sg > 0 else -Q3[..., 0].max(1) > o['L'] * .3) & (Q3[..., 1].min(1) > y0) & (Q3[..., 1].max(1) < y1) & (Q3[..., 2].min(1) > z0) & (Q3[..., 2].max(1) < z1) & (B.A.reshape(-1, 3)[:, 0] != 0)
        print(name, 'znaki:', int(zlt.sum()), 'trójkątów'); B = B.maska(~zlt)
    if name == 'suv' and duze:
        c3 = B.P.reshape(-1, 3, 3); uu = B.U.reshape(-1, 3, 3)
        for sg, y0, y1, z0, z1 in ZNAKI[name]:
            m = (c3[..., 0].mean(1) * sg > o['L'] * .3) & (c3[..., 1].min(1) < y1) & (c3[..., 1].max(1) > y0) & (c3[..., 2].min(1) < z1) & (c3[..., 2].max(1) > z0) & (uu[:, 0, 2] > 0); im_ = Image.new('L', (SZ, SZ)); dr = ImageDraw.Draw(im_); 
            for q3, u3 in zip(c3[m], uu[m, :, :2]): # rzut pola znaku na teksturę: przycięcie trójkąta do pola
                poly = [(p[1], p[2], *u) for p, u in zip(q3, u3)]
                for ax_, lim, s_ in ((0, y0, 1), (0, y1, -1), (1, z0, 1), (1, z1, -1)):
                    nw = []
                    for a_, b_ in zip(poly, poly[1:] + poly[:1]):
                        ia, ib = (a_[ax_] - lim) * s_ >= 0, (b_[ax_] - lim) * s_ >= 0
                        if ia: nw.append(a_)
                        if ia != ib: t_ = (lim - a_[ax_]) / (b_[ax_] - a_[ax_]); nw.append(tuple(v + (w_ - v) * t_ for v, w_ in zip(a_, b_)))
                    poly = nw
                    if len(poly) < 3: break
                if len(poly) > 2: dr.polygon([(p[2] * SZ, p[3] * SZ) for p in poly], fill=255, outline=255)
            k = np.asarray(im_) > 0
            if k.any(): lum = A.sum(2); ciem = k & (lum <= np.percentile(lum[k], 45)); jm = lum[k].mean(); A[k] = np.median(A[ciem], 0) if mask[k].mean() < .4 else np.median(A[k & (mask > .8)], 0); mask[k] = 1. * (mask[k].mean() >= .4)
    # tablice: promień wzdłuż osi auta, najdalszy punkt nadwozia pod tablicą
    T = B.P.reshape(-1, 3, 3); tab = []; zc = -.43 if name == 'dostawczy' else 0
    for sg, y in zip((1, -1), TAB[name]):
        x = -9; off = zc if sg < 0 else 0
        for yy in (y - .05, y, y + .05):
            for zz in (-.25, -.12, 0, .12, .25):
                a, b, c = [T[:, k, 1:] - [yy, zz + off] for k in range(3)]; cr = lambda p, q: p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]; w0, w1, w2 = cr(b, c), cr(c, a), cr(a, b); ar = w0 + w1 + w2; k = (abs(ar) > 1e-9) & (((w0 >= 0) & (w1 >= 0) & (w2 >= 0)) | ((w0 <= 0) & (w1 <= 0) & (w2 <= 0)))
                if k.any(): x = max(x, ((w0[k] * T[k, 0, 0] + w1[k] * T[k, 1, 0] + w2[k] * T[k, 2, 0]) / ar[k] * sg).max())
        tab.append([sg * (x + .008 + (o.get('tx', 0) if sg > 0 else 0)) if x > 0 else sg * o['L'] / 2, y, off])
    if o.get('panele'): from widok import czyste_blachy; B = czyste_blachy(B)
    if o.get('podkl'): # ciemna podszewka pod blachą: przez szczeliny drzwi i maski nie widać tła
        q_ = B.maska(B.A[::3] == 0); q_, i_ = lod1(q_, 12000, .003); D_ = Siatka(); j_ = i_.reshape(-1, 3).ravel()
        for x_ in 'PNUCA': setattr(D_, x_, getattr(q_, x_)[j_].copy())
        D_.P = D_.P - D_.N * .024; D_.A[:] = 3; D_.C[:] = 6; D_.U[:] = 0
        for x_ in 'PNUCA': setattr(B, x_, np.concatenate([getattr(B, x_), getattr(D_, x_)]))
    wn = B.A.reshape(-1, 3)[:, 0] == 13; Wn = B.maska(wn); N = B.maska(~wn)
    bh, ih = lod1(N, 48000, .0007); ih, bh = (ih, bh) if len(ih) < 95000 * 3 else lodn(N, 60000, .002)[::-1]; b0, i0 = lodn(N, 17000, .003) if o.get('n2p') else lod(N, BUD['n0'], .004); b1, i1 = lodn(N, 4300, .02) if o.get('n2p') else lod(N, BUD['n1'], .02); b2, i2 = (lodn if o.get('n2p') else lod)(N.maska(np.isin(N.A.reshape(-1, 3)[:, 0], (0, 1, 3, 5, 6, 2))), BUD['n2'], .03); (k0, j0), (k1, j1) = (kolo_wl(kolo, o['wl'], o.get('wlc'))) if o.get('wl') else [(lambda r: (r[0], r[1][:1500]))(lod1(kolo, 500, .05, 1))] * 2 if o.get('n2p') else (lod(kolo, BUD['k0'], .01), lod(kolo, BUD['k1'], .05)); w0 = lod(Wn, BUD['w0'], .01) if wn.any() else None
    from widok import cien_szczelin
    (bh, ih), (b0, i0), (b1, i1), (b2, i2) = [cien_szczelin(*q_, N.maska(N.A[::3] != 4).P if o.get('chrombez') else N.P) for q_ in ((bh, ih), (b0, i0), (b1, i1), (b2, i2))]
    if o.get('chrombez'): # listwy drzwi leżą na blasze: bez cienia szczeliny na samej listwie
        for q_ in (bh, b0, b1, b2): x_ = q_.P[:, 0] + 1.38; q_.O[(abs(q_.P[:, 1] - (.6185 - .06 * x_)) < .032) & (abs(q_.P[:, 2]) > .8) & (x_ > .45) & (x_ < 2.28)] = 0
    # lampy, fotel kierowcy
    def lampa(ps, sg):
        q = N.P[np.isin(N.A, ps) & (N.P[:, 0] * sg > 0)]
        if not len(q): return [sg * o['L'] / 2 * .95, .7, .6]
        return [float(q[:, 0].max() if sg > 0 else q[:, 0].min()), float(np.median(q[:, 1])), float(np.median(abs(q[:, 2])))]
    fl, rl = lampa([5, 14, 8], 1), lampa([6, 7], -1); H = float(np.percentile(N.P[N.A == 0][:, 1] if not o.get('n2p') else N.P[abs(N.P[:, 2]) < .5][:, 1], 99.7)); sz = N.P[(N.A == 1) & (N.P[:, 1] > H * .62)]; hw = float(np.percentile(abs(N.P[N.A == 0][:, 2]), 97 if o['f'] != 'ducato' else 93)); x0, x1 = float(np.percentile(sz[:, 0], 1)), float(np.percentile(sz[:, 0], 99))
    hw = o.get('hw', hw); meta = dict(wheels=[xf, xr, rad, tz], hl=o['L'] / 2, hw=hw, seat=[x1 - (1.15 if o['L'] > 4 else .95) if o['f'] != 'ducato' else x1 - 1.0, H * .8, hw * .42, 1 if o['f'] == 'ducato' else 2], lamps=[fl[0], fl[1], fl[2], rl[0], rl[1], rl[2]], top=H, belt=float(np.percentile(sz[:, 1], 3)), szyba=[x0, x1], tab=tab, **(dict(klo=o['wk']) if o.get('wk') else {}), **(dict(lin=o['li']) if o.get('li') else {}), **(dict(wl=1) if o.get('wl') else {}))
    meta = json.loads(json.dumps(meta), parse_float=lambda v: round(float(v), 3)); img = None
    if duze: img = np.concatenate([np.clip(A, 0, 255), 255 - mask[..., None] * 155], 2).astype(np.uint8) # maska lakieru w kanale przezroczystości: 255 zwykła tekstura, 100 lakier
    return name, meta, (bh, ih), (b0, i0), (b1, i1), (b2, i2), (k0, j0), (k1, j1), w0, img, round(time.time() - T0, 1)

def probuj(a):
    try: return zrob(a)
    except BaseException: import traceback; return a[0], None, traceback.format_exc()[-700:], None, None, 0

def main():
    sel = sys.argv[2:] or list(AUTA); kat = HERE + '/../data/auta/'; os.makedirs(kat, exist_ok=True); os.makedirs(HERE + '/../assets/auta', exist_ok=True)
    wy = HERE + '/../src/wymiary.json'; WY = json.load(open(wy)) if os.path.exists(wy) else {}
    with Pool(3) as pool:
        for name, meta, *L, w0, img, t in pool.imap_unordered(probuj, [(k, AUTA[k]) for k in sel]):
            if meta is None: print(name, 'BŁĄD', L[0]); continue
            bufs = []; off = 0; head = dict(**meta, lods=[], kolo=[], tex=int(img is not None))
            def pack(m, i):
                nonlocal off
                n = len(m.P); q = np.zeros(n, np.dtype([('p', '<i2', 3), ('a', 'u1'), ('l', 'u1'), ('n', 'i1', 3), ('x', 'u1'), ('c', 'u1', 3), ('y', 'u1'), ('u', '<u2', 2)])); q['p'] = np.round(m.P * 5000); q['a'] = m.A; q['l'] = m.U[:, 2] > 0; q['x'] = np.round(255 * np.clip(getattr(m, 'O', np.zeros(n)), 0, 1)); q['n'] = np.round(m.N * 127); q['c'] = np.clip(m.C, 0, 255); q['u'] = np.round(m.U[:, :2] * 65535)
                ix = i.astype('<u2') if n < 65536 else i.astype('<u4'); h = dict(n=n, c=len(i), v=off, w=ix.itemsize); b = q.tobytes(); bufs.append(b); off += len(b); h['i'] = off; b = ix.tobytes(); b += b'\0' * (-len(b) % 4); bufs.append(b); off += len(b); return h
            head['lods'] = [pack(*l) for l in L[:4]]; head['kolo'] = [pack(*L[4]), pack(*L[5])]
            if w0: head['wn'] = pack(*w0)
            if name in AUTA2: WY[name] = [*meta['wheels'], meta['hl'], meta['hw'], meta['top'], *meta['seat'][:3]]
            h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); z = gzip.compress(struct.pack('<I', len(h)) + h + b''.join(bufs), 9, mtime=0); open(kat + name + '.bin.gz', 'wb').write(z)
            if img is not None: Image.fromarray(img).save(HERE + f'/../assets/auta/{name}.webp', quality=88, method=6)
            print(name, len(z) // 1024, 'KB', 'nadwozie', *[l['c'] // 3 for l in head['lods']], 'koło', head['kolo'][0]['c'] // 3, head['kolo'][1]['c'] // 3, 'wnętrze', head.get('wn', {}).get('c', 0) // 3, {k: meta[k] for k in ('wheels', 'hw', 'seat', 'lamps', 'top')}, t, 's', flush=True)
    json.dump(dict(sorted(WY.items())), open(wy, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
