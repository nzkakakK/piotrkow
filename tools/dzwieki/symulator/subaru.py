import json,petle as p
K='/home/user/piotrkow/assets/dzwieki'; S=json.load(open(K+'/spis.json'))
for n in ('ej25','s208','fa20'): S.update(p.bank('wy2/'+n,p.krzywa('wy1/'+n,'t'),K,n))
json.dump(S,open(K+'/spis.json','w'),separators=(',',':'))
