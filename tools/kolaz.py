"""Kolaż do menu startowego: kadry z gry w rysunkowym stylu (gładkie plamy, tuszowy kontur) w nieregularnych polach.
Użycie: python3 tools/kolaz.py <katalog z K_*.png> <wyjście.webp>"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter as G, median_filter
W, H, S = 1920, 1080, 2; GR = 7 # rozmiar, nadpróbkowanie, pół szerokości przerwy
# wierzchołki siatki wspólne dla sąsiednich pól; lewe 600 px zasłania panel menu, więc najważniejsze kadry są po prawej
V = dict(a=(0, 0), b=(330, 0), c=(690, 0), d=(1180, 0), e=(1560, 0), f=(1920, 0), g=(0, 395), h=(290, 440), i=(640, 360), j=(1090, 415), k=(1500, 330), l=(1920, 390),
         m=(0, 760), n=(350, 700), o=(610, 735), p=(1240, 760), q=(1575, 690), r=(1920, 745), s=(0, 1080), t=(270, 1080), u=(660, 1080), v=(1130, 1080), w=(1610, 1080), x=(1920, 1080))
# pole: kadr, wierzchołki, środek wycinka (0–1), powiększenie, zabarwienie
POLA = [('kosciol', 'abhg', (.62, .45), 1, (1.04, .98, 1.06)), ('autobus', 'bcih', (.45, .55), 1, (1, 1, 1)), ('wieza', 'cdji', (.5, .5), 1, (1.10, 1, .90)), ('lot', 'dekj', (.52, .4), 1.1, (1.05, 1, .95)), ('pieszo', 'eflk', (.46, .28), 1.75, (1, 1, 1)),
        ('orlen', 'ghnm', (.38, .5), 1, (1, 1, 1)), ('samolot', 'hion', (.5, .5), 1, (1.05, 1, .95)), ('coupe', 'ijpo', (.47, .52), 1.05, (1.08, 1, .93)), ('drift', 'jkqp', (.55, .55), 1.1, (1.05, 1, .95)), ('mcd', 'klrq', (.6, .5), 1.1, (1.05, .96, 1.08)),
        ('ulica', 'mnts', (.45, .55), 1.1, (1.05, 1, .95)), ('bugaj', 'nout', (.5, .5), 1, (1, 1.02, 1.05)), ('radiowoz', 'opvu', (.5, .5), 1, (.95, 1, 1.12)), ('mini', 'pqwv', (.42, .30), 1.18, (1, 1, 1)), ('zamek', 'qrxw', (.5, .45), 1.1, (1.05, 1, .95))]
def rysunek(im, ton):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255; lo, hi = np.percentile(a.mean(2), (1, 98.5)); a = np.clip((a - lo) / max(hi - lo, .25), 0, 1.15)
    med = a.mean(); a = np.clip(a, 0, 1) ** np.clip(np.log(.44) / np.log(max(med, .05)), .62, 1.15)
    b = a.copy() # wygładzenie z zachowaniem krawędzi: filtr prowadzony luminancją
    for r, eps in ((4, .004), (7, .006)):
        g = b.mean(2); mg = G(g, r); vg = G(g * g, r) - mg * mg
        for c in range(3): mc = G(b[..., c], r); cov = G(g * b[..., c], r) - mg * mc; k = cov / (vg + eps); q = mc - k * mg; b[..., c] = G(k, r) * g + G(q, r)
    b = np.clip(b, 0, 1); L = b @ np.array([.3, .59, .11], np.float32); n = 7; f = L * n; sch = np.floor(f); d = f - sch; Lq = (sch + 1 / (1 + np.exp(-(d - .5) * 11))) / n; Lq = L * .25 + Lq * .75 # miękkie schodki światła
    b *= ((Lq + .02) / (L + .02))[..., None]; m = b.mean(2, keepdims=True); b = m + (b - m) * 1.42; b = np.clip(b * np.array(ton), 0, 1); b = b * b * (3 - 2 * b) * .45 + b * .55
    l = median_filter(a @ np.array([.3, .59, .11], np.float32), 5) * .6 + L * .4; dog = G(l, 1.1) - G(l, 2.6); lok = np.sqrt(np.maximum(G(l * l, 9) - G(l, 9) ** 2, 0)); tusz = np.clip(1 + np.tanh((dog + .010 + .05 * np.clip(.045 - lok, 0, 1)) * 42) * (dog < -.010), 0, 1) # kontur tylko tam, gdzie okolica ma wyraźne krawędzie
    return Image.fromarray((np.clip(b * (.06 + .94 * tusz[..., None]), 0, 1) * 255).astype(np.uint8))
def napis(o): # dwuwierszowy tytuł: skośny, biały z grubym czarnym obrysem i cieniem, drugi wiersz na zielonej tablicy
    import os; F = os.environ.get('CZCIONKA'); 
    if not F: return
    def linia(t, rozm, wyp, obr, odst=0):
        f = ImageFont.truetype(F, rozm * S); ob = obr * S; x = ob * 2; w = int(sum(f.getlength(c) + odst * S for c in t)) + ob * 4; h = int(rozm * S * 1.5) + ob * 2; im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); poz = []
        for c in t: poz.append((x, c)); x += f.getlength(c) + odst * S
        for x, c in poz: d.text((x, ob), c, font=f, fill=(8, 9, 11), stroke_width=ob, stroke_fill=(8, 9, 11))
        for x, c in poz: d.text((x, ob), c, font=f, fill=(255, 255, 255), stroke_width=ob // 3, stroke_fill=(255, 255, 255))
        for x, c in poz: d.text((x, ob), c, font=f, fill=wyp)
        a = np.array(im); yy = np.linspace(0, 1, h)[:, None]; m = (np.abs(a[..., :3].astype(int) - np.array(wyp)).sum(2) < 12) & (a[..., 3] > 200); g = np.clip(1.10 - .34 * yy, 0, 1.1)[..., None] * np.array(wyp); a[..., :3] = np.where(m[..., None], np.clip(g, 0, 255), a[..., :3]).astype(np.uint8); return Image.fromarray(a).crop(Image.fromarray(a).getbbox())
    g, d = linia('Piotrków', 205, (247, 186, 28), 15, -5), linia('Trybunalski', 92, (36, 160, 92), 11, 1); n = Image.new('RGBA', (g.width + 60 * S, g.height + d.height), (0, 0, 0, 0)); n.alpha_composite(g, (0, 0)); n.alpha_composite(d, (g.width - d.width + 30 * S, int(g.height * .80))); n = n.crop(n.getbbox()).rotate(4.5, Image.BICUBIC, expand=True)
    cien = Image.new('RGBA', n.size, (0, 0, 0, 0)); cien.putalpha(n.getchannel('A').point(lambda v: int(v * .75))); X, Y = int(1262 * S - n.width / 2), int(748 * S - n.height / 2); o.paste(cien.convert('RGB'), (X + 9 * S, Y + 12 * S), cien.getchannel('A')); o.paste(n.convert('RGB'), (X, Y), n.getchannel('A'))
def wpisz(P, d): # wielokąt zmniejszony o d z każdej strony (poza brzegiem obrazu)
    P = np.array(P, float); n = len(P); L = []
    for a in range(n):
        p, q = P[a], P[(a + 1) % n]; t = (q - p) / np.linalg.norm(q - p); nn = np.array([-t[1], t[0]]); br = any(abs(p[x] - q[x]) < 1 and p[x] in (0, (W, H)[x]) for x in (0, 1)); L.append((p + nn * (0 if br else d), t))
    out = []
    for a in range(n): (p, t), (q, u) = L[a - 1], L[a]; k = np.linalg.solve(np.array([t, -u]).T, q - p)[0]; out.append(tuple(p + t * k))
    return out
if __name__ == '__main__':
    kat, wy = sys.argv[1:3]; o = Image.new('RGB', (W * S, H * S), (10, 11, 13))
    for k, pol, (cx, cy), z, ton in POLA:
        P = wpisz([V[c] for c in pol], GR); xs, ys = zip(*P); x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); w, h = x1 - x0, y1 - y0
        try: im = Image.open(f'{kat}/K_{k}.png').convert('RGB')
        except FileNotFoundError: print('brak', k); continue
        s = max(w / im.width, h / im.height) * z; cw, ch = w / s, h / s; X = min(max(cx * im.width - cw / 2, 0), im.width - cw); Y = min(max(cy * im.height - ch / 2, 0), im.height - ch)
        im = rysunek(im.crop((int(X), int(Y), int(X + cw), int(Y + ch))).resize((int(w * S * .75), int(h * S * .75)), Image.LANCZOS), ton).resize((int(w * S), int(h * S)), Image.LANCZOS)
        ma = Image.new('L', im.size, 0); ImageDraw.Draw(ma).polygon([((x - x0) * S, (y - y0) * S) for x, y in P], fill=255); o.paste(im, (int(x0 * S), int(y0 * S)), ma)
    napis(o)
    o.resize((W, H), Image.LANCZOS).save(wy, quality=84, method=6); print(wy)
