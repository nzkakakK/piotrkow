# wyrównanie barwy do widma prawdziwych nagrań i ściśnięcie różnic głośności
import numpy as np, glob, json, sys; from scipy.io import wavfile; from scipy.signal import welch, firwin2, fftconvolve, butter, sosfilt; from scipy.ndimage import uniform_filter1d, maximum_filter1d
import warnings; warnings.filterwarnings('ignore'); K='/home/user/piotrkow/assets/dzwieki/'; SP=json.load(open(K+'spis.json')); SR=44100; fo=np.geomspace(40,15000,48)
def wid(x):
    f,p=welch(x,SR,nperseg=8192); return np.array([10*np.log10(p[(f>=c/1.33)&(f<=c*1.33)].mean()+1e-16) for c in fo])
def cel(b,lo,hi):
    sr,x=wavfile.read(K+b+'.wav'); x=x/32768.; return np.mean([wid(x[int(t*sr):int((t+d)*sr)]) for r,t,d in SP[b] if lo<=r<=hi],0)
CEL={'t':cel('turbo',2800,6000),'d':cel('hdi',1200,2200)}
def obrob(x,ref,c,sila=.8,lim=(-16,30)):
    a=wid(ref); g=(CEL[c]-a); g-=np.interp(200,fo,g); g=np.clip(g*sila,*lim); g=np.convolve(np.pad(g,3,'edge'),np.ones(7)/7,'valid'); g[fo>9000]-=np.linspace(0,8,(fo>9000).sum())
    h=firwin2(4097,np.r_[0,20,fo,SR/2],np.r_[0,.1,10**(g/20),0],fs=SR); y=fftconvolve(x,h,'same'); y=sosfilt(butter(2,35,'high',fs=SR,output='sos'),y)
    e=np.sqrt(uniform_filter1d(y*y,int(.12*SR))+1e-12); m=np.percentile(e,90); y*= (np.maximum(e,m*.004)/m)**-.76; y/=np.percentile(abs(y),99.9); return np.tanh(y*.9)*.85, g
if __name__=='__main__':
    for n in sys.argv[1:]:
        d=glob.glob(f'wy1/{n}/*/wav')[0]; R={q:wavfile.read(f'{d}/{q}.wav')[1]/32768. for q in ('idle','rev_blip','pull_gears_1_4')}; x=np.concatenate([R['idle'][:int(2.5*SR)],R['rev_blip'],R['pull_gears_1_4'][:22*SR]]); y,g=obrob(x,R['pull_gears_1_4'],'d' if n[:2]=='td' else 't'); wavfile.write(f'demo_{n}.wav',SR,(y*32767).astype('i2'))
        f,p=welch(y[int(9*SR):],SR,nperseg=4096); T=p.sum(); print(n,round(len(y)/SR,1),'s korekta dB',g[[0,10,20,30,40,47]].round(),'pasma %',[round(100*p[(f>=a)&(f<b)].sum()/T,1) for a,b in ((20,300),(300,1000),(1000,2000),(2000,5000),(5000,16000))],'jałowe/gaz',(np.sqrt((y[:SR]**2).mean())/np.sqrt((y[-5*SR:-2*SR]**2).mean())).round(2))
