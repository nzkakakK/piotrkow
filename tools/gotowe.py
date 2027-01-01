"""Gotowe kafle całej okolicy tym samym generatorem co miasto (world.py i kafel.py w trybie REGION). Od najbliższych Piotrkowowi; można przerwać i wznowić.
Użycie: python3 tools/gotowe.py <pełne dane Overture> <wynik> [ile regionów]. Region = 2 x 2 kafle po 3,2 km, wynik: <wynik>/a_b/i_j.bin"""
import sys, os, subprocess, shutil, math, time; from concurrent.futures import ThreadPoolExecutor
D, W = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 999; H = os.path.dirname(os.path.abspath(__file__)); os.makedirs(W + '/stan', exist_ok=True)
L = sorted(((a, b) for a in range(0, 32, 2) for b in range(0, 24, 2)), key=lambda q: math.hypot(-60000 + (q[0] + 1) * 3200 - 2300, -28000 + (q[1] + 1) * 3200 - 2000))
L = [q for q in L if not os.path.exists(f'{W}/stan/{q[0]}_{q[1]}')][:N]; T0 = time.time()
def wiadukty(q): # sam spis wiaduktów regionu, bez kafli
    a, b = q; i0, j0 = a * 8 - 150, b * 8 - 70; R = f'{i0},{i0 + 15},{j0},{j0 + 15}'; t = f'{W}/tmp/c{a}_{b}'; os.makedirs(t + '/wyn', exist_ok=True); E = dict(os.environ, REGION=R, WYNIK=t + '/wyn/', SAME_WIADUKTY='1', OMP_NUM_THREADS='1')
    for c in ([sys.executable, H + '/gotowe_dane.py', D, t, R], [sys.executable, H + '/world.py', t, '--']): p = subprocess.run(c, env=E, capture_output=True, text=True)
    if p.returncode: open(f'{W}/bledy.txt', 'a').write(f'wiadukty {a},{b}\n{p.stderr[-800:]}\n')
    else: shutil.copy(t + '/wyn/cor.json', f'{W}/cor/{a}_{b}.json')
    shutil.rmtree(t)
if os.environ.get('WIADUKTY'):
    with ThreadPoolExecutor(4) as P: list(P.map(wiadukty, [(a, b) for a in range(0, 32, 2) for b in range(0, 24, 2) if not os.path.exists(f'{W}/cor/{a}_{b}.json')][:N]))
    print('WIADUKTY KONIEC'); sys.exit()
def region(q):
    a, b = q; i0, j0 = a * 8 - 150, b * 8 - 70; R = f'{i0},{i0 + 15},{j0},{j0 + 15}'; t = f'{W}/tmp/{a}_{b}'; os.makedirs(t + '/wyn', exist_ok=True); E = dict(os.environ, REGION=R, WYNIK=t + '/wyn/', PROCESY='1', OMP_NUM_THREADS='1')
    for c in ([sys.executable, H + '/gotowe_dane.py', D, t, R], [sys.executable, H + '/world.py', t, '--']):
        for proba in range(2):
            p = subprocess.run(c, env=E, capture_output=True, text=True)
            if p.returncode == 0: break
        if p.returncode: open(f'{W}/bledy.txt', 'a').write(f'{a},{b} {c[1]}\n{p.stderr[-1500:]}\n'); shutil.rmtree(t); return
    zle = [l for l in p.stdout.splitlines() if 'Traceback' in l or ' 0 KB' in l]; n = 0
    for f in os.listdir(t + '/wyn/c'):
        i, j = map(int, f[:-4].split('_'))
        if -7 <= i <= 25 and -10 <= j <= 12: continue # kafle miasta zostają nietknięte
        d = f'{W}/{(i + 150) // 8}_{(j + 70) // 8}'; os.makedirs(d, exist_ok=True); shutil.move(f'{t}/wyn/c/{f}', f'{d}/{f}'); n += 1
    if zle: open(f'{W}/bledy.txt', 'a').write(f'{a},{b} kafle {len(zle)}\n' + '\n'.join(zle[:5]) + '\n')
    shutil.copy(t + '/wyn/cor.json', f'{W}/cor/{a}_{b}.json'); shutil.rmtree(t); open(f'{W}/stan/{a}_{b}', 'w').write(str(n)); print(a, b, 'kafli', n, 'czas', round(time.time() - T0), flush=True)
with ThreadPoolExecutor(4) as P: list(P.map(region, L))
print('KONIEC')
