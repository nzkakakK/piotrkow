import { GOT } from './gotowe.js';
// Zderzenia: strefy zgniotu, klatka kabiny i manekin w fotelu, liczone co 0,1 ms. Z tego samego modelu korzystają zwykłe stłuczki w grze (glebokosc) i hala testów zderzeniowych (test)
import { clamp, lerp } from './core.js';
const G = 9.81; export const PN = [.35, 1000, 110];
/* b0: do tej zmiany prędkości [m/s] zderzak oddaje wszystko; b1: sztywność strefy zgniotu [1/s] (wzór Campbella dv = b0 + b1·C); lf, lt, lb: ile metrów ugina się przód, tył i bok, zanim ucierpi kabina; kl: ile razy sztywniejsza jest klatka;
   pas: 0 zwykły pas, 1 napinacz i ogranicznik siły; pod: poduszki */
/* rocznik konstrukcji: od niego zależy klatka, strefa zgniotu, pasy, poduszki i elektronika */
const ROK = { maluch: 1984, klasyk: 1993, traktor: 1985, mini: 2002, hatch3: 1997, kombi3: 1996, gc8: 1998, supra80: 1994, m3e46: 2001, pomoc: 2002, sedan: 2003, kombi: 2003, miejski: 2006, megane2: 2004, logan: 2008, wrxsti: 2007, ttcab: 2008, e90: 2008, p207b: 2008, laguna3: 2009, lagunac: 2010, evox: 2009, kangoo: 2010, mondeo: 2010, laguna: 2010, p308sw: 2010, gl350: 2010, rcz: 2011, up: 2012, w212: 2012, focusc: 2012, mazda6: 2014, elka: 2012, van: 2011, dostawczy: 2010, pikap: 2013, karetka: 2012, kurier: 2010, burtowy: 2006, minibus: 2010, poczta: 2011, liftback: 2013, sedan2: 2011, coupe: 2012, kombi2: 2012, hatch5: 2012, kompakt: 2013, strazm: 2013, ochrona: 2012, radiowoz: 2011, taxi: 2012, limuzyna: 2015, suv: 2016, kadjar: 2016, mmcsuv: 2016, amggt: 2016, passat: 2016, mondeo5: 2016, daily: 2016, q7: 2017, countryman: 2017, prius: 2017, hilux: 2017, t6: 2017, tucson: 2018, chr: 2018, cx5: 2018, mustangl: 2018, velar: 2018, m5f90: 2018, niro: 2019, kona: 2019, glc: 2019, model3: 2019, evoque: 2019, mazda3: 2019, a6av: 2019, urus: 2019, gklasa: 2019, p208: 2020, kamiq: 2020, x6: 2020, m3g80: 2021, a3l: 2021, ioniq5: 2021, gensuv: 2021, modelsp: 2021, civic22: 2022, cybert: 2024 }; for (const k in GOT) ROK[k] = GOT[k][5];
export const rok = S => ROK[S.type] || (S.big ? 2012 : S.bezAbs ? 1990 : S.elek ? 2020 : S.hyb ? 2019 : S.tryby ? 2016 : 2011);
/* b0: do tej zmiany prędkości [m/s] zderzak oddaje wszystko; b1: sztywność strefy zgniotu [1/s] (wzór Campbella dv = b0 + b1·C); lf, lt, lb: ile metrów ugina się przód, tył i bok, zanim ucierpi kabina; kl: ile razy sztywniejsza jest klatka;
   pas: 0 zwykły pas, 1 napinacz i ogranicznik siły; pod: poduszki. Krótkie auto ma mniej miejsca na strefę zgniotu, więc musi być twardsze */
