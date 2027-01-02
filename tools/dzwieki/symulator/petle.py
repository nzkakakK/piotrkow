# pętle z symulatora -> bank gry: barwa jak w próbce, zgodna faza zapłonów, wspólny poziom, 32 kHz
import numpy as np, glob, json, sys, os, warnings; from math import gcd; from scipy.io import wavfile; from scipy.signal import resample; import obrob as O; warnings.filterwarnings('ignore'); SR=44100
def wcz(f):
    sr,x=wavfile.read(f); return x/(2.**31 if x.dtype==np.int32 else 32768.)
def cykl(x,rpm,N=1024):
    T=120/rpm*SR; n=int(len(x)/T); t=(np.arange(n)[:,None]*T+np.arange(N)*T/N); return np.interp(t%len(x),np.arange(len(x)+1),np.r_[x,x[0]]).mean(0)
def krzywa(src,c,sila=.8,dod=None):
    ref=wcz(glob.glob(f'{src}/*/wav/pull_gears_1_4.wav')[0]); g=O.obrob(ref,ref,c,sila)[1]; return g+(dod(O.fo) if dod else 0)
def dopasuj(src,wzor,c,sila=.85,dod=None):
    # osobna barwa dla grupy pętli (wolne obroty, zdjęty gaz): średnie widmo grupy do widma wzorca
    d=glob.glob(f'{src}/*/wav')[0]; g=O.CEL[c] if isinstance(c,str) else c; a=np.mean([O.wid(wcz(f)) for f in sorted(glob.glob(f'{d}/{wzor}*.wav'))],0); k=g-a; k-=np.interp(200,O.fo,k); k=np.clip(k*sila,-16,34); k=np.convolve(np.pad(k,3,'edge'),np.ones(7)/7,'valid'); return k+(dod(O.fo) if dod else 0)
def bank(src,g,wyj,nazwa,gi=None,gz=None):
    d=glob.glob(f'{src}/*/')[0]; M={q['name']:q for q in json.load(open(d+'manifest.json'))['clips']}; P={}
    for k,w in (('onload','g'),('offload','z')):
        L=[]; out=[]; t=0; por=None
        for n in ['idle']+sorted(q for q in M if q.startswith(k)):
            q=M[n]; r=q['rpm']['mean']; lp=q['loop']; x=wcz(d+'wav/'+n+'.wav')[lp['start']:lp['start']+lp['length']]; X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=10**(np.interp(f,O.fo,gi if n=='idle' and gi is not None else gz if w=='z' and gz is not None else g)/20); X[f<32]=0; x=np.fft.irfft(X,len(x))
            c=cykl(x,r); 
            if por is not None: s=int(np.argmax(np.fft.irfft(np.conj(np.fft.rfft(por))*np.fft.rfft(c)))); x=np.roll(x,-int(round(s/1024*120/r*SR))); c=cykl(x,r)
            por=c/np.linalg.norm(c); m=int(round(len(x)*32000/SR)); x=resample(x,m); x*=.155/np.sqrt((x*x).mean()); pk=abs(x).max(); x=np.where(abs(x)>.8,np.sign(x)*(.8+.17*np.tanh((abs(x)-.8)/.17)),x)
            z=np.r_[x[-640:],x,x[:640]]; out.append(z); L.append([round(r),round((t+640)/32000,5),round(m/32000,5)]); t+=len(z)
        a=np.concatenate(out); wavfile.write(f'{wyj}/{nazwa}_{w}.wav',32000,(a*32767).astype('i2')); P[f'{nazwa}_{w}']=L; print(nazwa+'_'+w,len(L),'pętli',round(len(a)*2/1e6,2),'MB',[q[0] for q in L])
    return P
