// Start z ziemi: lina, wyciągarka i samolot holujący. Szybowca nikt nie prowadzi po torze: dostaje tylko siłę liny w miejscu zaczepu, resztę liczy zwykły silnik lotu.
// [D] dokument lub dane publikowane, [S] szacunek (patrz LOTNICTWO.md)
import { clamp, sst, cross, doSwiata, doKadluba, katy, len } from './wek.js';
import { wywaz, G } from './platowiec.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ZACZEP = { dolny: [-.10, -.56, 0], przedni: [-2.05, -.26, 0] } /* [S] za punktem bazowym, nad osią kadłuba, w bok */;
export const WYC = { EA: 8.5e5, mb: .078, sr: .0045 /* lina stalowa 4,5 mm [S] */, n: 14, c: 140, moc: 190e3, mas: 240, ziem: .52, wzn: .58 /* części ciężaru szybowca: rozbieg, wznoszenie */, bezp: 7355 /* [D] 750 daN */, v: 27, wys: 1.7 };
export const PODP = 6; /* s od podejścia do zaczepu do uniesienia skrzydła */
export const HOL = { EA: 2.6e4, mb: .065, sr: .011 /* lina poliamidowa [S] */, n: 6, c: 190, dl: 50, bezp: 4900 /* [S] */, m: 930, S: 16, ciag: 2650, moc: 80e3, cda: .62, ind: 1 / (Math.PI * 10.7 ** 2 * .75), v: 31.5, ogon: [-5.35, 1.45, 0], v0: 27 };

