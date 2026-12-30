"""Korekta gotowych kafli bez Overture. Wymaga numpy i shapely >= 2.
Domyślnie sprawdza dane. Zapis przez python3 tools/bloki_lidar.py --zapis.
"""
import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np
from shapely import Polygon, Point, contains_xy
from dachy import DACHY_LIDAR

KATALOG = Path(__file__).resolve().parents[1] / 'data/c'


def odczyt(blob):
    raw = gzip.decompress(blob)
    n, = struct.unpack_from('<I', raw)
    assert n % 4 == 0
    return json.loads(raw[4:4+n]), bytearray(raw[4+n:])


def popraw(blob, i, j, cele):
    h, raw = odczyt(blob)
    b, w = h['b'], h['W']
    xyz = np.frombuffer(raw, '<i2', b['n']*4, b['p']).reshape(-1, 4)
    styl, _, seed, pietra = np.frombuffer(raw, 'u1', b['n']*4, b['f']).reshape(-1, 4).T
    tri = np.frombuffer(raw, '<u4' if b['w'] else '<u2', b['c'], b['i']).reshape(-1, 3)
    x, y, z, _ = xyz.T / 50
    x += 400*i + 200
    z += 400*j + 200
    zajete = np.zeros(len(x), bool)
    znalezione = set()
    zmiany = 0
    for obrys in w['buildings']:
        p = Polygon(obrys[:-1])
        klucz = round(p.centroid.x, 1), round(p.centroid.y, 1)
        if klucz not in cele:
            continue
        assert klucz not in znalezione
        znalezione.add(klucz)
        stara, nowa = obrys[-1][0], cele[klucz]
        assert stara in (15, nowa)
        wewnatrz = contains_xy(p.buffer(.15), x, z)
        dach = np.flatnonzero(wewnatrz & (styl == 10) & np.isclose(y, stara+.02))
        assert len(dach) >= 3, klucz
        # Generator zapisuje kolejno ściany, dach, attykę i wyposażenie.
        # Wspólny wierzchołek obrysu nie wystarcza do identyfikacji modelu.
        kod = np.bincount(seed[dach]).argmax()
        t = dach[seed[dach] == kod][0]
        a = t
        while a and seed[a-1] == kod:
            a -= 1
        e = next((v for v in range(t, len(y)) if y[v] < stara-.01), len(y))
        m = slice(a, e)
        assert not zajete[m].any() and wewnatrz[m].all()
        assert set(styl[m]) == {0, 10, 12} and set(pietra[m]) == {0, 5}
        assert set(y[m][styl[m] == 0]) == {0, stara}
        assert np.allclose(y[m][styl[m] == 10], stara+.02)
        ile = ((tri >= a) & (tri < e)).sum(axis=1)
        assert np.all((ile == 0) | (ile == 3))
        zajete[m] = True
        balkony = [q for q in w.get('balconies', []) if q[5] == 0 and
                   p.boundary.distance(Point(q[0], q[2])) < .05]
        assert {q[1] for q in balkony} == {round(stara*f/5, 2) for f in range(1, 5)}
        if stara == nowa:
            continue
        # Nie rozciągaj anten ani kominów. Podnieś cały dach o tę samą różnicę.
        xyz[m, 1] += np.where(y[m] > 0, round((nowa-stara)*50), 0).astype('<i2')
        obrys[-1][0] = nowa
        for q in balkony:
            q[1] = round(q[1]*nowa/stara, 2)
        for q in w.get('labels', []):
            if (round(q[1], 1), round(q[2], 1)) == klucz:
                q[3] = nowa
        zmiany += 1
        print(klucz, nowa, 'm, balkonów', len(balkony))
    assert znalezione == set(cele)
    if not zmiany:
        return blob
    opis = json.dumps(h, ensure_ascii=False, separators=(',', ':')).encode()
    opis += b' ' * (-len(opis) % 4)
    return gzip.compress(struct.pack('<I', len(opis)) + opis + raw, 7, mtime=0)


if __name__ == '__main__':
    if not __debug__:
        sys.exit('Wymagana kontrola danych, uruchom bez -O')
    grupy = {}
    for (x, z), wys in DACHY_LIDAR.items():
        grupy.setdefault((int(x//400), int(z//400)), {})[x, z] = wys
    gotowe = {}
    for (i, j), cele in grupy.items():
        plik = KATALOG / f'{i}_{j}.bin'
        b = plik.read_bytes()
        wynik = popraw(b, i, j, cele)
        assert popraw(wynik, i, j, cele) == wynik
        if wynik != b:
            gotowe[plik] = wynik
    print('Kafle do zmiany:', len(gotowe))
    if sys.argv[1:] == ['--zapis']:
        for plik, wynik in gotowe.items():
            plik.write_bytes(wynik)
