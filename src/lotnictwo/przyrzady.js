// Przyrządy Puchacza liczone tak, jak działają naprawdę: z ciśnień, bezwładności i pola magnetycznego, a nie wprost ze stanu lotu. Bez grafiki.
// Wzory: Condor (osobna stała czasowa wariometru pneumatycznego i elektrycznego, średnia 20 s, QNH albo QFE), MSFS (energia całkowita i netto), podręczniki (błędy busoli).
import { clamp, doSwiata, doKadluba } from './wek.js'; import { cisnienie } from './atmosfera.js';
export const ELEW = 206; /* lotnisko EPPT nad poziomem morza [m] */
const INKL = Math.tan(67 * Math.PI / 180); /* nachylenie pola magnetycznego w środkowej Polsce: pionowa składowa do poziomej. Deklinacja (ok. 6°) pominięta, żeby busola zgadzała się z kursem na mapie */
export const wysBar = (p, nast) => 44330.8 * (1 - (p / nast) ** .190263);
/* opadanie z biegunowej [m/s] przy prędkości w km/h i masie [kg]; paraboliczne przybliżenie pomiarów silnika dla 528 kg */
const BP = { m: 528, v0: 78, w0: .72, a: .0068, b: .000215, c: .25, r: 18 }; let BA = BP; export const PUCH_BIEGUN = BP, ustawBiegun = q => { BA = q || BP; };
export const biegun = (v, m = BA.m, B = BA) => { const k = Math.sqrt(m / B.m), u = v / k; return k * (u < B.v0 ? B.w0 + ((B.v0 - u) / B.r) ** 2 * B.c : B.w0 + (B.a || 0) * (u - B.v0) + B.b * (u - B.v0) ** 2); };
/* prędkość przeskoku według MacCready'ego: najlepsza na dolot do następnego komina, który da w średnim mc, gdy powietrze rusza się teraz z prędkością w */
export function przeskok(mc, w, m = BA.m) { let b = 78, c = 1e9; for (let v = 70; v <= 200; v += 2) { const s = (biegun(v, m) - w + mc) / v; if (s < c && biegun(v, m) - w + mc > 0) { c = s; b = v; } } return b; }
export class Przyrzady {
  constructor() { this.tryb = 'QFE'; this.mc = 1; this.prad = true; this.nast = 1013; this.reset(); }
  reset(y = 0, yaw = 0) { Object.assign(this, { ias: 0, alt: null, mech: 0, sr: 0, kula: 0, vk: 0, zakr: 0, zyro: this.prad ? 1 : 0, kurs: (90 - yaw * 57.29578 + 720) % 360, vkurs: 0, E: null, v0: null, t: 0, buf: [], tb: 0 }); void y; }
  /* ustawienie przed lotem: QFE pokazuje zero na lotnisku, QNH wysokość nad morzem */
  nastaw(P, tryb = this.tryb) { this.tryb = tryb; this.nast = Math.round(tryb === 'QNH' ? P.p0 : cisnienie(ELEW, P.T0, P.p0)); this.p0 = P.p0; }
  /* o: { S stan, wy pomiary, P atmosfera, h wysokość nad lotniskiem [m], wario elektryczny, masa } */
  krok(dt, o) {
    const { S, wy, P } = o; if (dt <= 0) return; dt = Math.min(dt, .1); const k = T => 1 - Math.exp(-dt / T), sep = wy.naZiemi ? 0 : wy.sep || 0; this.t += dt;
    /* prędkościomierz: powietrze w przewodach goni z opóźnieniem, a w oderwanych strugach wskazówka skacze. Poniżej ok. 25 km/h mechanizm nie rusza */
    const cel = Math.max(0, (wy.iasP ?? 0) * 3.6) * (1 + sep * .09 * Math.sin(this.t * 7.3 + Math.sin(this.t * 2.1) * 2)); this.ias += ((cel < 25 ? cel * cel / 25 : cel) - this.ias) * k(.22);
    /* wysokościomierz: czyste ciśnienie, więc w ciepły dzień trochę zaniża; zębatki mają tarcie ok. 2 m, które znika przy drganiach */
    const a = wysBar(cisnienie(o.h + ELEW, P.T0, P.p0), this.nast); this.raw = a; if (this.alt === null) this.alt = a; const r = a - this.alt; if (Math.abs(r) > 2 || sep > .1) this.alt += (r - Math.sign(r) * Math.min(Math.abs(r), 1.6)) * k(.35);
    /* wariometr mechaniczny z dyszą energii całkowitej, 2,5 s; średnia z 20 s z wariometru elektrycznego */
    this.mech += (o.te - this.mech) * k(2.5); this.tb += dt; if (this.tb > .25) { this.tb = 0; this.buf.push(o.wario); if (this.buf.length > 80) this.buf.shift(); this.sr = wy.naZiemi ? 0 : this.buf.reduce((p, q) => p + q, 0) / this.buf.length; }
    this.netto = o.wario + biegun(this.ias, o.masa); this.cel = przeskok(this.mc, clamp(this.netto, -4, 3), o.masa);
    /* kulka w cieczy: bezwładność i tłumienie */
    const kc = clamp(-(wy.nz || 0) / Math.max(.3, Math.abs(wy.n || 1)) * 9, -1, 1); this.vk += ((kc - this.kula) * 38 - this.vk * 9) * dt; this.kula = clamp(this.kula + this.vk * dt, -1, 1);
    /* zakrętomierz: żyroskop zasilany z akumulatora, po włączeniu rozkręca się kilkanaście sekund */
    this.zyro = clamp(this.zyro + (this.prad ? dt / 12 : -dt / 25), 0, 1); const w = S.w, ob = -(w[1] * Math.cos(.14) - w[0] * .14) /* oś czuła lekko pochylona, reaguje też na przechylanie */; this.zakr += (ob * this.zyro - this.zakr) * k(.35);
    /* busola: tarcza wisi jak wahadło w pozornym ciężarze, więc w zakręcie i przy przyspieszaniu łapie pionową składową pola */
    const q = S.q, g = doSwiata(q, [-(wy.nx || 0), -(wy.n ?? 1), -(wy.nz || 0)]), gl = Math.hypot(...g) || 1, d = g.map(c => c / gl), B = [0, -INKL, -1] /* północ to -z */, bd = B[0] * d[0] + B[1] * d[1] + B[2] * d[2], H = B.map((c, i) => c - bd * d[i]), fw = doSwiata(q, [1, 0, 0]), fd = fw[0] * d[0] + fw[1] * d[1] + fw[2] * d[2], f = fw.map((c, i) => c - fd * d[i]);
    const cr = [f[1] * H[2] - f[2] * H[1], f[2] * H[0] - f[0] * H[2], f[0] * H[1] - f[1] * H[0]], si = cr[0] * d[0] + cr[1] * d[1] + cr[2] * d[2], co = f[0] * H[0] + f[1] * H[1] + f[2] * H[2]; const du = doKadluba(q, d), klin = Math.acos(clamp(-du[1], -1, 1)) > .5 || gl < .25; /* tarcza oparła się o obudowę */
    if (!klin) { const c = Math.atan2(-si, co) * 57.29578, e = ((c - this.kurs) % 360 + 540) % 360 - 180; this.vkurs += (e * 3.2 - this.vkurs * 2.0) * dt; } else this.vkurs *= 1 - dt; this.kurs = ((this.kurs + this.vkurs * dt) % 360 + 360) % 360;
  }
}
