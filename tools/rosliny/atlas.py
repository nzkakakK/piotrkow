from PIL import Image, ImageFilter
import numpy as np
C=512; o=Image.new('RGBA',(4*C,4*C)); pod=Image.new('RGB',(1800,1800),(150,165,185))
for i in range(16):
    m=Image.open(f'k{i}.png').convert('RGBA'); pod.paste(m.resize((450,450)),(i%4*450,i//4*450),m.resize((450,450)))
    a=np.asarray(m).astype(float); al=a[...,3:]/255; pre=a[...,:3]*al
    pre=pre.reshape(C,2,C,2,3).mean((1,3)); al=al.reshape(C,2,C,2,1).mean((1,3)); rgb=pre/np.maximum(al,1e-3)
    # kolor rozlany pod przezroczyste piksele, żeby nie było obwódek
    w=(al>.05)*al; acc=rgb*w; aw=w.copy(); mean=acc.sum((0,1))/max(aw.sum(),1)
    def f(x,r):
        for ax in (0,1): x=sum(np.roll(x,k,ax) for k in range(-r,r+1))/(2*r+1)
        return x
    left=w[...,0]<=.05; out=rgb.copy()
    B,W=f(acc,5),f(aw,5); fill=np.where(W>1e-4,B/np.maximum(W,1e-4),mean); out[left]=fill[left]
    al=np.clip(al*1.25,0,1); al[:2]=al[-1:]=0 if i in (6,7,8,9,10,12,13,14,15) else al[-1:]; al[:,:2]=0; al[:,-2:]=0
    if i in (0,1,2,3,4,5,11): # brzegi kępy poszarpane, krzew zaokrąglony
        rr=np.random.default_rng(i); X=np.linspace(-1,1,C)[None,:]; Y=np.linspace(1,0,C)[:,None]; nz=np.kron(rr.random((C//8,C//8)),np.ones((8,8))); nz=f(nz[...,None],5)[...,0]
        k=(1.12+(nz-.5)*.7-np.abs(X)**3*(1.05 if i!=5 else 1.0)-(Y**4*.8*np.abs(X) if i==5 else 0))*6-1.0; al[...,0]*=np.clip(k,0,1)
        if i==5: al[...,0]*=np.clip((1.1-(X**2*.9+(Y-.35)**2*1.6*(Y>.35))+(nz-.5)*.9)*7,0,1)
    o.paste(Image.fromarray(np.dstack([np.clip(out,0,255),al*255]).astype('u1'),'RGBA'),(i%4*C,i//4*C))
o.save('rosliny.webp',quality=84,alpha_quality=80,exact=True,method=6); pod.save('k.png')
import os; print(os.path.getsize('rosliny.webp')//1024,'KB')
