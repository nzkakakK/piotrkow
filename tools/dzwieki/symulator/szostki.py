# silniki gotowych modeli: S54 i P60 (BMW), 2JZ-GTE i 2JZ-GE (Toyota); zap: zapłonów na obrót
import json,numpy as np,petle as p
K='/home/user/piotrkow/assets/dzwieki'; S=json.load(open(K+'/spis.json')); O=p.O
def mie(a,b,ra,rb): return lambda r:[u+(v-u)*min(1,max(0,(r-ra)/(rb-ra))) for u,v in zip(a,b)]
def rob(src,n,zap,gaz,bez,jal,nier,red,resz=.7,maks=.13,dwa=.24,sila=2.8,pol=.035):
    f='wy2/'+src; g=p.krzywa('wy1/'+src,'t',.9); gg,zz=mie(*gaz,1200,red),mie(*bez,1200,red)
    S.update(p.narost(f,K,n,g,p.dopasuj(f,'idle','t',.6),p.dopasuj(f,'offload','t',.7),None,resz=resz,sila=sila,uk=dict(zap=zap,pasma=lambda k,r:jal if k=='i' else gg(r) if k=='g' else zz(r),maks=maks,dwa=dwa,nier=nier,pol=pol)))
J=[46,26,20,6,1.8,.2]
rob('s54b','s54',3,([26,28,33,9.5,3.2,.3],[4,18,48,21,8,1]),([34,28,30,6.5,1.4,.1],[12,28,42,14,3.7,.3]),J,.10,8000)
rob('jz','jz',3,([32,28,29,8,2.7,.3],[8,24,45,16,6,1]),([38,28,27,5.7,1.2,.1],[18,30,38,11,2.8,.2]),J,.12,6800)
rob('jzna','jzna',3,([30,28,31,8,2.7,.3],[7,24,46,16,6,1]),([38,28,27,5.7,1.2,.1],[18,30,38,11,2.8,.2]),J,.10,6800)
rob('p60','p60',4,([34,28,28,7.5,2.3,.2],[7,26,45,15,6,1]),([40,28,25,5.7,1.2,.1],[18,32,37,10.5,2.3,.2]),[50,26,17,5,1.8,.2],.20,7400,pol=.07)
json.dump(S,open(K+'/spis.json','w'),separators=(',',':'))
