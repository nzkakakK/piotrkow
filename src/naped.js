// Rodzaje napędu: jak każda odmiana dzieli moment silnika między osie i koła
import { clamp, damp } from './core.js';
/* sF: jaka część momentu idzie na przód; mx: ile najwięcej sprzęgło albo mechanizm środkowy przerzuci na drugą oś; szt: jak mocno wyrównuje obroty osi */
export const RODZAJE = {
  f: { n: 'Napęd na przód', o: 'Koła przednie ciągną i skręcają jednocześnie: przewidywalny, ale z dużą mocą wyjeżdża przodem i traci przyczepność na starcie' },
  r: { n: 'Napęd na tył', o: 'Przód tylko skręca, a na starcie masa dociska napędzane koła. Na śliskim z gazem trzeba uważać: tył lubi wyprzedzić' },
  t: { n: 'Silnik i napęd z tyłu', o: 'Silnik siedzi na napędzanej osi, więc dobrze rusza, ale po odjęciu gazu w zakręcie tył chce wyprzedzić' },
  hal: { n: '4×4 dołączane', o: 'Zwykle ciągnie przód, a sprzęgło dołącza tył, gdy koła zaczynają się ślizgać albo mocno ruszasz', sF: .95, mx: .5, szt: 40 },
  tor: { n: '4×4 stałe', o: 'Mechanizm środkowy stale dzieli moment z przewagą tyłu i przerzuca go tam, gdzie jest oparcie', sF: .4, mx: .35, szt: 60 },
  sym: { n: '4×4 symetryczne', o: 'Po równo na obie osie ze szperami: pewne wyjście z zakrętu na mokrym, szutrze i śniegu', sF: .5, mx: .4, szt: 110 },
  tyl: { n: '4×4 z przewagą tyłu', o: 'Prowadzi się jak auto z napędem na tył, a przód pomaga dopiero, gdy brakuje przyczepności', sF: .32, mx: .42, szt: 55 },
  czesc: { n: 'Terenowe, dołączany przód', o: 'Na asfalcie jedzie tylko tył, a na luźnym albo śliskim przód łączy się na sztywno', sF: 0, mx: 1, szt: 260 },
  blok: { n: 'Terenowe stałe z blokadami', o: 'Stały napęd na cztery koła, a w terenie blokady nie pozwalają kołu w powietrzu zabrać całego napędu', sF: .45, mx: .8, szt: 200 },
  el: { n: '4×4 na dwóch silnikach', o: 'Osobny silnik na każdej osi, a elektronika w ułamku sekundy daje moment tej osi, która ma docisk', sF: .45, mx: .3, szt: 25 },
};
const A = { q7: 'tor', a6av: 'tor', kombi: 'tor', kombi2: 'tor', x6: 'tyl', m5f90: 'tyl', m3g80: 'tyl', gl350: 'tor', glc: 'tyl', velar: 'tyl', gensuv: 'tyl', urus: 'tor', w212: 'tyl', r8v10: 'tyl', w212e: 'tyl', passatb5: 'tor', tesla3: 'el', gc8: 'sym', wrxsti: 'sym', evox: 'sym', toyama: 'hal', hilux: 'czesc', pikap: 'czesc', pomoc: 'czesc', gklasa: 'blok' };
export const rodzajNapedu = S => S.rn ||= S.drive === 'f' ? 'f' : S.drive === 'r' ? S.type === 'maluch' || S.type === 'p911' ? 't' : 'r' : S.elek ? 'el' : A[S.type] || 'hal';
/* podział momentu przód:tył w zwykłej jeździe, w procentach na przód, według danych producentów; reszta bierze go z odmiany */
const POD = { q7: 40, a6av: 40, kombi: 50, kombi2: 40, urus: 40, x6: 40, m5f90: 35, m3g80: 35, glc: 45, gl350: 50, w212: 45, velar: 40, gensuv: 40, gc8: 50, wrxsti: 41, evox: 50, gklasa: 50, elektryk: 45, model3: 45, modelsp: 45, cybert: 45, ioniq5: 40, suvE: 40, suv: 95, tucson: 95, cx5: 95, evoque: 90, countryman: 95, kompakt: 95, limuzyna: 95 };
/* nastawy, które kierowca naprawdę ma w tych autach: [nazwa, % na przód, ile sprzęgło może przerzucić, sztywność, opis] */
const RECZ = (n, p, mx, szt, o) => ({ n, p, mx, szt, o });
const NAST = {
  wrxsti: [RECZ('Auto', 41, .4, 110, 'Sprzęgło środkowe samo dobiera blokadę'), RECZ('Otwarty 41:59', 41, .06, 12, 'Najwięcej tyłu, auto chętnie skręca'), RECZ('Zblokowany 50:50', 50, 1, 260, 'Obie osie na sztywno: na szuter i śnieg')],
  evox: [RECZ('Asfalt', 50, .2, 50, 'Lekka blokada, zwrotne auto'), RECZ('Szuter', 50, .45, 130, 'Mocniejsza blokada na luźne'), RECZ('Śnieg', 50, .7, 220, 'Najmocniejsza blokada')],
  m5f90: [RECZ('4×4', 35, .42, 55, 'Przód pomaga, gdy brakuje przyczepności'), RECZ('4×4 sport', 22, .28, 35, 'Więcej na tył'), RECZ('Tylko tył', 0, 0, 0, 'Czysty napęd na tył')],
  m3g80: [RECZ('4×4', 35, .42, 55, 'Przód pomaga, gdy brakuje przyczepności'), RECZ('4×4 sport', 22, .28, 35, 'Więcej na tył'), RECZ('Tylko tył', 0, 0, 0, 'Czysty napęd na tył')],
  hilux: [RECZ('Auto', 0, 1, 260, 'Przód dołącza się sam na luźnym i śliskim'), RECZ('2H, tylko tył', 0, 0, 0, 'Na suchy asfalt'), RECZ('4H 50:50', 50, 1, 260, 'Osie na sztywno. Na asfalcie auto opiera się w ciasnych skrętach')],
  gklasa: [RECZ('Drogowy', 50, .15, 30, 'Mechanizm środkowy otwarty'), RECZ('Blokady', 50, 1, 260, 'Zblokowany środek i osie: koło w powietrzu nie zabiera napędu')],
  cybert: [RECZ('Auto', 45, .3, 25, 'Elektronika dzieli według docisku'), RECZ('Więcej tyłu 30:70', 30, .1, 10, 'Do zabawy na luźnym'), RECZ('Po równo 50:50', 50, .8, 200, 'W teren')],
};
NAST.pikap = NAST.pomoc = NAST.hilux; NAST.radiowozB = NAST.m3g80;
export const nastawy = S => S.drive === 'a' && !S.bezNast && NAST[S.type] || null;
/* ile procent idzie na przód w zwykłej jeździe */
export const naPrzod = S => { const k = rodzajNapedu(S), R = RODZAJE[k]; return S.drive === 'f' ? 100 : S.drive === 'r' ? 0 : POD[S.type] !== undefined && !(k === 'hal' && POD[S.type] < 80) ? POD[S.type] : Math.round(R.sF * 100); };
/* krótki opis przyczepności osi do karty auta */
export const opisNapedu = S => { const R = RODZAJE[rodzajNapedu(S)], f = Math.round((S.cg || .55) * 100); return { n: R.n + (S.szp ? ', szpera' : ''), o: R.o, masa: `${f}:${100 - f}` }; };
const luzne = i => i > 6 && i !== 8 && i !== 10 && i !== 15;
/* część momentu na przód w tej chwili; wołane raz na podkrok */
export function podzial(c, h, thr, snow) {
  const S = c.sp, R = RODZAJE[rodzajNapedu(S)], W = c.wh; if (R.sF === undefined) return S.drive === 'f' ? 1 : 0; const p0 = S.pdz ??= naPrzod(S) / 100, N = nastawy(S)?.[c.nst || 0], q = c.npd ||= { f: p0, d: 0 }, k = S.rn, auto = !(c.nst > 0);
  const of = (W[0].om + W[1].om) / 2, ot = (W[2].om + W[3].om) / 2, v = Math.abs(c.u);
  if (k === 'hal') { /* sprzęgło: wstępnie przy ruszaniu, mocno przy poślizgu przodu */ const cel = clamp(thr * (1 - v / 14) * .7 + Math.max(0, (of - ot) * S.r - .15) * .9 + (snow > .3 ? .35 : 0), 0, 1); q.d = damp(q.d, cel, cel > q.d ? 14 : 2.2, h); q.f = p0 - (p0 - .5) * q.d; }
  else if (k === 'czesc' && auto) { let l = snow > .25 ? 4 : 0; for (const w of W) l += luzne(w.id) ? 1 : 0; q.d = damp(q.d, l > 1.5 && v < 25 ? 1 : 0, 3, h); q.f = .5 * q.d; }
  else if (k === 'el' && auto) { const p = (W[0].fz + W[1].fz) / Math.max(1, W[0].fz + W[1].fz + W[2].fz + W[3].fz); q.f = damp(q.f, clamp(p * .95 + p0 - .47, .25, .65), 12, h); q.d = .5; }
  else { q.f = damp(q.f, N ? N.p / 100 : p0, 6, h); q.d = 1; } return q.f;
}
/* moment przekazywany między osiami, gdy kręcą się różnie; zwraca poprawkę na jedno koło przedniej osi (tylna dostaje odwrotność) */
export function srodek(c, M) { const S = c.sp, B = RODZAJE[S.rn], W = c.wh; if (B?.sF === undefined || !c.npd) return 0; const R = nastawy(S)?.[c.nst || 0] || B; if (!R.mx) { c.npd.r = c.npd.f; return 0; } const d = (W[2].om + W[3].om - W[0].om - W[1].om) / 2, m = (R.mx * Math.abs(M) / 2 + (R.szt > 180 ? 900 : R.szt > 100 ? 300 : 40)) * c.npd.d * (S.big ? 6 : 1); const x = clamp(d * R.szt * (S.big ? 6 : 1), -m, m); /* prawdziwy podział w tej chwili, do wskaźnika */ c.npd.r = Math.abs(M) > 40 ? clamp(c.npd.f + 2 * x / Math.abs(M), 0, 1) : c.npd.f; return x; }
