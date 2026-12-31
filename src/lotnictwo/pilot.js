// Sterowanie: pełne z pada, uproszczone z klawiatury, oraz prawa prowadzenia używane przez pomoc klawiatury (później także przez samodzielne szybowce).
// Każda pomoc porusza wyłącznie sterami. Fizyka jest zawsze ta sama.
import { clamp, katy } from './wek.js';
const krzywa = (v, k = .55) => v * (1 - k) + v ** 3 * k; /* środek gałki delikatny, koniec pełny */
/* prowadzenie na zadaną prędkość i przechylenie */
export function prowadz(S, wy, m, cel, dt) {
  const k = katy(S.q), V = wy.ias || cel.v, e = V - cel.v; m.i = clamp((m.i || 0) + e * dt * .02, -.35, .35); if (wy.naZiemi) m.i = 0; const p = clamp(e * .03 + m.i, -.32, .30) - .02 + (cel.f || 0), n = 1 / Math.max(.5, Math.cos(k.roll)) - 1;
  return { ster: clamp((p - k.pitch) * 1.9 - S.w[2] * .9 + n * .55 + (m.t || 0), -.9, .9), lotki: clamp((cel.prz - k.roll) * 1.9 - S.w[0] * .75, -1, 1), kier: clamp((wy.be || 0) * 3 + S.w[0] * .25, -1, 1), noga: 1 };
}
export class Pilot {
  constructor() { this.st = { ster: 0, lotki: 0, kier: 0, ham: 0, trym: 0, kolo: 0 }; this.prosta = true; this.czul = 1; this.m = {}; this.cel = { v: 25, prz: 0 }; this.kl = 0; }
  zeruj(v = 25, trym = 0) { Object.assign(this.st, { ster: 0, lotki: 0, kier: 0, ham: 0, trym, kolo: 0 }); this.m = {}; this.cel = { v, prz: 0 }; }
  /* k: wciśnięte klawisze, g: surowy pad albo null */
  krok(dt, k, g, S, wy) {
    const s = this.st, b = i => g?.buttons[i]?.value || 0, o = i => { const v = g?.axes[i] || 0, z = .07; return Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z); }, gx = krzywa(o(0)) * this.czul, gy = krzywa(o(1)) * this.czul, gn = krzywa(b(7) - b(6), .35), kx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), ky = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), kn = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), ziem = wy.naZiemi > 0;
    if (gx || gy || gn || b(4) || b(5)) this.kl = 0; else if (kx || ky || kn || k.Space) this.kl = 1;
    s.ham = clamp(s.ham + ((k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0)) * dt * .7 + (b(5) - b(4)) * dt * .9, 0, 1); s.kolo = Math.max(k.Space && ziem ? 1 : 0, b(0)); const dt_ = ((k.KeyZ ? 1 : 0) - (k.KeyX ? 1 : 0)) + (b(12) > .5 ? 1 : 0) - (b(13) > .5 ? 1 : 0); /* Z i krzyżak w górę: nos w dół */ s.trym = clamp(s.trym + dt_ * dt * .35, -1, 1);
    if (b(1) > .5) { /* B: trymer ustawia się tam, gdzie teraz trzymasz drążek */ const d = -s.ster / .42 * dt * 1.6; s.trym = clamp(s.trym + clamp(d, -dt, dt), -1, 1); }
    if (this.kl && this.prosta && !ziem) { const c = this.cel; if (this.st0 !== 1) { this.st0 = 1; const q = katy(S.q); c.v = clamp(wy.ias || 25, 20, 50); c.prz = clamp(q.roll, -.8, .8); this.m = {}; } { const q = katy(S.q).roll; c.prz = clamp(clamp(c.prz + kx * dt * .5, -.96, .96), q - .45, q + .45); } if (!kx && Math.abs(c.prz) < .09) c.prz *= Math.exp(-3 * dt); if (k.Space) c.prz *= Math.exp(-4 * dt); c.v = clamp(c.v - ky * dt * 5, 18.5 / Math.sqrt(Math.max(.5, Math.cos(c.prz))), 55); { /* wyrównanie przed ziemią: im niżej, tym łagodniejsze opadanie */ const h = (wy.wys ?? 99) - .7, vt = -.35 - .40 * Math.max(0, h); c.f = h < 9 ? clamp((vt - S.v[1]) * .085, 0, .26) : 0; } const p = prowadz(S, wy, this.m, c, dt); s.ster = p.ster; s.lotki = p.lotki; s.kier = clamp(p.kier + kn * .8, -1, 1); s.noga = 1; return s; }
    this.st0 = 0; const f = (n, cel, v) => { s[n] += clamp(cel - s[n], -v * dt, v * dt); }; f('ster', clamp(gy + ky * .75, -1, 1), g && !ky ? 9 : ky ? 1.5 : 3); f('lotki', clamp(gx + kx, -1, 1), g && !kx ? 9 : 2.6); f('kier', clamp(gn + kn, -1, 1), g && !kn ? 8 : 2.4); s.noga = Math.abs(gn) > .06 || kn ? 1 : 0; return s;
  }
}
