"""Porównanie kolizji budynków z pomiarem GUGiK w PL-1992.
python3 -m pip install laspy lazrs numpy pyproj 'shapely>=2'
python3 tools/lidar_osiedla.py arkusz.laz > raport.csv
"""
import csv
import gzip
import json
import math
import sys
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer
from shapely import Polygon, MultiPoint, contains_xy, transform

KX = 111320 * math.cos(math.radians(51.41733))
DO_1992 = Transformer.from_crs(4326, 2180, always_xy=True)


def metry(xy):
    x, z = xy.T
    return np.column_stack(DO_1992.transform(19.66259 + x/KX, 51.41733 - z/111250))


def budynki():
    widziane = set()
    for plik in sorted((Path(__file__).resolve().parents[1] / 'data/c').glob('*.bin')):
        with gzip.open(plik) as f:
            h = json.loads(f.read(int.from_bytes(f.read(4), 'little')))
        for obrys in h['W'].get('buildings', []):
            if len(obrys) < 4:
                continue
            p = Polygon(obrys[:-1])
            if not p.is_valid or p.area < 200 or p.wkb in widziane:
                continue
            widziane.add(p.wkb)
            yield plik.stem, p, obrys[-1][0]


def raport(plik):
    # Wystarczą punkty z gruntu i budynków. Grupowanie w kratę 20 m.
    fragmenty = []
    with laspy.open(plik) as f:
        for seria in f.chunk_iterator(500000):
            c = np.asarray(seria.classification)
            wybrane = seria[(c == 2) | (c == 6)]
            fragmenty.append(np.column_stack((wybrane.x, wybrane.y, wybrane.z, wybrane.classification)))
    dane = np.concatenate(fragmenty)
    del fragmenty
    if not len(dane):
        raise ValueError('Brak punktów gruntu i budynków')
    klucz = (dane[:, 0] // 20).astype(np.int64)*100000 + (dane[:, 1] // 20).astype(np.int64)
    indeks = klucz.argsort()
    klucz = klucz[indeks]
    for kafel, p, gra in budynki():
        q = transform(p, metry)
        a, b, c, d = (int(t//20) for t in q.buffer(6).bounds)
        grupy = []
        for i in range(a, c+1):
            lo, hi = klucz.searchsorted([100000*i+b, 100000*i+d+1])
            if hi > lo:
                grupy.append(indeks[lo:hi])
        if not grupy:
            continue
        x, y, z, typ = dane[np.concatenate(grupy)].T
        wnetrze = q.buffer(-1)
        if wnetrze.is_empty:
            continue
        dach = contains_xy(wnetrze, x, y) & (typ == 6)
        grunt = z[contains_xy(q.buffer(6).difference(q.buffer(1)), x, y) & (typ == 2)]
        if len(grunt) < 100 or dach.sum() < 3*wnetrze.area:
            continue
        # Wymagamy pokrycia środka dachu także przy granicy arkusza.
        if MultiPoint(np.column_stack((x[dach], y[dach]))).convex_hull.intersection(wnetrze).area < .9*wnetrze.area:
            continue
        dol, med, gora = np.percentile(z[dach], [10, 50, 90])
        h = med - np.median(grunt)
        yield [kafel, round(p.centroid.x, 1), round(p.centroid.y, 1), gra,
               round(float(h), 1), round(float(h-gra), 1), round(float(gora-dol), 1),
               int(dach.sum()), len(grunt)]


if __name__ == '__main__':
    out = csv.writer(sys.stdout, lineterminator='\n')
    out.writerow(['kafel','x','z','kolizja_m','dach_nad_gruntem_m','roznica_m','rozstep_dachu_p90_p10_m','punkty_dachu','punkty_gruntu'])
    out.writerows(raport(sys.argv[1]))
