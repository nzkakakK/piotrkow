// Silnik lotu: bryła sztywna o sześciu stopniach swobody. Siły liczą się osobno dla kilkunastu pasów skrzydła, połówek usterzenia, kadłuba i każdego punktu podparcia,
// z prędkością powietrza w tym właśnie miejscu. Przechylanie, odchylanie od lotek, autorotacja i korkociąg wynikają z rozkładu sił, nie ma dla nich osobnych reguł.
// Nic tu nie zależy od grafiki ani od konkretnego typu: szybowiec opisują dane (puchacz.js).
import { clamp, lerp, sst, cross, dot, len, doSwiata, doKadluba, obroc, zKatow, katy } from './wek.js';
export const G = 9.80665, PI = Math.PI, KROK = 1 / 200;

/* ---------- przygotowanie geometrii z danych ---------- */
export function przygotuj(D, N = 10) {
  const P = D.plat, h = P.b / 2, K = P.cieciwy, c = u => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K.at(-1)[1]; };
  const kr = []; for (let i = 0; i <= N; i++) kr.push(Math.sin(i / N * PI / 2)); /* pasy gęstsze ku końcówce */ const L = [], ck = Math.cos(P.wznios), sk = Math.sin(P.wznios);
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const u0 = kr[i], u1 = kr[i + 1], u = (u0 + u1) / 2, y = u * h, ci = c(u), kl = P.klin + P.skret * u, w = (a, b) => clamp((Math.min(u1, b) - Math.max(u0, a)) / (u1 - u0), 0, 1); L.push({ s, u, a: s > 0 ? u0 * h : -u1 * h, b: s > 0 ? u1 * h : -u0 * h, z: s * y, c: ci, S: ci * (u1 - u0) * h, x: P.skos * y + ci * .25, y: P.y + y * sk / ck, kl, lot: w(P.lotka.od, P.lotka.do), ham: w(P.hamulec.od, P.hamulec.do), n0: [0, ck, -s * sk], r0: [0, s * sk, ck] }); }
  L.sort((p, q) => p.z - q.z); const S = L.reduce((a, p) => a + p.S, 0), sh = L.reduce((a, p) => a + p.ham * p.S, 0); for (const p of L) p.hamS = p.ham * p.S / sh;
  /* linia nośna: wpływ wirów spływających z krawędzi pasa j na środek pasa i */
  const A = L.map(p => L.map(q => (1 / (p.z - q.a) - 1 / (p.z - q.b)) / (4 * PI)));
  return { D, L, A, S, n: L.length };
}
/* masa, środek ciężkości i momenty bezwładności dla danego załadowania [kg na miejsce] */
export function wywaz(D, zal, woda = 0) {
  const M = D.masa, w_ = M.woda && woda > 0 ? woda : 0, l = [{ m: M.pusty, x: M.xs, y: 0 }, ...M.zal.map((q, i) => ({ m: zal[i] || 0, x: q.x, y: q.y }))], C = M.ciezarki, zs = (zal[0] || 0) + (zal[1] || 0); if (C && zs > 0 && zs <= C.do) l.push({ m: C.m, x: C.x, y: 0 }); if (w_) l.push({ m: w_, x: M.woda.x, y: M.woda.y }); const m = l.reduce((a, q) => a + q.m, 0), x = l.reduce((a, q) => a + q.m * q.x, 0) / m, y = l.reduce((a, q) => a + q.m * q.y, 0) / m, I = [...D.I]; for (const q of l) { const dx = q.x - x, dy = q.y - y; I[0] += q.m * dy * dy; I[1] += q.m * dx * dx; I[2] += q.m * (dx * dx + dy * dy); } if (w_) { /* woda leży daleko od osi: przechylanie robi się ociężałe */ I[0] += w_ * M.woda.z ** 2; I[1] += w_ * M.woda.z ** 2; }
  return { m, x, y, I, proc: (x - (D.plat.mac0 ?? -.1854)) / D.plat.mac * 100, ok: x >= M.sc[0] - .001 && x <= M.sc[1] + .001 && m <= M.max && m - w_ <= (M.suchy ?? M.max) };
}