/* ---------- lina: węzły o masie połączone sprężystymi odcinkami, z oporem powietrza, ciężarem i tarciem o ziemię ---------- */
export class Lina {
  constructor(o, A, B, luz = 1.001) { this.o = o; const n = o.n, d = [0, 1, 2].map(i => B[i] - A[i]), l = len(d); this.p = []; this.v = []; this.L = []; for (let i = 0; i <= n; i++) { this.p.push(A.map((a, k) => a + d[k] * i / n)); this.v.push([0, 0, 0]); if (i) this.L.push(l / n * luz); } this.wolneA = this.wolneB = false; this.T = 0; this.TB = 0; this.spad = 0; this.sr = o.sr; }
  get dl() { return this.L.reduce((a, b) => a + b, 0); }
  /* zwijanie na bęben od strony B; gdy ostatni odcinek robi się krótki, węzeł znika */
  zwin(d) { const L = this.L; let i = L.length - 1; L[i] = Math.max(.2, L[i] - d); if (d < 0) return 0; if (i > 0 && L[i] < .5 * L[i - 1]) { L[i - 1] += L[i]; L.pop(); this.p.splice(i, 1); this.v.splice(i, 1); } return this.dl; }
  /* jeden krok; końce przyczepione podaje się z zewnątrz. Zwraca siłę liny na końcu A (świat) i na końcu B */
  krok(dt, A, vA, B, vB, env) {
    const { p, v, L, o } = this, n = p.length - 1; if (!this.wolneA) { p[0] = A; v[0] = vA; } if (!this.wolneB) { p[n] = B; v[n] = vB; } const F = p.map(() => [0, 0, 0]), w = env.wiatr || [0, 0]; this.FA = [0, 0, 0]; this.FB = [0, 0, 0];
    for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = len(d) || 1e-6, e = l - L[i], u = [d[0] / l, d[1] / l, d[2] / l], m = o.mb * L[i], k = o.EA / Math.max(8, L[i]), vr = (v[i + 1][0] - v[i][0]) * u[0] + (v[i + 1][1] - v[i][1]) * u[1] + (v[i + 1][2] - v[i][2]) * u[2];
      const T = e > 0 ? clamp(k * e + (o.tl || .35) * Math.sqrt(k * m) * vr, 0, o.bezp * 1.6 /* mocniej się nie da: wcześniej pęka bezpiecznik */) : 0; for (let j = 0; j < 3; j++) { F[i][j] += T * u[j]; F[i + 1][j] -= T * u[j]; } if (!i) { this.T = T; this.FA = [T * u[0], T * u[1], T * u[2]]; } if (i === n - 1) { this.TB = T; this.FB = [-T * u[0], -T * u[1], -T * u[2]]; }
      /* opór: prawie cały od ruchu w poprzek liny */ const s = [(v[i][0] + v[i + 1][0]) / 2 - w[0], (v[i][1] + v[i + 1][1]) / 2, (v[i][2] + v[i + 1][2]) / 2 - w[1]], t = s[0] * u[0] + s[1] * u[1] + s[2] * u[2], q = [s[0] - t * u[0], s[1] - t * u[1], s[2] - t * u[2]], c = .5 * 1.2 * 1.1 * o.sr * L[i] * len(q), ct = .5 * 1.2 * .03 * o.sr * L[i] * Math.abs(t) * t; for (let j = 0; j < 3; j++) { const f = -(c * q[j] + ct * u[j]) / 2; F[i][j] += f; F[i + 1][j] += f; } }
    /* tłumienie wewnętrzne całej liny: rozciąganie i kurczenie między końcami pochłania energię */ if (!this.wolneA && !this.wolneB && this.T > 1) { const d = [0, 1, 2].map(j => B[j] - A[j]), l = len(d) || 1, vr = ((vB[0] - vA[0]) * d[0] + (vB[1] - vA[1]) * d[1] + (vB[2] - vA[2]) * d[2]) / l + (this.zw || 0), f = clamp((o.c || 0) * vr, -.6 * this.T, 2500), z = (this.T + f) / this.T; this.T += f; this.TB = Math.max(0, this.TB + f); for (let j = 0; j < 3; j++) { this.FA[j] *= z; this.FB[j] -= f * d[j] / l; } }
    for (let i = this.wolneA ? 0 : 1; i <= (this.wolneB ? n : n - 1); i++) { const kon = i === 0 || i === n, m = o.mb * ((L[i - 1] || 0) + (L[i] || 0)) / 2 + (kon ? 2.5 : 0), a = v[i], q = p[i]; if (kon && this.spad) { /* spadochronik na końcu liny */ const r = [a[0] - w[0], a[1], a[2] - w[1]], c = Math.min(.5 * 1.2 * this.spad * len(r), .4 * m / dt); for (let j = 0; j < 3; j++) F[i][j] -= c * r[j]; } a[0] += F[i][0] / m * dt; a[1] += (F[i][1] / m - G) * dt; a[2] += F[i][2] / m * dt; q[0] += a[0] * dt; q[1] += a[1] * dt; q[2] += a[2] * dt; const h = env.ziemia(q[0], q[2]) + .01; if (q[1] < h) { q[1] = h; if (a[1] < 0) a[1] = 0; const s = Math.hypot(a[0], a[2]), z = Math.max(0, s - .4 * G * dt) / (s || 1); a[0] *= z; a[2] *= z; } }
    return this;
  }
}
/* punkt zaczepu w świecie: położenie i prędkość */
export function zaczep(S, D, k) { const M = S.wyw ||= wywaz(D, S.zal), r = [M.x - k[0], k[1] - M.y, k[2]], a = doSwiata(S.q, r), b = doSwiata(S.q, cross(S.w, r)); return [[S.p[0] + a[0], S.p[1] + a[1], S.p[2] + a[2]], [S.v[0] + b[0], S.v[1] + b[1], S.v[2] + b[2]]]; }

