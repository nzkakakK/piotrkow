// Układ ośrodka doskonalenia jazdy: przeliczanie współrzędnych, tor i nawierzchnie. Bez grafiki, żeby testy mogły z tego korzystać
import O from './osrodek.json';
const k = O.kat * Math.PI / 180, S = Math.sin(k), C = Math.cos(k), [X0, Z0] = O.p0;
/* u rośnie na południe wzdłuż ośrodka, v na zachód; jadąc w stronę rosnącego u, ma się rosnące v po prawej */
export const naMape = (u, v) => [X0 - S * u - C * v, Z0 + C * u - S * v], zMapy = (x, z) => { x -= X0; z -= Z0; return [-S * x + C * z, -C * x - S * z]; };
/* kąt auta (yaw) dla kierunku (du, dv) */
export const kurs = (du, dv) => { const x = -S * du - C * dv, z = C * du - S * dv; return Math.atan2(-z, x); };
/* kierunek auta w układzie ośrodka: [du, dv] */
export const kierunek = yaw => { const x = Math.cos(yaw), z = -Math.sin(yaw); return [-S * x + C * z, -C * x - S * z]; };
export function krzywa(P, n = 10, zam = true) { const o = [], m = P.length, g = i => zam ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))]; for (let i = 0; i < (zam ? m : m - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } o.push(zam ? o[0].slice() : P[m - 1].slice()); return o; }
export const TOR = krzywa(O.tor), W = O.torw / 2, PR = O.pierscien, KO = O.kolo;
export const wProst = (p, u, v, m = 0) => u > p[0][0] - m && u < p[2][0] + m && v > p[0][1] - m && v < p[2][1] + m;
const wewn = (P, u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > v !== b[1] > v && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const wTerenie = (u, v) => wewn(O.teren, u, v);
/* odległość od linii: [odległość, droga wzdłuż linii, odcinek] */
export function rzut(L, u, v) { let bd = 1e9, bs = 0, bi = 0, s = 0; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1e-6, t = Math.max(0, Math.min(1, ((u - a[0]) * x + (v - a[1]) * y) / (l * l))), d = Math.hypot(u - a[0] - x * t, v - a[1] - y * t); if (d < bd) { bd = d; bs = s + l * t; bi = i; } s += l; } return [bd, bs, bi, s]; }
const TB = []; { let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const q of O.teren) { const [x, z] = naMape(...q); b0 = Math.min(b0, x); b1 = Math.min(b1, z); b2 = Math.max(b2, x); b3 = Math.max(b3, z); } TB.push(b0, b1, b2, b3); }
export const wPoblizu = (x, z, m = 0) => x > TB[0] - m && z > TB[1] - m && x < TB[2] + m && z < TB[3] + m;
const naAsfalcie = (u, v) => { for (const p of O.plac) if (wProst(p, u, v)) return true; const r = Math.hypot(u - KO.c[0], v - KO.c[1]); if (r < KO.r) return r > KO.wyspa; return rzut(TOR, u, v)[0] < W; };
/* stan zraszaczy: 0 sucho, 1 mokro; głębokość basenu w mm. Woda rozlewa się nierówno i dochodzi albo schodzi przez kilka sekund */
export const WODA = { mata: 1, cel: 1, basen: O.strefy.basen.mm };
const wyn = [0, 0], daj = (n, mm) => { wyn[0] = n; wyn[1] = Math.max(0, mm); return wyn; }, fala = (u, v) => .86 + .14 * Math.sin(u * .83 + Math.sin(v * .7) * 1.3) * Math.cos(v * 1.1);
/* nawierzchnia pod punktem mapy: [rodzaj z opony.js, film wody w mm] albo undefined poza ośrodkiem */
export function nawierzchnia(x, z) {
  if (x < TB[0] || z < TB[1] || x > TB[2] || z > TB[3]) return; const [u, v] = zMapy(x, z), s = O.strefy;
  for (const n in s) if (wProst(s[n].p, u, v)) { if (n === 'basen') { /* brzegi basenu są płytsze */ const p = s[n].p, b = Math.min(1, Math.min(u - p[0][0], p[2][0] - u) / 5, Math.min(v - p[0][1], p[2][1] - v) / .8); return daj(s[n].n, WODA.basen * (.25 + .75 * b) * (.9 + .1 * fala(u, v))); } return daj(s[n].n, s[n].mm * WODA.mata * fala(u, v)); }
  const r = Math.hypot(u - PR.c[0], v - PR.c[1]); if (r > PR.r0 && r < PR.r2) return r < PR.r1 ? daj(17, 1.1 * WODA.mata * fala(u, v)) : daj(16, .7 * WODA.mata * fala(u, v));
  if (Math.hypot(u - O.luk.c[0], v - O.luk.c[1]) < O.luk.r && u > 232 && rzut(TOR, u, v)[0] < W) return daj(O.luk.n, O.luk.mm * WODA.mata * fala(u, v));
  if (naAsfalcie(u, v)) return daj(19, 0);
}
export { O };
