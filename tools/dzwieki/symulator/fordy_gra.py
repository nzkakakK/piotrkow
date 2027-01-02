import json,re,numpy as np,petle as p
exec(open('fbank.py').read().split('def b(')[0].split("S.update")[0].replace("import json,re,numpy as np,petle as p",""))
O=p.O; J=O.cel('hdi',800,1000); D=O.cel('hdi',1200,2200); T=O.cel('turbo',2000,3000); TI=T-10*(O.fo>900)
lin=lambda *q:(lambda r:float(np.interp(r,[a for a,b in q],[b for a,b in q])))
def mie(a,b,ra,rb): return lambda r:[u+(v-u)*min(1,max(0,(r-ra)/(rb-ra))) for u,v in zip(a,b)]
# udziały pasm 20-150, 150-300, 300-1k, 1-2k, 2-5k, >5k; diesel według nagrania 2.0 HDi, z łagodniejszą górą
dg=mie([30,20,24,15,9,2],[16,20,36,17,9,2],1000,4200); dz=mie([38,20,24,11,6,1],[26,24,32,11,6,1],1000,4200)
S.update(p.narost('wy2/td_b',K,'td_b',p.krzywa('wy1/td_b','d',.85),p.dopasuj('wy2/td_b','idle',J-4*(O.fo>1500),.85),p.dopasuj('wy2/td_b','offload',D,.8),None,resz=1,sila=3,dolne='wy3/td_b',prog=2550,uk=dict(pasma=lambda k,r:[30,24,20,16,9,1] if k=='i' else dg(r) if k=='g' else dz(r),maks=.1,dwa=.22,nier=.22)))
eg=mie([24,24,38,10,3.5,.5],[10,20,48,15,6,1],1200,6000); ez=mie([32,26,34,6,1.8,.2],[18,26,44,9,2.7,.3],1200,6000)
S.update(p.narost('wy2/eb_b',K,'eb_b',p.krzywa('wy1/eb_b','t',.9),p.dopasuj('wy2/eb_b','idle',TI,.85),p.dopasuj('wy2/eb_b','offload',T-4*(O.fo>900),.8),None,resz=.7,dolne='wy3/eb_b',prog=2450,uk=dict(pasma=lambda k,r:[50,22,20,6,1.8,.2] if k=='i' else eg(r) if k=='g' else ez(r),maks=.13,dwa=.24,nier=.12)))
json.dump(S,open(K+'/spis.json','w'))
