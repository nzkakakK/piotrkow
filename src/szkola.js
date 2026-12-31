// Ośrodek doskonalenia jazdy za WORD-em: układ placu, śliskie płyty, przebieg ćwiczeń i ocena. Bez grafiki, żeby dało się to sprawdzić kierowcą-automatem (sh tools/stery.sh szkola.mjs)
import { clamp, lerp, wrap } from './core.js';
import { Car, SPECS } from './physics.js';
import { TRYBY, JAZDA } from './opony.js';
import { SZLAK, Z3, RAMPA } from './poligon.js';
import { zapas } from './dachowanie.js';
/* ---------- układ, współrzędne mapy ---------- */
export const TOR = [[708, 3545], [709, 3520], [700, 3502], [676, 3498], [610, 3500], [590, 3508], [578, 3530], [564, 3560], [562, 3610], [569, 3645], [560, 3680], [562, 3722], [578, 3742], [620, 3745], [650, 3736], [680, 3747], [704, 3740], [714, 3712], [706, 3682], [713, 3650], [716, 3605], [710, 3570]], TORW = 4.5;
export const OS = (() => { const P = [], n = TOR.length; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => TOR[(i + k + n) % n]), l = Math.max(4, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2)); for (let j = 0; j < l; j++) { const t = j / l; P.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } return P; })();
export const DOJAZD = [[946, 3576.5], [928, 3574], [895, 3566.5], [868, 3559.5], [845, 3554.5], [825, 3549], [790, 3543.5], [750, 3536], [722, 3531.5], [700, 3531]];
/* pasy do ćwiczeń biegną z północy na południe: [środek x, połowa szerokości] */
export const PASY = { A: [582, 5], B: [600, 6], C: [622, 7], D: [643, 6] }, PZ = [3500, 3741], KRAG = { x: 680, z: 3640, r0: 15, r1: 25, r: 20 };
/* hala testów zderzeniowych w środku pętli */ export const HALA = [661, 3686, 697, 3722];
export const PLAC = [656, 3512, 704, 3605], BUD = [664, 3578, 690, 3588], STANOWISKO = [693, 3541];
/* płyty: x0, z0, x1, z1, nawierzchnia z opony.js, film wody [mm] */
export const PLYTY = [{ n: 'mata', r: [594, 3570, 606, 3625], id: 16, mm: .5 }, { n: 'lewa', r: [594, 3640, 600, 3720], id: 19, mm: .3 }, { n: 'prawa', r: [600, 3640, 606, 3720], id: 17, mm: 1 }, { n: 'poslizg', r: [615, 3601, 629, 3665], id: 16, mm: .5 }, { n: 'basen', r: [577, 3625, 587, 3665], id: 18, mm: 5 }];
export const SZARPAK = [3597, 3600.5], KURTYNA = 3625, SLUPKI = Array.from({ length: 8 }, (_, i) => [643, 3540 + i * 18]);
const seg = (x, z, a, b) => { const X = b[0] - a[0], Z = b[1] - a[1], t = clamp(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z), 0, 1); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t); }, prost = (x, z, a, b, c, d) => { const X = Math.max(a - x, x - c), Z = Math.max(b - z, z - d); return X > 0 && Z > 0 ? Math.hypot(X, Z) : Math.max(X, Z); };
/* odległość od krawędzi asfaltu, w środku ujemna */
export function brzeg(x, z) {
  let d = 1e9; if (x > 540 && x < 740 && z > 3475 && z < 3770) { for (const k in PASY) { const [c, w] = PASY[k]; d = Math.min(d, prost(x, z, c - w, PZ[0], c + w, PZ[1])); } d = Math.min(d, prost(x, z, ...PLAC), Math.hypot(x - KRAG.x, z - KRAG.z) - 27, prost(x, z, ...HALA), prost(x, z, 675.5, HALA[3] - 1, 682.5, 3748)); for (let i = 0; i < OS.length; i += 2) d = Math.min(d, seg(x, z, OS[i], OS[(i + 2) % OS.length]) - TORW); }
  if (x > 680 && z > 3510 && z < 3600) for (let i = 1; i < DOJAZD.length; i++) d = Math.min(d, seg(x, z, DOJAZD[i - 1], DOJAZD[i]) - 3.2); return d;
}
export const wOsrodku = (x, z) => x > 552 && x < 724 && z > 3488 && z < 3756;
const naTorze = i => OS[(i + OS.length) % OS.length];
export function nawierzchnia(x, z) { if (!wOsrodku(x, z)) return null; for (const p of PLYTY) { const r = p.r; if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return [p.id, p.mm]; } const d = Math.hypot(x - KRAG.x, z - KRAG.z); return d > KRAG.r0 && d < KRAG.r1 ? [16, .5] : null; }

