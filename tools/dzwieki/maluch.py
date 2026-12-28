#!/usr/bin/env python3
"""Fiat 126p: dwa cylindry pracujące co obrót (wał 360°), chłodzenie powietrzem. Pętle liczone z modelu: nierówne zapłony, rezonanse wydechu
i blachy, stuk zaworów, szum dmuchawy. Wszystko składane kołowo, więc pętla nie ma szwu. Użycie: python3 maluch.py"""
import os, json, wave
import numpy as np
SR = 32000; K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'dzwieki', ''); r = np.random.default_rng(126)
OBR = [850, 1300, 1900, 2600, 3400, 4300, 5300]
def rez(n, lista):
    t = np.arange(n) / SR; h = np.zeros(n)
    for f, tl, g in lista: h += g * np.exp(-t / tl) * np.sin(2 * np.pi * f * t)
    return h
def pasmo(x, a, b):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (a / np.maximum(f, 1)) ** 4) / np.sqrt(1 + (f / b) ** 4), len(x))
def petla(obr):
    ob = max(24, round(2.0 * obr / 60 / 2) * 2); n = round(ob * 60 / obr * SR); T = n / ob; x = np.zeros(n); tik = np.zeros(n); g = np.zeros(n); w = obr / 5300
    for i in range(ob):
        cyl = i % 2; a = (1, .80)[cyl] * (1 + r.normal(0, .10 - .05 * w)); p = (i + (.018 if cyl else 0) + r.normal(0, .006)) * T   # drugi cylinder słabszy i spóźniony: charakterystyczne „pyrkanie”
        L = int(SR * .012); t = np.arange(L) / SR; im = a * (np.exp(-t / .0011) - .55 * np.exp(-t / .0032)); np.add.at(x, (int(p) + np.arange(L)) % n, im)
        np.add.at(g, (int(p) + np.arange(int(T * .8))) % n, a * np.exp(-np.arange(int(T * .8)) / SR / .010))
        for z in (.12, .43, .61, .93): L2 = int(SR * .004); np.add.at(tik, (int(p + z * T) + np.arange(L2)) % n, r.uniform(.5, 1) * np.exp(-np.arange(L2) / SR / .0007) * r.normal(0, 1, L2))
    H = rez(n, [(78, .030, 1.0), (128, .022, 1.15), (205, .014, .95), (335, .009, .8), (560, .006, .55), (920, .0035, .42), (1500, .002, .28), (2300, .0013, .16)])
    wyd = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(H), n); wyd /= np.sqrt((wyd ** 2).mean()); wyd = np.tanh(wyd * .85) / .85
    sz = pasmo(r.normal(0, 1, n), 350, 2600) * (.25 + g); sz /= np.sqrt((sz ** 2).mean()); bl = pasmo(tik, 1700, 5200); bl /= np.sqrt((bl ** 2).mean())
    lop = pasmo(r.normal(0, 1, n), 14 * obr / 60 * .8, 14 * obr / 60 * 1.25); lop /= np.sqrt((lop ** 2).mean())  # dmuchawa
    y = wyd + sz * (.16 + .12 * w) + bl * (.20 - .06 * w) + lop * (.05 + .20 * w); return y / np.sqrt((y ** 2).mean()) * (.105 + .045 * w), n
spis = json.load(open(K + 'spis.json')); out = []; L = []; poz = 0
for o in OBR:
    y, n = petla(o); z = int(.05 * SR); blok = np.concatenate([y[-z:], y, y[:z]]); L.append([o, round((poz + z) / SR, 5), round(n / SR, 5)]); out.append(blok); poz += len(blok)
d = np.concatenate(out); print('szczyt', abs(d).max(), 's', len(d) / SR); d = np.clip(d, -.98, .98)
with wave.open(K + 'maluch.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((d * 32767).astype('<i2').tobytes())
spis['maluch'] = L; json.dump(spis, open(K + 'spis.json', 'w'), separators=(',', ':'), ensure_ascii=False)
