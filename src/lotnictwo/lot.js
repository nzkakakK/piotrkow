// Prowadzenie symulacji: stały krok czasu niezależny od liczby klatek, stan pośredni do rysowania, zapis lotu i powtórka, telemetria.
import { krok, nowyStan, przygotuj, KROK, wywaz } from './platowiec.js';
import { qlerp, lerp, katy, clamp } from './wek.js';
const CO = 8; /* zapis co ósmy krok, czyli 25 razy na sekundę */
export class Lot {
  constructor(D, env) { this.D = D; this.geo = przygotuj(D); this.env = env; this.wy = { sily: [], pasy: [], zdarz: [] }; this.res = 0; this.nagr = []; this.lp = 0; this.pomoc = { noga: true, plynnie: true }; this.start({}); }
  start(o) { this.S = nowyStan(this.geo, o); this.S.los = o.los || 0; if (o.trym !== undefined) this.S.st.trym = o.trym; if (o.G !== undefined) { for (let i = 0; i < this.geo.n; i++) this.S.G[i] = o.G; } this.p0 = [...this.S.p]; this.q0 = this.S.q; this.res = 0; this.nagr.length = 0; this.lp = 0; this.te = null; this.teR = 0; this.wario = this.warioN = this.netto = 0; this.wy.n = 1; this.wy.zdarz.length = 0; this.nMax = this.nMin = 1; this.kraksa = null; this.zatrz = false; this.dod = []; return this; }
  zaladuj(zal) { this.S.zal = zal; this.S.wyw = wywaz(this.D, zal, this.S.woda); }
  /* c: stery pilota. Zwraca listę zdarzeń z podwozia */
  licz(dt, c) {
    const S = this.S, wy = this.wy; wy.zdarz.length = 0; this.res += Math.min(dt, .12); while (this.res >= KROK) { this.res -= KROK; this.p0 = [S.p[0], S.p[1], S.p[2]]; this.q0 = S.q; this.env.plyn?.(KROK);
      let u = c; if (this.pomoc.noga && !c.noga) { /* nogi pilota: pracują razem z lotkami, ale spóźniają się i nie kasują całego ślizgu */ const n = wy.naZiemi ? 0 : clamp((wy.be || 0) * 2.2 + S.st.lotki * .34, -.8, .8); this.nog = (this.nog || 0) + (n - (this.nog || 0)) * KROK * 4.5; u = { ...c, kier: clamp((c.kier || 0) + this.nog, -1, 1) }; } krok(this.geo, S, u, this.env, KROK, wy);
      const E = S.p[1] + wy.V * wy.V / 19.613; if (this.te !== null) { const w = (E - this.te) / KROK; this.wario += (w - this.wario) * KROK / 1.5; this.teR = (this.teR || 0) + (w - (this.teR || 0)) * KROK / .15; } this.te = E; /* wariometr energii całkowitej: nie reaguje na samo ściągnięcie drążka */ this.warioN += (S.v[1] - this.warioN) * KROK / .8; if (!wy.naZiemi) { this.nMax = Math.max(this.nMax, wy.n); this.nMin = Math.min(this.nMin, wy.n); }
      if (this.lp++ % CO === 0) this.zapisz(); if (!Number.isFinite(S.p[1] + S.q[0] + S.w[0])) { this.kraksa = 'Błąd obliczeń'; break; } }
    return wy.zdarz;
  }
  zapisz() { const S = this.S, w = this.wy, s = S.st; this.nagr.push(Float32Array.of(S.t, ...S.p, ...S.q, s.ster, s.lotki, s.kier, s.ham, s.trym, w.ias || 0, w.V || 0, w.al || 0, w.be || 0, w.n || 1, S.v[1], this.wario, w.sepL || 0, w.sepP || 0, ...(w.wiatr || [0, 0, 0]), w.nosna || 0, w.opor || 0, w.wys || 0, ...S.w, ...(S.gi || [0, 0]))); this.dod.push(this.dodatek?.() || null); if (this.nagr.length > 25 * 60 * 20) { this.nagr.splice(0, 25 * 60); this.dod.splice(0, 25 * 60); } }
  /* stan do rysowania między krokami */
  widok() { const k = this.res / KROK, S = this.S; return { p: S.p.map((v, i) => lerp(this.p0[i], v, k)), q: qlerp(this.q0, S.q, k), st: S.st, gi: S.gi || [0, 0] }; }
  /* stan z nagrania w chwili t (sekundy od początku zapisu) */
  zNagrania(t) { const N = this.nagr; if (N.length < 2) return null; const i = clamp(t * 25, 0, N.length - 1.001), a = N[i | 0], b = N[(i | 0) + 1], k = i - (i | 0), m = j => lerp(a[j], b[j], k); /* położenie wygładzone wielomianem trzeciego stopnia, bez skoków prędkości */ const z = N[Math.max(0, (i | 0) - 1)], c = N[Math.min(N.length - 1, (i | 0) + 2)], h = j => { const p0 = z[j], p1 = a[j], p2 = b[j], p3 = c[j]; return p1 + .5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0))); }; return { t: m(0), p: [h(1), h(2), h(3)], q: qlerp([a[4], a[5], a[6], a[7]], [b[4], b[5], b[6], b[7]], k), st: { ster: m(8), lotki: m(9), kier: m(10), ham: m(11), trym: m(12) }, ias: m(13), V: m(14), al: m(15), be: m(16), n: m(17), vy: m(18), wario: m(19), wys: m(28), gi: [m(32), m(33)], n_: m(17) }; }
  get dlugosc() { return Math.max(0, (this.nagr.length - 1) / 25); }
  csv() { const K = ['czas_s', 'x_m', 'y_m', 'z_m', 'qx', 'qy', 'qz', 'qw', 'ster', 'lotki', 'kierunek', 'hamulce', 'trymer', 'predkosc_przyrzadowa_ms', 'predkosc_powietrzna_ms', 'kat_natarcia_rad', 'slizg_rad', 'przeciazenie', 'predkosc_pionowa_ms', 'wariometr_ms', 'oderwanie_lewe', 'oderwanie_prawe', 'wiatr_x', 'wiatr_y', 'wiatr_z', 'sila_nosna_N', 'opor_N', 'wysokosc_nad_ziemia_m', 'wx', 'wy', 'wz', 'ugiecie_lewe_m', 'ugiecie_prawe_m']; return K.join(';') + '\n' + this.nagr.map(r => [...r].map(v => +v.toFixed(4)).join(';')).join('\n'); }
  get katy() { return katy(this.S.q); }
}
