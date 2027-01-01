// Koła aut: opona z zaokrąglonym barkiem i rowkami, obręcz z głębią, ramiona o przekroju z fazką, piasta ze śrubami i tarcza hamulcowa.
// Wszystko jest zamkniętą bryłą, więc koło wygląda tak samo dobrze z boku, od tyłu i pod ostrym kątem. Oś koła to z, strona zewnętrzna to +z, promień .331 m
import { NOWE } from './nowe.js';
const PI2 = Math.PI * 2, R = .331, HW = .104;
const SR = [.40, .41, .43], CI = [.075, .08, .088], GR = [.20, .205, .215], ST = [.30, .305, .31], CZ = [.022, .023, .025], OP = [.021, .021, .023], TL = [.012, .012, .013];
/* wzór: br promień obręczy, k barwa ramion, ra barwa rantu, u układ ramion */
export const FELGI = {
  satin: {br:.235,k:[.24,.265,.29],ra:[.52,.55,.58],seria:1},
  grafit: {br:.247,k:[.10,.111,.13],ra:[.245,.264,.284],seria:2},
  piec: { br: .228, k: SR, u: [[0, .044, .030, 5]] }, dziesiec: { br: .232, k: SR, u: [[0, .0135, .0105, 10]] }, dwojki: { br: .236, k: SR, u: [[-.105, .015, .012, 5], [.105, .015, .012, 5]] }, igrek: { br: .238, k: GR, ra: SR, y: 5 },
  siodemka: { br: .226, k: SR, u: [[0, .024, .019, 7]] }, kolpak: { br: .206, k: ST, u: [[0, .050, .060, 7]], pl: 1 }, kolpak9: { br: .204, k: ST, u: [[0, .036, .046, 9]], pl: 1 }, stal: { br: .203, k: ST, stal: 1 }, stalcz: { br: .206, k: CZ, stal: 1 },
  ciezar: { br: .205, k: [.36, .365, .37], stal: 2 }, aero: { br: .240, k: GR, u: [[0, .092, .118, 5]], pl: 1 }, siatka: { br: .230, k: SR, ra: [.55, .56, .58], s: 10 }, czarna: { br: .242, k: CZ, ra: CZ, u: [[-.075, .017, .013, 5], [.075, .017, .013, 5]] }, teren: { br: .216, k: GR, ra: SR, y: 5 },
};
export const DOBOR = { ...Object.fromEntries(Object.entries(NOWE).map(([k, q]) => [k, q[5]])), kompakt: 'siatka', sedan: 'dziesiec', liftback: 'igrek', miejski: 'siodemka', kombi: 'kolpak9', limuzyna: 'dwojki', kombi2: 'igrek', suv: 'teren', hatch3: 'kolpak', coupe: 'czarna', sedan2: 'dziesiec', elektryk: 'aero', maluch: 'stal', dostawczy: 'stalcz', radiowoz: 'siodemka', klasyk: 'kolpak', van: 'kolpak9', pikap: 'teren', mini: 'kolpak', hatch5: 'piec', kombi3: 'piec' };
/* drugi wzór dla tego samego modelu, żeby dwa takie auta obok siebie nie wyglądały identycznie */
export const DOBOR2 = { ...Object.fromEntries(Object.entries(NOWE).map(([k, q]) => [k, q[6]])), kompakt: 'dziesiec', sedan: 'kolpak9', liftback: 'kolpak9', miejski: 'kolpak', kombi: 'siodemka', limuzyna: 'dziesiec', kombi2: 'dwojki', suv: 'stalcz', hatch3: 'siodemka', coupe: 'dwojki', sedan2: 'kolpak9', elektryk: 'dwojki', maluch: 'kolpak', dostawczy: 'kolpak9', klasyk: 'piec', van: 'siodemka', pikap: 'stalcz', mini: 'siodemka', hatch5: 'kolpak', kombi3: 'kolpak9' };
export function zbudujKolo(typ, lod) {
  const F = FELGI[typ] || FELGI.piec, P = [], N = [], A = [], C = [], I = [], n = lod ? 18 : 44, br = F.br, RA = F.ra || F.k;
  const v = (x, y, z, a, b, c, p, k) => { P.push(x, y, z); N.push(a, b, c); A.push(p); C.push(...k, 0); return A.length - 1; };
  /* bryła obrotowa z profilu [r, z]; gładkie normalne wzdłuż profilu, kierunek na lewo od przejścia */
  const obrot = (pr, p, k, m = n, gl = 1) => { const b = A.length, s = pr.length; if (gl) { for (let i = 0; i <= m; i++) for (let j = 0; j < s; j++) { const a = i / m * PI2, c = Math.cos(a), d = Math.sin(a), q = pr[Math.max(0, j - 1)], w = pr[Math.min(s - 1, j + 1)], nr = -(w[1] - q[1]), nz = w[0] - q[0], l = Math.hypot(nr, nz) || 1; v(c * pr[j][0], d * pr[j][0], pr[j][1], c * nr / l, d * nr / l, nz / l, p, k); } for (let i = 0; i < m; i++) for (let j = 0; j < s - 1; j++) { const a = b + i * s + j; I.push(a, a + 1, a + s, a + 1, a + s + 1, a + s); } } else for (let j = 0; j < s - 1; j++) obrot([pr[j], pr[j + 1]], p, k, m, 1); };
  const plask = (a, b, c, d, p, k) => { const [x, y, z] = [0, 1, 2].map(i => b[i] - a[i]), [e, f, g] = [0, 1, 2].map(i => d[i] - a[i]), q = [y * g - z * f, z * e - x * g, x * f - y * e], l = Math.hypot(...q) || 1, o = [a, b, c, d].map(t => v(...t, q[0] / l, q[1] / l, q[2] / l, p, k)); I.push(o[0], o[1], o[2], o[0], o[2], o[3]); };
  /* opona: od stopki wewnętrznej przez bieżnik do stopki zewnętrznej (profil biegnie tak, by normalna patrzyła na zewnątrz) */
  const e = R - br, bok = [[br - .002, HW - .017], [br + e * .10, HW - .006], [br + e * .34, HW], [br + e * .62, HW - .001], [R - .020, HW - .008], [R - .006, HW - .019], [R - .0015, HW - .033]];
  const row = lod ? [] : [.058, .022, -.022, -.058].flatMap(z => [[R, z + .006], [R - .007, z + .005], [R - .007, z - .005], [R, z - .006]]), pr = [...bok, ...row, ...bok.map(([a, b]) => [a, -b]).reverse()];
  obrot(lod ? pr.filter((_, i) => i % 2 === 0 || i === pr.length - 1) : pr, 11, OP);
  if (!lod) obrot([[br + e * .26, HW + .0008], [br + e * .30, HW + .0012]], 11, [.045, .045, .048]); /* cienki pierścień napisów */
  /* rant i lej obręczy, tył zamknięty ciemną tarczą */
  obrot([[br - .034, -HW + .03], [br - .030, .035], [br - .021, HW - .036]], 12, RA.map(q => q * .55)); obrot([[br - .021, HW - .036], [br - .016, HW - .020], [br - .010, HW - .0135], [br + .002, HW - .0125], [br + .004, HW - .016]], 12, RA);
  obrot([[br - .02, -.030], [.001, -.030]].reverse(), 11, TL); if (!lod) { obrot([[.050, .006], [br * .74, .006]], 12, [.15, .15, .155]); obrot([[br * .74, .006], [br * .74, -.012]], 12, [.07, .06, .055]); }
  /* ramię: przekroje [r, przesunięcie boczne, półszerokość, z przodu] połączone prostymi ściankami z fazką */
  const zh = F.pl ? .072 : .066, ramie = (a, S, k = F.k, gr = .026) => { const c = Math.cos(a), s = Math.sin(a), W = (r, t, z) => [c * r - s * t, s * r + c * t, z], Q = S.map(([r, t, w, z]) => { const f = Math.min(.0045, w * .4); return [W(r, t - w, z - gr), W(r, t - w, z - f), W(r, t - w + f, z), W(r, t + w - f, z), W(r, t + w, z - f), W(r, t + w, z - gr)]; }); for (let i = 0; i < Q.length - 1; i++) for (let j = 0; j < 5; j++) if (!lod || j === 2 || j === 0 || j === 4) { const q = Q[i], w = Q[i + 1], m = lod ? j === 0 ? [0, 2] : j === 4 ? [3, 5] : [2, 3] : [j, j + 1]; plask(q[m[0]], w[m[0]], w[m[1]], q[m[1]], 12, j === 2 ? k : k.map(x => x * .72)); } };
  const zk = HW - .022, rk = br - .013;
  if(F.seria){
    const sport=F.seria===2,poler=sport?[.22,.233,.245]:[.565,.60,.63];
    // Frezowane czoło, wklęsły profil i dwa rozchodzące się ramiona.
    for(let i=0;i<(sport?6:5);i++){
      const a=i*PI2/(sport?6:5)+.19;
      if(sport)ramie(a,[[.036,0,.026,.061],[.091,0,.020,.073],[.123,0,.016,.079]]);
      for(const d of [-1,1]){
        const punkty=sport?[[.092,.007*d,.012,.074],[.156,.027*d,.009,.087],[rk,.046*d,.009,.085]]:
          [[.036,d*.016,.017,.063],[.109,d*.020,.016,.078],[.186,d*.025,.011,.094],[rk,d*.032,.017,.087]];
        ramie(a,punkty);
        if(!lod)ramie(a,punkty.map(([r,t,w,h])=>[r,t+d*.002,w*.47,h+.0018]),poler,.0025);
      }
    }
    if(!lod){
      obrot([[.024,.075],[.028,.075],[.030,.070]],12,poler,32);
      obrot([[.002,.077],[.022,.077]],12,sport?[.14,.005,.01]:[.008,.042,.093],24);
      obrot([[.057,.015],[.081,.015],[.09,.009]],12,[.08,.09,.11],32);
      obrot([[.093,.008],[br*.735,.008]],14,[.27,.28,.29]);
      // Zacisk pozostaje w ramie zwrotnicy. Kanał 13 odwraca tylko obrót tarczy.
      const zacisk=sport?[.78,.41,.026]:[.15,.164,.18];
      const powloka=(r1,r2,z,k,dl)=>{
        const punkt=(r,a,h)=>[r*Math.cos(a),r*Math.sin(a),h];
        for(let j=0;j<12;j++){
          const a=piasta-dl+dl*j/6,b=a+dl/6;
          const p=punkt(r1,a,z),q=punkt(r2,a,z),u=punkt(r2,b,z),w=punkt(r1,b,z);
          plask(p,q,u,w,13,k);
          plask(q,punkt(r2,a,-.015),punkt(r2,b,-.015),u,13,k);
          plask(p,w,punkt(r1,b,-.015),punkt(r1,a,-.015),13,k);
          if(!j)plask(p,punkt(r1,a,-.015),punkt(r2,a,-.015),q,13,k);
          if(j===11)plask(w,u,punkt(r2,b,-.015),punkt(r1,b,-.015),13,k);
        }
      };
      const piasta=2.92;
      powloka(.121,.189,.031,zacisk,sport?.46:.355);
      powloka(.132,.178,.035,zacisk.map(c=>c*1.14),.285);
      powloka(.146,.151,.036,[.025,.027,.029],.155);
    }
  }
  if (F.u) for (const [d, w0, w1, il] of F.u) for (let i = 0; i < il; i++) { const a = i / il * PI2 + .3; ramie(a, d ? [[.036, d * .10, w0, zh - .004], [br * .6, d * br * .55, (w0 + w1) / 2, zh + .006], [rk, d * br, w1, zk]] : [[.036, 0, w0, zh - .004], [br * .58, 0, (w0 + w1) / 2 * (F.pl ? 1 : .88), zh + (F.pl ? .012 : .006)], [rk, 0, w1, zk]]); }
  if (F.y) for (let i = 0; i < F.y; i++) { const a = i / F.y * PI2 + .3; ramie(a, [[.034, 0, .024, zh], [br * .52, 0, .019, zh + .008]]); for (const s of [-1, 1]) ramie(a, [[br * .47, s * .006, .0125, zh + .0075], [rk, s * .046, .0105, zk]]); }
  if (F.s) for (let i = 0; i < F.s; i++) { const a = i / F.s * PI2; for (const s of [-1, 1]) ramie(a, [[.040, s * .002, .0055, zh], [br * .62, s * .026, .0048, zh - .002], [rk - .004, s * -.006 + s * .045, .0048, zk - .022]], F.k, .014); }
  if (F.stal === 2) { /* koło ciężarowe: głęboki lej, tarcza z dziesięcioma otworami, wystająca piasta z nakrętkami */ obrot([[.001, .088], [.030, .086], [.036, .078], [.038, .040], [.075, .036], [br * .66, .028], [br - .030, .022], [br - .026, .004]], 12, F.k); if (!lod) for (let i = 0; i < 10; i++) { const a = i / 10 * PI2, r = br * .66, c = Math.cos(a), s = Math.sin(a), o = v(c * r, s * r, .0315, 0, 0, 1, 11, TL), l = []; for (let j = 0; j <= 12; j++) { const t = j / 12 * PI2, x = Math.cos(t) * .016, y = Math.sin(t) * .013; l.push(v(c * (r + x) - s * y, s * (r + x) + c * y, .0312, 0, 0, 1, 11, TL)); } for (let j = 0; j < 12; j++) I.push(o, l[j], l[j + 1]); const b = a + .31, R1 = .058, x0 = Math.cos(b) * R1, y0 = Math.sin(b) * R1, m = []; const q = v(x0, y0, .050, 0, 0, 1, 12, [.22, .22, .23]); for (let j = 0; j <= 6; j++) m.push(v(x0 + Math.cos(j / 6 * PI2) * .0075, y0 + Math.sin(j / 6 * PI2) * .0075, .050, 0, 0, 1, 12, [.22, .22, .23])); for (let j = 0; j < 6; j++) I.push(q, m[j], m[j + 1]); } }
  else if (F.stal) { obrot([[.001, .058], [.040, .060], [.052, .048], [.078, .040], [br * .62, .056], [br * .80, .060], [br - .022, .040], [br - .024, .020]], 12, F.k); const il = 12; for (let i = 0; i < il && !lod; i++) { const a = i / il * PI2, r = br * .70, w = .0105, h = .0125, z = .0612, c = Math.cos(a), s = Math.sin(a), o = v(c * r, s * r, z, 0, 0, 1, 11, TL); const l = []; for (let j = 0; j <= 10; j++) { const t = j / 10 * PI2, x = Math.cos(t) * h, y = Math.sin(t) * w; l.push(v(c * (r + x) - s * y, s * (r + x) + c * y, z + x * .1, 0, 0, 1, 11, TL)); } for (let j = 0; j < 10; j++) I.push(o, l[j], l[j + 1]); } }
  /* piasta, dekielek, śruby */
  const hr = F.pl ? .062 : .050; if (!F.stal) { obrot([[.001, zh + .0045], [hr - .006, zh + .003], [hr, zh - .004], [hr, zh - .026]], 12, F.k, lod ? 10 : 24); obrot([[.001, zh + .0085], [.021, zh + .008], [.0235, zh + .0045]], 12, F.k === CZ ? GR : [.10, .105, .115], lod ? 8 : 20); }
  else if (F.stal !== 2) obrot([[.001, .072], [.020, .070], [.026, .059]], 12, [.06, .06, .065], lod ? 8 : 18);
  if (!lod && !F.pl && F.stal !== 2) for (let i = 0; i < 5; i++) { const a = i / 5 * PI2, r = F.stal ? .058 : .036, z = F.stal ? .052 : zh + .006, x0 = Math.cos(a) * r, y0 = Math.sin(a) * r, l = [], c0 = v(x0, y0, z, 0, 0, 1, 12, [.05, .05, .055]); for (let j = 0; j <= 6; j++) l.push(v(x0 + Math.cos(j / 6 * PI2) * .0062, y0 + Math.sin(j / 6 * PI2) * .0062, z, 0, 0, 1, 12, [.09, .09, .10])); for (let j = 0; j < 6; j++) I.push(c0, l[j], l[j + 1]); }
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), C: new Float32Array(C), U: new Float32Array(A.length * 2), I: new Uint16Array(I) };
}
/* nowe koło w miejscu starego: środek opony tam, gdzie był środek koła z modelu */
export function osadz(m, w) { let a = 9, b = -9; for (let i = 0; i < m.A.length; i++) { a = Math.min(a, m.P[i * 3 + 2]); b = Math.max(b, m.P[i * 3 + 2]); } const s = (w[2] || R) / R, d = ((a + b) / 2 + Math.max(-.02, Math.min(.02, (b - a) / 2 - HW))) * s, o = [...w]; o[3] += d; if (o[5] != null) o[5] += d; return o; }
/* nazwy do menu */
export const NAZWYF = { satin:"satynowe z polerowanym frontem",grafit:"grafitowe Y", aero: 'pełne aero', ciezar: 'ciężarowe', czarna: 'czarne sportowe', dwojki: 'podwójne ramiona', dziesiec: 'dziesięć ramion', igrek: 'ramiona Y', kolpak: 'kołpak', kolpak9: 'kołpak dziewięcioramienny', piec: 'pięć ramion', siodemka: 'siedem ramion', stal: 'stalowe', stalcz: 'stalowe czarne', teren: 'terenowe', siatka: 'siatka' };
