# Arkusze par zdjęcie/gra, po 4 w arkuszu: python3 -I tools/paczki/pary.py <pary.json>
import sys,json,os
from PIL import Image,ImageDraw,ImageFont
def jasno(im): # ujęcie omija końcową korektę jasności gry: rozjaśnienie tylko do porównania kształtów
    h=sorted(im.crop((0,H//2,W,H)).convert('L').getdata()); k=min(5,150/max(18,h[int(len(h)*.9)])); return im.point(lambda v:int(255*min(1,v*k/255)**.72))
P=json.load(open(sys.argv[1],encoding='utf8')); K=os.path.dirname(sys.argv[1]); W,H=480,270; F=next((ImageFont.truetype(f,14) for f in ('DejaVuSans.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf') if __import__('os').path.exists(f)),ImageFont.load_default(size=15))
for s in range(0,len(P),4):
    im=Image.new('RGB',(W*4,H*2+22),'#111'); d=ImageDraw.Draw(im)
    for i,q in enumerate(P[s:s+4]):
        d.text((i*W+4,3),f"{q['n']} km {q['km']:.2f} | {q['przed']} m przed {q['obiekt']}"[:62],fill='#ffd24a',font=F)
        for y,f in ((22,q['plik']),(22+H,q['gra'])): im.paste(jasno(Image.open(f).convert('RGB').resize((W,H))) if y>22 else Image.open(f).convert('RGB').resize((W,H)),(i*W,y))
    im.save(f"{K}/pary_{s//4+1:02d}.jpg",quality=86)
print('arkuszy',-(-len(P)//4))
