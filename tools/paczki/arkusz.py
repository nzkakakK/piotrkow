# Arkusze po 8 ponumerowanych klatek: python3 -I tools/paczki/arkusz.py <katalog z jpg> <początek nazwy wyniku>
import sys,glob
from PIL import Image,ImageDraw
k,out=sys.argv[1:3]; f=sorted(glob.glob(k+'/*.jpg'))
for a in range(0,len(f),8):
    im=[Image.open(x).convert('RGB') for x in f[a:a+8]]; w=480; h=round(im[0].height*w/im[0].width); o=Image.new('RGB',(w*4,h*2))
    for i,q in enumerate(im): q=q.resize((w,h)); ImageDraw.Draw(q).text((6,6),str(a+i+1),fill='red'); o.paste(q,(i%4*w,i//4*h))
    o.save(f'{out}{a//8}.jpg',quality=88)
print(len(f),'klatek')
