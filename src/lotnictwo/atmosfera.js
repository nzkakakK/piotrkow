// Atmosfera lotniska i okolicy: wiatr, jego wzrost z wysokością, podmuchy, turbulencja, noszenia termiczne i zboczowe. Bez zależności od grafiki.
// Wszystko jest funkcją miejsca i czasu: dwa szybowce w tym samym punkcie i o tej samej chwili czują dokładnie to samo powietrze, a wartości zmieniają się w sposób ciągły.
import { clamp, lerp, sst } from './wek.js';
const PI2 = Math.PI * 2;
/* wzorcowa atmosfera przeliczona na zadaną temperaturę i ciśnienie przy ziemi */
export const gestosc = (y, T0 = 15, p0 = 1013.25) => { const T = T0 + 273.15, k = Math.max(.2, 1 - .0065 * y / T); return p0 * 100 / (287.05 * T) * k ** 4.2559; };
export const cisnienie = (y, T0 = 15, p0 = 1013.25) => p0 * Math.max(.2, 1 - .0065 * y / (T0 + 273.15)) ** 5.2559;
const hasz = (i, j, k, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/* szum przestrzenny o ciągłej pierwszej i drugiej pochodnej, wartość skuteczna około 1 */
function szum(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, f = t => t * t * t * (t * (t * 6 - 15) + 10), a = f(u), b = f(v), c = f(w), g = (di, dj, dk) => { const h = hasz(i + di, j + dj, k + dk, s) * PI2, q = hasz(i + di, j + dj, k + dk, s + 71) * 2 - 1, r = Math.sqrt(1 - q * q); return r * Math.cos(h) * (u - di) + r * Math.sin(h) * (v - dj) + q * (w - dk); };
  return 3.9 * lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), a), lerp(g(0, 1, 0), g(1, 1, 0), a), b), lerp(lerp(g(0, 0, 1), g(1, 0, 1), a), lerp(g(0, 1, 1), g(1, 1, 1), a), b), c);
}
const SK = [[9, .28], [19, .36], [38, .43], [95, .44], [240, .42], [620, .46]]; /* skala wirów [m] i ich udział według prawa 5/3: energia maleje z rozmiarem. Najmniejsze czuć jako stuki i drżenie, średnie kołyszą skrzydłami, duże unoszą i duszą */
/* prąd w kominie na tle odległości od osi (q: kwadrat odległości w promieniach): równy rdzeń, wyraźny brzeg i szerokie, słabsze duszenie dookoła. Suma po powierzchni jest zerowa: tyle samo powietrza idzie w dół co w górę */
export const profilK = q => Math.exp(-q * q) - .1477 * Math.exp(-q / 6);
/* rodzaje kominów: zwykły; wąski i mocny z ostrym brzegiem; szeroki, słaby i gładki; bąbel, czyli samotna porcja ciepłego powietrza, która unosi tylko tam, gdzie akurat jest. Każdego szuka się i krąży w nim inaczej */
export const RODZAJE = { zwykly: { n: 'zwykły', r: 1, w: 1, t: 1 }, waski: { n: 'wąski i mocny', r: .68, w: 1.32, t: 1.45 }, szeroki: { n: 'szeroki i spokojny', r: 1.45, w: .74, t: .6 }, babel: { n: 'bąbel', r: 1.05, w: 1.12, t: 1.1 } };
const SZLAK = 3400 /* odstęp szlaków chmur [m] */;
const OCZKO = 950, ZYCIE = 1150; /* siatka źródeł termiki [m] i długość życia komina [s] */
export class Atmosfera {
  /* o.teren(x, z): wysokość gruntu; o.grunt(x, z): { g: nagrzewanie 0..1, z0: szorstkość [m] } */
  constructor(o = {}) {
    this.teren = o.teren || (() => 0); this.grunt = o.grunt || (() => ({ g: .5, z0: .05 })); this.t = o.t ?? 5000; this.kom = new Map(); this.krok = 0;
    this.P = { kier: 250, wiatr: 4, T0: 22, p0: 1015, slonce: .75, turb: 1, spokoj: 1, termika: 1, podstawa: 1300, kond: 1300, wieczor: 0, ...o.P }; /* kier: skąd wieje [stopnie]; wiatr: 10 m nad ziemią [m/s]; podstawa: dokąd sięga wymieszane powietrze nad terenem [m]; kond: wysokość, na której para się skrapla (wyżej niż podstawa: kominy bez chmur); wieczor: 0..1 oddawanie ciepła przez las, wodę i miasto */
    this.ust();
  }
  ustaw(p) { Object.assign(this.P, p); this.ust(); }
  ust() { const P = this.P, a = P.kier * Math.PI / 180; this.d = [-Math.sin(a), Math.cos(a)]; this.ww = P.slonce > .02 && P.termika > 0 ? Math.cbrt(9.81 / (P.T0 + 273) * .24 * P.slonce * P.podstawa) : 0; /* skala prędkości konwekcji Deardorffa */ if (P.termika > 0) this.ww = Math.max(this.ww, .85 * P.wieczor); this.szl = sst(4.5, 8.5, P.wiatr) * sst(1, 1.6, this.ww) * .72 /* przy silniejszym wietrze kominy ustawiają się w szlaki wzdłuż niego */; this.chm = P.kond < P.podstawa * 1.05; this.kom.clear(); if (this.bl) this.bl.x = 1e9; }
  /* średni wiatr na wysokości h nad ziemią: prawo potęgowe do 350 m, wyżej wolniej; z wysokością skręca w prawo */
  sredni(h, wy) { const P = this.P, k = h <= 350 ? (Math.max(h, .3) / 10) ** .17 : 35 ** .17 * (1 + .10 * Math.log(h / 350)), s = 18 * Math.PI / 180 * sst(20, 700, h), c = Math.cos(s), n = Math.sin(s), v = P.wiatr * k; wy[0] = (this.d[0] * c - this.d[1] * n) * v; wy[1] = (this.d[1] * c + this.d[0] * n) * v; return wy; }
  /* źródło w oczku siatki: najcieplejszy z kilkunastu losowych punktów. Każdy komin rodzi się, dojrzewa i gaśnie, po nim następny z tego samego albo innego miejsca */
  komin(i, j) {
    const n0 = hasz(i, j, 3, 5), faza = this.t / ZYCIE + n0, nr = Math.floor(faza), key = i + ',' + j; let K = this.kom.get(key); if (!K || K.nr !== nr) { let b = null; for (let k = 0; k < 14; k++) { const x = (i + .08 + .84 * hasz(i, j, k, 11 + nr * 7)) * OCZKO, z = (j + .08 + .84 * hasz(i, j, k, 12 + nr * 7)) * OCZKO, q = this.grunt(x, z), g = lerp(q.g, q.w ?? q.g, this.P.wieczor) + .12 * hasz(i, j, k, 13 + nr * 7); if (!b || g > b.g) b = { x, z, g }; } const los = hasz(i, j, nr, 21); K = { ...b, nr, n0, sila: los < .22 ? 0 : (.45 + .80 * hasz(i, j, nr, 22) ** 1.4) * clamp(b.g * 1.4 - .1, .15, 1.2), r: .75 + .55 * hasz(i, j, nr, 23), top: .86 + .26 * hasz(i, j, nr, 24), fi: hasz(i, j, nr, 25) * PI2, y: this.teren(b.x, b.z), i, j }; { const t = hasz(i, j, nr, 26); K.typ = this.P.wieczor > .5 ? 'szeroki' : t < .17 ? 'babel' : t < .31 ? 'waski' : t < .47 ? 'szeroki' : 'zwykly'; if (this.szl) { const c = -K.x * this.d[1] + K.z * this.d[0], e = (Math.round(c / SZLAK) * SZLAK - c) * this.szl; K.x -= this.d[1] * e; K.z += this.d[0] * e; K.y = this.teren(K.x, K.z); } } this.kom.set(key, K); if (this.kom.size > 1500) this.kom.clear(); }
    K.u = faza - nr; return K;
  }
  /* oś komina na wysokości h: cała kolumna spływa z wiatrem wolniej od niego (podstawę trzyma rozgrzany grunt), pochyla się i lekko wije. Krążący szybowiec musi od czasu do czasu poprawić pod wiatr */
  os(K, h, wy) { const w = this.sredni(Math.max(20, h * .55), wy), p = .62 * (K.u + .04) * ZYCIE + .38 * Math.min(h * 1.4, h / (2.6 + this.ww * .6)), t = this.t, m = sst(60, 500, h) * 28; wy[0] = K.x + w[0] * p + Math.sin(h / 260 + K.fi + t * .006) * m; wy[1] = K.z + w[1] * p + Math.cos(h / 310 + K.fi * 2 + t * .005) * m; return wy; }
  /* siła i promień komina na wysokości h (rozkład z wysokością według Lenschowa i Allena) */
  przekroj(K, h) { const zi = this.P.podstawa * K.top, z = h / zi; if (z <= 0 || z >= 1.12 || !K.sila) return null; const u = K.u, B = RODZAJE[K.typ] || RODZAJE.zwykly, od = sst(0, .16, u - .10 * z), wyg = 1 - sst(.70, .93, u - .06 * (1 - z)) /* gaśnie od dołu */, zyje = K.typ === 'babel' ? Math.exp(-(((z + .08 - u * 1.3) / .24) ** 2)) * sst(0, .06, u) * (1 - sst(.86, .97, u)) : od * wyg, scin = 1 - .4 * sst(6, 13, this.P.wiatr) * (1 - sst(.12, .5, z)) /* silny wiatr rozrywa komin przy ziemi */; if (zyje <= .01) return null; const w = this.ww * this.P.termika * K.sila * B.w * scin * 2.35 * Math.cbrt(Math.max(z, .004)) * Math.max(0, 1 - (this.chm ? .62 : .78) * z) /* pod chmurą prąd trzyma się do podstawy, bez chmur słabnie wcześniej */ * (1 - sst(.93, 1.12, z)) * zyje, R = Math.max(45, .145 * Math.cbrt(Math.max(z, .01)) * (1 - .25 * z) * this.P.podstawa * K.r * B.r * 1.15); return { w, R, t: B.t }; }
  /* kominy, które mogą sięgać w okolicę (x, z); lista odnawia się co sekundę albo po przeleceniu 200 m i zawsze obejmuje zapas */
  blisko(x, z) { const L = this.bl ||= { x: 1e9, z: 0, t: 0, l: [], o: [0, 0] }; if (Math.abs(x - L.x) < 200 && Math.abs(z - L.z) < 200 && Math.abs(this.t - L.t) < 1) return L.l; Object.assign(L, { x, z, t: this.t }); L.l = [...this.wokol(x, z, 1500)]; return L.l; }
  wokol(x, z, r) { const w = this.sredni(1000, [0, 0]), l = [], M = .62 * 1.04 * ZYCIE + 180, r0 = r; r += SZLAK / 2 * (this.szl || 0); const x0 = Math.min(x, x - w[0] * M) - r, x1 = Math.max(x, x - w[0] * M) + r, z0 = Math.min(z, z - w[1] * M) - r, z1 = Math.max(z, z - w[1] * M) + r, o = [0, 0]; for (const K of this.zrodla(x0, z0, x1, z1)) { if (!K.sila) continue; this.os(K, 100, o); const a = Math.hypot(o[0] - x, o[1] - z); this.os(K, 1500, o); if (Math.min(a, Math.hypot(o[0] - x, o[1] - z)) < r0 + 700) l.push(K); } return l; }
  *zrodla(x0, z0, x1, z1) { for (let i = Math.floor(x0 / OCZKO); i <= Math.floor(x1 / OCZKO); i++) for (let j = Math.floor(z0 / OCZKO); j <= Math.floor(z1 / OCZKO); j++) yield this.komin(i, j); }
  termika(x, h, z) {
    this.bur = 1; if (!this.ww || h < 0) return 0; const o = this._k ||= [0, 0]; let w = 0, ab = .15; this.bur = 1; for (const K of this.blisko(x, z)) { const f = this.t / ZYCIE + K.n0, nr = Math.floor(f); if (nr !== K.nr) continue; K.u = f - nr; const p = this.przekroj(K, h); if (!p) continue; this.os(K, h, o); const q = ((x - o[0]) ** 2 + (z - o[1]) ** 2) / (p.R * p.R); if (q < 32) { const e = p.w * profilK(q); w += e; if (Math.abs(e) > ab) { ab = Math.abs(e); this.bur = p.t; } } }
    return w;
  }
  /* wiatr napotykający stok unosi się wzdłuż niego; wpływ słabnie z wysokością */
  zbocze(x, h, z, w) { const r = 45 + h * .5, gx = (this.teren(x + r, z) - this.teren(x - r, z)) / (2 * r), gz = (this.teren(x, z + r) - this.teren(x, z - r)) / (2 * r); return (w[0] * gx + w[1] * gz) * Math.exp(-h / 220); }
  /* pełny odczyt: wy.w wektor wiatru [m/s], wy.ro gęstość; wy.sk składowe do podglądu */
  powietrze(x, y, z, wy = {}) {
    const P = this.P, w = wy.w ||= [0, 0, 0], a = this._a ||= [0, 0], h = Math.max(0, y - this.teren(x, z)), sz = this.grunt(x, z).z0; this.sredni(h, a); const zb = this.zbocze(x, h, z, a), te = this.termika(x, h, z), us = .4 * P.wiatr / Math.log(10 / clamp(sz, .005, 1.2)), zi = P.podstawa, zz = clamp(h / zi, 0, 1.2), kon = this.ww * P.termika;
    /* odchylenia prędkości: część mechaniczna słabnie z wysokością, konwekcyjna rośnie w dolnej części warstwy. Duże kominy liczone są osobno, tu zostaje drobna część */
    const mech = Math.exp(-h / 380), sw = Math.sqrt((1.25 * us * mech) ** 2 + .30 * kon * kon * Math.cbrt(zz) ** 2 * Math.max(0, 1 - .8 * zz) ** 2) * P.turb, su = Math.sqrt((2.3 * us * mech) ** 2 + .12 * kon * kon * (zz < 1 ? 1 : Math.max(0, 1 - 5 * (zz - 1)))) * P.turb;
    /* burzliwość jest nierówna: spokojne płaty, a w kominach i na ich brzegach wrze */ const zyw = P.turb > 0 ? (1 + .45 * szum((x - this.nies(0)) / 420, h / 300, (z - this.nies(1)) / 420, 91) + .85 * this.bur * sst(.25, 2.2, Math.abs(te))) * P.spokoj : 0;
    let u = 0, v = 0, q = 0, dr = 0; if (P.turb > 0) { /* wiry niesie średni wiatr: stojąc czuje się podmuchy, lecąc przecina się je szybciej */ const X = x - this.nies(0), Z = z - this.nies(1); for (let i = 0; i < SK.length; i++) { const [L, k] = SK[i], b = 1 / L, t = this.t * .35 / L * 3, m = sst(.08, .9, h / L) /* przy ziemi wiry większe od wysokości nie mają składowej pionowej */; if (su > .001) { u += k * szum(X * b, h * b * 1.4 + t, Z * b, 31 + i); v += k * szum(X * b + 40, h * b * 1.4 + t, Z * b, 41 + i); } if (sw > .001) { const s = k * m * szum(X * b, h * b + t, Z * b + 80, 51 + i); q += s * (i > 3 ? .35 : i > 2 ? .7 : 1); /* duże ruchy pionowe to kominy i duszenia, policzone osobno; bez tego szybowiec nosiłoby przypadkowo także tam, gdzie nie ma komina */ if (i > 1 && i < 4) dr += s; } } }
    const tm = te > 0 ? te * clamp(1 + .55 * dr, .4, 1.7) : te; /* komin nie jest gładki: rdzeń pulsuje bąblami */ w[0] = a[0] + u * su * zyw * 1.25; w[1] = zb + tm + q * sw * zyw * 1.3; w[2] = a[1] + v * su * zyw * 1.25; wy.ro = gestosc(y, P.T0, P.p0); wy.te = te; wy.zb = zb; wy.tu = q * sw * zyw * 1.3; wy.h = h; return wy;
  }
  /* droga, którą wiry przebyły z wiatrem (całkowana, żeby zmiana wiatru nie przesuwała ich skokiem) */
  nies(k) { return (this.dr ||= [0, 0])[k]; }
  plyn(dt) { this.t += dt; const a = this.sredni(120, this._b ||= [0, 0]); const d = this.dr ||= [0, 0]; d[0] += a[0] * dt; d[1] += a[1] * dt; }
}
/* nagrzewanie w dzień, szorstkość i ciepło oddawane wieczorem, według nawierzchni gry (kody z rastrów kafli i mapy) */
export const GRUNT = { 0: [.95, .02, .55], 1: [.95, .02, .55], 2: [.95, .05, .6], 3: [.85, .3, .6], 4: [.85, .3, .6], 5: [.8, .3, .6], 7: [.82, .02, .4], 8: [.05, .0005, .8], 9: [.92, .01, .2], 10: [.42, .6, .6], 11: [.55, .03, .25], 12: [.38, .9, .85], 13: [.60, .04, .2], 14: [.45, .4, .5], 15: [.8, .5, .7] };
/* pora dnia, chmury i mokry grunt wyznaczają siłę słońca oraz wysokość warstwy wymieszanej. dzien: numer dnia w grze; każdy ma własną stałość i wilgotność powietrza, więc trafiają się dni mocne, słabe i bez chmur */
export function pogodaNaNiebo(w, elew, godz, mokro = 0, snieg = 0, dzien = null) {
  const a = dzien === null ? .55 : hasz(dzien, 3, 7, 101), b = dzien === null ? .45 : hasz(dzien, 5, 9, 103), sl = Math.max(0, Math.sin(elew * Math.PI / 180)) / .86, op = clamp(1 - .92 * clamp(w.ov, 0, 1) - .35 * w.rain - w.snow, 0, 1), dz = sst(8.5, 13.5, godz) * (1 - .55 * sst(17, 20.5, godz)), T0 = (snieg > .3 ? -2 : 15 + 5 * b) + 8 * sl * op;
  const podstawa = lerp(350, lerp(1150, 1800, a), dz * lerp(.55, 1, op)), roznica = lerp(8.5, 15, b) - 4.5 * clamp(w.ov, 0, 1) - 3 * w.rain - 2.5 * mokro + 1.2 * sst(10, 15, godz); /* temperatura minus punkt rosy; każdy stopień to ok. 122 m do podstawy chmur */
  return { p0: 1016 + (dzien === null ? 0 : (hasz(dzien, 7, 2, 107) - .5) * 30) - 8 * w.rain, slonce: clamp(sl * op * (1 - .55 * mokro) * (1 - .7 * snieg), 0, 1), podstawa, kond: Math.max(250, 122 * roznica), wiatr: 1.2 + w.wind * 2.6, /* wieczorem i pod pełnym zachmurzeniem powietrze się wygładza */ spokoj: lerp(.45, 1, sst(.04, .45, sl * op)), T0, wieczor: sst(17.2, 19.2, godz) * (1 - sst(20.8, 22.3, godz)) * op * (1 - snieg) };
}
/* opis dnia dla pilota */
export function opisTermiki(A) {
  const P = A.P, w = A.ww * P.termika, r = []; r.push(w < .5 ? 'Kominów dziś nie ma. Za słabe słońce albo zła pora: zaczynają się zwykle po 10, najlepsze są od 12 do 16.' : P.wieczor > .5 ? 'Wieczorne, słabe i szerokie noszenie nad lasem, wodą i miastem, które oddają ciepło.' : `Kominy ${w < 1.1 ? 'słabe, do ok. 1 m/s' : w < 1.6 ? 'umiarkowane, zwykle 1 do 2,5 m/s' : 'mocne, zwykle 2 do 4 m/s'} w środku. Własne opadanie w krążeniu trzeba od tego odjąć.`);
  if (w >= .5) { r.push(A.chm ? `Chmury kłębiaste wskazują kominy. Podstawa ok. ${Math.round(Math.min(P.kond, P.podstawa) / 50) * 50} m, wyżej nie leć.` : `Kominy bez chmur, sięgają ok. ${Math.round(P.podstawa / 50) * 50} m. Szukaj nad jasnymi polami, asfaltem i dachami.`); if (A.szl > .25) r.push('Wiatr ustawia kominy w szlaki: leć wzdłuż nich, nie w poprzek.'); if (P.wiatr > 7) r.push('Przy ziemi wiatr rozrywa kominy, poniżej 300 m nie licz na nie.'); } return r;
}