/* ---------- samolot holujący: ciąg, opór, ciężar i siła liny; pilot trzyma prędkość wznoszeniem ---------- */
export class Holownik {
  constructor(x, z, yaw, y) { Object.assign(this, { x, y, z, yaw, V: 0, g: 0, b: 0, vx: 0, vy: 0, vz: 0, moc: 0, ziemia: true, poch: 0, t: 0 }); }
  punkt(k) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), e = this.g; return [[this.x + (k[0] * c + k[2] * s), this.y + k[1] + k[0] * e, this.z - k[0] * s + k[2] * c], [this.vx, this.vy, this.vz]]; }
  /* cel: { V, kurs, moc, h (stała wysokość) lub brak (wznoszenie na prędkość) } */
  krok(dt, F, env, cel) {
    const o = HOL, a = env.powietrze(this.x, this.y + 1, this.z, 5), c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = a.w[0] * c - a.w[2] * s, zi = env.ziemia(this.x, this.z), V = Math.max(1, this.V), q = .5 * a.ro * V * V, m = o.m; this.moc += clamp(cel.moc - this.moc, -.6 * dt, .45 * dt); this.t += dt;
    const ci = this.moc * Math.min(o.ciag, o.moc / V), n = 1 / Math.cos(this.b), op = q * o.cda + (this.ziemia ? 0 : (m * G * n) ** 2 * o.ind / q), Fx = F[0] * c - F[2] * s, Fz = F[0] * s + F[2] * c, er = wrap(cel.kurs - this.yaw);
    if (this.ziemia) { const vg = this.V - wx, tar = m * G * (.045 + (cel.ham || 0) * .3); this.V += (ci - op + Fx) / m * dt - Math.sign(vg) * Math.min(Math.abs(vg), tar / m * dt); this.b = damp(this.b, 0, 4, dt); this.yaw += clamp(er * 1.4, -.5, .5) * dt * clamp(vg / 3, 0, 1); this.g = damp(this.g, 0, 3, dt); this.y = zi; this.vy = 0; const w = Math.max(0, this.V - wx); if (w === 0 && this.V < wx) this.V = wx; this.vx = w * Math.cos(this.yaw); this.vz = -w * Math.sin(this.yaw); if (this.V > o.v0 && this.moc > .7) { this.ziemia = false; this.g = .01; } }
    else { const h = this.y - zi, g0 = (ci - op + Fx) / (m * G); this.g0 = damp(this.g0 ?? 0, g0, .6, dt); let gc = cel.h === undefined ? this.g0 + (this.V - cel.V) * .02 : clamp((cel.h - this.y) * .012, cel.gmin ?? -.12, .09); if (cel.h === undefined) gc = clamp(gc, -.05, .05 + sst(3, 50, h) * .13); if (cel.lad && h < 6) gc = Math.max(gc, -.018 - h * .008);
      /* lina ciągnąca ogon w górę opuszcza nos; ster ma ograniczoną siłę */ const fu = F[1], nad = Math.sign(fu) * Math.max(0, Math.abs(fu) - 420) / 1100; gc -= nad; this.g += clamp(gc - this.g, -(cel.lad ? .3 : .12) * dt, (cel.lad ? .22 : .08) * dt); this.V += ((ci - op + Fx) / m - G * Math.sin(this.g)) * dt; if (h < 25 && !cel.lad) this.b = damp(this.b, 0, 2, dt); else this.b += clamp(-clamp(er * 1.5, -(cel.bm || .38), cel.bm || .38) + (cel.mach ? Math.sin(this.t * 3.4) * .42 : 0) - this.b, -.6 * dt * (cel.mach ? 2 : 1), .6 * dt * (cel.mach ? 2 : 1)); this.yaw += (-G * Math.tan(cel.mach ? 0 : this.b) - Fz / m) / V * dt;
      const vh = this.V * Math.cos(this.g); this.vx = vh * Math.cos(this.yaw) + a.w[0]; this.vz = -vh * Math.sin(this.yaw) + a.w[2]; this.vy = this.V * Math.sin(this.g) + a.w[1]; this.y += this.vy * dt; if (this.y <= zi) { this.y = zi; if (cel.lad) this.ziemia = true; } }
    this.x += this.vx * dt; this.z += this.vz * dt; this.poch = this.ziemia ? 0 : this.g + .03; return this;
  }
}

