// Tor terenowy na południe od pętli: wysokości, podłoże i trasa. Same liczby, bez grafiki
import { clamp, sstep } from './core.js';
export const POL = [558, 3846, 722, 3974], Z1 = 3866, Z2 = 3902, Z3 = 3954;
/* trasa: pętla jechana przeciwnie do zegara, od startu na wschodzie */
const PT = [[704, Z1], [672, Z1], [640, Z1], [610, Z1], [588, 3868], [573, 3877], [573, 3891], [587, Z2], [612, Z2], [647, Z2], [678, Z2], [700, Z2], [714, 3895], [717, 3881], [713, 3870]];
export const SZLAK = (() => { const P = [], n = PT.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => PT[(i + k + n) % n]), l = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2); for (let j = 0; j < l; j++) { const t = j / l; P.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } return P; })();
export const WJAZD = [[650, 3778], [650, 3798], [655, 3820], [672, 3840], [696, 3852], [708, 3864]];
/* odcinki: od x do x, co tam jest; do opisu na tablicach i do podpowiedzi */
export const ODC = [['Wykrzyż', 688, 662, Z1], ['Kamienie', 654, 634, Z1], ['Błoto', 622, 598, Z1], ['Rów', 588, 606, Z2], ['Podjazd', 618, 674, Z2], ['Trawers', 680, 704, Z2]];
/* rampa do dachowania: wznosi się pod lewymi kołami auta jadącego na zachód */
export const RAMPA = { x0: 640, x1: 634.5, z0: Z3 + .38, z1: Z3 + 2.5, h: 1.75 };
const garb = (x, z, a, b, rx, rz, h) => { const d = Math.hypot((x - a) / rx, (z - b) / rz); return d < 1 ? h * (.5 + .5 * Math.cos(Math.PI * d)) : 0; }, okno = (v, a, b, m) => sstep(a, a + m, v) * (1 - sstep(b - m, b, v)), hsz = (i, j) => { let t = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return t - Math.floor(t); };
const szum = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = sstep(0, 1, x - i), v = sstep(0, 1, z - j); return (hsz(i, j) * (1 - u) + hsz(i + 1, j) * u) * (1 - v) + (hsz(i, j + 1) * (1 - u) + hsz(i + 1, j + 1) * u) * v; };
export function wys(x, z) {
  if (x < POL[0] || z < POL[1] || x > POL[2] || z > POL[3]) return 0; let h = 0;
  if (z < 3876) { /* garby na zmianę pod lewym i prawym kołem */ if (x > 658 && x < 692) for (let i = 0; i < 6; i++) h = Math.max(h, garb(x, z, 687 - i * 4.4, Z1 + (i % 2 ? .95 : -.95), 2, 1.35, .42)); if (x > 630 && x < 658) h = Math.max(h, okno(x, 632, 656, 3) * okno(z, Z1 - 4.5, Z1 + 4.5, 1.5) * (.08 + .3 * szum(x * .9, (z - 40) * .9) ** 1.5)); if (x > 594 && x < 626) { const o = okno(x, 595, 625, 3) * okno(z, Z1 - 6.5, Z1 + 6.5, 2); h = Math.max(h, o * .3 - okno(x, 599, 621, 3) * okno(z, Z1 - 4.4, Z1 + 4.4, 1.5) * (.24 - .1 * szum(x * .7, (z - 40) * .7))); } }
  /* fale na nawrocie */ if (x < 582 && z > 3874 && z < 3896) h = Math.max(h, okno(x, 566, 581, 3) * okno(z, 3874, 3895, 2) * .26 * (.5 - .5 * Math.cos((z - 3875) / 5 * 2 * Math.PI)));
  if (z > 3882 && z < 3940) { h = Math.max(h, okno(z, Z2 - 7, Z2 + 7, 3) * Math.max(garb(x, z, 591.5, z, 3.6, 1, .95), garb(x, z, 602.5, z, 3.6, 1, .95)));
    /* wzniesienie: podjazd do 21 stopni */ if (x > 616 && x < 678) h = Math.max(h, 4.4 * sstep(619, 639, x) * (1 - sstep(653, 675, x)) * (1 - sstep(6, 17, Math.abs(z - Z2))));
    /* trawers: stok w poprzek drogi, opada na północ */ if (x > 674 && x < 712) { const t = okno(x, 678, 707, 6); h = Math.max(h, t * (z < Z2 + 6 ? Math.max(0, z - Z2 + 5) * .36 : 3.96 * (1 - sstep(Z2 + 7, Z2 + 21, z)))); } }
  if (x < RAMPA.x0 && x > RAMPA.x1 && z > RAMPA.z0 && z < RAMPA.z1) h = (RAMPA.x0 - x) / (RAMPA.x0 - RAMPA.x1) * RAMPA.h; return h;
}
const doSz = (x, z, P, z_) => { let d = 1e9; for (let i = z_ ? 0 : 1; i < P.length; i++) { const a = P[(i - 1 + P.length) % P.length], b = P[i], X = b[0] - a[0], Z = b[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - X * t, z - a[1] - Z * t)); } return d; };
/* podłoże: 20 szuter, 14 błoto, 7 goła ziemia; undefined poza torem */
export function grunt(x, z) {
  if (x > 640 && x < 716 && z > 3778 && z < 3868 && doSz(x, z, WJAZD) < 3.4) return 20; if (x < POL[0] || z < POL[1] || x > POL[2] || z > POL[3]) return undefined;
  if (x > RAMPA.x1 && x < RAMPA.x0 && z > RAMPA.z0 && z < RAMPA.z1) return 1; if (Math.abs(z - Z1) < 4 && x > 599 && x < 621) return 14; if (Math.abs(z - Z3) < 4.5 && x > 636 && x < 720) return 20; if (doSz(x, z, SZLAK, 1) < 4.2) return z > Z2 - 8 && x > 612 ? 7 : 20; return wys(x, z) > .03 ? 7 : undefined;
}
/* prześwit pod podwoziem [m] */
export const przeswit = S => S.przes ??= S.big ? .3 : S.type === 'traktor' ? .5 : S.h > .53 && S.drive === 'a' ? .23 : S.hc >= .57 && S.hc < .7 ? .18 : S.hc >= .7 ? .2 : S.gr >= 1.08 ? .12 : .15;
