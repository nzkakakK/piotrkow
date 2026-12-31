"""Składa materiały ze zdjęć (Poly Haven, CC0) w assets/mat/<bok>/<warstwa>d.webp (kolor) i <warstwa>n.webp (pochylenie w R i G, szorstkość w B).
Pobiera brakujące pliki 2K do podanego katalogu. Użycie: python3 tools/materialy/zloz.py <katalog na pobrane pliki> [część/liczba części]"""
import sys, os, json, urllib.request, numpy as np
from PIL import Image
# nazwa, kontrast, średnia barwa po dopasowaniu (sRGB 0–255; te same średnie są wpisane w cieniowaniu)
L = [['asphalt_04', 1], ['concrete_pavement', 1], ['brick_pavement_02', 1], ['cobblestone_square', 1], ['grass_ground', .9], ['leafy_grass', .9], ['coast_sand_01', 1], ['brown_mud_leaves_01', 1], ['plastered_wall', .55], ['concrete_wall_007', .55], ['red_bricks_04', 1], ['roof_09', 1], ['grey_roof_01', 1], ['bark_brown_02', 1], ['box_profile_metal_sheet', .6], ['asphalt_02', 1], ['dense_sand', 1], ['coast_sand_04', 1], ['snow_02', 1], ['snow_01', 1], ['snow_03', 1]]
SR = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'srednie.json')))
K = sys.argv[1]; part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/')); O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/mat')
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'GameAssetCheck/1.0'}), timeout=60).read()
os.makedirs(K, exist_ok=True)
wybor = {int(i) for i in os.getenv('WARSTWY','').split(',') if i}
boki = [int(i) for i in os.getenv('BOKI','1024,2048').split(',')]
for s in boki: os.makedirs(f'{O}/{s}', exist_ok=True)
for i, (a, kon) in enumerate(L):
    if i % parts != part or (wybor and i not in wybor): continue
    if not all(os.path.exists(f'{K}/{a}_{n}.jpg') for n in 'dnr'):
        d = json.loads(get('https://api.polyhaven.com/files/' + a))
        for k, n in (('Diffuse', 'd'), ('nor_gl', 'n'), ('Rough', 'r')): b = get(d[k]['2k']['jpg']['url']); open(f'{K}/{a}_{n}.jpg', 'wb').write(b)
    o = lambda n, m: Image.open(f'{K}/{a}_{n}.jpg').convert(m)
    q = np.asarray(o('d', 'RGB'), np.float32); m = q.mean((0, 1)); D = Image.fromarray(((q - m) * kon + np.array(SR[i], np.float32)).clip(0, 255).astype('uint8'))
    n = o('n', 'RGB').split(); r = o('r', 'L').resize(n[0].size, Image.LANCZOS); N = Image.merge('RGB', (n[0], n[1], r))
    for s in boki:
        D.resize((s,s),Image.LANCZOS).save(f'{O}/{s}/{i}d.webp', quality=92, method=5)
        # WebP stratny dzieli chromę na bloki 2x2. Tutaj R, G i B są
        # niezależnymi danymi. Zaokrąglamy przed kodowaniem bezstratnym,
        # zachowując środek 128 oraz błąd do 2/255 na kanał.
        dane = np.asarray(N.resize((s,s),Image.LANCZOS),np.uint16)
        dane = np.minimum(((dane+2)//4)*4,255).astype('uint8')
        Image.fromarray(dane).save(f'{O}/{s}/{i}n.webp',lossless=True,method=3)
        print(i, a, s, *[os.path.getsize(f'{O}/{s}/{i}{k}.webp') // 1024 for k in 'dn'],flush=True)
