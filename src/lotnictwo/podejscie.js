// Dolot i podejście do lądowania: z położenia, wiatru i osiągów typu liczy kierunek lądowania, krąg, wysokość w każdym punkcie i to, czy szybowiec w ogóle doleci. Bez rysowania, więc sprawdza to też podejscie.mjs.
import { clamp } from './wek.js';
export const LOTNISKO = { n: 'Lotnisko', a: [1549, 4273], b: [2050, 3460], k: ['03', '21'] };
export const namiar = (x, z) => ((Math.atan2(x, -z) * 180 / Math.PI) % 360 + 360) % 360, roznica = (a, b) => ((a - b + 540) % 360) - 180;
const FINAL = 750, BOK = 420, TU = 180, KR = .065; /* m: długość prostej, odległość kręgu od pasa, punkt przyziemienia za progiem; nachylenie w kręgu */
/* kierunek: pod wiatr; przy słabym wietrze od strony miasta, bo za drugim progiem kończy się mapa. Nachylenie prostej wynika z opadania na półotwartych hamulcach i prędkości względem ziemi */
export function plan(p, D, W, L = LOTNISKO, rez = null) {
  const d = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), ab = [(L.b[0] - L.a[0]) / d, (L.b[1] - L.a[1]) / d], z = W[0] * ab[0] + W[1] * ab[1], naB = z < -2.5, u = naB ? ab : [-ab[0], -ab[1]], pr = naB ? L.a : L.b, n = [-u[1], u[0]] /* w prawo od kierunku lądowania */, czol = Math.max(0, -(W[0] * u[0] + W[1] * u[1])), v = Math.round((D.podejscie.v + czol * 3.6 * .5) / 5) * 5, nach = D.podejscie.op / (v / 3.6 - czol), T = [pr[0] + u[0] * TU, pr[1] + u[1] * TU], P = (s, b) => [T[0] + u[0] * s + n[0] * b, T[1] + u[1] * s + n[1] * b], s = (p[0] - T[0]) * u[0] + (p[1] - T[1]) * u[1], b = (p[0] - T[0]) * n[0] + (p[1] - T[1]) * n[1];
  const prosto = (p[2] ?? 0) < 1500 * nach + 90 /* z większej wysokości lepiej zrobić krąg */ && s < -1500 && Math.abs(b) < .5 * (-s - 900), st = rez ? rez.st : b < 0 ? -1 : 1; let q = prosto ? [P(-1400, 0), P(0, 0)] : [P(250, BOK * st), P(-FINAL, BOK * st), P(-FINAL, 0), P(0, 0)];
  for (let i = 0; i < 4 && !prosto; i++) { /* zaokrąglone zakręty */ const o = [q[0]]; for (let j = 0; j < q.length - 1; j++) { const A = q[j], B = q[j + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), f = Math.min(.25, 90 / l); if (j) o.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); if (j < q.length - 2) o.push([B[0] - (B[0] - A[0]) * f, B[1] - (B[1] - A[1]) * f]); } o.push(q[q.length - 1]); q = o; }
  const R = []; for (let j = 0; j < q.length - 1; j++) { const A = q[j], B = q[j + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.round(l / 12)); for (let i = 0; i < m; i++) R.push([A[0] + (B[0] - A[0]) * i / m, A[1] + (B[1] - A[1]) * i / m]); } R.push(q[q.length - 1]); let g = 0; for (let i = R.length - 1; i >= 0; i--) { if (i < R.length - 1) g += Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); const f = prosto ? 1400 : FINAL - 60; R[i].push(Math.min(g, f) * nach + Math.max(0, g - f) * KR, g); }
  return { R, u, T, v, nach, st, prosto, pas: L.k[naB ? 0 : 1], kurs: namiar(u[0], u[1]), czol };
}
/* ile metrów wysokości kosztuje lot na odległość d w danym kierunku, lecąc z najlepszą prędkością przeskokową dla tego wiatru */
export function koszt(dx, dz, W, D) { const d = Math.hypot(dx, dz) || 1, t = (W[0] * dx + W[1] * dz) / d, v = D.podejscie.dol / 3.6 - Math.min(0, t) * .5; return d * (D.podejscie.opDol + Math.max(0, -t) * .05) / Math.max(5, v + t); }
export const zasieg = (kat, h, W, D) => { const x = Math.sin(kat), z = -Math.cos(kat); return Math.max(0, h) / koszt(x, z, W, D); };
export class Podejscie {
  constructor(D, L = LOTNISKO) { this.D = D; this.L = L; this.zeruj(); }
  zeruj() { this.P = null; this.i = -1; this.w = null; }
  /* p: [x, wysokość nad pasem, z], kurs w stopniach, W wiatr [x, z] */
  krok(p, kurs, W) {
    const x = p[0], z = p[2], h = p[1]; if (!this.P || this.i < 0 && Math.hypot(x - this.P.R[0][0], z - this.P.R[0][1]) > 700) this.P = plan([x, z, h], this.D, W, this.L); const { R, v } = this.P, kat = i => { const a = R[Math.max(0, Math.min(R.length - 2, i))], b = R[Math.max(0, Math.min(R.length - 2, i)) + 1]; return namiar(b[0] - a[0], b[1] - a[1]); };
    const a = this.i < 0 ? 0 : Math.max(0, this.i - 6), b = this.i < 0 ? R.length : Math.min(R.length, this.i + 26); let m = 1e9, k = 0; for (let i = a; i < b; i++) { const q = Math.hypot(x - R[i][0], z - R[i][1]); if (q < m && (this.i >= 0 || Math.abs(roznica(kat(i), kurs)) < 80)) { m = q; k = i; } }
    if (this.i < 0 && m < 110) this.i = k; else if (this.i >= 0) { if (m > 420) { this.i = -1; this.P = plan([x, z, h], this.D, W, this.L); } else this.i = k; }
    if (this.i < 0) { const q = this.P.R[0], dx = q[0] - x, dz = q[1] - z, d = Math.hypot(dx, dz), c = namiar(dx, dz), e = roznica(c, kurs); return this.w = { faza: 'dolot', dx: d * Math.sin(clamp(e, -90, 90) / 57.3), dh: q[2] + koszt(dx, dz, W, this.D) - h, cel: q[2], kurs: c, d, v: this.D.podejscie.dol, zostalo: d + q[3] }; }
    /* na ścieżce: odchyłka w bok liczona od stycznej, kurs z lekkim wyprzedzeniem */ const q = R[this.i], t = kat(this.i) / 57.3, nx = Math.cos(t), nz = Math.sin(t), bok = (q[0] - x) * nx + (q[1] - z) * nz, wp = kat(this.i + 5), zo = q[3]; return this.w = { faza: zo > FINAL - 60 && !this.P.prosto ? 'krąg' : 'prosta', dx: bok, dh: q[2] - h, kurs: (wp + clamp(bok * .45, -45, 45) + 360) % 360, d: zo, v, zostalo: zo };
  }
  /* jedna najważniejsza rada naraz; [tekst, stan: 0 dobrze, 1 popraw, 2 pilne] */
  rada(ias, ham, h) {
    const w = this.w; if (!w) return ['', 0]; const t = Math.max(6, Math.min(40, w.d * .035)); if (ias < w.v - 14 && h > 4) return ['Za wolno: nos w dół', 2]; if (w.faza === 'dolot') return w.dh > 10 ? [`Zabraknie ${Math.round(w.dh)} m: szukaj prądu`, 2] : w.d < 500 && w.dh < -50 ? ['Za wysoko: krąż albo hamulce', 1] : Math.abs(w.dx) > w.d * .2 ? [w.dx > 0 ? 'Skręć w prawo' : 'Skręć w lewo', 1] : ['Leć do wejścia w krąg', 0];
    if (h < 7 && w.d < 260) return ['Wyrównaj, leć nisko nad pasem', 0]; if (w.faza === 'prosta' && ias > w.v + 22) return ['Za szybko: nos w górę', 1]; if (w.dh > t) return ham > .06 ? ['Za nisko: schowaj hamulce', 2] : ['Za nisko: leć prosto na pas', 2]; if (w.dh < -t) return ['Za wysoko: wysuń hamulce', 1]; if (Math.abs(w.dx) > Math.max(12, w.d * .04)) return [w.dx > 0 ? 'Skręć w prawo' : 'Skręć w lewo', 1]; return ['Dobrze, trzymaj', 0];
  }
}
