"""Ośrodek doskonalenia jazdy za placem WORD-u przy Glinianej: kształty z src/osrodek.json w układzie mapy (x wschód, z południe)."""
import json, math, os
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
O = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'osrodek.json'), encoding='utf8'))
_k = math.radians(O['kat']); _s, _c = math.sin(_k), math.cos(_k)
sw = lambda q: (O['p0'][0] - _s * q[0] - _c * q[1], O['p0'][1] + _c * q[0] - _s * q[1])  # u: na południe wzdłuż osi, v: na zachód
def krzywa(P, n=10):  # zamknięta krzywa Catmulla-Roma, ta sama co w src/osrodek.js
    o = []; m = len(P)
    for i in range(m):
        a, b, c, d = (P[(i + k) % m] for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n; o.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return o + [o[0]]
TEREN = Polygon([sw(q) for q in O['teren']])
KOLO = Point(sw(O['kolo']['c'])).buffer(O['kolo']['r'], quad_segs=24); WYSPA = Point(sw(O['kolo']['c'])).buffer(O['kolo']['wyspa'], quad_segs=16)
ASFALT = unary_union([Polygon([sw(q) for q in p]) for p in O['plac']] + [KOLO, LineString([sw(q) for q in krzywa(O['tor'])]).buffer(O['torw'] / 2)]).buffer(1.5).buffer(-1.5).difference(WYSPA)
DOJAZD = LineString(O['dojazd'])
OBSZAR = unary_union([TEREN, DOJAZD.buffer(6)])
