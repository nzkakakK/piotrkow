// Dachowanie: przekrój auta jako sztywna bryła, która opiera się na kołach, progach, burtach i dachu. Zaczyna się tylko wtedy, gdy wynika to z sił: auto idzie bokiem i zahacza o krawężnik albo miękki grunt, jedna strona wjeżdża na rampę, zbocze jest za strome
import { clamp, damp, wrap } from './core.js';
const G = 9.81;
export const wysokosc = S => S.wysB ||= Math.max(1.3, (S.eye?.[1] ?? 1.2) + (S.big ? .75 : .3));
/* zapas stabilności: przy ilu g bocznego przeciążenia odrywają się koła */
export const zapas = S => S.tr / 2 / S.hc;
const punkty = S => { const H = wysokosc(S), h = S.hc, w = S.hw; return S.pktD ||= [[-S.tr / 2, -h, 0], [S.tr / 2, -h, 0], [-w, .38 - h, 1], [w, .38 - h, 1], [-w, H * .62 - h, 1], [w, H * .62 - h, 1], [-w * .74, H - h, 2], [w * .74, H - h, 2]]; };
export function zacznij(c, om, vy = 0) { const S = c.sp; c.prz = { f: c.roll, om, y: S.hc * Math.cos(c.roll) + Math.max(0, (c.heave || 0) - (c.gy || 0)), vy, spok: 0, t: 0, ob: 0, f0: c.roll, dy: 0, max: 0, g: 0, v0: Math.hypot(c.u, c.v) }; c.lezy = 0; c.onPrzewrot?.(0); }
/* czy w tej chwili auto zaczyna się przewracać; ay: przyspieszenie boczne od opon, dt: czas klatki */
export function sprawdz(c, dt) {
  const S = c.sp, W = c.wh, st = (W[0].h + W[2].h - W[1].h - W[3].h) / 2 / S.tr, sp = Math.abs(c.v), v = c.speed; if (c.prz || c.lot > .03 && !(Math.abs(c.vr) > .9)) return;
  /* rampa pod kołami jednej strony: liczy się przechył i to, jak szybko rośnie */
  const dst = (st - (c.stP ?? st)) / Math.max(dt, .004); c.stP = st; c.stV = damp(c.stV || 0, clamp(dst, -4, 4), 14, dt);
  if (Math.abs(st) > .2 && Math.abs(c.stV) > .9 && st * c.stV > 0 && v > 5) return zacznij(c, c.stV * .9, Math.abs(c.stV) * S.tr * .45);
  /* zbocze */ if (Math.abs(st) > zapas(S) * .93) return zacznij(c, c.vr);
  /* poślizg bokiem po miękkim: koła wbijają się w grunt */
  let ry = 0; if (sp > 6.5) { let m = 0; for (const w of W) m += w.id === 7 || w.id === 9 || w.id > 10 && w.id < 15 ? .25 : 0; ry = m * (sp - 6.5) * 1.15; }
  const ay = Math.abs(c.ay) + ry, prog = G * zapas(S) * (S.m > 6000 ? 1.5 : 1.06); /* wielkie auta mają zapas większy niż w rzeczywistości: zwykła jazda ma być spokojna */ if (ry) { const k = Math.min(sp, ry * .5 * dt); c.v -= Math.sign(c.v) * k; }
  c.tip = clamp((c.tip || 0) + (ay * .96 > prog && v > 5 ? dt : -dt * 3), 0, 1); if (c.tip > .1) { c.tip = 0; const zn = ry > Math.abs(c.ay) ? Math.sign(c.v) : -Math.sign(c.ay); zacznij(c, zn * clamp((ay - prog) * .16, .1, 1.4)); }
  /* krawężnik uderzony bokiem */ if (sp > 4.6 && (c.krawT || 0) !== c.t) for (const w of W) if (w.prog && w.dh > .06 && Math.sign(w.y) === Math.sign(c.v)) { const om = Math.sign(c.v) * sp * S.hc / (S.hc ** 2 + S.tr ** 2 / 4 + S.ix) * .85; c.v *= .45; return zacznij(c, om); }
}
/* ruch bryły; wołane zamiast zwykłej jazdy, dopóki auto nie stanie z powrotem na kołach */
export function krok(c, dt) {
  const q = c.prz, S = c.sp, P = punkty(S), W = c.wh, I = S.ix, n = Math.max(1, Math.ceil(dt / .0016)), h = dt / n, hl = Math.max(W[0].h, W[2].h) * .85 + Math.min(W[0].h, W[2].h) * .15 - c.gy, hd = Math.max(W[1].h, W[3].h) * .85 + Math.min(W[1].h, W[3].h) * .15 - c.gy, miek = W.reduce((a, w) => a + (w.id > 6 && w.id !== 8 && w.id !== 10 && w.id !== 15 ? .25 : 0), 0), mw = W.reduce((a, w) => a + w.mu, 0) / 4, B = S.hw + .05; q.t += dt; let kon = 0, dx = 0, nm = 0;
  /* jak szybko grunt podnosi się pod kołami: rampa podbija auto, a nie tylko je podpiera */ const gl = clamp((hl - (q.hl ?? hl)) / dt, -1, 4), gd = clamp((hd - (q.hd ?? hd)) / dt, -1, 4); q.hl = hl; q.hd = hd;
  const gr = Math.abs(hl - hd) > .02 ? s => hl + (hd - hl) * clamp(.5 + s / S.tr, 0, 1) : () => (hl + hd) / 2;
  for (let i = 0; i < n; i++) {
    const cs = Math.cos(q.f), sn = Math.sin(q.f); let Fs = 0, Fy = 0, M = 0, Fu = 0, kol = 0;
    for (const [p, r, k] of P) { const rs = p * cs + r * sn, ry = r * cs - p * sn, pen = gr(rs) - (q.y + ry); if (pen <= 0) continue; const vs = c.v + ry * q.om, vy = q.vy - rs * q.om - (k ? 0 : p < 0 ? Math.max(0, gl) : Math.max(0, gd)), sz = k ? G / .035 : G / .06 * (1 + Math.min(1.2, (pen / .13) ** 2)), N = Math.max(0, pen * sz - vy * (k ? 11 : 13)); if (!N) continue;
      const mu = k ? .42 + miek * .3 : Math.min(.95, mw * .9), f = -mu * N * Math.tanh(vs / .35); Fs += f; Fy += N; M += ry * f - rs * N; if (k) Fu += mu * N * .9; else { kol += N; Fu += .02 * N; }
      if (k && vy < -1.1 && !(q['t' + k] > q.t - .12)) { q['t' + k] = q.t; const u = -vy; if (k === 2) c.dmg.dachuj((u - 1) * .028 * (1.5 - .9 * (S.zdr?.q ?? .7)), rs); else { const b = q.f > 0 ? 2 : 0, w = Math.max(0, u - 1) * .018; c.dmg.n++; for (const j of [b, b + 1]) c.dmg.b[j] = Math.min(.42, c.dmg.b[j] + w); } c.onPrzewrot?.(u, k, rs); q.uder = (q.uder || 0) + 1; } }
    nm = Math.max(nm, Fy); q.vy += (Fy - G) * h; q.y += q.vy * h; q.om += M / I * h; q.om *= 1 - .12 * h; const f0 = q.f; q.f += q.om * h; q.ob += q.f - f0; c.v += Fs * h; c.u -= Math.sign(c.u) * Math.min(Math.abs(c.u), Fu * h); c.w *= 1 - Math.min(1, (Fu * .5 + .3) * h); if (Fy > 0) kon = 1;
    const a = c.yaw, x = Math.cos(a), z = Math.sin(a); dx = -S.hc * (Math.sin(q.f) - sn); const lat = c.v * h + dx; c.x += x * c.u * h + z * lat; c.z += -z * c.u * h + x * lat; const vX = x * c.u + z * c.v, vZ = -z * c.u + x * c.v; c.yaw -= c.w * h; { const X = Math.cos(c.yaw), Z = Math.sin(c.yaw); c.u = X * vX - Z * vZ; c.v = Z * vX + X * vZ; }
  }
  q.g = Math.max(q.g, nm / G); q.max = Math.max(q.max, Math.abs(q.ob)); c.roll = q.f; c.vr = q.om; c.heave = c.gy + q.y - S.hc * Math.cos(q.f); c.pitch = damp(c.pitch, 0, 3, dt); c.vh = 0; c.vp = 0; c.ay = 0; c.ax = 0; const kat = wrap(q.f), stoi = Math.abs(kat) < .3; for (const w of W) { const na = stoi ? 1 : 0; w.om = damp(w.om, na ? c.u / S.r : 0, na ? 20 : .5, dt); w.rot += w.om * dt; w.slip = na && Math.abs(c.v) > 2 ? 1 : 0; w.k = 0; w.sg = 0; } c.skid = stoi ? Math.min(1, Math.abs(c.v) / 6) : 0; c.scr = !stoi && kon && c.speed > 1 ? 1 : c.scr;
  if (!stoi && q.t > .5 && !c.zga && Math.abs(kat) > 1.3) c.zgas();
  if (stoi && Math.abs(q.om) < .55 && Math.abs(q.vy) < .5 && kon) { c.roll = kat; c.vr = q.om; c.ostPrz = q; c.prz = null; c.lot = 0; c.vz = 0; c.tip = 0; c.stP = undefined; c.stV = 0; c.szok = 1; c.onPrzewrot?.(-1); return; }
  q.spok = Math.abs(q.om) < .12 && Math.abs(c.v) < .15 && Math.abs(c.u) < .3 ? q.spok + dt : 0; if (q.spok > .4) { c.lezy = 1; q.om = 0; c.u = c.v = 0; }
}