/* ---------- profil w pełnym zakresie kątów natarcia ---------- */
/* sep: 0 opływ przylega, 1 oderwany. Cn oderwanego opływu jak dla płaskiej płyty */
export function granice(p, dSt = 0) { return [(p.max + dSt * .5) / p.a + p.a0 - dSt / p.a, p.min / p.a + p.a0]; }
export function profil(p, al, sep, dCl, wy) {
  const s = Math.sin(al), c = Math.cos(al), lin = p.a * (al - p.a0) + dCl, mx = p.max + Math.max(0, dCl) * .55 - Math.max(0, -dCl) * .35, mn = p.min + Math.min(0, dCl) * .55, gl = lin / (lin > 0 ? mx : -mn), przy = lin / (1 + Math.abs(gl) ** 8) ** .125, cd1 = p.cd + p.k * (przy - p.clo) ** 2 + Math.max(0, Math.abs(przy) - 1.1) ** 2 * .05, cl2 = 1.05 * 2 * s * c * (c > 0 ? 1 : .8) + (al > 0 ? .34 : -.2) * Math.exp(-(((Math.abs(al) - .24) / .16) ** 2)), cd2 = .045 + 1.45 * s * s;
  wy.cl = lerp(przy, cl2, sep); wy.cd = lerp(cd1, cd2, sep); wy.cm = lerp(p.cm - dCl * .21, -.21 * s * 1.7 * .8, sep); return wy;
}

