# Gdzie w grze leży ulica: python3 tools/paczki/ulica.py "Lipowa" "Złota"  → nazwa, zakres x i z, kafle data/c
import json,gzip,sys,os
m=json.loads(gzip.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/miasto.json.gz')).read())
for k,n in enumerate(m['names']):
    if any(q.lower() in n.lower() for q in sys.argv[1:]):
        P=[p for e in m['edges'] if e[7]==k for p in e[2]]
        if P: X=[p[0] for p in P]; Z=[p[1] for p in P]; print(n,'| x',round(min(X)),round(max(X)),'| z',round(min(Z)),round(max(Z)),'| kafle',*sorted({f'{int(p[0]//400)}_{int(p[1]//400)}' for p in P}))
