// Kiedy piszczą opony: poślizg słyszalny w zwykłej jeździdzie na klawiaturze (gaz i skręt zero-jedynkowe)
import { Car, SPECS } from '../src/physics.js';
const W = { surface: () => 0, height: () => 0, query: () => [] }, dt = 1 / 60;
const g = s => Math.max(0, Math.min(1, s * 1.15 - .08));
for (const k in SPECS) { const t = (v, thr, brk, st, hb, n = 150) => { const b = new Car(SPECS[k], W); b.u = v / 3.6; for (const q of b.wh) q.om = b.u / b.sp.r; b.gear = v < 25 ? 1 : v < 50 ? 2 : v < 80 ? 3 : 4; b.gear = Math.min(b.gear, b.sp.gears.length); let s = 0, m = 0; for (let i = 0; i < n; i++) { b.update(dt, { thr, brk, st, hb }, 0, 0); s += g(b.skid); m = Math.max(m, g(b.skid)); } return (s / n).toFixed(2) + '/' + m.toFixed(2); };
  console.log(k.padEnd(10), 'start', t(0, 1, 0, 0), '| skręt 30', t(30, .3, 0, 1), '50', t(50, .4, 0, 1), '50 pół', t(50, .4, 0, .5), '80', t(80, .5, 0, 1), '80 pół', t(80, .5, 0, .5), '| gaz+skręt 40', t(40, 1, 0, 1), '| ham 50', t(50, 0, 1, 0, false, 80), 'ham pół', t(80, 0, .5, 0, false, 80), '| ręczny', t(50, 0, 0, 1, true, 80)); }
