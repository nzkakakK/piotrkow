"""Uzupełnianie przerwanego rzędu stanowisk bez przesuwania istniejących miejsc."""
import math
from shapely.geometry import box
from shapely.affinity import rotate


def przedluz_rzad(rzedy, parking, przeszkody):
    najlepszy = max(rzedy, key=len, default=[])
    if len(najlepszy) < 2:
        return najlepszy
    wynik = list(najlepszy)
    # Dodatkowe stanowiska tylko dla prostej, prostopadłej zatoki.
    x, z, kat, rownolegle = wynik[0]
    if rownolegle:
        return wynik
    def zgodne(q):
        return (not q[3] and abs(math.sin(kat-q[2])) < .08
                and abs((q[0]-x)*math.cos(kat)+(q[1]-z)*math.sin(kat)) < .55)
    if not all(map(zgodne, wynik)):
        return wynik
    for rzad in rzedy:
        if rzad is najlepszy or len(rzad) < 2 or not all(map(zgodne, rzad)):
            continue
        for q in rzad:
            a, b, kierunek, _ = q
            if any(math.hypot(a-i, b-j) < 2.45 for i, j, *_ in wynik):
                continue
            obrys = rotate(box(a-2.2,b-.95,a+2.2,b+.95), kierunek, use_radians=True)
            if parking.covers(obrys) and not przeszkody.intersects(obrys):
                wynik.append(q)
    return wynik
