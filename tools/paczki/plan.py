# Plan okolicy z gry: domy (środek x,z; h wysokość i barwa ścian; d dach), płoty z rodzajem, drzewa, latarnie.
# Użycie: python3 tools/paczki/plan.py x0 z0 x1 z1 <piksele na metr, np. 6> plan.png
import json,gzip,struct,sys,math,os,numpy as np,collections
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1,S,out=*map(float,sys.argv[1:6]),sys.argv[6]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../'); K=R+'data/'
w,h=int((x1-x0)*S),int((z1-z0)*S); im=Image.new('RGB',(w,h),'#dde5d5'); d=ImageDraw.Draw(im); P=lambda x,z:((x-x0)*S,(z-z0)*S); F=ImageFont.load_default(size=13)
m=json.loads(gzip.open(K+'miasto.json.gz').read())
for e in m['edges']:
    if any(x0-50<p[0]<x1+50 and z0-50<p[1]<z1+50 for p in e[2]): d.line([P(*p) for p in e[2]],fill='#999',width=max(1,int(e[3]*S)))
EL=[l.split() for l in open(R+'tools/elewacje.txt',encoding='utf8') if l[0]!='#']
for i in range(int(x0//400),int(x1//400)+1):
    for j in range(int(z0//400),int(z1//400)+1):
        b=gzip.open(f'{K}c/{i}_{j}.bin').read(); n=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+n]); at=4+n; W=H['W']; B=H['b']
        p=np.frombuffer(b,'<i2',B['n']*4,at+B['p']).reshape(-1,4)/50.; f=np.frombuffer(b,'u1',B['n']*4,at+B['f']).reshape(-1,4); X=p[:,0]+i*400+200; Z=p[:,2]+j*400+200
        for f_ in W['fences']: d.line([P(f_[0],f_[1]),P(f_[2],f_[3])],fill='#a0522d',width=2); 
        for f_ in W['fences']:
            if math.hypot(f_[2]-f_[0],f_[3]-f_[1])>8: d.text(P((f_[0]+f_[2])/2,(f_[1]+f_[3])/2),str(f_[4]),fill='#a0522d',font=F)
        for t in W['trees']: a,c=P(t[0],t[1]); d.ellipse([a-4,c-4,a+4,c+4],outline='#1a7a1a')
        for t in W['lamps']: a,c=P(t[0],t[1]); d.ellipse([a-2,c-2,a+2,c+2],fill='#e0a000')
        for c in W['buildings']:
            if len(c)<4: continue
            r=np.array(c[:-1]); cx,cz=r.mean(0); d.polygon([P(*q) for q in r],fill='#c9b8e8',outline='black')
            if not(x0<cx<x1 and z0<cz<z1): continue
            s=np.zeros(len(X),bool)
            for a in range(len(r)):
                q=r[a]; s|=np.hypot(X-q[0],Z-q[1])<.25
            wf=f[s&(p[:,1]<c[-1][0]+.3)]; rf=f[(np.hypot(X-cx,Z-cz)<max(6,np.ptp(r,0).max()/2))&(p[:,1]>c[-1][0]-.6)&((f[:,0]==9)|(f[:,0]==11)|(f[:,0]==10))]
            t=collections.Counter(tuple(map(int,q[[0,1,3]])) for q in wf if q[0] not in(9,10,11)).most_common(1); q=collections.Counter(tuple(map(int,v[:2])) for v in rf).most_common(1)
            e=next((l for l in EL if math.hypot(float(l[0])-cx,float(l[1])-cz)<1.5),None)
            s_=f'{cx:.0f},{cz:.0f}\nh{c[-1][0]} {t[0][0] if t else ""}\nd{q[0][0] if q else ""}'+('E'+e[2] if e else '')
            if abs(np.ptp(r,0)).max()>7: d.text((P(cx,cz)[0]-26,P(cx,cz)[1]-18),s_,fill='#b00000' ,font=F,spacing=1)
im.save(out); print(w,h)
