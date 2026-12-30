"""Korekta pionowej skali drzew dla arkusza GUGiK 79519_1503667.
Zależności jak w lidar_osiedla.py. Podaj plik LAZ i opcjonalnie --zapis.
"""
import gzip
import json
import struct
import sys
import laspy
import numpy as np
from pyproj import Transformer
from bloki_lidar import KATALOG, odczyt
from lidar_osiedla import KX

# Wysokości siatek liści przy najwyższym poziomie szczegółowości, src/rosliny.js
MODELE = {0: 11.24, 1: 10.96, 2: 12.80, 3: 14.34, 7: 11.28, 8: 12.80, 9: 14.34, 11: 13.76}


def raster(plik):
    transform = Transformer.from_crs(2180, 4326, always_xy=True)
    korony = np.full((750, 780), -np.inf)
    grunt = np.full_like(korony, np.inf)
    with laspy.open(plik) as f:
        if f.header.point_count != 16970212:
            raise ValueError('Oczekiwano arkusza 79519_1503667')
        for seria in f.chunk_iterator(500000):
            c = np.asarray(seria.classification)
            q = seria[(c == 2) | (c == 5)]
            lon, lat = transform.transform(q.x, q.y)
            x = ((lon-19.66259)*KX).astype(int)
            z = ((51.41733-lat)*111250).astype(int)
            m = q.classification == 5
            np.maximum.at(korony, (z[m], x[m]), np.asarray(q.z)[m])
            np.minimum.at(grunt, (z[~m], x[~m]), np.asarray(q.z)[~m])
    return korony, grunt


def dopasuj(blob, korony, grunt):
    h, blok = odczyt(blob)
    zmiany = []
    for t in h['W']['trees']:
        x, z, k, s = t[:4]
        if k not in MODELE or not (6 < x < 774 and 6 < z < 744):
            continue
        i, j = int(x), int(z)
        a = korony[j-2:j+3, i-2:i+3]
        g = grunt[j-4:j+5, i-4:i+5]
        # Wymagaj korony nad pniem i stabilnego poziomu gruntu w okolicy.
        if not np.isfinite(a[1:4, 1:4]).any():
            continue
        a, g = a[np.isfinite(a)], g[np.isfinite(g)]
        if len(a) < 10 or len(g) < 18 or np.ptp(np.percentile(g, [10, 90])) > 1:
            continue
        dol, gora = np.percentile(a, [50, 90])
        wys = gora - np.median(g)
        if gora-dol > 3 or not 5 <= wys <= 24:
            continue
        # Nie deformuj mocno drzewa, gdy punkt wypadł pod sąsiednią koroną.
        skala = round(float(np.clip(wys / MODELE[k], .78*s, 1.24*s)), 3)
        if abs(skala-s) < .05 or t[4:] == [skala]:
            continue
        t[4:] = [skala]
        zmiany.append(skala-s)
    if not zmiany:
        return blob
    print('Wyższe', sum(v > 0 for v in zmiany), 'niższe', sum(v < 0 for v in zmiany))
    opis = json.dumps(h, ensure_ascii=False, separators=(',', ':')).encode()
    opis += b' ' * (-len(opis) % 4)
    return gzip.compress(struct.pack('<I', len(opis)) + opis + blok, 7, mtime=0)


def zastosuj(korony, grunt, zapis):
    for k in ('0_0', '0_1', '1_0', '1_1'):
        plik = KATALOG / (k + '.bin')
        b = plik.read_bytes()
        print(k)
        wynik = dopasuj(b, korony, grunt)
        assert dopasuj(wynik, korony, grunt) == wynik
        if zapis and b != wynik:
            plik.write_bytes(wynik)


if __name__ == '__main__':
    zastosuj(*raster(sys.argv[1]), '--zapis' in sys.argv[2:])
