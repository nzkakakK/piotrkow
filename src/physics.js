// Model jazdy zręcznościowy na czterech kołach: mocny silnik i hamulce, wspomagane skręcanie, kontrolowany poślizg na ręcznym. Cztery koła z poślizgiem wzdłużnym i bocznym, silnik + skrzynia, transfer masy, ABS/ASR/ESP, zawieszenie, zderzenia
import { clamp, lerp, sstep, damp, wrap } from './core.js';
import { Damage } from './szkody.js';
const G = 9.81;
// moment [Nm] w funkcji obrotów
const curve = pts => r => { if (r <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (r < pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (r - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return 0; };
const DCI = curve([[700, 130], [1200, 210], [1700, 325], [2000, 340], [2750, 335], [3500, 295], [4000, 262], [4500, 200], [4900, 0]]), DCI110 = curve([[700, 95], [1300, 170], [1750, 240], [2500, 238], [3500, 205], [4000, 190], [4600, 120], [4900, 0]]), TCE = curve([[800, 110], [1500, 180], [2000, 205], [4000, 200], [5200, 165], [6000, 130], [6500, 0]]), BUS = curve([[500, 700], [900, 1050], [1200, 1200], [1700, 1150], [2200, 900], [2500, 0]]);
export const SPECS = {
  laguna: { n: 'Laguna Grandtour', d: '2.0 dCi, 150 KM', type: 'laguna', m: 1513, wb: 2.756, cg: .57, tr: 1.56, h: .55, iz: 2750, r: .331, T: DCI, gears: [3.73, 1.96, 1.23, .87, .65, .54], fd: 4.19, idle: 800, red: 4700, drive: 'f', cda: .69, brake: 5200, lock: .61, hl: 2.4, hw: .905, mu: 1, eye: [-.28, 1.2, -.37], roll: 1 },
  kompakt: { n: 'Kompakt', d: '1.3 TCe, 130 KM', type: 'kompakt', m: 1240, wb: 2.52, cg: .59, tr: 1.52, h: .52, iz: 1950, r: .318, T: TCE, gears: [3.72, 2.1, 1.39, 1.03, .82, .68], fd: 4.35, idle: 850, red: 6300, drive: 'f', cda: .66, brake: 4600, lock: .63, hl: 2.05, hw: .88, mu: 1, eye: [-.25, 1.24, -.36], roll: .95 },
  liftback: { n: 'Liftback', d: '1.5 dCi, 110 KM', type: 'liftback', m: 1395, wb: 2.756, cg: .58, tr: 1.55, h: .53, iz: 2450, r: .325, T: DCI110, gears: [3.73, 1.95, 1.23, .84, .65, .54], fd: 4.3, idle: 800, red: 4700, drive: 'f', cda: .62, brake: 4900, lock: .61, hl: 2.4, hw: .905, mu: 1, eye: [-.28, 1.2, -.37], roll: 1 },
  suv: { n: 'SUV 4×4', d: '2.0 dCi, 150 KM', type: 'suv', m: 1690, wb: 2.69, cg: .56, tr: 1.6, h: .68, iz: 2950, r: .377, T: DCI, gears: [4.2, 2.2, 1.36, .97, .74, .62], fd: 4.4, idle: 800, red: 4700, drive: 'a', cda: .85, brake: 5600, lock: .58, hl: 2.3, hw: .93, mu: 1, eye: [-.28, 1.42, -.38], roll: 1.4 },
  dostawczy: { n: 'Dostawczy', d: '2.3 dCi, 135 KM', type: 'dostawczy', m: 2350, wb: 3.6, cg: .52, tr: 1.72, h: .82, iz: 5600, r: .36, T: DCI, gears: [4.2, 2.24, 1.41, 1, .78, .65], fd: 4.5, idle: 800, red: 4500, drive: 'f', cda: 1.5, brake: 7200, lock: .62, hl: 2.88, hw: 1.0, mu: .94, eye: [1.0, 1.75, -.45], roll: 1.5 },
  autobus: { n: 'Autobus miejski', d: '12 m, 280 KM', type: 'autobus', m: 11800, wb: 6.1, cg: .42, tr: 2.1, h: 1.15, iz: 125000, r: .48, T: BUS, gears: [3.43, 2.01, 1.42, 1, .83, .7], fd: 5.74, idle: 600, red: 2300, drive: 'r', cda: 5, brake: 42000, lock: .82, hl: 6.05, hw: 1.27, mu: .86, eye: [5.1, 1.95, -.75], roll: 1.6 },
};
const MU = [1, .98, .97, .97, .96, .96, .97, .76, .45, .7, .9, .7, .68, .72, 1, .93]; // przyczepność według nawierzchni
for (const k in SPECS) { const S = SPECS[k], b = k === 'autobus'; S.pw = b ? 1.45 : k === 'dostawczy' ? 1.75 : 1.72; S.cda *= b ? 1 : 1.45; S.brake *= b ? 1.35 : 1.75; S.mu *= b ? 1.2 : 1.42; S.h *= .8; S.help = b ? .5 : 1; } // zręcznościowe wzmocnienie danych katalogowych
const tyre = s => s < 1 ? s * (2 - s) : 1 - .2 * sstep(1, 4.5, s);

export class Car {
  constructor(spec, world) {
    this.world = world; this.sp = spec; this.dmg = new Damage(spec.hl, spec.hw); this.t = 0; this.x = this.z = this.yaw = 0; this.u = this.v = this.w = 0; this.gear = 1; this.rpm = spec.idle; this.steer = 0; this.shift = 0; this.ax = this.ay = 0; this.on = true;
    const a = spec.wb * (1 - spec.cg), b = spec.wb * spec.cg; this.off = 0; // przesunięcie środka masy względem środka modelu
    this.wh = [[a, -1], [a, 1], [-b, -1], [-b, 1]].map(([x, s], i) => ({ x, y: s * spec.tr / 2, front: i < 2, om: 0, rot: 0, slip: 0, fz: spec.m * G / 4, h: 0, mu: 1, k: 0 }));
    this.cgx = 0; this.pitch = this.roll = this.heave = 0; this.vp = this.vr = this.vh = 0; this.revT = 0; this.skid = 0; this.hit = 0; this.esp = false; this.odo = 0; this.acc = 0;
  }
  place(x, z, yaw, y0) { this.x = x; this.z = z; this.yaw = yaw; this.u = this.v = this.w = 0; this.gear = 1; const y = y0 ?? this.world.height(x, z); for (const w of this.wh) { w.om = 0; w.h = y; } this.gy = this.heave = y; this.vh = this.slope = 0; this.ax = this.ay = 0; }
  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return Math.abs(this.u) * 3.6; }
  /* in: thr 0..1, brk 0..1, st -1..1 (prawo +), hb */
  update(dt, inp, wet, snow) {
    const S = this.sp; this.acc = Math.min(this.acc + dt, .1); const h = 1 / 240; let thr = inp.thr, brk = inp.brk;
    /* hamulec na postoju = wsteczny */
    if (Math.abs(this.u) < .6) { if (this.gear > 0 && brk > .3 && thr < .1) { if ((this.revT += dt) > .22) { this.gear = -1; this.revT = 0; } } else if (this.gear < 0 && thr > .1 && brk < .1) { if ((this.revT += dt) > .12) { this.gear = 1; this.revT = 0; } } else this.revT = 0; }
    if (this.gear < 0) [thr, brk] = [brk, thr];
    if (inp.idle) { thr = 0; brk = 1; }
    const hold = thr < .02 && Math.abs(this.u) < .45; if (hold) brk = Math.max(brk, .6); // auto hold: bez gazu pojazd stoi, także na pochyłości
    /* kierownica: kąt ograniczony tak, by przednie opony pracowały blisko szczytu przyczepności */
    this.inSt = inp.st; const mu = S.mu * lerp(1, .84, wet) * lerp(1, .58, snow), v = Math.max(1, Math.abs(this.u)), lim = Math.min(S.lock, Math.atan(S.wb * mu * G * .92 / (v * v)) + .075 + .02 * mu); let tgt = inp.st * lim; const beta = Math.atan2(this.v, v); if (v > 6) tgt += clamp(beta, -.35, .35) * .55 * (1 - Math.abs(inp.st) * .4);
    const D = this.dmg, hurt = D.any && D.on; this.t += dt; this.pw = D.power; if (hurt) { /* uszkodzone auto ściąga, bije w kierownicę, przerywa; płonący silnik w końcu gaśnie */ tgt += D.pull * sstep(1.5, 9, v) + Math.sin(this.t * 26) * (D.bend[0] + D.bend[1]) * .004 * sstep(6, 20, v); if (D.eng < .45 && this.pw && Math.sin(this.t * 7.3) + Math.sin(this.t * 17.9) > .55 + D.eng * 3) this.pw *= .15; if (D.eng > 0 && D.eng < .14) D.eng = Math.max(0, D.eng - dt * .008); }
    const rate = (Math.abs(tgt) < Math.abs(this.steer) || tgt * this.steer < 0 ? 6 : 3.6) * lerp(1, .5, sstep(8, 36, v)) * (inp.analog ? 2 : 1); this.steer += clamp(tgt - this.steer, -rate * dt, rate * dt); this.steer = clamp(this.steer, -S.lock, S.lock);
    for (const w of this.wh) { const p = this.wpos(w.x, w.y), gy = this.gy || 0, id = this.world.surface(p[0], p[1], gy); w.id = id; w.mu = MU[id] * S.mu * lerp(1, .84, wet) * lerp(1, .58, snow); const wi = this.wh.indexOf(w); w.fl = hurt ? D.flat[wi] : 0; w.bd = hurt ? D.bend[wi] : 0; w.mu *= (1 - .16 * w.bd) * (w.fl ? .74 : 1); const hg = this.world.height(p[0], p[1], gy) - (D.flat[wi] ? .055 : 0) + (id > 8 && id < 14 ? .025 * Math.sin(p[0] * 2.3) * Math.sin(p[1] * 1.9) : 0); w.h = damp(w.h, hg, 28, dt); }
    { const W = this.wh; this.gy = (W[0].h + W[1].h + W[2].h + W[3].h) / 4; this.slope = clamp(((W[0].h + W[1].h) - (W[2].h + W[3].h)) / 2 / S.wb, -.2, .2); }
    let n = 0; while (this.acc >= h && n++ < 24) { this.acc -= h; this.step(h, thr, brk, inp.hb); }
    /* nadwozie na sprężynach */
    const W = this.wh, hf = (W[0].h + W[1].h) / 2, hr = (W[2].h + W[3].h) / 2, hl = (W[0].h + W[2].h) / 2, hd = (W[1].h + W[3].h) / 2, k = 95, c = 11, tp = (hf - hr) / S.wb + clamp(this.ax, -11, 9) * .0062 * S.roll, tr = (hl - hd) / S.tr - clamp(this.ay, -10, 10) * .0075 * S.roll, th = (hf + hr) / 2;
    const m = Math.min(dt, .03); this.vp += ((tp - this.pitch) * k - this.vp * c) * m; this.pitch += this.vp * m; this.vr += ((tr - this.roll) * k - this.vr * c) * m; this.roll += this.vr * m; this.vh += ((th - this.heave) * 160 - this.vh * 16) * m; this.heave += this.vh * m;
    this.skid = damp(this.skid, Math.max(...W.map(w => w.slip)), 14, dt); this.hit = Math.max(0, this.hit - dt * 3); this.thr = thr; this.brk = hold && inp.brk < .02 ? 0 : brk; this.collide(); this.odo += this.speed * dt;
  }
  wpos(x, y) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.x + c * x + s * y, this.z - s * x + c * y]; }
  step(h, thr, brk, hb) {
    const S = this.sp, W = this.wh, drv = S.drive === 'f' ? [0, 1] : S.drive === 'r' ? [2, 3] : [0, 1, 2, 3], nD = drv.length;
    /* napęd */
    let om = 0; for (const i of drv) om += W[i].om; om /= nD; const ratio = (this.gear < 0 ? -3.55 : S.gears[this.gear - 1]) * S.fd, wr = Math.abs(om * ratio) * 9.549; let Te = 0;
    if (this.shift > 0) { this.shift -= h; this.rpm = lerp(this.rpm, Math.max(S.idle, wr), .02); }
    else {
      const slipR = S.idle + (S.red * .42 - S.idle) * thr, er = Math.max(wr, Math.min(slipR, Math.max(S.idle, wr + 900 * thr))); this.rpm += (er - this.rpm) * .06; Te = thr > .02 ? S.T(Math.max(er, S.idle)) * thr * S.pw * (this.pw ?? 1) : 0; if (wr > S.red) Te = 0; if (thr < .05 && wr > S.idle * 1.15) Te = -S.T(1500) * .16 * (wr / S.red + .3);
      if (thr < .03 && brk < .03 && !hb && wr < S.idle && this.gear !== 0 && this.pw !== 0) Te = S.T(S.idle) * .16; // pełzanie jak w automacie
      if (this.gear > 0) { const up = lerp(S.red * .46, S.red * .93, thr ** 1.3), dn = lerp(S.idle * 1.45, S.red * .5, thr ** 2); if (wr > up && this.gear < S.gears.length && !(W[drv[0]].k > .2)) { this.gear++; this.shift = .1; } else if (wr < dn && this.gear > 1 && wr * S.gears[this.gear - 2] / S.gears[this.gear - 1] < up * .92) { this.gear--; this.shift = .07; } }
    }
    const Tw = Te * ratio * .92 / nD;
    /* obciążenie kół */
    const base = S.m * G, lt = S.m * this.ax * S.h / S.wb, down = this.u * this.u * .25; W[0].fz = W[1].fz = base * S.cg / 2 - lt / 2 + down; W[2].fz = W[3].fz = base * (1 - S.cg) / 2 + lt / 2 + down; const la = S.m * this.ay * S.h / S.tr; for (const w of W) { w.fz += (w.front ? .56 : .44) * -Math.sign(w.y) * la * 1; if (w.fz < 0) w.fz = 0; }
    let Fx = 0, Fy = 0, Mz = 0, asr = 0; const cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    for (let i = 0; i < 4; i++) {
      const w = W[i], ui = this.u - this.w * w.y, vi = this.v + this.w * w.x, c = w.front ? cs : 1, s = w.front ? sn : 0, uw = ui * c + vi * s, vw = -ui * s + vi * c, R = S.r, ref = Math.max(Math.abs(uw), 1.6);
      const loose = w.id > 6 && w.id < 14 && w.id !== 10, kp = loose ? .2 : .095, ap = loose ? .22 : .135, k = (w.om * R - uw) / Math.max(ref, Math.abs(w.om * R) * .7), t = vw / ref, a = k / kp, b = t / ap, sg = Math.hypot(a, b), load = w.fz * (1.06 - .06 * w.fz / (base / 4)), F = w.mu * load * tyre(sg), fx = sg > 1e-6 ? F * a / sg : 0, fy = sg > 1e-6 ? -F * b / sg : 0;
      /* hamulce z ABS, ręczny blokuje tył */
      let Tb = brk * S.brake * R * (w.front ? 1.16 : .56) * (1 - .25 * (w.bd || 0)); if (w.abs) Tb *= .25; w.abs = !hb && Math.abs(uw) > 2.5 && k * Math.sign(uw) < -.13 && brk > .05; if (hb && !w.front) Tb = Math.max(Tb, S.m * G * .2 * R);
      const roll = ((loose ? .055 : .011) + (w.fl ? .035 : 0) + (w.bd || 0) * .02) * w.fz * R, Iw = 1.1 * S.m / 1500 + (drv.includes(i) ? .9 * S.m / 1500 : 0), cap = w.mu * w.fz * R * (kp > .1 ? 1.25 : 1.04), Td = drv.includes(i) ? clamp(Tw, -cap, cap) : 0, K = 2 * w.mu * w.fz * R * R / (kp * ref) * (sg < 1 ? 1 - sg * .9 : .06), T = Td - fx * R; let on = w.om + h / Iw * T / (1 + h * K / Iw); const br = (Tb + roll) * h / Iw / (1 + h * K / Iw); on = Math.abs(on) <= br ? 0 : on - Math.sign(on) * br; w.om = on; w.rot += on * h; w.k = Math.abs(k);
      if (drv.includes(i) && Math.abs(Tw) > cap) asr = .2; w.slip = this.speed > 1.2 || Math.abs(w.om) > 6 ? clamp((sg - 1.05) * .55, 0, 1) * (loose ? .35 : 1) : 0;
      const X = fx * c - fy * s, Y = fx * s + fy * c; Fx += X; Fy += Y; Mz += w.x * Y - w.y * X;
    }
    this.asr = damp(this.asr || 0, asr, 30, h);
    /* wspomaganie: auto obraca się tak, jak chce kierownica; ręczny wprowadza w poślizg, który łatwo wyprowadzić */
    { const v = Math.abs(this.u), mu = (W[0].mu + W[1].mu) / 2, on = sstep(1.5, 6, v) * S.help; this.dr = damp(this.dr || 0, hb && v > 5 && S.help === 1 ? 1 : 0, hb ? 9 : 2.6, h); const top = mu * G / Math.max(v, 3), ref = lerp(clamp(this.u * Math.tan(this.steer) / S.wb, -top, top), this.inSt * 1.9 * Math.sign(this.u), this.dr * .85); this.w += (ref - this.w) * (1 - Math.exp(-(5.5 + this.dr * 1.5) * on * mu * h)); this.v -= this.v * (1 - Math.exp(-(2.4 - this.dr * 2) * on * mu * h)); if (this.dr > .2 && thr > .2) this.u += Math.sign(this.u) * Math.abs(this.v) * .9 * this.dr * h; }
    /* ESP: delikatny moment korygujący do odchylenia zadanego kierownicą */
    const v = Math.abs(this.u); this.esp = false; if (v > 7 && !hb && this.dr < .25) { const mu = (W[0].mu + W[1].mu) / 2, ref = clamp(this.u * Math.tan(this.steer) / (S.wb * (1 + v * v / 900)), -mu * G / v, mu * G / v), e = this.w - ref; if (Math.abs(e) > .09) { Mz -= clamp(e, -.6, .6) * S.iz * 3.2 * mu; this.esp = true; } }
    Fx -= .5 * 1.22 * S.cda * this.u * Math.abs(this.u); const ax = Fx / S.m, ay = Fy / S.m; this.u += (ax + this.v * this.w - (Math.abs(this.slope) > .012 && !(Math.abs(this.u) < .15 && (brk > .02 || hb)) ? this.slope * G : 0)) * h; this.v += (ay - this.u * this.w) * h; this.w += Mz / S.iz * h; this.ax = damp(this.ax, ax, 12, h); this.ay = damp(this.ay, ay, 12, h);
    if (Math.abs(this.u) < .12 && Math.abs(this.v) < .15 && thr < .02 && (brk > .02 || hb)) { this.u *= .8; this.v *= .8; this.w *= .8; }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.x += (c * this.u + s * this.v) * h; this.z += (-s * this.u + c * this.v) * h; this.yaw -= this.w * h;
  }
  /* impuls w punkcie (układ świata) o normalnej n skierowanej do auta */
  impulse(px, pz, nx, nz, depth, ov = [0, 0], om = Infinity, e = .1) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), S = this.sp; this.x += nx * depth; this.z += nz * depth; let vx = c * this.u + s * this.v, vz = -s * this.u + c * this.v; const rx = px - this.x, rz = pz - this.z, W = -this.w; // W: dodatnie = w lewo (oś y)
    const cvx = vx + W * rz - ov[0], cvz = vz - W * rx - ov[1], vn = cvx * nx + cvz * nz; if (vn >= 0) return 0; const rn = rz * nx - rx * nz, im = 1 / S.m + rn * rn / S.iz + 1 / om, J = -(1 + e) * vn / im, tx = -nz, tz = nx, vt = cvx * tx + cvz * tz, rt = rz * tx - rx * tz, Jt = clamp(-vt / (1 / S.m + rt * rt / S.iz + 1 / om), -J * .13, J * .13);
    const ix = nx * J + tx * Jt, iz = nz * J + tz * Jt; vx += ix / S.m; vz += iz / S.m; this.w -= (rn * J + rt * Jt) / S.iz * .55; this.u = c * vx - s * vz; this.v = s * vx + c * vz; this.hit = Math.max(this.hit, Math.min(1, -vn / 9)); this.hitV = -vn; const dv = J / S.m; if (dv > .02) { const k = this.dmg.hitAt(this, px, pz, nx, nz, dv); if (!k && this.speed > 4) { const s2 = s * nx + c * nz; if (Math.abs(s2) > .6) { this.dmg.scrape(c * (px - this.x) - s * (pz - this.z), s2); this.scr = 1; } } this.onHit?.(px, pz, nx, nz, dv); } return J;
  }
  collide() {
    const S = this.sp, L = S.hl, B = S.hw, list = this.world.query(this.x, this.z, L + 1.5, this._q ||= [], this.gy);
    for (const o of list) {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw), loc = (x, z) => { x -= this.x; z -= this.z; return [c * x - s * z, s * x + c * z]; }, wrl = (x, y) => [this.x + c * x + s * y, this.z - s * x + c * y];
      if (o.t) { if (this.thin && o.r < .35) continue; const [x, y] = loc(o.x, o.z), qx = clamp(x, -L, L), qy = clamp(y, -B, B), dx = qx - x, dy = qy - y, d = Math.hypot(dx, dy); if (d >= o.r) continue; if (d > 1e-4) { const n = [dx / d, dy / d], p = wrl(qx, qy); this.impulse(p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1], o.r - d); } else { const ex = L - Math.abs(x), ey = B - Math.abs(y), n = ex < ey ? [-Math.sign(x), 0] : [0, -Math.sign(y)], p = wrl(x, y); this.impulse(p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1], Math.min(ex, ey) + o.r); } continue; }
      let [ax, ay] = loc(o.x0, o.z0), [bx, by] = loc(o.x1, o.z1), t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay; let ok = true;
      for (const [p, q] of [[-dx, ax + L], [dx, L - ax], [-dy, ay + B], [dy, B - ay]]) { if (Math.abs(p) < 1e-9) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } } if (!ok || t0 >= t1) continue;
      const len = Math.hypot(dx, dy) || 1; let nx = -dy / len, ny = dx / len, dist = -(ax * nx + ay * ny); if (dist < 0) { nx = -nx; ny = -ny; dist = -dist; } const ext = L * Math.abs(nx) + B * Math.abs(ny); let depth = ext - dist; const mx = ax + dx * (t0 + t1) / 2, my = ay + dy * (t0 + t1) / 2;
      /* najkrótsza droga wyjścia: prostopadle do ściany albo wzdłuż osi auta (koniec ściany) */
      const x1 = Math.max(ax, bx) + L, x2 = L - Math.min(ax, bx), y1 = Math.max(ay, by) + B, y2 = B - Math.min(ay, by), ex = Math.min(x1, x2), ey = Math.min(y1, y2);
      if (Math.min(ex, ey) < depth) { if (ex < ey) { depth = ex; nx = x1 < x2 ? 1 : -1; ny = 0; } else { depth = ey; nx = 0; ny = y1 < y2 ? 1 : -1; } } if (depth <= 0) continue; const p = wrl(mx, my); this.impulse(p[0], p[1], c * nx + s * ny, -s * nx + c * ny, Math.min(depth, .5));
    }
  }
}
/* prostokąt–prostokąt: zwraca [głębokość, nx, nz (od B do A), px, pz] albo null */
export function obb(a, b) {
  const ca = Math.cos(a.yaw), sa = Math.sin(a.yaw), cb = Math.cos(b.yaw), sb = Math.sin(b.yaw), dx = a.x - b.x, dz = a.z - b.z; let best = 1e9, N = null;
  for (const [x, z] of [[ca, -sa], [sa, ca], [cb, -sb], [sb, cb]]) { const ra = a.hl * Math.abs(ca * x - sa * z) + a.hw * Math.abs(sa * x + ca * z), rb = b.hl * Math.abs(cb * x - sb * z) + b.hw * Math.abs(sb * x + cb * z), d = dx * x + dz * z, o = ra + rb - Math.abs(d); if (o <= 0) return null; if (o < best) { best = o; const s = d < 0 ? -1 : 1; N = [x * s, z * s]; } }
  let px = 0, pz = 0, n = 0; for (const [p, q] of [[a, b], [b, a]]) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), c2 = Math.cos(q.yaw), s2 = Math.sin(q.yaw); for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = p.x + c * p.hl * u + s * p.hw * v, z = p.z - s * p.hl * u + c * p.hw * v, X = x - q.x, Z = z - q.z; if (Math.abs(c2 * X - s2 * Z) < q.hl + .05 && Math.abs(s2 * X + c2 * Z) < q.hw + .05) { px += x; pz += z; n++; } } }
  return [best, N[0], N[1], n ? px / n : (a.x + b.x) / 2, n ? pz / n : (a.z + b.z) / 2];
}
