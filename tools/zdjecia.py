"""Zdjęcie satelitarne na każdy kafel (tylko do sprawdzania zieleni i porównań, nie trafia do gry).
Użycie: python3 zdjecia.py <katalog>  ->  <katalog>/i_j.jpg, 840 × 840 px na 420 × 420 m (margines 10 m)"""
import sys, os, math, json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from shapely.geometry import Polygon, box
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); M = Polygon(json.load(open(H + '/granice.json'))); KX = 111320 * math.cos(math.radians(51.41733)); f = lambda x, z: (51.41733 - z / 111250, 19.66259 + x / KX)
T = [(i, j) for i in range(-7, 26) for j in range(-10, 13) if (i <= 16 and j >= -6 or M.intersects(box(i * 400 - 90, j * 400 - 90, i * 400 + 490, j * 400 + 490))) and not os.path.exists(f'{D}/{i}_{j}.jpg')]
def g(q):
    i, j = q; la1, lo0 = f(i * 400 - 10, j * 400 - 10); la0, lo1 = f(i * 400 + 410, j * 400 + 410); u = f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox={lo0},{la0},{lo1},{la1}&bboxSR=4326&imageSR=3857&size=840,840&format=jpg&f=image'
    for t in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'GameMapCheck/1.0'}), timeout=40).read()
            if b[:2] == b'\xff\xd8': open(f'{D}/{i}_{j}.jpg', 'wb').write(b); return 1
        except Exception as e: time.sleep(3 + 5 * t)
    return 0
with ThreadPoolExecutor(3) as p: r = list(p.map(g, T))
print('pobrane', sum(r), 'z', len(T))
