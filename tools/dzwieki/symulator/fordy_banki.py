import json,re,numpy as np,petle as p
K='kopia/assets/dzwieki'; S=json.load(open(K+'/spis.json')); lg=np.log2
gb=lambda f0,w,d:(lambda f:d*np.exp(-(lg(f/f0)/w)**2))
# A: z zewnątrz, twardy klekot. B: wyciszony, więcej turbo i środka
O=p.O; J=O.cel('hdi',800,1000); D=O.cel('hdi',1200,2200); T=O.cel('turbo',2000,3000)
def b(n,c,sila,dod,ji,zi,si=.85):
    S.update(p.bank('wy2/'+n,p.krzywa('wy1/'+n,c,sila,dod),K,n,p.dopasuj('wy2/'+n,'idle',ji,si),p.dopasuj('wy2/'+n,'offload',zi,.8)))
b('td_a','d',1.0,lambda f:gb(2200,.9,1)(f)-3*(f<110),J,D,.95)
b('td_b','d',.85,lambda f:gb(420,1.0,3)(f)-3*(f<100)-4*(f>4000),J-6*(O.fo>1500),D-5*(O.fo>1500))
# wolne obroty benzyny: miękkie, bez syku
TI=T-10*(O.fo>900)
b('eb_a','t',.9,lambda f:gb(900,1.1,3)(f)-3*(f<120),TI,T-3*(O.fo>900))
b('eb_b','t',.9,lambda f:gb(450,.9,2)(f)-2*(f<100),TI,T-4*(O.fo>900))
json.dump(S,open(K+'/spis.json','w'))
f='kopia/src/prezentacja/nagrania.js'; s=open(f).read()
W={'td150':"{ g: 'td_a_g', z: 'td_a_z', bas: [84, 0], sr: [1500, 0], jasno: [6500, 13000], kab: [800, 2600], tur: [7600, .5, .3, 2.5], upust: [.018, .16], dol: 0, gl: [1.0, 1.55] }",
'td210':"{ g: 'td_b_g', z: 'td_b_z', bas: [84, 0], sr: [1500, 0], jasno: [4200, 9000], kab: [700, 2200], tur: [6800, .9, .26, 3.1], upust: [.02, .18], dol: 0, gl: [1.0, 1.6] }",
'eb240':"{ g: 'eb_a_g', z: 'eb_a_z', bas: [108, 0], sr: [620, 0], jasno: [5200, 13000], kab: [700, 2600], tur: [6400, .5, .25, 2.9], upust: [.07, .2], dol: 0, gl: [0.9, 1.9] }",
'eb160':"{ g: 'eb_b_g', z: 'eb_b_z', bas: [108, 0], sr: [620, 0], jasno: [4800, 12000], kab: [700, 2600], tur: [6900, .6, .22, 3.3], upust: [.06, .2], dol: 0, gl: [0.9, 1.9] }"}
for k,v in W.items(): s,n=re.subn(r'\b'+k+r': \{[^\n]*?gl: \[[^\]]*\] \}',lambda m:k+': '+v,s,count=1); assert n==1,k
open(f,'w').write(s)
# wszystkie próbki jadą z fizyką 150 KM / 240 KM, żeby porównywać sam dźwięk
t='kopia/tools/nagrania.cjs'; s=open(t).read(); i=s.index("for (const [t, i, n] of [["); j=s.index("]])",i)+3
s=s[:i]+"for (const [t, i, n] of [['mondeo5', 0, 'diesel_A'], ['mondeo5', 2, 'diesel_B'], ['mondeo5', 3, 'ecoboost_A'], ['mondeo5', 1, 'ecoboost_B']])"+s[j:]; open(t,'w').write(s)
