#!/usr/bin/env python3
"""Pętle silników z nagrań CC0 (Freesound): śledzi częstotliwość zapłonów, prostuje nagranie do stałych obrotów
i składa zapętlone próbki. Użycie: python3 petle.py <katalog z nagraniami id.mp3> <katalog wyjściowy>"""
import sys, json, subprocess, wave, os
import numpy as np
from scipy.signal import butter, sosfiltfilt, fftconvolve
SR = 32000
def wez(kat, i, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{kat}/{i}.mp3', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.float32).astype(float)
# nagranie: lista odcinków, każdy to punkty (czas s, zapłony Hz) odczytane z wykresu
ODC = {
 748027: [[(.3, 33.4), (16.5, 33.4)]],
 433584: [[(3, 48), (9.7, 48)], [(10.6, 100), (11.3, 72), (11.9, 56), (12.7, 77), (13.6, 95), (14.7, 97)], [(15.7, 112), (17.1, 97), (18.2, 62), (19.3, 49)]],
 333320: [[(4.1, 90), (5.93, 105), (9.4, 151)], [(10.2, 92), (11.9, 102)]],
 141459: [[(19.6, 130), (25, 204)], [(25.8, 134), (33.7, 172)], [(34.5, 125), (48, 148)]],
 812474: [[(1, 28.6), (24, 28.6)]],
 702483: [[(3.7, 112), (6, 172), (9.7, 218)], [(11.2, 144), (13.3, 145), (16, 175), (20, 216)]],
 865222: [[(.3, 27.5), (4.6, 27.5)], [(11.42, 39), (12.44, 51), (13.32, 62), (14.39, 67), (15.46, 75), (15.95, 90), (16.43, 110), (17.02, 125), (17.85, 131)], [(41.58, 48), (42.95, 66), (44.16, 82)], [(36.47, 42), (37.49, 87)], [(37.59, 85), (38.32, 43)]],
 500193: [[(4, 30), (10.2, 30)]],
 435656: [[(8, 30), (50, 30)]],
 165168: [[(15.8, 65), (19.3, 85)], [(20.6, 63), (28, 85)], [(29.4, 63), (39, 85)]],
 518294: [[(.3, 27), (4.1, 27)], [(9.5, 30.5), (28, 30.5)]],
 496171: [[(5, 139), (6.8, 222)], [(7.9, 160), (10.2, 207)], [(11.4, 160), (18.1, 182), (20.7, 239)]],
 543960: [[(1.2, 52), (4, 56), (7.5, 57)]],
}
# rodzina: n = zapłony na obrót, pętle (obroty, nagranie)
ROD = {
 'diesel': dict(n=2, p=[(825, 865222), (1200, 865222), (1650, 865222), (2150, 865222), (2800, 865222), (3850, 865222)]),
 'benzyna': dict(n=2, p=[(1000, 748027), (1440, 433584), (2050, 433584), (2850, 333320), (3500, 333320), (4350, 333320), (5100, 141459), (5900, 141459)]),
 'klasyk': dict(n=2, p=[(860, 812474), (1440, 433584), (2100, 433584), (3000, 433584), (3700, 702483), (4400, 702483), (5300, 702483), (6300, 702483)]),
 'turbo': dict(n=2, p=[(1000, 748027), (1440, 433584), (2050, 433584), (2850, 333320), (3700, 333320), (4850, 496171), (5500, 496171), (6300, 496171)]),
 'ciezki': dict(n=3, p=[(600, 435656), (1290, 165168), (1450, 165168), (1640, 165168)]),
 'traktor': dict(n=2, p=[(810, 518294), (915, 518294), (1930, 165168), (2430, 165168)]),
 'maluch': dict(n=1, p=[(900, 543960), (1500, 543960), (2300, 543960), (3350, 543960)]),
}
def sledz(x, pkt):
    """faza zapłonów w odcinku: najpierw szczyty widma przy podanych punktach, potem dokładnie przez demodulację"""
    t0, t1 = pkt[0][0], pkt[-1][0]; y = x[int(t0 * SR):int(t1 * SR)]; d = 8; lo = sosfiltfilt(butter(6, 900, fs=SR, output='sos'), y)[::d]; sr = SR / d
    N = 1024; hop = 80; w = np.hanning(N); pad = np.pad(lo, N // 2); k = np.arange(0, len(lo), hop); F = np.log(np.abs(np.fft.rfft(np.stack([pad[a:a + N] * w for a in k]), 8192, axis=1)) + 1e-4)
    f0 = np.interp(k / sr, [a - t0 for a, _ in pkt], [b for _, b in pkt]); m = np.linspace(.87, 1.13, 61); C = np.zeros((len(k), 61))
    for h in (1, 2, 3, 4):
        b = f0[:, None] * m * h * 8192 / sr; i = b.astype(int); q = b - i; r = np.arange(len(k))[:, None]; C += (F[r, i] * (1 - q) + F[r, i + 1] * q) * (1 if h < 3 else .5)
    C -= C.max(1, keepdims=True); C -= 1.2 * (m - 1)[None] ** 2 * 60; P = np.zeros_like(C); B = np.zeros(C.shape, int); P[0] = C[0]; kar = .06 * (np.arange(61)[:, None] - np.arange(61)[None]) ** 2
    for j in range(1, len(k)): Q = P[j - 1][:, None] - kar; B[j] = Q.argmax(0); P[j] = C[j] + Q.max(0)
    s = [P[-1].argmax()]
    for j in range(len(k) - 1, 0, -1): s.append(B[j][s[-1]])
    f = f0 * m[np.array(s[::-1])]; f = np.interp(np.arange(len(lo)), k, f); fi = np.cumsum(f) / sr
    best = None
    for h in (1, 2):
        z = lo * np.exp(-2j * np.pi * fi * h); g = np.hanning(int(sr / 4)); g /= g.sum(); z = fftconvolve(z, g, 'same'); s_ = np.abs(z).mean()
        if best is None or s_ > best[0] * 1.6: best = (s_, np.unwrap(np.angle(z)) / 2 / np.pi / h)
    fi = fi + best[1]; fi = np.maximum.accumulate(fi + np.arange(len(fi)) * 1e-9)
    return y, np.interp(np.arange(len(y)) / d, np.arange(len(fi)), fi)
def prosto(x, seg, fz):
    """kawałki o zapłonach bliskich fz, przeliczone na stałe obroty"""
    o = []
    for pkt in seg:
        y, fi = sledz(x, pkt); f = np.gradient(fi) * SR; f = np.convolve(f, np.ones(3200) / 3200, 'same'); q = np.abs(np.log(f / fz)) < .085; q[:1600] = q[-1600:] = False
        e = np.flatnonzero(np.diff(np.r_[0, q.astype(int), 0]))
        for a, b in zip(e[::2], e[1::2]):
            p0, p1 = np.ceil(fi[a]), np.floor(fi[b - 1])
            if p1 - p0 >= 6: T = np.arange(int((p1 - p0) * SR / fz)) * fz / SR + p0; o.append(np.interp(np.interp(T, fi[a:b], np.arange(a, b)), np.arange(len(y)), y))
    return o
def petla(k, fz, cykl, sek=1.7):
    """skleja kawałki w pętlę o całkowitej liczbie cykli; szwy dopasowane korelacją"""
    k = sorted((a / (np.sqrt((a ** 2).mean()) + 1e-9) for a in k), key=len, reverse=True); L = SR / fz; xf = int(L * 4); n = max(cykl * 2, round(sek * fz / cykl) * cykl); cel = int(round(n * L))
    if len(k[0]) >= cel + xf + L * cykl: a = k[0]; s = (len(a) - cel - xf) // 2; b = a[s:s + cel + xf].copy()
    else:
        b = k[0].copy(); j = 0
        while len(b) < cel + xf:
            j += 1; c = k[j % len(k)]; og = b[-xf:]; best = max(range(0, max(1, min(len(c) - 2 * xf, int(L * cykl))), 8), key=lambda s: (og * c[s:s + xf]).sum()); c = c[best:]; w = np.linspace(0, 1, xf); r = (og * c[:xf]).mean(); w1, w0 = np.sin(w * np.pi / 2) ** (1 + max(0, r)), np.cos(w * np.pi / 2) ** (1 + max(0, r)); b = np.r_[b[:-xf], og * w0 + c[:xf] * w1, c[xf:]]
        # długość całkowita w cyklach
        b = b[:cel + xf]
    og = b[cel:cel + xf]; best = 0; r = (og * b[:xf]).mean(); w = np.linspace(0, 1, xf); e = 1 + max(0, min(1, r)); b[:xf] = b[:xf] * np.sin(w * np.pi / 2) ** e + og * np.cos(w * np.pi / 2) ** e
    return b[:cel], n
def wolniej(a, fz, cel_f, cykl):
    """te same wybuchy rzadziej: barwa zostaje, zmienia się tylko odstęp zapłonów (Maluch na niskich obrotach)"""
    L = SR / fz; n = max(cykl * 4, round(1.7 * cel_f / cykl) * cykl); L2 = SR / cel_f; o = np.zeros(int(round(n * L2))); g = int(L * 1.9); w = np.r_[np.linspace(0, 1, int(L * .25)), np.exp(-np.linspace(0, 3.2, g - int(L * .25)))]; ile = int(len(a) / L) - 3
    e = np.array([np.abs(a[int(i * L / 24):int(i * L / 24) + int(L / 6)]).mean() for i in range(24)]); st = int(e.argmax() * L / 24)
    for j in range(n):
        s = int(st + (j * 7 % ile) * L); q = a[s:s + g]; q = q * w[:len(q)] * (1 + .12 * np.sin(j * 2.4)); i = (int(j * L2) + np.arange(len(q))) % len(o); o[i] += q
    return o, n
def zapisz(p, b):
    b = np.concatenate(b); w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
def ladnie(b, poz=.16):
    B = np.r_[b, b, b]; B = sosfiltfilt(butter(2, 24, 'high', fs=SR, output='sos'), B)[len(b):2 * len(b)]; B *= poz / np.sqrt((B ** 2).mean()); return np.tanh(B * 1.1) / 1.1
if __name__ == '__main__':
    src, out = sys.argv[1:3]; tylko = sys.argv[3:]; os.makedirs(out, exist_ok=True)
    for r in tylko or ROD:
        R = ROD[r]; bl = []; op = []; t = 0; pam = {}
        for rpm, i in R['p']:
            fz = rpm / 60 * R['n']; x = pam.setdefault(i, wez(src, i)); cykl = {1: 2, 2: 4, 3: 6}[R['n']]
            if r == 'maluch':
                k = prosto(x, ODC[i], 55.8); a, _ = petla(k, 55.8, 2, 3); b, n = (a, _) if rpm == 3350 else wolniej(a, 55.8, fz, 2)
            else:
                k = prosto(x, ODC[i], fz)
                if not k: print('BRAK', r, rpm); continue
                b, n = petla(k, fz, cykl)
            F = np.fft.rfft(b)[n]; b = ladnie(np.roll(b, int(round(np.angle(F) / 2 / np.pi * SR / fz)))); A = np.correlate(np.r_[b, b][:len(b) + int(SR / fz * cykl)][int(SR / fz * cykl):], b, 'valid')[0] / (b ** 2).sum()
            print(r, rpm, i, 'kawałki', [round(len(a) / SR, 1) for a in k][:6], 's', round(len(b) / SR, 2), 'powtarzalność cyklu', round(A, 2)); op.append([rpm, round(t / SR, 6), round(len(b) / SR, 6)]); z = np.r_[b[-1600:], b, b[:1600]]; op[-1][1] = round((t + 1600) / SR, 6); bl.append(z); t += len(z)
        zapisz(f'{out}/{r}.wav', bl); json.dump(op, open(f'{out}/{r}.json', 'w'))