/* ---------- ćwiczenia ---------- */
const S_ = -Math.PI / 2, start = (p, z = 3508) => [PASY[p][0], z, S_];
export const CWICZENIA = {
  ham: { n: 'Hamowanie awaryjne', o: 'Rozpędź się i trzymaj prędkość. Gdy zapali się czerwone, wciśnij hamulec do oporu.', v: [50, 70, 90], pas: 'D', s: start('D'), sygn: [3608, 3622] },
  mata: { n: 'Hamowanie na śliskim', o: 'To samo na mokrej macie. ABS będzie pulsował, nie puszczaj hamulca i trzymaj kierownicę prosto.', v: [35, 45, 55], pas: 'B', s: start('B'), sygn: [3571, 3573] },
  dwie: { n: 'Dwie przyczepności', o: 'Lewe koła na mokrym asfalcie, prawe na płycie śliskiej jak lód. Hamuj i koryguj tor drobnym ruchem.', v: [40, 50, 60], pas: 'B', s: start('B'), sygn: [3641, 3643] },
  omij: { n: 'Nagła przeszkoda', o: 'Na pasie wyrośnie ściana wody. Omiń ją wolną stroną, nie wyjeżdżając z pasa.', v: [40, 50, 60], pas: 'D', s: start('D') },
  szarpak: { n: 'Szarpak', o: 'Płyta podbije tył auta w bok. Patrz tam, gdzie chcesz jechać, i skontruj kierownicą. Od poziomu średniego bez ESP.', v: [30, 38, 45], pas: 'C', s: start('C') },
  krag: { n: 'Krąg poślizgowy', o: 'Półtora okrążenia po mokrym kręgu ze stałą prędkością. Gdy przód wyjeżdża, odejmij gazu zamiast dokręcać.', v: [18, 22, 26], s: [KRAG.x - KRAG.r, KRAG.z, S_] },
  slalom: { n: 'Slalom', o: 'Pierwszy słupek omiń z prawej strony, następne na zmianę. Płynnie, bez szarpania.', v: [28, 36, 43], pas: 'D', s: start('D') },
  basen: { n: 'Aquaplaning', o: 'Wjedź w wodę z zadaną prędkością. W wodzie nie hamuj i nie skręcaj, poczekaj, aż koła złapią asfalt.', v: [60, 75, 90], pas: 'A', s: start('A', 3507) },
  tor: { n: 'Okrążenie toru', o: 'Jedno okrążenie na czas. Wyjazd poza asfalt kosztuje dwie sekundy.', v: [0, 0, 0], s: [715.5, 3613, Math.PI / 2 - .12] },
  teren: { n: 'Trasa terenowa', o: 'Wykrzyż, kamienie, błoto, rów, podjazd i trawers. Powoli na nierównym, z rozpędu w błoto, prosto na podjeździe.', v: [0, 0, 0], s: [704, 3826, Math.PI] },
  dach: { n: 'Dachowanie na rampie', o: 'Wjedź lewymi kołami na rampę i zobacz, co dzieje się z autem. Pasy zapięte, kierownica prosto.', v: [40, 50, 60], s: [712, Z3, Math.PI] },
};
export const POZIOMY = ['Podstawowy', 'Średni', 'Trudny'], EGZAMIN = ['mata', 'omij', 'szarpak', 'dwie', 'tor'], medal = p => p >= 90 ? 'złoto' : p >= 75 ? 'srebro' : p >= 60 ? 'brąz' : '';
const kopia = c => { const q = new Car(c.sp, c.world); q.dmg = c.dmg; q.place(c.x, c.z, c.yaw); q.opony = c.opony; q.bezAbs = c.bezAbs; q.bezEsp = c.bezEsp; q.tryb = c.tryb; q.gear = c.gear; q.u = c.u; for (let i = 0; i < 4; i++) { q.wh[i].om = c.u / c.sp.r; q.wh[i].T = c.wh[i].T; q.wh[i].Tb = c.wh[i].Tb; } return [q, () => {}]; }, PED = { thr: 0, brk: 0, st: 0, hb: 0, analog: true };
/* ile metrów potrzebuje to samo auto, w tym samym miejscu i pogodzie, przy hamulcu wciśniętym do oporu od razu */
export const wzorHam = (c, wet, snow) => c.sp.bezAbs || c.bezAbs ? Math.min(wzorHam1(c, wet, snow, 1), wzorHam1(c, wet, snow, .45)) : wzorHam1(c, wet, snow, 1);
function wzorHam1(c, wet, snow, brk) { const [q, wroc] = kopia(c), x = q.x, z = q.z; for (let i = 0; i < 1500 && q.speed > .25; i++) q.update(1 / 60, { ...PED, brk, st: clamp((q.yaw - c.yaw) * 2.5, -1, 1) }, wet, snow); wroc(); return Math.hypot(q.x - x, q.z - z); }
/* prędkość po kolejnych metrach rozpędzania od zera */
function rozped(c, wet, snow, m) { const [q, wroc] = kopia(c), L = []; q.x = 582; q.z = 3507; q.yaw = S_; q.u = 0; q.gear = 1; for (const w of q.wh) w.om = 0; const W = q.world; q.world = { ...W, surface: () => 0, height: () => 0, grade: () => 0, nawierzchnia: null, query: (a, b, r, l) => { l.length = 0; return l; } }; for (let i = 0; i < 1500 && L.length < m; i++) { q.update(1 / 60, { ...PED, thr: 1 }, wet, snow); const s = Math.abs(q.z - 3507); while (L.length <= s && L.length < m) L.push(Math.max(q.speed, (L.at(-1) || 0) + .004)); /* zmiana biegu nie cofa */ } wroc(); while (L.length < m) L.push(L.at(-1) || 1); return L; }
/* czas okrążenia z krzywizny toru, przyczepności i rozpędzania tego auta */
export function wzorTor(c, wet, snow) { const n = OS.length, mu = (c.wh[0].mu + c.wh[1].mu + c.wh[2].mu + c.wh[3].mu) / 4 * .82, g = 9.81, R = rozped(c, wet, snow, 260), v = [], d = []; for (let i = 0; i < n; i++) { const a = naTorze(i - 4), b = naTorze(i), e = naTorze(i + 4), k = Math.abs(wrap(Math.atan2(e[1] - b[1], e[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]))) / (Math.hypot(e[0] - a[0], e[1] - a[1]) / 2); v.push(Math.sqrt(mu * g / Math.max(.002, k))); d.push(Math.hypot(naTorze(i + 1)[0] - b[0], naTorze(i + 1)[1] - b[1])); }
  for (let o = 0; o < 2; o++) for (let i = n * 2 - 1; i >= 0; i--) { const a = i % n, b = (i + 1) % n; v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * mu * g * .85 * d[a])); } let t = 0, u = 0, s = 0; for (let i = 0; i < n; i++) { const a = (START + i) % n; s = R.findIndex(q => q >= u); if (s < 0) s = R.length - 1; const w = Math.min(v[(a + 1) % n], R[Math.min(R.length - 1, Math.ceil(s + d[a]))]); t += d[a] / Math.max(1, (u + w) / 2); u = w; } return t; }
