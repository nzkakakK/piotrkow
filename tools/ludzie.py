"""Składa ubrania i twarze postaci w jeden atlas assets/ludzie.webp: pole 320x128 na osobę (ciało, głowa, włosy), płaskie barwy z ograniczonej palety.
Użycie: python3 tools/ludzie.py <katalog z gh/av, postacie.json i tekstury.json>"""
import json, sys, os
from PIL import Image, ImageEnhance, ImageFilter
W = sys.argv[1]; L = json.load(open(W + '/postacie.json')); X = json.load(open(W + '/tekstury.json')); C = 5; R = (len(L) + C - 1) // C; out = Image.new('RGBA', (C * 320, R * 128))
for i, n in enumerate(L):
    cell = Image.new('RGBA', (320, 128), (60, 50, 50, 255))
    for part, x, w in (('body', 0, 128), ('head', 128, 128), ('opacity', 256, 64)):
        f = f'{W}/gh/av/{X[n]}_{part}_color.tga'
        if not os.path.exists(f): continue
        im = Image.open(f); a = im.convert('RGBA').getchannel('A').resize((w, 128), Image.LANCZOS) if part == 'opacity' else None
        c = im.convert('RGB').resize((512 if w == 128 else 256, 512), Image.BOX).filter(ImageFilter.MedianFilter(9 if part == 'body' else 5)).resize((w, 128), Image.LANCZOS); c = ImageEnhance.Color(c).enhance(1.3)
        c = c.point(lambda v: int(22 + 233 * (v / 255) ** .8)).quantize(20 if part == 'body' else 26, dither=0).convert('RGB').convert('RGBA')
        if a: c.putalpha(a.point(lambda v: 255 if v > 100 else 0))
        cell.paste(c, (x, 0))
    out.paste(cell, (i % C * 320, i // C * 128))
out.save(os.path.dirname(os.path.abspath(__file__)) + '/../assets/ludzie.webp', lossless=True, method=6); print(out.size, os.path.getsize(os.path.dirname(os.path.abspath(__file__)) + '/../assets/ludzie.webp'))