/* ---------- przebieg startu ---------- */
/* pas: { o: [x, z] początek osi, yaw, dl }, odcinki wzdłuż (s) i w prawo od osi (b) */
export class StartZiemny {
  constructor(D, env, pas) { this.D = D; this.env = env; this.pas = pas; this.sily = []; this.zd = []; this.stan = 'brak'; this.typ = null; this.lina = null; this.hol = null; this.wys = 600; this.gotowy = null; this.pom = 0; }
  toXZ(s, b) { const c = Math.cos(this.pas.yaw), n = Math.sin(this.pas.yaw); return [this.pas.o[0] + s * c + b * n, this.pas.o[1] - s * n + b * c]; }
  toSB(x, z) { const c = Math.cos(this.pas.yaw), n = Math.sin(this.pas.yaw), a = x - this.pas.o[0], b = z - this.pas.o[1]; return [a * c - b * n, a * n + b * c]; }
  get przypiety() { return this.stan === 'skrzydlo' || this.stan === 'luz' || this.stan === 'ciag'; }
  zacznij(typ, S) {
    this.typ = typ; this.stan = 'skrzydlo'; this.zerwijNa = 0; /* ćwiczenie: na tej wysokości lina pęka */ this.t = 0; this.zd.length = 0; if (this.hol && !this.stoi) this.odstaw(); this.stan = 'skrzydlo'; this.sily.length = 0; this.nad = 0; this.Tm = 0; this.hm = 0; this.v = this.vs = 0; this.zly = 0; this.y0 = S.p[1]; this.puszcz = false; this.mach = 0; this.wTr = 0; this.zgl = 0; this.gaz = this.opV = this.opG = undefined; this.reg = 0; this.opA = 0; this.obc = this.wolny = false; this.pozno = this.ciezko = 0; this.tn = 0; this.ciagn = 0; this.zac = false; /* zaczep: kąt samoczynnego wyrzucenia [D: 80-90° w instrukcjach wyciągarek] i skłonność do zacięcia pod obciążeniem */ { const r = this.los ? this.los() : .5; this.prog = (80 + r * 8) / 57.3; this.krnabrny = this.awarie !== false && (r * 97) % 1 < .3; } const e = this.env, zi = (x, z) => e.ziemia(x, z);
    if (typ === 'wyciag') { this.t = -PODP; /* pomocnik podpina linę i przechodzi do skrzydła */ const [x, z] = this.pas.wyc; this.B = [x, zi(x, z) + WYC.wys, z]; this.k = this.D.zaczep?.dolny || ZACZEP.dolny; this.lina = new Lina(WYC, zaczep(S, this.D, this.k)[0], this.B, 1.0015); for (const q of this.lina.p.slice(1, -1)) q[1] = zi(q[0], q[2]) + .01; this.dl0 = this.lina.dl; }
    else { const [x, z] = this.pas.hol; this.taksja = null; this.hol = new Holownik(x, z, this.pas.yaw, zi(x, z)); this.stoi = false; this.plan = this.srodek = null; this.k = this.D.zaczep?.przedni || ZACZEP.przedni; this.lina = new Lina(HOL, zaczep(S, this.D, this.k)[0], this.hol.punkt(HOL.ogon)[0], 1.004); }
  }
  /* holownik czeka z boku */ odstaw() { const [x, z] = this.pas.post || this.pas.hol; this.zeruj(); this.hol = new Holownik(x, z, this.pas.yaw, this.env.ziemia(x, z)); this.stoi = true; }
  zeruj() { this.stan = 'brak'; this.lina = null; this.sily.length = 0; this.hol = null; this.stoi = false; this.pom = 0; }
  wyczep(p = 'odczepiona') { if (!this.przypiety) return false; if (p === 'odczepiona' && this.zac && ++this.ciagn < 2) { this.zd.push('trzyma'); return false; } this.stan = 'wolna'; this.tw = 0; this.sily.length = 0; this.pom = 0; const l = this.lina; if (l) { l.wolneA = true; l.v[0] = [...l.v[0]]; l.p[0] = [...l.p[0]]; l.spad = this.typ === 'wyciag' ? 1.1 : .02; } this.zd.push(p); return true; }
  krok(dt, S, wy) {
    this.sily.length = 0; if (this.stan === 'brak') { if (this.hol && !this.stoi) this.hol.krok(dt, [0, 0, 0], this.env, this.powrot(dt)); return; } this.t += dt; const e = this.env, ow = { ziemia: e.ziemia, wiatr: e.wiatr?.(S.p[1]) }, prz = this.przypiety, [A, vA] = zaczep(S, this.D, this.k), V = Math.hypot(...S.v), masa = (S.wyw || wywaz(this.D, S.zal, S.woda)).m, l = this.lina;
    /* pomocnik podnosi skrzydło i biegnie z nim, póki lotki nie zaczną działać */ if (prz && this.t > 0) { const r = katy(S.q).roll, b = Math.min(1, this.t / 1.4); if (!this.puszcz) { this.pom = 1; const F = clamp((-r * 2600 - S.w[0] * 900) * b, -420, 420); this.sily.push([[0, -F, 0], [.2, .55, this.D.plat.b / 2 - .435], 'pomocnik']); if (V > 4.2) { this.puszcz = true; this.pom = 0; } } else this.pom = 0; }
    if (this.stan === 'skrzydlo' && this.t > 2.4) { this.stan = 'luz'; this.zd.push('luz'); this.tl = 0; } if (this.stan === 'luz') this.tl += dt; if (this.stan === 'ciag') this.tc += dt;
    if (this.typ === 'wyciag') {
      const T = l.TB, d = [this.B[0] - S.p[0], S.p[1] - this.B[1], this.B[2] - S.p[2]], kat = Math.atan2(d[1], Math.hypot(d[0], d[2])); this.kat = kat; let F = 0;
      if (this.stan === 'skrzydlo') this.v = 0; else if (this.stan === 'luz') { this.v = damp(this.v, 1.1, 1.5, dt); if (l.T > 260 || this.tl > 12) { this.stan = 'ciag'; this.tc = 0; this.zd.push('ciag'); } }
      else if (this.stan === 'ciag' && l.wolneB) F = 0; else if (this.stan === 'ciag') F = this.operator(dt, S, wy, masa * G, kat, T);
      else { /* po wyczepieniu zwija resztę liny, która opada na spadochroniku */ this.tw += dt; const c = l.dl > 60 ? 21 : 4; this.v = damp(this.v, this.tw < .8 ? 2 : c, .8, dt); if (l.dl < 14 || this.tw > (l.wolneB ? 30 : 120)) { this.stan = 'brak'; this.lina = null; return; } }
      if (l.wolneB) this.v = 0; l.zw = this.v; l.zwin(this.v * dt); this.obr = (this.obr || 0) + this.v / .35 * dt; l.krok(dt, A, vA, this.B, [0, 0, 0], ow);
    } else {
      const h = this.hol, [P, vP] = h.punkt(HOL.ogon); let cel;
      if (this.stan === 'skrzydlo') cel = { V: 0, kurs: this.pas.yaw, moc: 0, ham: 1 }; else if (this.stan === 'luz') { cel = { V: 1, kurs: this.pas.yaw, moc: h.V < 1 ? .28 : .1 }; if (l.T > 220 || this.tl > 12) { this.stan = 'ciag'; this.tc = 0; this.zd.push('ciag'); } } else if (this.stan === 'ciag') cel = this.trasa(dt); else cel = this.powrot(dt);
      l.krok(dt, A, vA, P, vP, ow); if (!prz) { this.tw += dt; if (this.stoi || l.wolneB && this.tw > 25) { this.stan = 'brak'; this.lina = null; return; } } h.krok(dt, l.wolneB ? [0, 0, 0] : l.FB, e, cel);
      if (this.stan === 'ciag') { /* pilot holownika ratuje się wyczepieniem, gdy szybowiec wyciąga mu ogon */ const d = [A[0] - P[0], A[1] - P[1], A[2] - P[2]], c = Math.cos(h.yaw), s = Math.sin(h.yaw), tyl = -(d[0] * c - d[2] * s), bok = d[0] * s + d[2] * c, gora = d[1] + tyl * h.g; this.wzgl = { tyl, bok, gora }; if (!h.ziemia && (Math.atan2(Math.abs(gora), tyl) > .62 || Math.atan2(Math.abs(bok), tyl) > .95)) this.zly += dt; else this.zly = Math.max(0, this.zly - dt); if (this.zly > .7) { l.wolneB = true; l.p[l.p.length - 1] = [...P]; l.v[l.v.length - 1] = [...vP]; this.wyczep('holownik'); return; } }
    }
    if (prz) { const f = l.FA, T = this.T = l.T, M = S.wyw, bz = this.typ === 'wyciag' ? this.D.bezp || WYC.bezp : HOL.bezp; this.Tm = Math.max(this.Tm, T); this.hm = Math.max(this.hm, S.p[1] - this.y0); this.sily.push([f, this.k, 'lina']); void M; this.nad = T > bz ? this.nad + dt : 0; if (this.nad > .025 || this.zerwijNa && S.p[1] - this.y0 > this.zerwijNa) return this.wyczep('zerwana'); if (this.typ === 'wyciag') { const b = doKadluba(S.q, f), k = Math.atan2(-b[1], b[0]); this.kz = k; /* zaczep sam puszcza linę ciągnącą prawie pionowo w dół lub do tyłu */ /* Nikt nie odczepia liny za pilota. Gdy szybowiec mija wyciągarkę, zaczep wyrzuca linę, o ile się nie zatnie. Wtedy operator obcina ją u siebie, a szybowiec leci dalej z liną pod brzuchem, dopóki pilot nie pociągnie dźwigni drugi raz [D] */
      const L = this.lina; if (k > 1.13 && T > 60) this.tn += dt; if (k > this.prog && T > 110) { if (this.krnabrny && this.tn > 2.5 && !this.zac) { this.zac = true; this.zd.push('zacial'); } if (!this.zac) return this.wyczep('sama'); }
      if (!L.wolneB && (L.dl < 95 || (this.kat > 1.15 || this.pozno) && (this.pozno += dt) > 3 && (T > 1500 && (this.ciezko = (this.ciezko || 0) + dt) > 1.6 || this.pozno > 24))) { const n = L.p.length - 1; L.wolneB = true; L.p[n] = [...L.p[n]]; L.v[n] = [0, 0, 0]; this.obc = true; this.zd.push('obcieta'); } } }
  }
  /* operator wyciągarki. Na ziemi daje ok. połowy ciężaru szybowca (0,5 g, ok. 5 s rozpędzania), dokłada dopiero wtedy, gdy szybowiec sam przechodzi na strome wznoszenie, i odejmuje pod szczytem [D: GFA OPS 0007, symulacja Gäb i Santel, OSTIV].
     Patrzy na szybowiec z daleka, więc reaguje z opóźnieniem i nigdy nie szarpie przepustnicą */
  operator(dt, S, wy, W, kat, T) {
    const V = Math.hypot(...S.v), ias = wy.ias || 0, tor = V > 5 ? S.v[1] / V : 0; { const v0 = this.opV ?? 0; this.opV = damp(v0, V > 8 ? ias : 0, 3, dt); this.opA = damp(this.opA ?? 0, V > 8 ? (this.opV - v0) / dt : 0, 3, dt); } /* przewiduje prędkość półtorej sekundy naprzód */ const Dw = this.D.wyc, vz = Dw ? Dw.v * (W / G / Dw.m) ** .3 : WYC.v /* operator zna typ i masę: cięższy ciągnie szybciej */, cv = vz - 1.6 * (1 - sst(.12, .5, this.opG)), pv = this.opV + clamp(this.opA, -3, 5) * 1.5; this.opG = damp(this.opG ?? 0, tor, 1.3, dt);
    let f = (.06 + WYC.ziem * sst(0, 2.2, this.tc)) + WYC.wzn * sst(.12, .52, this.opG); if (this.opV > 12) f += clamp((cv - pv) * .085, -.45, pv < cv ? .32 * sst(0, .3, this.opG) : 0); f *= 1 - sst(.95, 1.26, kat); /* ok. 70°: gaz zamknięty, lina ma się zluzować [D] */ f *= sst(110, 260, this.lina.dl); /* szybowiec nisko i blisko wyciągarki: operator odpuszcza */
    this.gaz = (this.gaz ?? .06) + clamp(f - (this.gaz ?? .06), -.5 * dt, .30 * dt); /* regulator pilnuje siły na linie, więc bezwładność bębna i sprzęgło jej nie zjadają */ const cel = Math.min(this.gaz * W, WYC.moc / Math.max(4, this.v), (this.D.bezp || WYC.bezp) * .84 /* zapas do bezpiecznika */); this.reg = clamp((this.reg || 0) + (cel - T) * .35 * dt, -.2 * W, .3 * W); const F = cel + this.reg + 4 * (cel - T); /* bęben oddaje linę, gdy szybowiec szarpnie, i wybiera luz, więc lina nie sprężynuje */
    if (kat > 1.2) this.wolny = true; /* po szczycie operator hamuje bęben, żeby lina się nie splątała: oddaje ją dopiero przy ok. 200 kG, więc ciągnie ona szybowiec w dół */ this.v = this.wolny ? clamp(this.v + ((cel > 400 ? F : 0) - Math.max(0, T - 1900)) / WYC.mas * dt - this.v * 2.2 * dt, -38, 40) : Math.max(0, this.v + clamp((F - T) / WYC.mas, -9, 7) * dt); return cel;
  }
  /* trasa holu: prosto do 120 m, potem szeroki krąg w prawo obok lotniska aż do zadanej wysokości */
  trasa(dt) {
    const h = this.hol, z0 = this.env.ziemia(this.pas.o[0], this.pas.o[1]), w = h.y - z0, R = this.pas.R || 700; if (w < 120 && !this.srodek) return { V: HOL.v, kurs: this.pas.yaw, moc: 1 }; const [s, b] = this.toSB(h.x, h.z), C = this.srodek ||= [s, b + R], ds = s - C[0], db = b - C[1], r = Math.hypot(ds, db), kurs = this.pas.yaw + Math.atan2(-ds, -db) - clamp((r - R) * .006, -.5, .5) - .06;
    if (w < this.wys && !this.mach) return { V: HOL.v, kurs, moc: 1, bm: .3 }; if (!this.mach) this.zd.push('wysokosc'); this.mach += dt; return { V: HOL.v, h: z0 + this.wys + 5, kurs, moc: clamp(.55 + (HOL.v - h.V) * .15, 0, 1), bm: .3, mach: this.mach < 5.5 };
  }
  /* powrót holownika: skręt w lewo ze zniżaniem, krąg, lądowanie, kołowanie na miejsce */
  powrot(dt) {
    const h = this.hol, z0 = this.env.ziemia(this.pas.o[0], this.pas.o[1]), [s, b] = this.toSB(h.x, h.z), P = this.plan ||= { i: -1, t: 0, y0: h.yaw }, K = this.pas.krag; P.t += dt; const gaz = V => clamp(.42 + (V - h.V) * .16, 0, 1), na = (s, b) => { const q = this.toXZ(s, b); return Math.atan2(-(q[1] - h.z), q[0] - h.x); };
    if (h.ziemia && P.i < K.length) { /* zerwany hol na rozbiegu */ if (P.i < 0 && h.y - z0 < 20) P.i = K.length; }
    if (P.i === -1) { if (h.y - z0 < 90) return { V: 32, kurs: P.y0, moc: 1 }; if (P.t > 7) P.i = 0; return { V: 38, kurs: P.y0 + Math.min(1.9, P.t * .5), h: h.y - 40, moc: .25, bm: .6 }; }
    if (P.i < K.length) { const [ks, kb, kh] = K[P.i]; if (Math.hypot(ks - s, kb - b) < 230) P.i++; return { V: 36, kurs: na(ks, kb), h: z0 + kh, moc: gaz(36), bm: .5 }; }
    if (!h.ziemia) { /* podejście po osi pasa */ const d = 125 - s, V = d > 300 ? 32 : 28; if (s > 480) { P.i = 0; return { V: 32, kurs: this.pas.yaw, moc: 1 }; } return { V, kurs: this.pas.yaw + clamp(b * .012 + (P.b !== undefined ? 0 : 0), -.6, .6), h: z0 + Math.max(-1, d * .075), moc: h.y - z0 < 5 ? 0 : gaz(V), lad: 1, bm: .4, gmin: -.13 }; }
    /* na ziemi: wyhamowanie, zjazd na trawę i kołowanie na początek pasa */ const T = this.taksja ||= [[Math.min(this.pas.dl - 60, s + 120), 6], [s + 60, this.pas.bok ?? this.pas.b - 12], [40, this.pas.bok ?? this.pas.b - 12], this.toSB(...(this.pas.post || this.pas.hol))]; P.k ??= 0; const vg = Math.hypot(h.vx, h.vz); if (P.k === 0 && vg > 9) return { V: 0, kurs: this.pas.yaw + clamp(b * .02, -.1, .1), moc: 0, ham: .5 };
    const c = T[P.k]; if (!c || P.k >= T.length) { if (Math.abs(wrap(this.pas.yaw - h.yaw)) < .06 || P.t > 900) { this.stoi = true; this.taksja = null; const [x, z] = this.pas.post || this.pas.hol; Object.assign(h, { x, z, yaw: this.pas.yaw, V: 0, vx: 0, vz: 0, moc: 0 }); } return { V: 1, kurs: this.pas.yaw, moc: vg < 1.6 ? .22 : 0 }; }
    if (Math.hypot(c[0] - s, c[1] - b) < (P.k < 3 ? 14 : 5)) P.k++; const cv = P.k > 2 ? 3 : 8, ku = na(c[0], c[1]), z = Math.abs(wrap(ku - h.yaw)); const vc = z > .5 ? 3 : cv; return { V: vc, kurs: ku, moc: vg < vc ? .3 : 0, ham: vg > vc + 1 ? .3 : 0 };
  }
}