const najbl = (x, z, od = 0, ile = OS.length) => { let b = 0, bd = 1e9; for (let k = 0; k < ile; k++) { const i = (od + k + OS.length * 2) % OS.length, d = Math.hypot(OS[i][0] - x, OS[i][1] - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
export const START = najbl(715.5, 3613)[0];
const rogi = (c, m = 0) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => c.wpos(a * (c.sp.hl + m), b * (c.sp.hw + m)));
const st1 = q => String(Math.round(q * 10) / 10).replace('.', ','), km = v => Math.round(v * 3.6);
const najblS = (x, z, od, ile) => { let b = od, bd = 1e9; const n = SZLAK.length; for (let k = 0; k < ile; k++) { const i = (od + k + n * 2) % n, d = Math.hypot(SZLAK[i][0] - x, SZLAK[i][1] - z); if (d < bd) { bd = d; b = i; } } return [b, bd]; };
/* które ćwiczenia mają sens danym autem */
export const nadaje = (id, S) => S.big && ['omij', 'slalom', 'teren', 'dach', 'szarpak'].includes(id) || S.hl > 3 && ['omij', 'slalom', 'teren', 'szarpak'].includes(id) ? 'To auto jest na to za duże' : S.type === 'traktor' && ['mata', 'szarpak', 'krag', 'basen', 'tor', 'dach'].includes(id) ? 'Traktor jest na to za wolny' : '';
/* los: źródło losowości, żeby test był powtarzalny */
export function createSzkola(los = Math.random) {
  const S = { on: false, id: null, poz: 0, faza: '', t: 0, wynik: null, sygnal: false, kurtyna: 0, slupki: [], linia: 0 };
  let D = {};
  function zacznij(id, poz, car) { const C = CWICZENIA[id]; Object.assign(S, { on: true, id, poz, faza: 'jazda', t: 0, wynik: null, sygnal: false, kurtyna: 0, slupki: id === 'slalom' ? SLUPKI.map(q => ({ x: q[0], z: q[1] })) : [], cel: C.v[poz], tor: 0 });
    D = { b: 0, wyj: 0, wyjT: 0, st: 0, ham: 0, yaw: 0, pas: C.pas && PASY[C.pas], zs: C.sygn && lerp(C.sygn[0], C.sygn[1], los()), str: los() < .5 ? -1 : 1, x0: C.s[0], kara: 0, vs: 0, vn: 0, kat: 0, bylo: 0, i: START, prog: 0, minR: 99, maxR: 0 }; car.place(...C.s); D.car = car; D.esp = car.bezEsp; if (id === 'szarpak' && poz) car.bezEsp = true; S.linia = id === 'omij' ? KURTYNA : id === 'szarpak' ? SZARPAK[0] : id === 'basen' ? 3625 : id === 'slalom' ? SLUPKI[0][1] : D.zs || 0; D.pierw = 1; }
  const oddaj = () => { if (D.car) D.car.bezEsp = D.esp; D.car = null; }, koniec = (p, w) => { oddaj(); p = Math.round(clamp(p, 0, 100)); S.faza = 'koniec'; S.on = false; S.sygnal = false; S.wynik = { id: S.id, poz: S.poz, p, medal: medal(p), w: w.filter(Boolean) }; };
  const wolno = v => { const c = D.cel / 3.6; return v < c * .94 ? (c * .94 - v) / c * 170 : 0; }, zaWolno = v => wolno(v) > 0 && `Za wolno: ${km(v)} zamiast ${Math.round(D.cel)} km/h`, poza = () => D.wyj && 'Auto wyjechało poza pas', obrot = () => D.b > 1.2;
  function krok(dt, car, inp, wet = 0, snow = 0) {
    if (!S.on) return; S.t += dt; const v = car.speed, id = S.id;
    if (D.pierw) { D.pierw = 0; D.cel = S.cel; if (id === 'dach') { D.cel = S.cel; D.x0 = car.dmg.dach || 0; } else if (id === 'teren') D.wz = [98, 76, 60][S.poz] * (car.sp.drive === 'a' ? 1 : 1.12); else if (id !== 'tor' && id !== 'krag') { const m = { basen: 112, ham: 92, omij: 98, szarpak: 82, slalom: 28 }[id] || 58, R = rozped(car, wet, snow, m + 1); D.cel = S.cel = Math.min(S.cel * (car.sp.big && (id === 'omij' || id === 'slalom') ? .7 : 1), Math.floor(R[m] * 3.6 * .92)) | 0; } if (id === 'tor') D.wz = wzorTor(car, wet, snow) * [1.42, 1.26, 1.13][S.poz]; S.cel = D.cel; S.wzor = D.wz; }
    const be = v > 2.5 ? Math.abs(Math.atan2(car.v, Math.max(car.u, -.01 * v))) : 0; D.zaraz = be;
    if (D.pas && car.z > 3512) { const o = car.wh.some(w => { const p = car.wpos(w.x, w.y); return Math.abs(p[0] - D.pas[0]) > D.pas[1] + .1 || p[1] > PZ[1] + 6; }); if (o) D.wyj = 1; }
    if (S.t > 90 && id !== 'tor' && id !== 'teren' || S.t > 240) return koniec(0, ['Minął czas na ćwiczenie']);
    if (D.pas && car.z < 3496) return koniec(0, ['Jazda w złą stronę']);
    if (id === 'ham' || id === 'mata' || id === 'dwie') {
      if (!S.sygnal) { if (inp.brk > .3 && car.z > S.linia - 15) D.wcz = 1; if (car.z + car.sp.hl > D.zs) { S.sygnal = true; D.v = v; D.p = [car.x, car.z]; D.wz = v * [.75, .65, .55][S.poz] + wzorHam(car, wet, snow); D.t = S.t; D.b = 0; } else if (v < .3 && S.t > 20 && car.z > 3530) return koniec(0, ['Zatrzymanie przed sygnałem']); return; }
      if (inp.brk > .3) D.r ??= S.t - D.t; D.b = Math.max(D.b, be); D.yaw = Math.max(D.yaw, Math.abs(wrap(car.yaw - S_)));
      if (v < .3 || car.z > PZ[1]) { const s = Math.hypot(car.x - D.p[0], car.z - D.p[1]), k = D.yaw * 57.3; koniec(v > .3 ? 0 : 100 - Math.max(0, s / D.wz - 1.02) * 260 - wolno(D.v) - (D.wyj ? 25 : 0) - Math.max(0, k - 9) * 1.1 - (D.wcz ? 25 : 0), [`Droga: ${st1(s)} m z ${km(D.v)} km/h. Wzorzec z reakcją ${[.75, .65, .55][S.poz].toLocaleString("pl")} s: ${st1(D.wz)} m`, D.r !== undefined && `Czas reakcji: ${D.r.toFixed(2).replace('.', ',')} s`, k > 9 && `Auto obróciło się o ${Math.round(k)}°`, zaWolno(D.v), D.wcz && 'Hamowanie przed sygnałem', poza()]); }
    } else if (id === 'omij') {
      const f = car.z + car.sp.hl; if (!S.kurtyna && f > KURTYNA - Math.max(9, v * [1.5, 1.35, 1.2][S.poz])) { S.kurtyna = D.str; D.v = v; } if (S.kurtyna && f > KURTYNA && car.z - car.sp.hl < KURTYNA) { if (rogi(car).some(p => (p[0] - D.pas[0]) * D.str > -.4)) D.mokry = 1; D.vk ??= v; } if (S.kurtyna) D.b = Math.max(D.b, be);
      if (S.kurtyna && v < .5 && f < KURTYNA) return koniec(35, ['Auto stanęło przed przeszkodą. Na drodze by się udało, ale ćwiczymy omijanie', zaWolno(D.v)]);
      if (car.z > 3672 || D.vk !== undefined && v < .5) { const b = D.b * 57.3, h = D.vk < D.v * .6; koniec(100 - (D.mokry ? 65 : 0) - wolno(D.v) - (D.wyj ? 25 : 0) - Math.max(0, b - 10) * 1.6 - (h ? 20 : 0), [D.mokry ? 'Uderzenie w ścianę wody' : 'Przeszkoda ominięta', `Przy przeszkodzie: ${km(D.vk)} km/h, wjazd ${km(D.v)} km/h`, b > 10 && `Kąt poślizgu: ${Math.round(b)}°`, h && 'Za mocne hamowanie zamiast omijania', zaWolno(D.v), poza()]); }
    } else if (id === 'szarpak') {
      const tyl = car.wpos(car.wh[2].x, 0)[1]; if (!D.v && tyl > SZARPAK[0] + 1) { D.v = v; S.kop = D.str; const k = D.str * [1.0, 1.2, 1.35][S.poz] * (car.sp.big ? .5 : 1); car.w += k; car.v -= k * 1.1; S.sygnal = true; } if (D.v) D.b = Math.max(D.b, be);
      if (D.v && (car.z > 3667 || v < .4)) { const b = D.b * 57.3; koniec(obrot() ? 12 : 100 - Math.max(0, b - 13) * 1.5 - wolno(D.v) - (D.wyj ? 25 : 0) - (v < .4 ? 8 : 0), [obrot() ? 'Auto się obróciło' : `Największy kąt poślizgu: ${Math.round(b)}°`, `Wjazd: ${km(D.v)} km/h`, zaWolno(D.v), poza()]); }
    } else if (id === 'krag') {
      const x = car.x - KRAG.x, z = car.z - KRAG.z, r = Math.hypot(x, z), a = Math.atan2(z, x); if (D.a !== undefined) D.kat -= wrap(a - D.a); D.a = a; S.tor = clamp(D.kat / (Math.PI * 3), 0, 1); D.b = Math.max(D.b, be); if (r > 31 || r < 9) return koniec(10, ['Auto wyjechało z kręgu']);
      if (D.kat > 1.2) { D.vs += v * dt; D.vn += dt; if (rogi(car).some(p => { const q = Math.hypot(p[0] - KRAG.x, p[1] - KRAG.z); return q > KRAG.r1 + .3 || q < KRAG.r0 - .3; })) D.wyjT += dt; D.odch = (D.odch || 0) + Math.abs(v - D.cel / 3.6) * dt; }
      if (D.kat > Math.PI * 3) { const w = D.vs / D.vn, o = D.wyjT / D.vn, q = D.odch / D.vn * 3.6; koniec((obrot() ? 30 : 100) - wolno(w) - Math.max(0, q - 1.5) * 5 - o * 110, [`Średnio ${st1(w * 3.6)} km/h, wahania ${st1(q)} km/h`, o > .02 && `Poza kręgiem przez ${Math.round(o * 100)}% czasu`, zaWolno(w), obrot() && 'Auto się obróciło']); }
    } else if (id === 'slalom') {
      const n = SLUPKI.length; for (let i = 0; i < n; i++) { const s = S.slupki[i], x = car.x - s.x, z = car.z - s.z, c = Math.cos(car.yaw), q = Math.sin(car.yaw), lx = -(c * x - q * z), ly = -(q * x + c * z); if (!s.pad && Math.abs(lx) < car.sp.hl + .14 && Math.abs(ly) < car.sp.hw + .14) { s.pad = 1; s.vx = c * car.u; s.vz = -q * car.u; } if (!s.min && car.z > s.z) { s.min = 1; /* jadąc na południe, prawa strona to mniejsze x */ if ((car.x - s.x) * (i % 2 ? 1 : -1) < 0) s.zle = 1; if (!i) D.t = S.t; if (i === n - 1) D.tk = S.t; } } D.b = Math.max(D.b, be);
      if (D.tk && car.z > SLUPKI[n - 1][1] + 8) { const w = (SLUPKI[n - 1][1] - SLUPKI[0][1]) / (D.tk - D.t), p = S.slupki.filter(s => s.pad).length, m = S.slupki.filter(s => s.zle).length; koniec(100 - p * 12 - m * 16 - wolno(w) - (D.wyj ? 20 : 0) - Math.max(0, D.b * 57.3 - 14) * 1.2, [`Średnio ${km(w)} km/h, ${st1(D.tk - D.t)} s`, p ? `Potrącone słupki: ${p}` : 'Wszystkie słupki stoją', m && `Złą stroną: ${m}`, zaWolno(w), poza()]); }
    } else if (id === 'basen') {
      const w = car.z > 3625 && car.z < 3667; if (w && D.v === undefined) { D.v = v; D.x = car.x; } if (D.v !== undefined) { D.b = Math.max(D.b, be); D.bok = Math.max(D.bok || 0, Math.abs(car.x - D.x)); if (w) { if (inp.brk > .1) D.ham += dt; if (Math.abs(inp.st) > .3) D.st += dt; D.kl = Math.max(D.kl || 0, car.wh[0].klin || 0); } }
      if (D.v !== undefined && (car.z > 3682 || v < .5)) { const b = D.b * 57.3; koniec(100 - wolno(D.v) - Math.min(35, D.ham * 60) - Math.min(35, D.st * 45) - Math.max(0, b - 3) * 3 - Math.max(0, D.bok - .5) * 14 - (D.wyj ? 25 : 0), [`Wjazd: ${km(D.v)} km/h, koła straciły ${Math.round(D.kl * 100)}% kontaktu z asfaltem`, D.ham > .1 && 'Hamowanie w wodzie', D.st > .1 && 'Skręcanie w wodzie', D.bok > .5 && `Zniosło o ${st1(D.bok)} m`, zaWolno(D.v), poza()]); }
    } else if (id === 'teren') {
      const n = SZLAK.length, [i, d] = najblS(car.x, car.z, D.is ?? 0, 0) && najblS(car.x, car.z, (D.is ?? 0) - 6, 22), k = (i - (D.is ?? 0) + n * 1.5) % n - n / 2; if (d < 9) { D.prog += k; D.is = i; } S.tor = clamp(D.prog / n, 0, 1); S.czas = S.t; D.px = Math.max(D.px || 0, Math.abs(car.pitch)); D.pr = Math.max(D.pr || 0, car.prz ? 0 : Math.abs(wrap(car.roll))); const lot = car.wh.filter(w => w.h > car.world.height(...car.wpos(w.x, w.y), car.gy) + .05).length; D.br = (D.br || 0) + (car.brzuch > .15 ? dt : 0); if (d > 6.5) { if (!D.zew) { D.zew = 1; D.kara++; } } else if (d < 5) D.zew = 0; D.stoi = v < .25 && inp.thr > .4 ? (D.stoi || 0) + dt : 0;
      if (car.prz || car.lezy) D.prz = 1; const zas = w => [`Największe pochylenie: ${Math.round(D.px * 57.3)}°, przechył: ${Math.round(D.pr * 57.3)}°`, D.br > .3 && `Podwozie szorowało ${st1(D.br)} s`, w]; if (D.prz && car.lezy) return koniec(0, zas('Auto się przewróciło')); if (D.stoi > 7) return koniec(Math.round(S.tor * 40), zas('Auto ugrzęzło. Napęd na cztery koła i wyższe podwozie pomagają')); if (d > 22) return koniec(0, ['Auto zjechało z trasy']);
      if (D.prog >= n - 1) koniec(100 - Math.max(0, S.t / D.wz - 1) * 90 - D.kara * 6 - (D.prz ? 40 : 0) - Math.min(25, D.br * 5), zas(`Czas: ${st1(S.t)} s, wzorcowy ${st1(D.wz)} s`).concat(D.prz && 'Auto się przewróciło i wróciło na koła', D.kara && `Zjazdy z trasy: ${D.kara}`));
    } else if (id === 'dach') {
      if (D.vr === undefined && car.x < RAMPA.x0 + 1) D.vr = v; const p = car.prz || car.ostPrz; if (car.prz) { D.p = car.prz; D.tr ??= S.t; S.obr = Math.abs(car.prz.ob) / 6.283; } const st = v < .4 && (car.lezy || !car.prz); D.ts = D.vr !== undefined && car.x < RAMPA.x1 && st ? (D.ts || 0) + dt : 0;
      if (D.ts > 1 || D.vr !== undefined && car.x < 575) { const q = D.p, o = q ? Math.abs(q.ob) / 6.283 : 0, poz = car.lezy ? Math.abs(wrap(car.roll)) > 2.2 ? 'na dachu' : 'na boku' : 'na kołach', m = Math.max(0, (car.dmg.dach || 0) - D.x0); koniec(q ? 100 - wolno(D.vr) - Math.min(30, m * 220) : 45, [q ? `Pełne obroty: ${st1(o)}, auto stanęło ${poz}` : 'Auto spadło z rampy na koła. Spróbuj szybciej albo wyższym autem', `Wjazd na rampę: ${km(D.vr)} km/h`, q && `Największe przeciążenie: ${st1(q.g)} g`, m > .01 ? `Dach wgnieciony o ${Math.round(m * 100)} cm` : q && 'Dach wytrzymał', `To auto przewraca się od ${zapas(car.sp).toFixed(2).replace('.', ',')} g w bok${zapas(car.sp) > 1.3 ? ', jest bardzo stabilne' : zapas(car.sp) < 1.12 ? ', ma wysoko środek masy' : ''}`]); }
    } else if (id === 'tor') {
      const [i, d] = najbl(car.x, car.z, D.i - 6, 20), n = OS.length, k = (i - D.i + n * 1.5) % n - n / 2; if (d < 14) { D.prog += k; D.i = i; } S.tor = clamp(D.prog / n, 0, 1); if (v > 1 && d > TORW + .9) { if (!D.zew) { D.zew = 1; D.kara++; } } else if (d < TORW) D.zew = 0; if (d > 30) return koniec(0, ['Auto zjechało z toru']);
      S.czas = S.t + D.kara * 2; if (D.prog >= n) { const t = S.czas; koniec(100 - Math.max(0, t / D.wz - 1) * 190, [`Czas: ${st1(t)} s, wzorcowy ${st1(D.wz)} s`, D.kara && `Wyjazdy poza tor: ${D.kara}, doliczone ${D.kara * 2} s`]); }
    }
  }
  return { S, zacznij, krok, przerwij() { oddaj(); S.on = false; S.faza = ''; S.sygnal = false; S.kurtyna = 0; S.slupki = []; S.wynik = null; } };
}
