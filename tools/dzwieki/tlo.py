#!/usr/bin/env python3
"""Tła miasta z nagrań CC0 (Freesound): python3 tlo.py <katalog z id.mp3>; wynik w assets/tlo"""
import sys,subprocess,json,os,numpy as np
from scipy.signal import butter,sosfiltfilt
S=sys.argv[1]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','tlo'); SR=32000; os.makedirs(O,exist_ok=True)
def wez(i,ch=1): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{S}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def mp3(p,a,k): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',k,p],input=a.astype('<f4').tobytes(),check=True)
def rowny(x,d):
    """najrówniejszy fragment: bez pojedynczych głośnych zdarzeń"""
    n=int(SR*.5); e=np.sqrt(np.add.reduceat(x**2,np.arange(0,len(x)-n,n))/n); w=int(d*2); b=min(range(2,max(3,len(e)-w-2)),key=lambda a:np.percentile(e[a:a+w],97)/(np.median(e[a:a+w])+1e-6)); return b*.5, np.percentile(e[b:b+w],97)/(np.median(e[b:b+w])+1e-6)
sp={}
for n,i,d,hp,rms in [('ptaki',474290,30,300,.05),('las',523372,30,200,.05),('swierszcze',425425,26,250,.045),('osiedle',149936,30,60,.05),('noc',723696,30,50,.05),('tlum',123126,32,120,.06),('dzieci',868247,30,200,.05),('dworzec',619010,30,90,.06),('galeria',492477,30,90,.06),('liscie',817192,24,150,.05)]:
    x=wez(i); x=sosfiltfilt(butter(2,hp,'high',fs=SR,output='sos'),x); xf=2.; d=min(d,len(x)/SR-xf-3); t,q=rowny(x,d+xf); k,c,o=int(t*SR),int(d*SR),int(xf*SR); b=x[k:k+c+o].copy(); c=len(b)-o; w=np.linspace(0,1,o)*np.pi/2; b[:o]=b[:o]*np.sin(w)+b[c:c+o]*np.cos(w); b=b[:c]; b*=rms/np.sqrt((b**2).mean()); b=np.tanh(b/.7)*.7; m=SR//2; mp3(f'{O}/{n}.mp3',np.r_[b[-m:],b,b[:m]],'64k'); sp[n]=round(len(b)/SR,4); print(n,'od',t,'dl',sp[n],'nierówność',round(q,2),'szczyt',round(abs(b).max(),2))
json.dump(sp,open(O+'/spis.json','w'))
def raz(n,i,t,d,hp,poz,wy=.4):
    x=wez(i); x=sosfiltfilt(butter(2,hp,'high',fs=SR,output='sos'),x)[int(t*SR):int((t+d)*SR)]; k=np.arange(len(x))/SR; x=x*np.minimum(1,np.minimum(k/.02,k[::-1]/wy)); x*=poz/abs(x).max(); mp3(f'{O}/{n}.mp3',x,'64k'); print(n,len(x)/SR)
raz('dzwony',207439,20,26,100,.7,7); raz('pies1',54545,.8,5.2,150,.7); raz('pies2',849570,13.2,1.9,150,.7); raz('pies3',849570,21.2,1.35,150,.7)
