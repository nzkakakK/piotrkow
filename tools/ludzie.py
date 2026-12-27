# Odchudza postacie po people.cjs: usuwa najgęstszy poziom siatki i nieużywane wierzchołki, a tekstury zmniejsza do 320x128 z ograniczoną paletą.
# Uruchom raz, z katalogu projektu, na świeżym wyniku people.cjs: python3 tools/ludzie.py
import gzip, json, struct
import numpy as np
from PIL import Image, ImageEnhance

b = gzip.open('data/people.bin.gz').read(); n = struct.unpack('<I', b[:4])[0]; people = json.loads(b[4:4 + n])['people']; at = 4 + n; out, parts, off = [], [], 0
if len(people[0]['lods']) < 3: raise SystemExit('Postacie są już odchudzone')
def push(d):
    global off
    pad = b'\0' * ((4 - len(d) % 4) % 4); o = off; parts.append(d + pad); off += len(d) + len(pad); return [o, len(d)]
for P in people:
    A, N = P['at'], P['n']; get = lambda k, t: np.frombuffer(b, t, A[k][1] // np.dtype(t).itemsize, at + A[k][0]); lods = [get(6, '<u2'), get(7, '<u2')]
    use = np.unique(np.concatenate(lods)); m = np.zeros(N, int); m[use] = np.arange(len(use)); q = {**P, 'n': len(use), 'lods': P['lods'][1:]}
    q['at'] = [push(get(k, t).reshape(N, -1)[use].tobytes()) for k, t in ((0, '<i2'), (1, 'i1'), (2, '<u2'), (3, 'u1'), (4, 'u1'))] + [push(m[l].astype('<u2').tobytes()) for l in lods] + [push(get(8, '<u2').tobytes())]; out.append(q)
h = json.dumps({'people': out}, separators=(',', ':')).encode(); h += b' ' * ((4 - len(h) % 4) % 4); open('data/people.bin.gz', 'wb').write(gzip.compress(struct.pack('<I', len(h)) + h + b''.join(parts), 9))
for i in range(10):
    f = f'assets/p{i}.webp'; im = Image.open(f).convert('RGBA'); r = im.convert('RGB').resize((320, 128), Image.LANCZOS); r = ImageEnhance.Brightness(ImageEnhance.Color(r).enhance(1.35)).enhance(1.18).quantize(40, dither=0).convert('RGB')
    r.putalpha(im.getchannel('A').resize((320, 128), Image.LANCZOS).point(lambda v: 255 if v > 100 else 0)); r.save(f, lossless=True, method=6)
