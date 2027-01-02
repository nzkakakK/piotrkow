"""Ujednolica modele GLB różnych autorów do jednego opisu dla tools/auta.py: materiał dostaje nazwę „część_RRGGBB”.
Użycie: python tools/gotowe/standard.py <katalog z id/m.glb> <katalog wyjścia> [id ...]. Potem: tools/auta.py <katalog wyjścia> id ...
Reguła: (wzorzec na „węzeł|materiał”, część, barwa albo None, warunek (f, y, s) albo None). f: 0 tył, 1 przód; y: 0 dół, 1 góra; s: 0 środek, 1 bok.
Części: lak szy czer chr ref tyl stop kier klo opo fel; „-” pomija; „lampa” rozpoznaje rodzaj z barwy i położenia; „mat” tworzywo albo chrom z jasności; „kolo” opona i felga z promienia."""
import sys, os, re, json, struct; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from glb import G
N = None
AUTA = {
 'm3e30': dict(os='+z', r=[('rubber', 'opo', N, N), (r'\.009$', 'fel', N, 'kolo'), ('nothing|brake', '-', N, 'kolo'), (r'\.009$', 'chr', '#b4b7ba', N), ('brake|interior|016$|024$|019$|020$|021$|025$', '-', N, N), (r'\.001$', 'lak', N, N), (r'\.005$', 'szy', N, N), (r'\.01[1]$|\.022$|material$', 'klo', N, N), (r'\.014$', 'tyl', '#a01410', N), (r'\.015$', 'kier', '#d8700f', N), (r'\.01[237]$', 'ref', '#e6e8ea', lambda f, y, s: f > .5), (r'\.01[237]$', 'tyl', '#c9ccce', N), (r'\.026$|\.007$', 'chr', '#c4c7ca', N), ('.', 'czer', '#111214', N)]),
 'p911': dict(os='+z', r=[(r'^circle.*\.008$', 'opo', N, N), ('^circle', 'fel', N, N), (r'cube\.00[567]', '-', N, N), (r'\.001$', 'lak', N, N), (r'\.014$', 'szy', N, N), (r'\.010$', 'ref', '#e6e8ea', N), (r'\.007$', 'chr', '#c4c7ca', lambda f, y, s: y > .5), (r'\.007$', 'ref', '#e6e8ea', N), (r'\.011$', 'kier', '#c8660c', N), (r'\.013$', 'kier', '#d8700f', lambda f, y, s: y > .28 and s > .5), (r'\.013$', 'klo', N, N), (r'\.006$', 'tyl', '#a01410', N), (r'\.003$', 'tyl', '#7c120f', N), (r'\.012$', 'tyl', '#c9ccce', N), ('.', 'czer', '#111214', N)]),
 'mx5': dict(os='+z', r=[(r'\.014$', 'opo', N, N), (r'\.01[57]$', 'fel', N, N), (r'\.002$', 'lak', N, N), (r'\.013$', 'chr', '#c4c7ca', N), (r'\.012$', 'lampa', N, N), (r'\.010$', 'szy', N, N), (r'007\|material\.00[89]$', 'ref', '#e6e8ea', N), (r'\.004$', '-', N, N), (r'cube\.001\|material\.001$', 'czer', '#1a1a1d', N), ('.', 'czer', '#111214', N)]),
 'a45amg': dict(os='-z', r=[('rubber', 'opo', N, N), (r'wheel\.001', 'fel', N, N), ('chrome', 'fel', '#b9bcbe', 'kolo'), ('brake|caliper|nothing', '-', N, 'kolo'), ('brake|caliper|015$', '-', N, N), ('main_color', 'lak', N, N), ('light_glass$', 'klo', N, lambda f, y, s: f > .8 and y < .58), ('^[^|]*\\|light_glass$', 'szy', N, N), ('backlight_glass3', 'tyl', '#5a0d0c', N), ('backlight_glass2', 'klo', N, N), ('backlight_glass$', 'tyl', '#c9ccce', N), (r'\.013$', 'tyl', '#b0140f', N), (r'\.021$', 'tyl', '#c9ccce', N), (r'light_chrome$', 'chr', '#c4c7ca', lambda f, y, s: y > .6), (r'light_chrome$', 'ref', '#dfe2e4', lambda f, y, s: f > .5), (r'light_chrome$', 'tyl', '#8c1512', N), (r'\.009$', 'ref', '#e6e8ea', N), ('mirror|chrome', 'chr', '#c4c7ca', N), ('.', 'czer', '#0f1012', N)]),
 'rx7': dict(os='+z', r=[('wheel', 'kolo', N, N), (r'cube\.00[46]|torus|cube\.005', '-', N, lambda f, y, s: f < .75 and y > .2), ('car_body', 'lak', N, N), ('headlight_textures', 'lampa', N, N), ('glasswindow', 'klo', N, lambda f, y, s: f > .9 or (f < .1 and y < .7)), ('glasswindow', 'szy', N, N), ('chrome', 'tyl', '#a31611', lambda f, y, s: f < .1 and y > .5), ('chrome', 'ref', '#e6e8ea', lambda f, y, s: f > .9), ('chrome', 'chr', '#b4b7ba', N), ('intercooler', 'czer', '#3a3b3d', N), ('.', 'czer', '#111214', N)]),
 'r8v10': dict(os='+z', r=[('tire', 'opo', N, N), (r'\|material$', 'fel', N, N), (r'\|wheel$|caliper|license', '-', N, N), (r'\|body', 'lak', N, N), (r'\|glass', 'klo', N, lambda f, y, s: (f > .8 or f < .1) and y < .66), (r'\|glass', 'szy', N, N), ('white_lights', 'ref', '#e6e8ea', lambda f, y, s: f > .5), ('white_lights', 'tyl', '#b0140f', N), ('red_lights', 'tyl', '#b0140f', N), ('tail light.*chrome', 'tyl', '#8c1512', N), ('chrome', 'chr', '#b4b7ba', N), ('cylinder.005', '-', N, N), ('carbon', 'czer', '#1d1e20', N), ('.', 'czer', '#101113', N)]),
 'broadway': dict(os='-z', wez='^(broadway_5|tire3_tire_0.00[3478]_[6-9])$', r=[(r'\|hoodcap|\|tire$', 'fel', N, N), (r'\|tire', 'opo', N, N), ('seats|interior|plate', '-', N, N), ('car_paint', 'lak', N, N), ('lights', 'lampa', N, N), ('window', 'szy', N, N), ('metal', 'chr', '#8e9296', N), ('mirror', 'chr', '#c4c7ca', N), ('.', 'mat', N, N)]),
 'tesla3': dict(os='+z', r=[('tirerubber', 'opo', N, N), ('tire_rims|silver', 'fel', N, 'kolo'), ('breaks|interior|suade|wood|plate|carbrand|white', '-', N, N), ('carpaint', 'lak', N, N), ('glassdark', 'klo', N, lambda f, y, s: f < .08 and y < .74 and s > .3), ('glass', 'klo', N, lambda f, y, s: (f > .84 and y < .62) or y < .4), ('glass', 'szy', N, N), ('redlight', 'tyl', '#b0140f', N), ('orange', 'kier', '#d8700f', N), ('innerlights', 'ref', '#e6e8ea', lambda f, y, s: f > .5), ('innerlights', 'tyl', '#a31611', N), ('blackwash', '-', N, lambda f, y, s: f < .06 and .42 < y < .62 and s < .22), ('innerlightm|silver|mirror', 'chr', '#aeb1b4', N), ('tire_rims', 'fel', N, N), ('.', 'czer', '#101113', N)]),
 'w212e': dict(os='-z', r=[('tires', 'opo', N, N), ('wheels', 'fel', N, N), ('salon|leather|inside|brakes', '-', N, N), ('mat_body', 'lak', N, N), ('lights_glass', 'klo', N, N), ('mat_lights', 'lampa', N, N), ('mat_glass', 'szy', N, N), ('chrome', 'chr', '#b9bcbe', N), ('.', 'czer', '#121315', N)]),
 'astrag': dict(os='-x', r=[('stahlfelge', 'fel', N, N), (r'cylinder(\.001)?\|material\.003', 'opo', N, N), ('^inside|^seats|kennzeichen', '-', N, N), ('uvgrid', 'lak', N, N), ('fenster', 'szy', N, N), ('abdeckung', 'klo', N, N), ('lampe_hinten|rear_light_inside', 'tyl', '#a31611', N), ('leuchte', 'lampa', N, N), ('blinker_nebel|headlight_blinker\\|dark', 'lampa', N, N), ('chrom', 'ref', '#dfe2e4', lambda f, y, s: f > .85), ('lampglass', 'klo', N, N), ('abgas|chrome', 'chr', '#8e9296', N), ('.', 'mat', N, N)]),
 'passatb5': dict(os='+z', r=[('wheel .*wheel', 'kolo', N, N), ('interior|plate', '-', N, N), (r'\|paint', 'lak', N, N), ('red_lights', 'stop', '#a01410', lambda f, y, s: y > .7), ('red_lights', 'tyl', '#a01410', N), ('light_wht', 'ref', '#e6e8ea', lambda f, y, s: f > .5), ('light_wht', 'tyl', '#c9ccce', N), ('light_orange', 'kier', '#d8700f', N), ('shades', 'klo', N, N), ('glass', 'szy', N, N), ('.', 'mat', N, N)]),
 'polonez': dict(os='+z', r=[('wheel .*wheel', 'kolo', N, N), ('interior|plate|logo', '-', N, N), ('_paint', 'lak', N, N), ('_lights', 'lampa', N, N), ('glass', 'szy', N, N), ('.', 'mat', N, N)]),
 'e34': dict(os='+z', r=[('rubber', 'opo', N, 'kolo'), ('aluminium', 'fel', N, N), ('interior|seats|plate|emblem|cutter', '-', N, N), ('red_paint', 'lak', N, N), ('glass', 'szy', N, N), ('headlight|fog', 'ref', '#e6e8ea', N), ('tail_l', 'tyl', '#a01410', N), ('orange', 'kier', '#d8700f', N), ('chrom|reflector', 'chr', '#c4c7ca', N), ('exhaust', 'chr', '#8e9296', N), ('steel', '-', N, N), ('.', 'czer', '#121315', N)]),
 'r5alpine': dict(os='+z', r=[('^pneu', 'opo', N, N), ('^jantev', 'fel', N, N), ('lisse|sieges|filet|joint|palmwood|manivelle|^torus|noir_moyen|plaque|chrome_0|mat\\.8$', '-', N, N), (r'\|base', 'lak', N, N), (r'\|mat\.2_0', 'szy', N, N), (r'\|mat\.1_2', 'ref', '#e6e8ea', N), (r'\|mat_0', 'lampa', N, N), (r'\|mat\.7$', 'ref', '#e6e8ea', N), ('material_22', 'kier', '#d8700f', N), (r'mat\.4_0', 'tyl', '#a01410', N), ('mon_ch|chrome|mat\\.10|mat\\.5$', 'chr', '#b9bcbe', N), ('.', 'czer', '#121315', N)]),
 # samo nadwozie: wnętrze i resztki innych aut z pliku są pomijane, koła bierze się z gry
 'laguna3ph': dict(os='+z', wez='^(object_|tire-low)', r=[('^tire-low', 'opo', N, N), ('.', '-', N, lambda f, y, s: y > .43), ('seat|noir|ciel|plastique|interi|moteur|etk|hppyey|rpm|kmh|material|exterieur|baguette|ext_lag|[|]laguna3$|cphong[45]sg', '-', N, N), ('cphong1sg', 'lak', N, N), ('cphong3sg', 'klo', N, lambda f, y, s: f > .87 and y < .26), ('cphong3sg', 'szy', N, N), ('cphong9sg', 'tyl', '#a01410', N), ('reverse|glace', 'tyl', '#c9ccce', N), ('signal|cphong10', 'kier', '#d8700f', N), ('cphong8sg|laguna_chrome|headlight', 'ref', '#dfe2e4', lambda f, y, s: f > .85 and y < .27), ('cphong8sg', 'tyl', '#8c1512', N), ('chrome|mirror', 'chr', '#b9bcbe', N), ('.', 'czer', '#121315', N)]),
}
def rob(k, we, wy):
    o = AUTA[k]; g = G(f'{we}/{k}/m.glb'); P = g.parts(); nazwa = lambda q: (q['node'].split('/')[-2] + '|' + g.mat(q['mat'])['name']).lower()
    if o.get('wez'): P = [q for q in P if re.search(o['wez'], q['node'].split('/')[-2].lower())]
    lo, hi = np.min([q['p'].min(0) for q in P], 0), np.max([q['p'].max(0) for q in P], 0); ax = 'xyz'.index(o['os'][1]); zn = 1 if o['os'][0] == '+' else -1; bok = 2 - ax; d = hi - lo
    wsp = lambda p: np.stack([(p[..., ax] - lo[ax]) / d[ax] if zn > 0 else (hi[ax] - p[..., ax]) / d[ax], (p[..., 1] - lo[1]) / d[1], abs(p[..., bok] - (lo[bok] + hi[bok]) / 2) / d[bok] * 2], -1)
    R = [(re.compile(a), b, c, w) for a, b, c, w in o['r']]; op = [wsp(q['p']) for q in P if re.search(r'rubber|tire(?!_)|tires|\.014$|\.008$|pneu|wheel', nazwa(q))]; kol = []
    if op: # osie kół: środek i promień z najniższych części przy obu końcach auta
        a = np.concatenate(op); a = a[a[:, 1] < .62]
        for m in (a[:, 0] < .5, a[:, 0] >= .5):
            if m.any(): b = a[m]; b = b[b[:, 1] < .03]; c = b[:, 0].mean() if len(b) else .5; rr = b_ = a[m][abs(a[m][:, 0] - c) < .02][:, 1].max() / 2 if len(b) else .2; kol.append((c, rr, rr * d[1] / d[ax]))
    wkol = lambda u: np.any([((u[:, 0] - c) / rx) ** 2 + ((u[:, 1] - ry) / ry) ** 2 < 1.1 for c, ry, rx in kol], 0) & (u[:, 2] > .62)
    ims = {}; out = {}; nier = {}
    for q in P:
        nm = nazwa(q); m = g.mat(q['mat']); t = q['i'].reshape(-1, 3); u = wsp(q['p'][t].mean(1)); wolne = np.ones(len(t), bool); bar = np.tile(np.clip(np.array(m['c'][:3], float), 0, 1) ** (1 / 2.2), (len(t), 1)); tekst = m['t'] is not None and q['uv'] is not None
        if tekst:
            if m['t'] not in ims: ims[m['t']] = np.asarray(g.img(m['t']).convert('RGBA').convert('RGB').resize((1024, 1024))) / 255.
            w = q['uv'][t].mean(1); w = w - np.floor(w); bar = bar * ims[m['t']][(w[:, 1] * 1023).astype(int), (w[:, 0] * 1023).astype(int)]
        for a, cz, kolr, war in R:
            if not wolne.any(): break
            if not a.search(nm): continue
            tu = wolne.copy()
            if war == 'kolo': tu &= wkol(u)
            elif war: tu &= np.array([bool(war(*x)) for x in u]) if len(u) < 400000 else tu
            wolne &= ~tu
            if cz == '-' or not tu.any(): continue
            cz_ = np.full(len(t), cz, object); b = bar.copy()
            if kolr: b[:] = [int(kolr[i:i + 2], 16) / 255 for i in (1, 3, 5)]
            if cz == 'lampa': r_, g_, b_ = bar.T; amb = (r_ > .45) & (g_ > r_ * .28) & (g_ < r_ * .8) & (b_ < r_ * .4); prz = u[:, 0] > .5; cz_ = np.where(amb, 'kier', np.where(prz, 'ref', 'tyl')).astype(object)
            if cz == 'mat': cz_ = np.where((bar.min(1) > .5) & (np.ptp(bar, 1) < .12), 'chr', 'czer').astype(object)
            if cz in ('opo', 'fel'): cz_[:] = cz
            b8 = np.clip(np.round(b * (255 / 24)) * 24, 0, 255).astype(int) if not kolr else np.round(b * 255).astype(int)
            if cz in ('lak', 'szy', 'klo'): b8[:] = 200
            if cz == 'opo': b8[:] = 24
            kl = np.array([f'{c}_{x[0]:02x}{x[1]:02x}{x[2]:02x}' for c, x in zip(cz_, b8)])
            for n in np.unique(kl[tu]): out.setdefault(n, []).append((q, t[tu & (kl == n)]))
    J = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='auto', children=[1]), dict(name='siatka', mesh=0)], meshes=[dict(primitives=[])], materials=[], accessors=[], bufferViews=[], buffers=[]); B = bytearray()
    def bufor(a, typ, kom):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes)); J['accessors'].append(dict(bufferView=len(J['bufferViews']) - 1, componentType=kom, count=len(a), type=typ, **(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if typ == 'VEC3' else {}))); B.extend(a.tobytes()); return len(J['accessors']) - 1
    ile = {}
    for n, l in sorted(out.items()):
        h = n.split('_')[1]; c = [(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]; lin = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]; J['materials'].append(dict(name=n, pbrMetallicRoughness=dict(baseColorFactor=lin + [1])))
        for q, t in l:
            z, iv = np.unique(t, return_inverse=True); at = dict(POSITION=bufor(q['p'][z].astype(np.float32), 'VEC3', 5126))
            if q['n'] is not None: at['NORMAL'] = bufor(q['n'][z].astype(np.float32), 'VEC3', 5126)
            J['meshes'][0]['primitives'].append(dict(attributes=at, indices=bufor(iv.ravel().astype(np.uint32), 'SCALAR', 5125), material=len(J['materials']) - 1)); ile[n.split('_')[0]] = ile.get(n.split('_')[0], 0) + len(t)
    J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); B.extend(b'\0' * (-len(B) % 4)); os.makedirs(f'{wy}/{k}', exist_ok=True)
    open(f'{wy}/{k}/m.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(k, 'koła', [(round(float(a), 3), round(float(b), 3)) for a, b, c in kol], ile)
if __name__ == '__main__':
    for k in sys.argv[3:] or AUTA: rob(k, sys.argv[1], sys.argv[2])