/* ---------- prawa prowadzenia: wyłącznie dla sprawdzianów w tools/. W grze nikt nie prowadzi za gracza ---------- */
/* kx, ky: życzenia gracza -1..1 */
export function prowadzWyciag(S, wy, st, m, dt, kx = 0, ky = 0) {
  const k = katy(S.q), h = wy.wys - .75, V = wy.ias || 0, d = [st.B[0] - S.p[0], st.B[2] - S.p[2]], ek = wrap(Math.atan2(-d[1], d[0]) - k.yaw); if (m.p === undefined) { m.p = k.pitch; m.r = 0; }
  /* rozbieg równo na kole, oderwanie, płaskie wznoszenie do bezpiecznej prędkości (1,3 prędkości przeciągnięcia), potem przejście na strome wznoszenie: co najmniej 5 s. Pod szczytem nos wraca do poziomu [D] */
  let p; if (h < .6) p = V > 19 ? .075 : .015; else { p = V < 23.5 && h < 40 ? .17 : .64 * clamp((V - 20) / 4.5, .25, 1); if (V > 28.5) p += Math.min(.05, (V - 28.5) * .02); p = Math.min(p, Math.max(.04, k.pitch + (1.28 - (st.kz || 0)) * .9)); /* lina schodzi coraz stromiej w dół: nos musi się opuszczać, inaczej zaczep puści ją sam */ }
  p = clamp(p + ky * .14, -.2, .76); const gora = h < .6 ? .06 : .045 + .062 * sst(3, 22, h), cel = clamp((p - m.p) * 1.5, -.16, gora); m.r += clamp(cel - m.r, -.22 * dt, .05 * dt); m.p += m.r * dt; if ((wy.sep || 0) > .06) { m.p = Math.min(m.p, k.pitch - .08); m.r = 0; }
  m.i = clamp((m.i || 0) + (m.p - k.pitch) * dt * .8, -.5, .5); if (h < .3) m.i = 0; return { ster: clamp((m.p - k.pitch) * 2.2 - S.w[2] * .9 + m.i, -.9, .9), lotki: clamp((clamp(-ek * .8, -.15, .15) * (h > 15 && st.kat < 1 ? 1 : 0) + kx * .25 - k.roll) * 2.2 - S.w[0] * .8, -1, 1), kier: clamp((h < 1.5 ? -ek * 3 + S.w[1] * 2 : (wy.be || 0) * 3), -1, 1), noga: 1, /* szczyt: lina ciągnie już głównie w dół, czas ją puścić */ odczep: st.stan === 'ciag' && h > 60 && (st.kat > 1.16 || k.pitch < .2 && st.kat > .95) };
}
export function prowadzHol(S, wy, st, m, dt, kx = 0, ky = 0) {
  const k = katy(S.q), h = st.hol, z = wy.wys - .75, c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = S.p[0] - h.x, dz = S.p[2] - h.z, bok = dx * s + dz * c, vb = S.v[0] * s + S.v[2] * c - (h.vx * s + h.vz * c), V = wy.ias || 0, lec = !h.ziemia;
  /* tor za holownikiem: w zakręcie ogon liny idzie po tym samym łuku, więc cel leży nieco na zewnątrz */ const cb = kx * 9 - (lec ? Math.tan(h.b) * 4.5 : 0), er = clamp(cb - bok, -14, 14), prz = clamp(h.b * (lec ? 1 : 0) + er * .022 - vb * .055, -.65, .65);
  const y = lec ? h.y + 2.4 : Math.max(S.p[1] - wy.wys + 2.6, 0), ez = clamp(y - ky * -6 - S.p[1], -10, 10), vy = (lec ? h.vy : 0) + ez * .28, gl = clamp((vy - S.v[1]) * .016, -.12, .12); if (z > .3) m.i = clamp((m.i || 0) + (vy - S.v[1]) * dt * .008, -.12, .15); else m.i = 0;
  const p = z < .3 && V < 19 ? .03 : clamp((lec ? h.vy / Math.max(20, V) : 0) + gl + m.i + .02, -.2, .32), ku = wrap(h.yaw - k.yaw); return { ster: clamp((p - k.pitch) * 2.4 - S.w[2] * 1.1 + (1 / Math.max(.5, Math.cos(k.roll)) - 1) * .5, -.9, .9), lotki: clamp(((z < 1 ? 0 : prz) - k.roll) * 2.2 - S.w[0] * .8, -1, 1), kier: clamp(z < 1 ? (-ku - bok * .03 - vb * .05) * 3 + S.w[1] * 2 : (wy.be || 0) * 3, -1, 1), noga: 1 };
}