/* ---------- stan ---------- */
export function nowyStan(geo, o = {}) {
  const { x = 0, y = 500, z = 0, yaw = 0, pitch = 0, roll = 0, v = 25 } = o, q = zKatow(yaw, pitch, roll), f = doSwiata(q, [1, 0, 0]);
  return { p: [x, y, z], v: f.map(c => c * v), q, w: [0, 0, 0], G: new Float64Array(geo.n), sep: new Float64Array(geo.n), dol: 0, sepH: [0, 0], sepV: 0, st: { ster: 0, lotki: 0, kier: 0, ham: 0, trym: 0, podw: o.podw ?? 1 }, zal: o.zal || [80, 0], woda: o.woda || 0, t: 0, zysk: 0 };
}
const W1 = {}, W2 = {};
/* jeden krok czasu. c: { ster (dodatni = ściągnięty), lotki (w prawo), kier (w prawo), ham 0..1, trym -1..1, kolo 0..1 }, env: { powietrze(x, y, z, wy) -> wy.w wiatr, wy.ro gęstość; ziemia(x, z) -> wysokość; szorst(x, z) opór toczenia; sily [[siła świat, punkt kadłuba]] } */
export function krok(geo, S, c, env, dt = KROK, wy = {}) {
  const { D, L, A } = geo, P = D.plat, M = S.wyw ||= wywaz(D, S.zal, S.woda), q = S.q, om = S.w, st = S.st, V0 = len(S.v);
  /* powietrze w pięciu miejscach płatowca; między nimi zmiana jest liniowa, więc podmuch pod jednym skrzydłem przechyla szybowiec */
  const pkt = S.pkt ||= [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], miej = [[0, .2, 0], [0, .3, -5.6], [0, .3, 5.6], [-5.2, .3, 0]]; let ro = 1.2; for (let i = 0; i < 4; i++) { const r = doSwiata(q, miej[i]), o = env.powietrze(S.p[0] + r[0], S.p[1] + r[1], S.p[2] + r[2], i, S.t); pkt[i][0] = o.w[0]; pkt[i][1] = o.w[1]; pkt[i][2] = o.w[2]; if (!i) ro = o.ro; }
  const w0 = doKadluba(q, pkt[0]), wl = doKadluba(q, pkt[1]), wp = doKadluba(q, pkt[2]), wo = doKadluba(q, pkt[3]), vb = doKadluba(q, S.v), va = [vb[0] - w0[0], vb[1] - w0[1], vb[2] - w0[2]], V = Math.max(.5, len(va)), qd = .5 * ro * V * V;
  /* stery: mechanizm ma swoją szybkość, a wychylenie ogranicza siła pilota rosnąca z ciśnieniem prędkości */
  const lim = clamp(D.drazek.sila / (D.drazek.k * qd * .30 + 1), .22, 1), rusz = (k, cel, v) => { const d = clamp(cel, -1, 1) - st[k]; st[k] += clamp(d, -v * dt, v * dt); }; st.trym += clamp(clamp(c.trym || 0, -1, 1) - st.trym, -.6 * dt, .6 * dt); rusz('ster', clamp(c.ster || 0, -lim, lim), 5); rusz('lotki', clamp(c.lotki || 0, -lim * 1.15, lim * 1.15), 5); rusz('kier', c.kier || 0, 4.5); st.ham += clamp(clamp(c.ham || 0, 0, 1) - st.ham, -1.4 * dt, 1.4 * dt);
  /* chowane koło i zrzut wody: masa i środek ciężkości zmieniają się w locie */ const CH = D.podwozie.chow; if (CH) st.podw += clamp((c.podw ?? 1) - st.podw, -dt / CH.t, dt / CH.t); if (c.zrzut && S.woda > 0) { S.woda = Math.max(0, S.woda - D.masa.woda.wyplyw * dt); if (!S.woda || Math.abs(S.woda - (S.wodaW ?? 1e9)) > .5) { S.wodaW = S.woda; S.wyw = wywaz(D, S.zal, S.woda); } }
  const F = [0, 0, 0], Mo = [0, 0, 0], wek = wy.sily; if (wek) wek.length = 0;
  const dodaj = (f, r, n, k) => { F[0] += f[0]; F[1] += f[1]; F[2] += f[2]; Mo[0] += r[1] * f[2] - r[2] * f[1]; Mo[1] += r[2] * f[0] - r[0] * f[2]; Mo[2] += r[0] * f[1] - r[1] * f[0]; if (wek) wek.push({ f: [...f], r: [...r], n, k }); };
  /* wysokość nad ziemią dla efektu przyziemnego */
  const zi = env.ziemia(S.p[0], S.p[2]), hs = Math.max(.6, S.p[1] - zi + P.y), hb = 16 * hs / P.b, prz = hb * hb / (1 + hb * hb);
  /* ---- skrzydło ---- */
  /* ugięcie skrzydeł: każde ma własną sprężystość; ruch końcówki zmienia opływ pasów, więc podmuchy tłumi samo powietrze */ const gi = S.gi ||= [0, 0], gv = S.gv ||= [0, 0], gq = [0, 0], U2 = D.ugiecie;
  /* żaden egzemplarz nie jest idealnie równy, a strugi nie odrywają się na obu skrzydłach tak samo. S.los losuje się przy każdym starcie (0: idealna symetria w sprawdzianach); szum jest ciągły, więc każde przeciągnięcie przebiega trochę inaczej */
  const ls = S.los || 0, tt = S.t, nie = ls ? .0030 * Math.sin(ls * 91.7) + .0045 * (Math.sin(tt * .53 + ls * 40) + .6 * Math.sin(tt * 1.31 + ls * 77)) : 0;
  let sepS = 0, sepL = 0, sepP = 0, alS = 0, clS = 0, wd = 0, cdi = 0; const dLot = st.lotki;
  for (let i = 0; i < L.length; i++) {
    const e = L[i], r = [M.x - e.x, e.y - M.y, e.z], t = e.z / 5.6, wx = t < 0 ? lerp(w0[0], wl[0], -t) : lerp(w0[0], wp[0], t), wy_ = t < 0 ? lerp(w0[1], wl[1], -t) : lerp(w0[1], wp[1], t), wz = t < 0 ? lerp(w0[2], wl[2], -t) : lerp(w0[2], wp[2], t);
    const u = vb[0] - wx + om[1] * r[2] - om[2] * r[1], fi = e.u * e.u, gs = e.s > 0 ? 1 : 0, vv = vb[1] - wy_ + om[2] * r[0] - om[0] * r[2] + (U2 ? gv[gs] * fi : 0), ww = vb[2] - wz + om[0] * r[1] - om[1] * r[0];
    let ind = 0; const Ai = A[i], Ga = S.G; for (let j = 0; j < L.length; j++) ind += Ai[j] * Ga[j]; ind *= prz; /* prędkość indukowana w dół */
    const vn = vv * e.n0[1] + ww * e.n0[2] + ind, un = u, v2 = un * un + vn * vn, vs = Math.sqrt(v2) + 1e-6, al = Math.atan2(-vn, un) + e.kl + e.s * nie;
    const de = e.s > 0 ? -dLot : dLot /* + w dół */, dl = de > 0 ? de * P.lotka.dol : de * P.lotka.gora, dC = P.prof.a * P.lotka.tau * dl * (1 - .35 * Math.abs(dl) / .52) * e.lot - P.hamulec.dcl * st.ham * e.ham;
    /* oderwanie narasta i cofa się z opóźnieniem kilku cięciw, dlatego przeciągnięcie ma histerezę */
    const ag = (P.prof.max * (1 - .09 * (S.mokre || 0)) /* krople na krawędzi natarcia */ + .2 * Math.max(0, dC)) / P.prof.a + P.prof.a0 - Math.max(0, dC) * .35 / P.prof.a + .022, an = P.prof.min / P.prof.a + P.prof.a0 - .02, cel = al > 0 ? sst(ag - P.prof.mie * .4, ag + P.prof.mie * 2.6 + .02, al) : sst(-an, -an + .09, -al), tau = 4.5 * e.c / Math.max(4, vs); S.sep[i] += (cel - S.sep[i]) * (1 - Math.exp(-dt / (cel > S.sep[i] ? tau : tau * 1.8)));
    const o = profil(P.prof, al, S.sep[i], dC, W1); if (S.mokre) { o.cd += .0026 * S.mokre; if (o.cl > 1) o.cl -= (o.cl - 1) * .22 * S.mokre; } if (S.utrata && e.u > .5 && S.utrata[gs]) { o.cl *= 1 - S.utrata[gs]; o.cd += .07 * S.utrata[gs]; } /* krople na profilu i uszkodzona końcówka */ if (st.ham > 0 && e.ham && o.cl > 0) o.cl *= 1 - P.hamulec.zab * st.ham * e.ham; /* płyta zrywa opływ nad swoim odcinkiem skrzydła: przeciągnięcie przychodzi wcześniej */ const qs = .5 * ro * v2 * e.S, cd = o.cd + .012 * Math.abs(dl) * e.lot; const Gc = .5 * vs * e.c * o.cl; S.G[i] += (Gc - S.G[i]) * Math.min(1, dt * 34); /* krążenie narasta z krótkim opóźnieniem */
    /* siła prostopadła i równoległa do lokalnego opływu (z prędkością indukowaną), w płaszczyźnie profilu */
    if (ls && S.sep[i] > .05) o.cl *= 1 + S.sep[i] * .16 * (Math.sin(tt * (17 + i * 1.3) + ls * 30 + i * 2.1) * .6 + Math.sin(tt * (6.1 + i * .37) + i * 4.7 + ls * 11) * .8) /* oderwane strugi biją o skrzydło: drżenie i niespokojne skrzydła */; const cu = un / vs, cn = vn / vs, fl = qs * o.cl, fd = qs * cd, fx = -fl * cn - fd * cu, fn = fl * cu - fd * cn, vsl = ww * e.r0[2] + vv * e.r0[1];
    const f = [fx, fn * e.n0[1], fn * e.n0[2] - .5 * ro * e.S * .012 * vsl * Math.abs(vsl)]; dodaj(f, r, 'skrzydło', 'L'); gq[gs] += fn * fi; Mo[2] += qs * e.c * o.cm;
    if (st.ham > .002 && e.hamS) { const X = P.hamulec.cda * st.ham * e.hamS * qd; dodaj([-X * va[0] / V, -X * va[1] / V, -X * va[2] / V], [r[0], r[1] + .06, r[2]], 'hamulce', 'D'); }
    sepS += S.sep[i] * e.S; if (e.s < 0) sepL += S.sep[i] * e.S; else sepP += S.sep[i] * e.S; clS += o.cl * e.S; if (Math.abs(e.z) < 2.6) { alS += al - e.kl; wd += ind; cdi++; }
    if (wy.pasy) Object.assign(wy.pasy[i] ||= {}, { z: e.z, al, cl: o.cl, cd, sep: S.sep[i], ind });
  }
  if (U2) for (let s = 0; s < 2; s++) { const od = gq[s] * U2.cz; gv[s] += ((od - U2.k * gi[s]) / U2.m - 2 * U2.tl * Math.sqrt(U2.k / U2.m) * gv[s]) * dt; gi[s] = clamp(gi[s] + gv[s] * dt, -1.2, 2.2); }
  sepS /= geo.S; alS /= cdi || 1; wd /= cdi || 1; S.dol += (wd * D.poziomy.strugi - S.dol) * (1 - Math.exp(-dt * V / 5.4)); /* strugi za skrzydłem dochodzą do usterzenia z opóźnieniem */
  /* ---- usterzenie poziome ---- */
  const H = D.poziomy, odd = clamp(-st.ster * 2.5, 0, 1) /* drążek za środek do przodu odsłania ogon i przerywa autorotację [D] */, kr = sst(H.obr[0], H.obr[1], Math.abs(om[1] * Math.cos(alS) - om[0] * Math.sin(alS)) + Math.abs(om[0]) * .5) /* zacienienie ogona i większa skuteczność steru dotyczą wirowania; w zwykłym przeciągnięciu ogon pracuje normalnie i nos opada */, cn_ = H.cien ?? .22, sl = 1 - (cn_ + (H.oslona - cn_) * kr * (1 - odd) * sst(.25, .5, alS) * (1 - sst(H.wyj, H.wyj + .3, alS))) * sepS * sst(-.05, .25, alS); { const e = clamp(-(st.ster) + st.trym * .42, -1.15, 1.15) /* + w dół: nos w dół */, del = e > 0 ? e * H.dol : e * H.gora; for (const s of [-1, 1]) { const r = [M.x - H.x, H.y - M.y, s * H.b * .22], u = vb[0] - wo[0] + om[1] * r[2] - om[2] * r[1], v = vb[1] - wo[1] + om[2] * r[0] - om[0] * r[2] + S.dol * (1 - .75 * sst(.35, .8, Math.abs(alS))), v2 = (u * u + v * v) * sl, al = Math.atan2(-v, u) + H.klin, k = s > 0 ? 1 : 0, ag = H.max / H.a; const dc = H.a * H.tau * del * (1 - .25 * Math.abs(del) / .47) * (del < 0 ? 1 + H.kork * kr * sepS * sst(.15, .35, alS) : 1), cel = sst(ag - .01, ag + .11, Math.abs(al + dc / H.a * .12)); S.sepH[k] += (cel - S.sepH[k]) * (1 - Math.exp(-dt * V / 2.4)); const cz = lerp(clamp(H.a * al + dc, -H.max * 1.15, H.max * 1.15), 1.25 * Math.sin(al) * Math.cos(al) * 1.4 + dc * (del > 0 ? H.odd : lerp(lerp(.35, H.odst, kr), .15, sst(H.wyj, H.wyj + .3, alS))), S.sepH[k]) + sepS * .16 * Math.sin(S.t * 71 + s) * Math.sin(S.t * 23) /* oderwane strugi trzęsą ogonem */, cd = H.cd + cz * cz / (PI * H.b * H.b / H.S * .8) + S.sepH[k] * 1.2 * Math.sin(al) ** 2, qs = .5 * ro * v2 * H.S / 2, vs = Math.sqrt(u * u + v * v) + 1e-6, cu = u / vs, cn = v / vs; dodaj([qs * (-cz * cn - cd * cu), qs * (cz * cu - cd * cn), 0], r, 'usterzenie poziome', 'H'); S.alH = al; } }
  /* ---- usterzenie pionowe: przy dużych kątach natarcia dolną część zasłania usterzenie poziome i kadłub ---- */
  { const U_ = D.pionowy, cz = 1 - .55 * sst(.30, .75, Math.abs(alS)) * (1 - .8 * odd); for (const s of [0, 1]) { const r = [M.x - U_.x, U_.y - M.y + (s ? .42 : -.28) * U_.h * .5, 0], u = vb[0] - wo[0] + om[1] * r[2] - om[2] * r[1], w = vb[2] - wo[2] + om[0] * r[1] - om[1] * r[0], v2 = (u * u + w * w) * sl * (s ? 1 : cz), be = Math.atan2(w, u) /* + ślizg w prawo */, del = -st.kier * U_.wych /* w prawo: siła na ogon w lewo */, ag = U_.max / U_.a; const cel = sst(ag - .02, ag + .16, Math.abs(be)); const cy = lerp(clamp(-U_.a * be, -U_.max * 1.1, U_.max * 1.1), -1.45 * Math.sin(be), cel) + U_.a * U_.tau * del * (1 - .3 * Math.abs(st.kier)) * (1 - .35 * cel), cd = U_.cd + cy * cy * .10, qs = .5 * ro * v2 * U_.S * .5, vs = Math.sqrt(u * u + w * w) + 1e-6; dodaj([qs * (cy * w / vs - cd * u / vs), 0, qs * (cy * u / vs - cd * w / vs)], r, 'usterzenie pionowe', 'V'); } }
  /* ---- kadłub: opór, siły od opływu poprzecznego i niestateczny moment smukłej bryły ---- */
  { const K = D.kadlub, X = (K.cda + (CH ? CH.cda * st.podw : 0)) * (1 + 2.2 * Math.abs(va[2] / V) + K.sl * Math.min(.12, (va[2] / V) ** 2) + 1.2 * sst(.12, .5, Math.abs(alS))) * qd; dodaj([-X * va[0] / V, -X * va[1] / V, -X * va[2] / V], [M.x - .2, -M.y, 0], 'kadłub', 'K'); for (const [x, Sb, Sd] of K.bok) { const r = [M.x - x, -M.y, 0], a = clamp((x + 1) / 5, 0, 1), wx = lerp(w0[1], wo[1], a), wz = lerp(w0[2], wo[2], a), v = vb[1] - wx + om[2] * r[0], w = vb[2] - wz - om[1] * r[0], m = Math.hypot(v, w); dodaj([0, -.5 * ro * .75 * Sd * v * m, -.5 * ro * .85 * Sb * w * m], r, 'kadłub', 'K'); } Mo[1] += ro * K.obj * .85 * va[0] * va[2] * (1 - sst(.25, .6, Math.abs(va[2] / V))); Mo[2] += -ro * K.obj * .85 * va[0] * va[1] * (1 - sst(.25, .6, Math.abs(va[1] / V))) ; }
  const Fa = [...F]; /* siła aerodynamiczna do przeciążenia i mocy */
  for (const q_ of env.sily || []) dodaj(doKadluba(q, q_[0]), [M.x - q_[1][0], q_[1][1] - M.y, q_[1][2]], q_[2] || 'zewnętrzna', 'Z');
  /* ---- podparcie: sprężyna z tłumieniem i tarcie w każdym punkcie ---- */
  const zdarz = wy.zdarz; let naZiemi = 0, tar = 0; // Tylko dla animacji. Wykorzystaj obliczony kontakt i prędkość wzdłużną koła.
  const toczenie = S.toczenie ||= {};
  const ks = S.kola ||= {}; for (const [gr, l] of [[1, D.podwozie.kola], [0, D.podwozie.plozy]]) for (const k of l) {
    /* koło niedociągnięte do końca nie jest zablokowane i niczego nie utrzyma */ if (k.chow && st.podw < .97) { ks[k.n] = 0; if (toczenie[k.n]) toczenie[k.n].h = toczenie[k.n].v = 0; continue; }
    const r = [M.x - k.x, k.y - M.y, k.z], R = doSwiata(q, r), px = S.p[0] + R[0], pz = S.p[2] + R[2], h = env.ziemia(px, pz) + (env.nier ? env.nier(px, pz) : 0) - (S.p[1] + R[1]); if(gr) {
      const pomiar = toczenie[k.n] ||= {h:0,v:0};
      pomiar.h=Math.max(0,h); pomiar.v=0;
    }
    if (h <= 0) { ks[k.n] = 0; continue; }
    const vp = [vb[0] + om[1] * r[2] - om[2] * r[1], vb[1] + om[2] * r[0] - om[0] * r[2], vb[2] + om[0] * r[1] - om[1] * r[0]], vw = doSwiata(q, vp), nx = env.ziemia(px - 1, pz) - env.ziemia(px + 1, pz), nz = env.ziemia(px, pz - 1) - env.ziemia(px, pz + 1), nl = Math.hypot(nx, 2, nz), n = [nx / nl, 2 / nl, nz / nl], vn = dot(vw, n);
    if (!ks[k.n] && zdarz) zdarz.push([k.n, vn, k.kraksa ? 1 : 0, len(vw)]); ks[k.n] = 1; const N = clamp(k.k * h * (1 + 2.5 * h) - k.c * vn, 0, 4.2e4); if (!N) continue; naZiemi += gr;
    const tw = [vw[0] - n[0] * vn, vw[1] - n[1] * vn, vw[2] - n[2] * vn], f = doSwiata(q, [1, 0, 0]), fp = dot(f, n), fx = [f[0] - n[0] * fp, f[1] - n[1] * fp, f[2] - n[2] * fp], fl = len(fx) || 1; for (let i = 0; i < 3; i++) fx[i] /= fl; const bx = cross(fx, n), v1 = dot(tw, fx), v2 = dot(tw, bx), sz = env.szorst ? env.szorst(px, pz) : 1, mu = k.mu * (gr && k.n !== 'ogon' ? sz : 1) + (k.ham || 0) * (c.kolo || 0), g = v => v / (.12 + Math.abs(v)); if(gr) toczenie[k.n].v=v1; let a = -N * mu * g(v1), b = -N * k.bok * g(v2 * (gr ? 1.6 : 1)); const mm = Math.hypot(a, b), gx = N * Math.max(k.bok, mu); if (mm > gx) { a *= gx / mm; b *= gx / mm; } tar += Math.abs(a);
    dodaj(doKadluba(q, [n[0] * N + fx[0] * a + bx[0] * b, n[1] * N + fx[1] * a + bx[1] * b, n[2] * N + fx[2] * a + bx[2] * b]), r, k.n, 'P');
  }
  /* ---- całkowanie: najpierw prędkości, potem położenie (metoda półniejawna) ---- */
  const Fw = doSwiata(q, F), m = M.m, I = M.I; for (let i = 0; i < 3; i++) S.v[i] += (Fw[i] / m - (i === 1 ? G : 0)) * dt; const Iw = [I[0] * om[0], I[1] * om[1], I[2] * om[2]], gy = cross(om, Iw); for (let i = 0; i < 3; i++) om[i] = clamp(om[i] + (Mo[i] - gy[i]) / I[i] * dt, -7, 7);
  for (let i = 0; i < 3; i++) S.p[i] += S.v[i] * dt; S.q = obroc(q, [om[0] * dt, om[1] * dt, om[2] * dt]); S.t += dt;
  /* ---- pomiary ---- */
  Object.assign(wy, { V, ias: Math.sqrt(2 * qd / 1.225), /* to, co widzi rurka w nosie: w ślizgu i korkociągu prędkościomierz pokazuje za mało, nawet zero [D] */ iasP: Math.sqrt(2 * qd / 1.225) * Math.max(0, va[0] / V) ** 1.5 * Math.max(0, 1 - 3.3 * (va[2] / V) ** 2), ro, al: Math.atan2(-va[1], va[0]), be: Math.atan2(va[2], va[0]), n: F[1] / (m * G), nx: F[0] / (m * G), nz: F[2] / (m * G), CL: clS / geo.S, sep: sepS, sepL: sepL / geo.S * 2, sepP: sepP / geo.S * 2, moc: dot(Fa, va), opor: -dot(Fa, va) / V, nosna: Math.sqrt(Math.max(0, dot(Fa, Fa) - (dot(Fa, va) / V) ** 2)), wiatr: pkt[0], naZiemi, przyz: 1 - prz, wys: S.p[1] - zi, masa: m, lim, tar }); return wy;
}
export { katy, wywaz as wywazenie };
