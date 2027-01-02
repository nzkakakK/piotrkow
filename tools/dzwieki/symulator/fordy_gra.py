import json,re,numpy as np,petle as p
exec(open('fbank.py').read().split('def b(')[0].split("S.update")[0].replace("import json,re,numpy as np,petle as p",""))
O=p.O; J=O.cel('hdi',800,1000); D=O.cel('hdi',1200,2200); T=O.cel('turbo',2000,3000); TI=T-10*(O.fo>900)
lin=lambda *q:(lambda r:float(np.interp(r,[a for a,b in q],[b for a,b in q])))
S.update(p.narost('wy2/td_b',K,'td_b',p.krzywa('wy1/td_b','d',.85,lambda f:gb(420,1.0,3)(f)-3*(f<100)-4*(f>4000)),p.dopasuj('wy2/td_b','idle',J-6*(O.fo>1500),.85),p.dopasuj('wy2/td_b','offload',D-5*(O.fo>1500),.8),lin((800,11),(1500,9),(2500,8),(4700,8)),dolne='wy3/td_b',prog=2550))
S.update(p.narost('wy2/eb_b',K,'eb_b',p.krzywa('wy1/eb_b','t',.9,lambda f:gb(450,.9,2)(f)-2*(f<100)),p.dopasuj('wy2/eb_b','idle',TI,.85),p.dopasuj('wy2/eb_b','offload',T-4*(O.fo>900),.8),lin((800,4),(1500,3.5),(3500,4.5),(6600,7)),dolne='wy3/eb_b',prog=2450))
json.dump(S,open(K+'/spis.json','w'))
