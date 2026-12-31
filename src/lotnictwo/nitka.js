// Wełniana nitka na osłonie kabiny: łańcuch punktów niesiony przez opływ, przyklejony jednym końcem do szkła. Bez zależności od grafiki, więc sprawdziany czytają z niej to samo co pilot.
// Układ kadłuba: x do przodu, y w górę, z na prawe skrzydło.
import { clamp } from './wek.js';
const N = 10, DL = .0175, KROK = 1 / 240, PRZYC = 5.3; /* opór przędzy do jej masy [1/m]: przy 95 km/h powietrze jest kilkaset razy silniejsze od ciężaru, na postoju wygrywa ciężar */
export class Nitka {
  /* szklo(x, z): wysokość zewnętrznej powierzchni osłony; x0: miejsce przylepienia */
  constructor(szklo, x0 = 1.66) { this.szklo = szklo; this.x0 = x0; this.t = 0; this.r = 0; this.p = Array.from({ length: N }, (_, i) => { const x = x0 - i * DL; return [x, szklo(x, 0) + .002, 0]; }); this.v = this.p.map(() => [0, 0, 0]); this.wych = 0; }
  /* d: { V prędkość względem powietrza [m/s], be ślizg [rad], w prędkość kątowa, sep oderwanie, g wektor pozornego ciężaru w kadłubie [m/s²] } */
  krok(dt, d) {
    this.r = Math.min(this.r + dt, .1); const V = Math.max(0, d.V || 0), g = d.g || [0, -9.81, 0], sep = d.sep || 0, w = d.w || [0, 0, 0];
    while (this.r >= KROK) {
      this.r -= KROK; const t = this.t += KROK, p = this.p, v = this.v, be = d.be || 0;
      /* w poprzek kadłuba powietrze przyspiesza nad grzbietem kabiny (walec: do dwóch razy), dlatego nitka przesadza ślizg; obrót nosa dokłada swoje */
      const ux = -V * Math.cos(be) * .82, uz = -(V * Math.sin(be) + (w[1] || 0) * -1.3) * 1.55, f = 2.2 + V * .23, dr = .035 + .5 * sep;
      for (let i = 1; i < N; i++) {
        const s = i / (N - 1), fa = Math.sin(6.283 * f * t - 5 * s) * .6 + Math.sin(6.283 * f * 1.73 * t - 7.5 * s + 1) * .4 + Math.sin(6.283 * f * .31 * t + 2) * .5, vz = uz + V * dr * s * fa, vy = V * dr * .45 * s * Math.sin(6.283 * f * 1.31 * t - 6 * s), q = v[i], dx = ux - q[0], dy = vy + ux * this.nach(p[i][0], p[i][2]) - q[1], dz = vz - q[2], k = 1 - Math.exp(-(PRZYC * Math.hypot(dx, dy, dz) + .4) * KROK);
        q[0] += dx * k + g[0] * KROK; q[1] += dy * k + g[1] * KROK; q[2] += dz * k + g[2] * KROK;
      }
      const s = p.map(a => [...a]); for (let i = 1; i < N; i++) for (let c = 0; c < 3; c++) p[i][c] += v[i][c] * KROK;
      for (let k = 0; k < 14; k++) { for (let i = 1; i < N; i++) { const a = p[i - 1], b = p[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1e-6, e = (l - DL) / l, m = i === 1 ? 1 : .5; if (i > 1) { a[0] += x * e * .5; a[1] += y * e * .5; a[2] += z * e * .5; } b[0] -= x * e * m; b[1] -= y * e * m; b[2] -= z * e * m; } }
      /* przędza się nie rozciąga */ for (let i = 1; i < N; i++) { const a = p[i - 1], b = p[i], k = DL / (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1e-6); for (let c = 0; c < 3; c++) b[c] = a[c] + (b[c] - a[c]) * k; }
      for (let i = 1; i < N; i++) { const b = p[i], h = this.szklo(b[0], b[2]) + .002; if (b[1] < h) b[1] = h; else if (V > 6 && b[1] > h + .012) b[1] = h + .012; /* opływ dociska nitkę do szkła */ for (let c = 0; c < 3; c++) v[i][c] = clamp((b[c] - s[i][c]) / KROK, -40, 40) * (V < 3 ? .97 : 1); }
      const a = Math.atan2(p[N - 1][2], this.x0 - p[N - 1][0]); this.wych += (a - this.wych) * KROK * 12; /* uśrednione wychylenie końca, tak jak odczytuje je oko: + w prawo */
    }
    return this.p;
  }
  nach(x, z) { return (this.szklo(x + .01, z) - this.szklo(x - .01, z)) / .02; }
}
/* pozorny ciężar w układzie kadłuba z przeciążeń */
export const pozorny = wy => [-(wy.nx || 0) * 9.81, -(wy.n ?? 1) * 9.81, -(wy.nz || 0) * 9.81];