export const profil = S => { if (S.zdr) return S.zdr; const q = clamp((rok(S) - 1983) / 38, 0, 1), f = clamp(S.hl / 2.3, .7, 1.12), blaszak = S.h > .72 ? 1 : 0, D = S.big; return S.zdr = { q, b0: lerp(1.7, 2.5, q), b1: D ? 25 : lerp(20, 24, q) / f ** .8, lf: (D ? .5 : lerp(.3, .72, q) * (blaszak ? .85 : 1)) * f, lt: lerp(.36, .62, q) * f, lb: lerp(.1, .33, q) * clamp(S.hw / .9, .85, 1.08), kl: lerp(1.3, 9, q), pas: S.bezAbs ? 0 : 1, pod: S.bezAbs || q < .3 ? 0 : q < .6 || D ? 1 : 2 }; };
/* trwałe wgniecenie [m] po zmianie prędkości dv [m/s]; sz: jaka część szerokości pracuje; [zgniot, ile z tego weszło w kabinę] */
export function glebokosc(S, dv, sz = 1, strefa = 'f') {
  const p = profil(S), b1 = p.b1 * (strefa === 'b' ? 1.5 : 1), L = strefa === 'f' ? p.lf : strefa === 't' ? p.lt : p.lb; if (dv <= 1.2) return [0, 0]; if (dv <= p.b0 + .6) return [(dv - 1.2) * .012, 0];
  const c = Math.max((p.b0 - .6) * .012, (dv - p.b0) / b1 / Math.sqrt(clamp(sz, .2, 1))); if (c <= L) return [c, 0]; const w = (c - L) / Math.sqrt(p.kl); return [L + w, w];
}
/* struktura, która się gnie i nie wraca: F rośnie z ugięciem, przy cofaniu szybko spada */
const blacha = f => { let xm = 0, fm = 0; return { get zg() { return xm; }, f(x) { if (x >= xm) { xm = x; return fm = f(x); } return Math.max(0, fm - (xm - x) * Math.max(2.4e7, fm * 60)); } }; };
const przod = (S, sz, L, b1k = 1) => { const p = profil(S), k = S.m * (p.b1 * b1k) ** 2 * sz ** .8, A = S.m * p.b0 * p.b1 * b1k * sz ** .8 * .55; return x => x <= 0 ? 0 : Math.min(1, x / .04) * A + k * Math.min(x, L) + Math.max(0, x - L) * k * p.kl; };
export const TESTY = {
  pelne: { n: 'Czołowe, cała szerokość', o: 'Sztywna ściana na całej szerokości auta. Najtwardszy sprawdzian pasów i poduszek.', v: [30, 50, 56, 64, 80, 100], d: 2, s: 'f', sz: 1 },
  ruchoma: { n: 'Czołowe z ruchomą barierą 50%', o: 'Auto i wózek 1400 kg z miękkim czołem jadą na siebie, stykają się połową przodu.', v: [30, 50, 60, 70], d: 1, s: 'f', sz: .5 },
  offset: { n: 'Czołowe z przesunięciem 40%', o: 'Miękka bariera trafia tylko w stronę kierowcy, jak przy zderzeniu na zakręcie.', v: [40, 56, 64, 80, 100], d: 2, s: 'f', sz: .4, mur: 1 },
  naroznik: { n: 'Narożnik 25%', o: 'Bariera omija podłużnice i uderza w koło. Tu kabina cierpi najbardziej.', v: [40, 56, 64, 80], d: 2, s: 'f', sz: .25 },
  bok: { n: 'Boczne wózkiem', o: 'W drzwi kierowcy uderza wózek o masie 1400 kg.', v: [30, 50, 60, 75], d: 2, s: 'b', sz: .75 },
  slup: { n: 'Boczne w słup', o: 'Auto jedzie bokiem na sztywny słup.', v: [20, 32, 40, 50], d: 1, s: 'b', sz: .3 },
  tyl: { n: 'Najechanie na tył', o: 'Wózek 1400 kg wjeżdża w stojące auto. Liczy się fotel i zagłówek.', v: [24, 40, 56, 70], d: 1, s: 't', sz: 1 },
  auto: { n: 'Auto w auto', o: 'Dwa auta czołowo, każde z tą samą prędkością. Lżejsze traci więcej.', v: [30, 50, 60, 80], d: 1, s: 'f', sz: .6 },
};
/* przebieg zderzenia. Zwraca wykres co 1 ms i liczby; S2: drugie auto w teście „auto” */
export function test(id, S, kmh, S2) {
  const Q = TESTY[id], p = profil(S), v0 = kmh / 3.6, h = 1e-4, bok = Q.s === 'b', tyl = Q.s === 't', L = bok ? p.lb : tyl ? p.lt : p.lf, A = blacha(przod(S, Q.sz, L, bok ? 1.35 : 1));
  const m2 = id === 'auto' ? S2.m : id === 'bok' || id === 'tyl' || id === 'ruchoma' ? 1400 : Infinity, B = id === 'auto' ? blacha(przod(S2, Q.sz, profil(S2).lf)) : id === 'ruchoma' ? blacha(x => x < .6 ? Math.min(1, x / .04) * (1.1e5 + x * 3.2e5) : 3e5 + (x - .6) * 3e6) : m2 < 1e9 ? blacha(x => Math.min(x / .05, 1) * 9e4 + x * 5.5e5) : Q.mur ? blacha(x => x < .5 ? Math.min(1, x / .03) * (1.3e5 + x * 1.4e5) : 2e5 + (x - .5) * 6e6) : null;
  /* wszystko w układzie, w którym badane auto porusza się w stronę +; styk ma małą masę, dzięki czemu obie blachy dzielą się siłą same */
  let x = 0, v = id === 'bok' || tyl ? 0 : v0, xs = 0, vs = B ? 0 : 0, x2 = 0, u2 = id === 'auto' || id === 'ruchoma' ? -v0 : id === 'bok' || tyl ? -v0 : 0; const ms = 35, W = [];
  /* manekin: pas albo oparcie, poduszka, a na końcu twarde wnętrze */
  let xo = 0, vo = v, xg = 0, vg = v, pmax = 0, hic = 0, kl3 = 0, amax = 0, tz = 0, pas = 0, xoM = 0; const ag = [], mo = 48, wsp = bok ? .22 : tyl ? .06 : .44, luz = p.pas ? .02 : .07, syg = p.pod && !tyl && v0 > (bok ? 4 : 6.5); let zapl = 0, vrg = 0, tw = 0;
  for (let t = 0; t < .24; t += h) {
    let F; if (B) { const d1 = x - xs, d2 = xs - x2, f1 = A.f(d1), f2 = B.f(d2), g = 900 * (v - vs) * (d1 > 0), q = 900 * (vs - u2) * (d2 > 0); F = f1 > 0 ? Math.max(0, f1 + g) : 0; const F2 = f2 > 0 ? Math.max(0, f2 + q) : 0; vs += (F - F2) / ms * h; xs += vs * h; if (m2 < 1e9) { u2 += F2 / m2 * h; x2 += u2 * h; } } else F = A.f(x);
    const a = -F / S.m; v += a * h; x += v * h; const zg = A.zg, wn = Math.max(0, zg - L); if (F > 0) tz = t;
    if (syg && !zapl && -a > 6 * G) zapl = t + .012; const nap = zapl && t > zapl + (bok ? .006 : .016) ? 1 : 0;
    /* względny ruch tułowia; siła boczna liczona w tę samą stronę */
    const d = xo - x, r = vo - v, miejsce = Math.max(.05, wsp - (bok ? wn * 1.6 + zg * .25 : wn * .8)); let fo = 0;
    if (!bok) { if (d > luz) { const lim = p.pas ? 15500 : 26000; fo = Math.min(lim, (d - luz) * (p.pas ? 13e4 : 8e4) + r * 420); } if (nap && d > .12) fo += (d - .12) * 2.6e4 + r * 320; } else { if (nap && d > .02) fo += (d - .02) * 5e4 + r * 420; if (d > .05) fo += (d - .05) * 1.2e4; } if (d > miejsce) fo += (d - miejsce) * 1.6e5 + Math.max(0, r) * 900; if (tyl) { fo = d > .02 ? (d - .02) * 3.4e4 + r * 420 : 0; }
    fo = Math.max(0, fo); vo -= fo / mo * h; xo += vo * h; const ao = Math.abs(fo / mo) / G; amax = Math.max(amax, ao); xoM = Math.max(xoM, d); pas = Math.max(pas, Math.abs(fo));
    /* głowa na karku: idzie dalej niż tułów i dobija do poduszki, kierownicy albo szyby */
    const dg = xg - x, rg = vg - v, rt = vg - vo, sz_ = xg - xo; let fg = sz_ * 1500 + rt * 30; if (Math.abs(sz_) > .16) fg += (sz_ - Math.sign(sz_) * .16) * 14000; if (!tyl) { const mg = miejsce + (bok ? .02 : .14); if (nap && dg > mg - (bok ? .1 : PN[0])) fg += (dg - mg + (bok ? .1 : PN[0])) * (bok ? 7000 : PN[1]) + rg * PN[2]; if (dg > mg) { fg += (dg - mg) * 2.6e4 + Math.max(0, rg) * 90; tw = 1; } } else if (dg > .07) fg += (dg - .07) * 16000 + rg * 70; vg -= fg / 4.6 * h; xg += vg * h; ag.push(Math.abs(fg) / 4.6 / G); vrg = Math.max(vrg, tyl ? Math.abs(rt) : 0);
    if (Math.round(t / h) % 10 === 0) W.push({ t, a: -a / G * (bok || tyl ? -1 : 1), v, x, x2, zg, wn, zb: B?.zg || 0, o: d, g: dg, ao, ag: ag.at(-1), pod: nap }); pmax = Math.max(pmax, Math.abs(a));
  }
  /* HIC15 */ { const c = [0]; for (const q of ag) c.push(c.at(-1) + q * h); const n = ag.length; for (let w = 20; w <= 150; w += 10) for (let i = 0; i + w <= n; i += 5) { const s = c[i + w] - c[i], dt = w * h; hic = Math.max(hic, dt * (s / dt) ** 2.5); } }
  /* najwyższa wartość utrzymana 3 ms */ { const s = W.map(q => q.ao); for (let i = 0; i < s.length - 3; i++) kl3 = Math.max(kl3, Math.min(s[i], s[i + 1], s[i + 2], s[i + 3])); }
  const zg = A.zg, wn = Math.max(0, zg - L), dv = Math.abs(v - (id === 'bok' || tyl ? 0 : v0)), nic = tyl ? .2 * Math.max(...W.map(q => Math.abs(q.ag - q.ao))) * G + vrg ** 2 : 0;
  /* krzywe ryzyka ciężkich obrażeń (AIS 4+) z dawnej metody NCAP: głowa z HIC, klatka z przeciążenia; do tego nogi i miednica od wciśniętej kabiny */
  const pg = 1 / (1 + Math.exp(5.02 - .00351 * hic)), pk = 1 / (1 + Math.exp(5.55 - .0693 * kl3)), pn = 1 - Math.exp(-Math.max(0, wn - .04) * (bok ? 2.2 : 2.6)), ps = tyl ? clamp((nic - 25) / 260, 0, .5) : 0, r = 1 - (1 - pg) * (1 - pk) * (1 - pn) * (1 - ps), gw = r <= .1 ? 5 : r <= .2 ? 4 : r <= .35 ? 3 : r <= .45 ? 2 : r <= .7 ? 1 : 0;
  return { id, kmh, W, zg, wn, dv, ees: v0, pmax: pmax / G, sr: dv / Math.max(tz, .02) / G, tz, hic, kl3, pas, nic, twardo: tw, pod: zapl ? 1 : 0, zb: B?.zg || 0, E: id === 'bok' || tyl ? .5 * 1400 * v0 * v0 : .5 * S.m * v0 * v0, m: S.m, pg, pk, pn, r, gw };
}
/* wgniecenia do narysowania w chwili przebiegu q: tablice a i b jak w Damage */
export function wgniecenie(id, q, S) { const s = TESTY[id].s, z = Math.min(.92, q.zg); if (s === 'f') { const pr = TESTY[id].sz < .5 ? id === 'naroznik' ? .12 : .3 : id === 'auto' || id === 'ruchoma' ? .45 : 1; return { a: [z, z * pr, 0, 0], b: [Math.min(.4, q.wn * .8), 0, pr === 1 ? Math.min(.4, q.wn * .8) : 0, 0] }; } if (s === 't') return { a: [0, 0, z, z], b: [0, 0, 0, 0] }; return { a: [0, 0, 0, 0], b: [Math.min(.5, q.zg), Math.min(.5, q.zg * (id === 'slup' ? .75 : .8)), 0, 0] }; }
export const opinia = r => [r.tw, r.wn > .02 ? `Kabina wciśnięta o ${Math.round(r.wn * 100)} cm` : 'Kabina zachowała kształt', r.twardo ? 'Głowa uderzyła w twarde elementy' : r.pod ? 'Poduszka przejęła głowę' : ''].filter(q => typeof q === 'string' && q);
/* ---------- ocena w stylu Euro NCAP: punkty za części ciała (0–4) ze skalą przesuwną między granicą dobrą i złą, cztery kategorie w procentach i gwiazdki liczone od najsłabszej ---------- */
const skala = (v, d, z) => clamp((z - v) / (z - d), 0, 1) * 4;
export const KOLOR = p => p >= 3.99 ? ['#2fa84f', 'dobrze'] : p >= 2.67 ? ['#f2d21c', 'wystarczająco'] : p >= 1.33 ? ['#f08a1c', 'na granicy'] : p > .01 ? ['#8a5230', 'słabo'] : ['#d4281e', 'źle'];
export const CZESCI = { glowa: 'Głowa', szyja: 'Szyja', klatka: 'Klatka piersiowa', brzuch: 'Brzuch i miednica', uda: 'Uda i kolana', stopy: 'Golenie i stopy' };
export function cialo(r) { const s = TESTY[r.id].s; if (s === 't') return { szyja: skala(r.nic, 24, 90), glowa: skala(r.hic, 500, 1000), klatka: 4, brzuch: 4, uda: 4, stopy: 4 };
  if (s === 'b') return { glowa: skala(r.hic, 500, 1000), szyja: skala(r.kl3, 60, 95), klatka: Math.min(skala(r.kl3, 42, 72), skala(r.wn, .08, .38)), brzuch: skala(r.wn + r.kl3 * .001, .13, .45), uda: skala(r.wn, .14, .5), stopy: 4 };
  return { glowa: Math.min(skala(r.hic, 500, 1000), r.twardo && !r.pod ? 2.6 : 4), szyja: skala(r.kl3 + r.hic * .01, 52, 95), klatka: skala(r.kl3, 41, 68), brzuch: skala(r.kl3 + r.wn * 60, 46, 85), uda: skala(r.wn, .07, .32), stopy: skala(r.wn + Math.max(0, r.zg - .7) * .3, .05, .27) }; }
