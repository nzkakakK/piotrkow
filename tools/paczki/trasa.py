"""Przypisuje zdjęcia z przejazdu autostradą do kilometrów i zestawia je z listą obiektów.
python3 -I tools/paczki/trasa.py <katalog zdjęć> <spis.json> <S|N> <wynik> kotwica [kotwica ...]
kotwica: numer_zdjęcia=km, np. 00012=323.16 (słupek kilometrowy, tablica węzła albo moment przejazdu pod wiaduktem). Wystarczą dwie na nagranie, lepiej jedna co 10–15 km. S: na Katowice, N: na Łódź.
Wynik: <wynik>/przypisane.json, lista.txt oraz arkusze obiekty_NN.jpg, po jednym rzędzie na obiekt: 200 m przed, 90 m przed, tuż przed i za nim. Spis: SKRYPT=trasa_a1.mjs sh tools/audyt.sh spis.json"""
import sys, os, csv, json, glob, re
from PIL import Image, ImageDraw, ImageFont, ImageStat
kat, spis, kier, wyn, *KO = sys.argv[1:]; D = json.load(open(spis, encoding='utf8')); os.makedirs(wyn, exist_ok=True); zn = 1 if kier == 'S' else -1
num = lambda s: int(re.match(r'(\d+)', os.path.basename(s)).group(1)); PL = {num(f): f for f in glob.glob(kat + '/**/*.jpg', recursive=True)}; Z = {}
for f in glob.glob(kat + '/**/spis.csv', recursive=True):
    for r in csv.reader(open(f, encoding='utf-8-sig'), delimiter=';'):
        if len(r) >= 3 and re.match(r'\d', r[0]): Z[num(r[0])] = (r[1], float(r[2].replace(',', '.')))
for n in PL: Z.setdefault(n, ('bez spisu', float(n)))
NAG = {}; [NAG.setdefault(Z[n][0], []).append(n) for n in sorted(PL)]; K = {}
for k in KO:
    a, b = k.split('='); a = int(a)
    if a not in PL: sys.exit(f'Nie ma zdjęcia {a}')
    K.setdefault(Z[a][0], []).append((Z[a][1], float(b), a))
O = []; uw = []
for nag, l in NAG.items():
    k = sorted(K.get(nag, []))
    if len(k) < 2: uw.append(f'{nag}: {len(k)} kotwic, trzeba co najmniej 2, pominięte'); continue
    for (t0, a, n0), (t1, b, n1) in zip(k, k[1:]):
        v = (b - a) * zn / max(.01, t1 - t0) * 3600
        if not 15 < v < 190: uw.append(f'{nag}: między {n0} a {n1} wychodzi {v:.0f} km/h, sprawdź kotwice albo kierunek')
    for n in l:
        t = Z[n][1]; i = max(0, min(len(k) - 2, next((i for i in range(len(k) - 1) if t < k[i + 1][0]), len(k) - 2))); (t0, a, _), (t1, b, _2) = k[i], k[i + 1]; km = a + (b - a) * (t - t0) / max(.01, t1 - t0)
        O.append(dict(n=n, plik=PL[n], nag=nag, t=t, km=round(km, 3), pewne=round(min(abs(t - q[0]) for q in k))))
P = D['linie'][kier]
def punkt(km):
    i = min(range(1, len(P)), key=lambda i: 0 if (P[i - 1][4] - km) * (P[i][4] - km) <= 0 else 1 + min(abs(P[i - 1][4] - km), abs(P[i][4] - km))); a, b = P[i - 1], P[i]; t = max(0, min(1, (km - a[4]) / ((b[4] - a[4]) or 1))); return round(a[0] + (b[0] - a[0]) * t, 1), round(a[1] + (b[1] - a[1]) * t, 1)
for o in O: o['x'], o['z'] = punkt(o['km'])
O.sort(key=lambda o: o['km'] * zn); json.dump(dict(kier=kier, kotwice=KO, zdjecia=O), open(wyn + '/przypisane.json', 'w', encoding='utf8'), ensure_ascii=False)
F = next((ImageFont.truetype(f, 14) for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf') if os.path.exists(f)), ImageFont.load_default(size=15)); W, H = 440, 248; RZ = []; brak = []
for o in D['obiekty'] + [dict(km=w['km'], co='WĘZEŁ', n=w['n'], a1='', gra={}) for w in D['wezly']]:
    r = []
    for m in (-.2, -.09, -.02, .05):
        q = min(O, key=lambda p: abs(p['km'] - o['km'] - m * zn), default=None); r.append(q if q and abs(q['km'] - o['km'] - m * zn) < .12 else None)
    (RZ if any(r) else brak).append((o, r))
RZ.sort(key=lambda q: q[0]['km'] * zn); N = 6
for s in range(0, len(RZ), N):
    im = Image.new('RGB', (W * 4, (H + 24) * len(RZ[s:s + N])), '#111'); d = ImageDraw.Draw(im)
    for j, (o, r) in enumerate(RZ[s:s + N]):
        y = j * (H + 24); d.text((6, y + 3), f"km {o['km']}  {o['co']}  {o['a1']}  {o['n'][:50]}   w grze: {o['gra'].get(kier, '')}", fill='#ffd24a', font=F); w_ = set()
        for c, q in enumerate(r):
            if not q or q['n'] in w_: continue
            w_.add(q['n']); im.paste(Image.open(q['plik']).convert('RGB').resize((W, H)), (c * W, y + 24)); d.text((c * W + 6, y + 28), f"{q['n']}  km {q['km']:.2f}", fill='#ff4a3a', font=F)
    im.save(f'{wyn}/obiekty_{s // N + 1:02d}.jpg', quality=86)
open(wyn + '/lista.txt', 'w', encoding='utf8').write('\n'.join(f"{o['km']}\t{o['co']}\t{o['a1']}\t{o['n']}\tzdjęcia {' '.join(str(q['n']) for q in r if q)}\tgra: {o['gra'].get(kier, '')}" for o, r in RZ))
print('nagrań', len(NAG), 'zdjęć', len(PL), 'przypisanych', len(O), 'od km', O[0]['km'] if O else '-', 'do', O[-1]['km'] if O else '-'); print('obiektów ze zdjęciem', len(RZ), 'bez zdjęcia', len(brak), 'arkuszy', -(-len(RZ) // N)); [print('UWAGA', u) for u in uw]
luki = [(a['km'], b['km']) for a, b in zip(O, O[1:]) if abs(b['km'] - a['km']) > .3]; print('przerwy bez zdjęć', [f'{a}-{b}' for a, b in luki][:12])
