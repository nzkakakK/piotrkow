"""Po wygenerowaniu kafli uruchom python3 tools/parking_osiedlowy.py.
Źródło obserwacji pasa postojowego: GUGiK, ortofotomapa, WMS StandardResolution.
Pozycje wynikają z rastra gry. Liczba stanowisk jest szacunkiem.
"""
import gzip
import json
import math
import struct
from pathlib import Path

PLIK = Path(__file__).resolve().parents[1] / 'data/c/1_1.bin'


def odczyt(b):
    dane = gzip.decompress(b)
    n, = struct.unpack_from('<I', dane)
    return json.loads(dane[4:4+n]), dane[4+n:]


def popraw(b):
    h, blok = odczyt(b)
    offset, n = h['surf']
    raster = gzip.decompress(blok[offset:offset+n])
    miejsca = h['W']['slots']
    przed = len(miejsca)
    # Północna krawędź dojazdu. Zostawiamy wolne oba końce zatoki.
    kierunek = math.atan(.152)
    for i in range(20):
        x = round(522 + 2.55*i*math.cos(kierunek), 2)
        z = round(475.9 + 2.55*i*math.sin(kierunek), 2)
        a = round(kierunek + math.pi/2, 3)
        if any(math.hypot(x-X, z-Z) < 2.5 for X, Z, *_ in miejsca + h['W']['street']):
            continue
        # Sprawdź obrys auta 4,4 × 1,8 m na siatce nawierzchni gry.
        for u in range(-11, 12):
            for v in range(-4, 5):
                X = x + u*.2*math.cos(a) - v*.225*math.sin(a)
                Z = z + u*.2*math.sin(a) + v*.225*math.cos(a)
                kod = raster[int((Z-400)*1.28)*512 + int((X-400)*1.28)]
                # Skrajny piksel od strony dojazdu może mieć kod jezdni.
                if kod != 2 and not (kod == 1 and u >= 9):
                    raise ValueError((i, X, Z, kod))
        miejsca.append([x, z, a])
    if len(miejsca) == przed:
        return b
    naglowek = json.dumps(h, ensure_ascii=False, separators=(',', ':')).encode()
    naglowek += b" " * (-len(naglowek) % 4)
    return gzip.compress(struct.pack('<I', len(naglowek)) + naglowek + blok, 7, mtime=0)


if __name__ == '__main__':
    b = PLIK.read_bytes()
    wynik = popraw(b)
    if wynik != b:
        assert popraw(wynik) == wynik
        h, blok = odczyt(b)
        nowe, dane = odczyt(wynik)
        assert dane == blok
        stare = h['W']['slots']
        assert nowe['W']['slots'][:len(stare)] == stare
        print('Dodane stanowiska:', len(nowe['W']['slots']) - len(stare))
        nowe['W']['slots'] = stare
        assert h == nowe
        PLIK.write_bytes(wynik)
