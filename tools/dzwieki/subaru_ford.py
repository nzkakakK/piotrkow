#!/usr/bin/env python3
"""Pętle Imprezy STI i Mondeo MK5 z nagrań prawdziwych aut (Freesound, CC0), osobno pod gazem i przy zdjętym gazie.
273334 ulose2piranha: Impreza WRX 2003, wydech 3"; 369797 t33kno: Impreza 2003, rozruch i próba startu;
500193 chlund: Citroën Jumpy 2.0 HDi (DW10, wspólna rodzina silników PSA i Forda, 2.0 TDCi); 268623 EverydaySounds: VW Golf GTI 2.0 turbo.
Użycie: python3 subaru_ford.py <katalog z id.mp3> <katalog wyjściowy>; punkty (czas, zapłony Hz) pochodzą ze śladu harmonicznych"""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from petle import wez, sledz, petla, ladnie, zapisz, SR
P = lambda *a: [(t, r / 30) for t, r in a]
O = { # odcinki nagrań: (czas s, obroty)
 'bieg0': (273334, P((.3, 726), (6.4, 726))), 'd1': (273334, P((10.14, 3006), (10.38, 2754), (10.62, 2451), (10.86, 2139), (11.1, 1716))), 'd2': (273334, P((16.5, 4320), (16.74, 3984), (16.98, 3594), (17.22, 3240), (17.46, 2892), (17.7, 2720))), 'd2b': (273334, P((17.94, 2904), (18.18, 2679), (18.42, 2331), (18.66, 2082))),
 'd3': (273334, P((25.05, 4599), (25.29, 4320), (25.53, 3921), (25.77, 3537), (26.01, 3189), (26.25, 2856), (26.49, 2526), (26.73, 2232), (26.97, 1944))), 'st': (273334, P((22.85, 3750), (23.02, 3789), (23.26, 3555), (23.5, 3366), (23.74, 3447), (23.98, 3495), (24.22, 3459), (24.4, 3600))),
 'a1': (273334, P((15.34, 2139), (15.58, 2376), (15.82, 3024), (16.06, 3300), (16.3, 4128))), 'a2': (273334, P((22.3, 2001), (22.54, 2586), (22.78, 3690))), 'a3': (273334, P((24.6, 3500), (24.94, 4188))),
 'b1': (369797, P((14.5, 999), (14.74, 2010), (14.98, 2658))), 'b2': (369797, P((20.3, 1032), (20.54, 2082), (20.78, 2754), (21.0, 2952))), 'e1': (369797, P((15.4, 3858), (15.64, 3582), (15.88, 3285), (16.12, 2922), (16.36, 2604), (16.6, 2301), (16.84, 2019), (17.08, 1797), (17.32, 1311))), 'e2': (369797, P((25.2, 3603), (25.44, 3216), (25.68, 2907), (25.92, 2586), (26.16, 2310), (26.4, 2016), (26.64, 1854))), 'bieg1': (369797, P((7, 852), (9.8, 850))),
 'h0': (500193, P((4, 908), (10.2, 906))), 'h1': (500193, P((10.72, 980), (10.94, 1518), (11.18, 1869), (11.36, 2120))), 'h2': (500193, P((11.42, 2200), (11.66, 1500))), 'h3': (500193, P((11.7, 1560), (11.9, 1890), (12.14, 2127), (12.38, 1740), (12.62, 1779), (12.86, 1731), (13.1, 1250))), 'h4': (500193, P((13.3, 1130), (14.5, 1008), (15.9, 945))),
 'g1': (268623, P((2.3, 1389), (2.54, 1611), (2.78, 1797), (3.02, 1995), (3.26, 2217), (3.5, 2577), (3.74, 2886), (3.98, 3375), (4.22, 3723))), 'g4': (268623, P((41.9, 1290), (42.38, 1506), (42.86, 1743), (43.34, 2025), (43.82, 2286), (44.3, 2553), (44.78, 2835), (45.26, 3246), (45.74, 3579), (46.22, 3876), (46.7, 4200)))}
R = { # bank: obroty pętli, odcinki, długość, połowa pasma obrotów
 'ej_z': [(740, 'bieg0', 1.9, .06), (1350, 'd1 d3 e1 e2', .9, .25), (1950, 'd2b d3 e1 e2 d1', 1.2, .14), (2500, 'd1 d2b d3 e1 e2', 1.4, .12), (3150, 'd2 d3 e1 e2 st', 1.4, .11), (3800, 'd2 d3 e1 st', 1.3, .11), (4350, 'd2 d3', .9, .13)],
 'ej_g': [(800, 'bieg1', 1.8, .08), (1500, 'b1 b2', .7, .34), (2150, 'a1 a2 b1 b2', .9, .24), (2700, 'a2 a1 b1 b2', 1.0, .2), (3480, 'st a1 a2', 1.7, .1), (4000, 'a1 a3 a2', .9, .18)],
 'hdi': [(905, 'h0', 1.9, .05), (1250, 'h4 h3 h1 h2', 1.0, .2), (1750, 'h3 h1 h2', 1.4, .11), (2100, 'h3 h1 h2', 1.0, .13)],
 'ecob': [(1380, 'g4 g1', 1.3, .12), (1750, 'g4 g1', 1.4, .1), (2200, 'g4 g1', 1.4, .1), (2750, 'g4 g1', 1.4, .1), (3350, 'g4 g1', 1.4, .1), (3950, 'g4 g1', 1.3, .12)]}
def kawalki(x, pkt, fz, pas):
    y, fi = sledz(x, pkt); f = np.gradient(fi) * SR; f = np.convolve(f, np.ones(3200) / 3200, 'same'); q = np.abs(np.log(f / fz)) < pas; q[:400] = q[-400:] = False; e = np.flatnonzero(np.diff(np.r_[0, q.astype(int), 0])); o = []
    for a, b in zip(e[::2], e[1::2]):
        p0, p1 = np.ceil(fi[a]), np.floor(fi[b - 1])
        if p1 - p0 >= 9: T = np.arange(int((p1 - p0) * SR / fz)) * fz / SR + p0; o.append(np.interp(np.interp(T, fi[a:b], np.arange(a, b)), np.arange(len(y)), y))
    return o
if __name__ == '__main__':
    src, out = sys.argv[1:3]; X = {}; S = {}
    for r, L in R.items():
        bl, op, t = [], [], .05
        for rpm, od, sek, pas in L:
            fz = rpm / 30; k = []
            for n in od.split(): i, pkt = O[n]; X.setdefault(i, wez(src, i)); k += kawalki(X[i], pkt, fz, pas)
            if not k: print('brak', r, rpm); continue
            b, n = petla(k, fz, 4, sek); F = np.fft.rfft(b)[n]; b = ladnie(np.roll(b, int(round(np.angle(F) / 2 / np.pi * SR / fz)))); # wspólna faza zapłonów, żeby sąsiednie pętle się nie znosiły
            m = int(.05 * SR); bl.append(np.r_[b[-m:], b, b[:m]]); op.append([rpm, round(t, 6), round(len(b) / SR, 6)]); t += len(b) / SR + .1; print(r, rpm, 'kawałków', len(k), 'zapłonów', n, 's', round(len(b) / SR, 2))
        zapisz(f'{out}/{r}.wav', bl); S[r] = op
    s = json.load(open(out + '/spis.json')); s.update(S); json.dump(s, open(out + '/spis.json', 'w'), separators=(',', ':'))
