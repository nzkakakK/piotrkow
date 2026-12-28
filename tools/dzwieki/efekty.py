#!/usr/bin/env python3
"""Efekty z nagrań CC0 do jednego pliku: python3 efekty.py <nagrania> <wyjście>"""
import sys, json
import numpy as np
from scipy.signal import butter, sosfiltfilt
from petle import wez, zapisz, SR
src, out = sys.argv[1:3]; bl = []; op = {}; t = 0
def dodaj(n, a, p, poz, hp=40):
    global t
    a = sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), a); a = a * poz / (np.sqrt((a ** 2).mean()) if p else np.abs(a).max()); a = np.tanh(a) if p else a
    z = np.r_[a[-1600:], a, a[:1600]] if p else np.r_[np.zeros(1600), a, np.zeros(1600)]; op[n] = [round((t + 1600) / SR, 6), round(len(a) / SR, 6), p]; bl.append(z); t += len(z); print(n, round(len(a) / SR, 2))
def petla(n, i, t0, d, poz, xf=.35, hp=40):
    x = wez(src, i); k, c, o = int(t0 * SR), int(d * SR), int(xf * SR); b = x[k:k + c + o].copy(); w = np.linspace(0, 1, o) * np.pi / 2; b[:o] = b[:o] * np.sin(w) + b[c:c + o] * np.cos(w); dodaj(n, b[:c], 1, poz, hp)
def raz(n, i, t0, d, poz, hp=40):
    x = wez(src, i)[int(t0 * SR):int((t0 + d) * SR)].copy(); f = np.minimum(1, np.minimum(np.arange(len(x)) / (.004 * SR), np.arange(len(x))[::-1] / (.12 * SR))); dodaj(n, x * f, 0, poz, hp)
petla('droga', 556122, 2, 5, .16); petla('szuter', 251662, 3, 5, .14, hp=90)
# pisk: najgłośniejszy równy fragment
x = wez(src, 614627); e = np.sqrt(np.convolve(x ** 2, np.ones(800) / 800, 'same'))[::800]; m = [e[a:a + 60].min() for a in range(len(e) - 60)]; a = int(np.argmax(m)); print('pisk od', a / 40, m[a], e.max()); petla('pisk', 614627, a / 40, 1.15, .16, .3, 300)
raz('drzwi_o', 46917, .38, .75, .6); raz('drzwi_z', 46917, 3.86, .65, .85); raz('kier1', 484420, .33, .1, .5, 200); raz('kier2', 484420, .68, .1, .32, 200)
petla('klakson', 436587, 1, 2, .2, .05); petla('klakson2', 182474, 1.75, .6, .18, .1, 200); raz('para', 504865, 0, 1.6, .5, 200)
raz('rozruch', 500193, .65, 1.6, .7); raz('rozruch_b', 425158, .3, 1.5, .7); raz('przejazd', 462862, .4, 4.6, .6)
zapisz(f'{out}/efekty.wav', bl); json.dump(op, open(f'{out}/efekty.json', 'w'))
