"""Tekstury postaci na PC: osobny plik na osobę, assets/ludzie/<nr>.webp (ciało 1024, głowa 1024, włosy i rzęsy 512) i <nr>n.webp z wypukłościami.
Użycie: python3 tools/ludzie_pc.py <katalog z gh/av, gh/postacie2.json, gh/tekstury2.json> [część/liczba części]"""
import json, sys, os
import numpy as np
from PIL import Image, ImageFilter
W = sys.argv[1]; L = json.load(open(W + '/gh/postacie2.json')); X = json.load(open(W + '/gh/tekstury2.json')); part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/ludzie'); os.makedirs(OUT, exist_ok=True)
def otw(n, p, k): f = f'{W}/gh/av/{X[n]}_{p}_{k}.tga'; return Image.open(f) if os.path.exists(f) else None
def wyplyw(im): # barwa włosów rozlana pod przezroczyste piksele, żeby brzegi pasm nie były jasne ani czarne
    a = np.asarray(im.getchannel('A'), np.float32) / 255; c = np.asarray(im.convert('RGB'), np.float32); out = c * 1; W_ = np.maximum(a, 0)
    for r in (3, 9, 27, 81):
        w = np.asarray(Image.fromarray((W_ * 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), np.float32) / 255; b = np.stack([np.asarray(Image.fromarray((c[..., i] * W_).clip(0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), np.float32) for i in range(3)], -1) / np.maximum(w, .004)[..., None]
        m = (np.maximum(a, 0) < .5) & (w > .02) & ~(out.sum(-1) < 0) if r == 3 else (a < .5) & (w > .02) & zostaly
        out[m] = b[m]; zostaly = (a < .5) & ~m if r == 3 else zostaly & ~m
    r = Image.fromarray(out.clip(0, 255).astype('uint8')).convert('RGBA'); r.putalpha(im.getchannel('A')); return r
for i, n in enumerate(L):
    if i % parts != part or n not in X: continue
    A = Image.new('RGBA', (2560, 1024), (60, 50, 50, 255)); N = Image.new('RGB', (2560, 1024), (128, 128, 255))
    for p, x, w in (('body', 0, 1024), ('head', 1024, 1024), ('opacity', 2048, 512)):
        c = otw(n, p, 'color'); m = otw(n, p, 'normal')
        if c is None: continue
        if p == 'opacity' and c.mode == 'RGBA': c = wyplyw(c.resize((1024, 1024), Image.LANCZOS)).resize((w, 1024), Image.LANCZOS)
        else: c = c.convert('RGB').resize((w, 1024), Image.LANCZOS).convert('RGBA')
        A.paste(c, (x, 0))
        if m is not None and p != 'opacity': N.paste(m.convert('RGB').resize((w, 1024), Image.LANCZOS), (x, 0))
    A.save(f'{OUT}/{i}.webp', quality=86, method=5, exact=True); N.save(f'{OUT}/{i}n.webp', quality=80, method=5); print(i, n, os.path.getsize(f'{OUT}/{i}.webp') // 1024, os.path.getsize(f'{OUT}/{i}n.webp') // 1024, flush=True)
