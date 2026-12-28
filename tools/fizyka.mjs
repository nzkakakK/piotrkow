// Pomiar modelu jazdy bez grafiki: node --import ./tools/loader.mjs … (zbudowane przez esbuild)
import { Car, SPECS } from '../src/physics.js';
const W = { surface: () => 0, height: () => 0, query: () => [] };
for (const k in SPECS) {
  const c = new Car(SPECS[k], W), i = { thr: 1, brk: 0, st: 0, hb: false }; let t = 0, t100 = 0, t50 = 0, d = 0; const dt = 1 / 60;
  while (t < 60) { c.update(dt, i, 0, 0); t += dt; if (!t50 && c.kmh >= 50) t50 = t; if (!t100 && c.kmh >= 100) t100 = t; } const vmax = c.kmh; const drift = Math.abs(c.z);
  const brake = (v, w, s) => { const b = new Car(SPECS[k], W); b.u = v / 3.6; for (const q of b.wh) q.om = b.u / b.sp.r; b.gear = Math.min(4, b.sp.gears.length); let n = 0; while (b.u > .1 && n++ < 3000) b.update(dt, { thr: 0, brk: 1, st: 0 }, w, s); return b.odo.toFixed(1); };
  const lat = (v, st, w = 0) => { const b = new Car(SPECS[k], W); b.u = v / 3.6; for (const q of b.wh) q.om = b.u / b.sp.r; b.gear = Math.min(3, b.sp.gears.length); let mx = 0, mb = 0; for (let n = 0; n < 360; n++) { b.update(dt, { thr: b.kmh < v ? .5 : 0, brk: 0, st }, w, 0); mx = Math.max(mx, Math.abs(b.ay)); mb = Math.max(mb, Math.abs(Math.atan2(b.v, b.u))); } return `${(mx / 9.81).toFixed(2)}g beta ${(mb * 57.3).toFixed(0)}° r ${(b.speed / Math.abs(b.w)).toFixed(1)}m v ${b.kmh.toFixed(0)} roll ${(b.roll * 57.3).toFixed(1)}`; };
  const hb = (() => { const b = new Car(SPECS[k], W); b.u = 15; for (const q of b.wh) q.om = b.u / b.sp.r; const y = b.yaw; for (let n = 0; n < 150; n++) b.update(dt, { thr: 0, brk: 0, st: 1, hb: n > 15 }, 0, 0); return ((b.yaw - y) * 57.3).toFixed(0); })();
  const rev = (() => { const b = new Car(SPECS[k], W); for (let n = 0; n < 240; n++) b.update(dt, { thr: 0, brk: 1, st: 0 }, 0, 0); return b.u.toFixed(1); })();
  console.log(k, `0-50 ${t50.toFixed(1)} 0-100 ${t100.toFixed(1)} vmax ${vmax.toFixed(0)} drift ${drift.toFixed(2)} | ham 100 sucho ${brake(100, 0, 0)} mokro ${brake(100, 1, 0)} śnieg ${brake(100, 0, 1)} ham50 ${brake(50, 0, 0)} | 20km/h ${lat(20, 1)} | 60 ${lat(60, 1)} | 110 ${lat(110, 1)} | reczny ${hb}° | wsteczny ${rev}`);
}
