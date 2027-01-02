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
PAS=np.array([20,150,300,1000,2000,5000,16000.])
def uloz(X,r,n,pasma,maks,dwa,nier,rng,zap=2,pol=0):
    # rozkłada energię: udziały pasm jak w pasma (%), pojedynczy rząd nie więcej niż maks, rząd 2 (zapłony) nie słabszy od 4 i mocniejszych, nierówność cylindrów nier
    f=np.fft.rfftfreq(2*(len(X)-1),1/SR); cel=np.array(pasma)/100; sr=np.sqrt(PAS[1:]*PAS[:-1]); N=len(X)-1; o=np.arange(1,N//n)
    if nier: # różnice między cylindrami: wstęgi co pół rzędu wokół mocnych rzędów
        B=X.copy()
        for d,w in ((1,nier),(2,nier*.7),(3,nier*.5)):
            fi=rng.uniform(0,6.28); X[d*n:]+=w*B[:-d*n]*np.exp(1j*fi); X[:-d*n]+=w*B[d*n:]*np.exp(-1j*fi)
    def rz(k): return slice(max(0,int((2*k-.25)*n)),int((2*k+.25)*n)+1)
    for _ in range(14):
        p=abs(X)**2; T=p.sum(); u=np.array([p[(f>=a)&(f<b)].sum() for a,b in zip(PAS,PAS[1:])])/T; d=np.clip(cel/np.maximum(u,1e-7),.02,50)**.25; X=X*np.exp(np.interp(np.log(np.maximum(f,1)),np.log(sr),np.log(d)))
        p=abs(X)**2; T=p.sum(); e2=p[rz(zap)].sum()
        if pol: # silniki z więcej niż czterema cylindrami: rzędy spoza wielokrotności zapłonów cicho
            for h in range(1,82):
                k=h/2; c_=dwa if k==zap else maks if k%zap==0 else maks*.55 if k%(zap/2)==0 else pol; z_=slice(max(0,int((h-.5)*n)),int((h+.5)*n)+1); e=p[z_].sum()
                if e>c_*T: X[z_]*=np.sqrt(c_*T/e)
            continue
        for k in range(1,41):
            e=p[rz(k)].sum(); m=(dwa if k==zap else maks)*T
            if k==2*zap: m=min(m,max(e2*.55,.01*T))
            if e>m: X[rz(k)]*=np.sqrt(m/e)
    return X
def narost(src,wyj,nazwa,g,gi,gz,hf,resz=.45,sila=2.6,dolne=None,prog=0,uk=None):
    """Bank z naturalnym wkręcaniem: szum przy niskich obrotach ściszony do resz, udział góry (>1,8 kHz) według hf(obroty) w %, głośność rośnie z obrotami jak w symulatorze (podzielona przez sila),
    pętle bez gazu w fazie pętli pod gazem. dolne: drugi eksport z gęstszym dołem do obrotów prog."""
    Q=[]
    for s,war in ((dolne,lambda r:r<=prog),(src,lambda r:r>prog)) if dolne else ((src,lambda r:1),):
        d=glob.glob(f'{s}/*/')[0]
        for q in json.load(open(d+'manifest.json'))['clips']:
            r=q['rpm']['mean']; 
            if q['name']=='idle': 
                if s==src: Q.append((r,'i',d,q))
            elif war(r): Q.append((r,'g' if q['name'].startswith('onload') else 'z',d,q))
    def barwa(q,d,k,r):
        lp=q['loop']; x=wcz(d+'wav/'+q['name']+'.wav')[lp['start']:lp['start']+lp['length']]; X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=10**(np.interp(f,O.fo,{'i':gi,'g':g,'z':gz}[k])/20); X[f<32]=0
        if k!='i': # ton = wielokrotności pół obrotu, reszta to szum
            n=int(round(len(x)/(120/r*SR))); m=np.full(len(X),resz); m[::max(n,1)]=1; X*=m
        if uk:
            n=int(round(len(x)/(120/r*SR))); return np.fft.irfft(uloz(X,r,n,uk['pasma'](k,r),uk['maks'],uk['dwa'],0 if k=='i' else uk['nier'],np.random.default_rng(5),uk.get('zap',2),uk.get('pol',0)),len(x))
        wy=f>1800; sh=1/(1+np.exp(-(np.log2(np.maximum(f,1)/1800))*3)); cel=hf(r)/100
        if k!='z':
            for _ in range(6): p=abs(X)**2; u=p[wy].sum()/p.sum(); z=np.sqrt(cel/(1-cel)*(1-u)/max(u,1e-9)); X*=1+(z-1)*sh
        return np.fft.irfft(X,len(x))
    I=[q for q in Q if q[1]=='i'][0]; G=sorted((q for q in Q if q[1]=='g'),key=lambda q:q[0]); Z={round(q[0]):q for q in Q if q[1]=='z'}; nat=np.array([q[3]['naturalLevelDb'] for q in G]); nat=np.maximum.accumulate(np.convolve(np.pad(nat,1,'edge'),[.25,.5,.25],'valid')); nat=(nat-nat[-1])/sila
    def obr(x,r,por):
        c=cykl(x,r)
        if por is not None: s=int(np.argmax(np.fft.irfft(np.conj(np.fft.rfft(por))*np.fft.rfft(c)))); x=np.roll(x,-int(round(s/1024*120/r*SR))); c=cykl(x,r)
        return x,c/np.linalg.norm(c)
    xi,por=obr(barwa(I[3],I[2],'i',I[0]),I[0],None); W={'g':[(I[0],xi,nat[0])],'z':[(I[0],xi,0)]}
    for q,n in zip(G,nat): x,por=obr(barwa(q[3],q[2],'g',q[0]),q[0],por); W['g'].append((q[0],x,n)); y=Z[round(q[0])]; x,_=obr(barwa(y[3],y[2],'z',y[0]),y[0],por); W['z'].append((y[0],x,0))
    P={}
    for w,l in W.items():
        L=[];out=[];t=0
        for r,x,n in l:
            m=int(round(len(x)*32000/SR)); x=resample(x,m); x*=.155*10**(n/20)/np.sqrt((x*x).mean()); x=.42*np.tanh(x/.42); x*=.155*10**(n/20)/np.sqrt((x*x).mean()); z=np.r_[x[-640:],x,x[:640]]; out.append(z); L.append([round(r),round((t+640)/32000,5),round(m/32000,5)]); t+=len(z)
        a=np.concatenate(out); wavfile.write(f'{wyj}/{nazwa}_{w}.wav',32000,(a*32767).astype('i2')); P[f'{nazwa}_{w}']=L
    print(nazwa,len(G)+1,'pętli, narastanie dB',nat.round(1)); return P