export const PROGRAM = [['ruchoma', 50, 'Ruchoma bariera, 50 km/h'], ['pelne', 50, 'Pełna szerokość, 50 km/h'], ['bok', 60, 'Bok, 60 km/h'], ['slup', 32, 'Słup, 32 km/h'], ['tyl', 24, 'Najechanie na tył, 24 km/h']], sred = c => Object.values(c).reduce((a, b) => a + b, 0) / 24, WAGI = [.27, .27, .2, .17, .09];
export function ocena(S) {
  if (S.ocena) return S.ocena; const T = PROGRAM.map(([id, v, n]) => { const r = test(id, S, v), c = cialo(r); return { ...r, W: null, n, c, p: sred(c) }; }), p = profil(S), k = rok(S), dor = T.reduce((a, t, i) => a + t.p * WAGI[i], 0);
  /* najsłabsza ważna część ciała ściąga ocenę: czerwona głowa albo klatka to nie jest „prawie dobrze” */ const naj = Math.min(...T.slice(0, 4).flatMap(t => [t.c.glowa, t.c.klatka])), doro = dor * lerp(.72, 1, naj / 4);
  /* dzieci z tyłu: to samo szarpnięcie, ale w foteliku i dalej od zgniotu */ const dz = clamp(1.06 - T[0].pmax * .0052 - T[1].pmax * .0045 - T[2].wn * .5 - (p.pas ? 0 : .22), .1, .95);
  /* pieszy: niska miękka maska i wolne miejsce nad silnikiem pomagają, wysoki pionowy przód szkodzi */ const wys = clamp((S.eye?.[1] ?? 1.2) - 1.15, 0, 1.2), pie = clamp(.24 + .62 * p.q ** 1.3 - (S.big ? .3 : 0) - wys * .22 - Math.max(0, .62 - p.lf) * .3, .08, .9);
  const asy = clamp((S.bezAbs ? 0 : .12) + (S.bezEsp ? 0 : .16) + (S.bezAbs ? 0 : clamp((p.q - .5) * 1.15, 0, .55)), 0, .95);
  const K = [doro, dz, pie, asy].map(v => Math.round(v * 100)), PR = [[80, 76, 60, 70], [70, 70, 50, 55], [60, 60, 40, 40], [50, 50, 30, 25], [40, 40, 20, 10]]; let gw = 0; for (let i = 0; i < 5; i++) if (K.every((v, j) => v >= PR[i][j])) { gw = 5 - i; break; } if (T.slice(0, 4).some(t => t.c.glowa < .01 || t.c.klatka < .01)) gw = Math.min(gw, 1);
  return S.ocena = { T, K, gw, k };
}
export const KATEGORIE = ['Dorośli', 'Dzieci', 'Piesi', 'Systemy wsparcia'];
/* ---------- ryzyko dla kierowcy: szansa śmierci, najbardziej prawdopodobna przyczyna i skąd się wzięła. Krzywe dla głowy: rozszerzone krzywe Prasada i Mertza z HIC; klatka z przeciążenia 3 ms; reszta z wciśnięcia kabiny ---------- */
const lg = v => 1 / (1 + Math.exp(v)), cm = v => Math.round(v * 100), pr0 = v => Math.round(v * 3.6);
/* miejsca: mnożniki [głowa, klatka, wciśnięcie kabiny] względem kierowcy; w testach czołowych z boku i w bocznych cierpi lewa strona auta */
export const MIEJSCA = { kier: 'Kierowca', pas: 'Pasażer z przodu', tl: 'Tył, za kierowcą', ts: 'Tył, środek', tp: 'Tył, za pasażerem' };
const DWA = new Set(['ttcab', 'amggt', 'dostawczy', 'kurier', 'kurierE', 'daily', 'traktor', 'karetka', 'poczta']); export const miejsca = S => DWA.has(S.type) ? ['kier', 'pas'] : Object.keys(MIEJSCA);
function mnoz(id, m) { const s = TESTY[id].s, cz = TESTY[id].sz < 1; if (m === 'kier') return [1, 1, 1]; if (s === 'f') return m === 'pas' ? [.86, .97, cz ? .3 : .92] : m === 'tl' ? [.92, 1.16, .22] : m === 'ts' ? [1.05, 1.2, .1] : [.88, 1.13, cz ? .07 : .2]; if (s === 't') return m === 'pas' ? [1, 1, 1] : [1.2, 1.15, m === 'ts' ? 2.6 : 3]; const sl = id === 'slup'; return m === 'tl' ? [sl ? .6 : .92, sl ? .72 : .95, sl ? .45 : .85] : m === 'ts' ? [.55, .72, sl ? .15 : .25] : m === 'pas' ? [.5, .62, .08] : [.42, .58, .06]; }
export function ryzyko(r0, S, S2, m = 'kier') {
  const M = mnoz(r0.id, m), przodM = m === 'kier' || m === 'pas', r = { ...r0, hic: r0.hic * M[0] ** 2.5, kl3: r0.kl3 * M[1], wn: r0.wn * M[2], twardo: r0.twardo && (M[0] > .7), pod: przodM ? r0.pod : 0 }, tylW = r0.id && TESTY[r0.id].s === 't' && !przodM ? Math.max(0, r0.zg - profil(S).lt * .8) * .6 : 0; r.wn = TESTY[r0.id].s === 't' ? przodM ? r0.wn * .15 : r0.wn + tylW : r.wn;
  const p = profil(S), s = TESTY[r.id].s, kto = m === 'kier' ? 'kierowca' : 'pasażer', bok = s === 'b', tyl = s === 't', h = Math.max(20, r.hic), L = bok ? p.lb : tyl ? p.lt : p.lf, w = Math.max(0, r.wn - (bok ? .06 : .1));
  const glowa = Math.min(.97, lg(12.24 + 200 / h - .00565 * h) + .4 * lg(7.82 + 200 / h - .00429 * h)), klatka = Math.min(.95, lg(8.6 - .088 * r.kl3)), kabina = 1 - Math.exp(-((w * (bok ? 2.5 : 2)) ** 1.6)), szyja = tyl ? clamp((r.nic - 60) / 900, 0, .3) : clamp((r.hic - 900) / 9000, 0, .22) * (r.twardo ? 1.5 : .6);
  const Z = p.pod || !przodM ? '' : ` Auto z ${rok(S)} roku nie ma poduszek${p.pas ? '' : ', a pasy nie mają napinaczy ani ograniczników siły'}.`, lz = r.id === 'auto' && S2 && S2.m > S.m * 1.12 ? ` Drugie auto jest cięższe o ${Math.round(S2.m - S.m)} kg, więc Twoje dostało większą zmianę prędkości: ${pr0(r.dv)} km/h.` : '', zg = r.wn > .02 ? `Strefa zgniotu (${cm(L)} cm) skończyła się przed czasem i kabina weszła o ${cm(r.wn)} cm w miejsce, w którym siedzi ${kto}.` : '';
  const P = [
    { k: 'glowa', n: 'Ciężki uraz głowy i mózgu', p: glowa, d: (r.twardo ? `Głowa uderzyła w ${bok ? M[2] > .4 ? 'słupek i szybę boczną' : 'osobę obok albo oparcie' : tyl ? 'zagłówek' : m === 'kier' ? r.pod ? 'kierownicę przez dobitą poduszkę' : 'kierownicę albo szybę' : m === 'pas' ? r.pod ? 'deskę przez dobitą poduszkę' : 'deskę rozdzielczą albo szybę' : m === 'ts' ? 'tunel albo konsolę' : 'oparcie przedniego fotela'}. ` : 'Głowa wyhamowała zbyt gwałtownie, choć niczego twardego nie dotknęła. ') + `HIC wyniósł ${Math.round(r.hic)}, a granica bezpieczeństwa to 700.` + (r.wn > .02 && !tyl ? ` Kabina zmniejszyła się o ${cm(r.wn)} cm, więc zabrakło drogi na wyhamowanie.` : '') + (bok ? (p.pod < 2 && M[2] > .4 ? ` Auto z ${rok(S)} roku nie ma kurtyn powietrznych.` : '') : Z) },
    { k: 'klatka', n: bok ? 'Uraz klatki piersiowej: żebra, płuca i duże naczynia' : 'Uraz klatki piersiowej, w tym rozerwanie aorty', p: klatka, d: `Tułów hamował z przeciążeniem ${Math.round(r.kl3)} g przez co najmniej 3 ms, a za granicę uznaje się 60 g. ` + (bok ? M[2] > .4 ? 'Z boku ciało dzieli od zderzenia tylko grubość drzwi.' : 'Po tej stronie od uderzenia dzieli jeszcze szerokość kabiny.' : tyl ? 'Oparcie rozkłada siłę na całe plecy.' : `Auto straciło ${pr0(r.dv)} km/h na drodze ${cm(r.zg)} cm${r.kl3 > 60 ? ', to za krótko, żeby pasy zdążyły łagodnie wyhamować ciało' : ''}.`) + (!bok && !tyl && !przodM ? ' Tylne pasy zwykle nie mają ogranicznika siły, więc trzymają twardziej niż przednie.' : '') + (bok ? '' : Z) },
    { k: 'kabina', n: bok ? 'Zgniecenie miednicy i brzucha, krwotok wewnętrzny' : tyl ? 'Zgniecenie przez wciśnięty tył' : 'Zakleszczenie i krwotok wewnętrzny', p: kabina * (tyl && przodM ? .35 : 1), d: zg || 'Kabina zachowała kształt.' },
    { k: 'szyja', n: 'Uraz kręgosłupa szyjnego', p: szyja, d: tyl ? `Fotel pchnął tułów, a głowa została z tyłu. Wskaźnik przeciążenia karku wyniósł ${Math.round(r.nic)}, bezpieczna granica to 15.` : 'Tułów zatrzymały pasy, a głowa poleciała dalej i szarpnęła kark.' },
  ].map(q => ({ ...q, d: q.d + (q.k === 'szyja' ? '' : lz) })).sort((a, b) => b.p - a.p), smierc = 1 - P.reduce((a, q) => a * (1 - q.p), 1);
  return { P, smierc, ciezki: Math.max(smierc, 1 - (1 - r.pg) * (1 - r.pk) * (1 - r.pn)), g: P[0], slowo: slowoR(smierc) };
}
/* to samo zderzenie przy innych prędkościach */
export const wgPredkosci = (id, S, S2, kto = 'kier', V = [30, 40, 50, 60, 70, 80, 90, 100]) => { let m = 0; return V.map(v => [v, m = Math.max(m, ryzyko(test(id, S, v, S2), S, S2, kto).smierc)]); };

export function slowoR(p) { return p < .02 ? 'znikome' : p < .1 ? 'małe' : p < .3 ? 'wyraźne' : p < .6 ? 'duże' : p < .85 ? 'bardzo duże' : 'niemal pewna śmierć'; }
