// Czy fizyka daje to samo przy różnej liczbie klatek na sekundę. Ten sam manewr przy 30, 60, 144 klatkach i przy nierównych. sh tools/stery.sh klatki.mjs, AUTA=laguna,maluch
import { Car, SPECS } from '../src/physics.js';
const auta = (process.env.AUTA || 'laguna,e90,maluch,suv').split(','), KL = { 60: () => 1 / 60, 30: () => 1 / 30, 144: () => 1 / 144, nier: (s => () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296 < .2 ? 1 / 30 : 1 / 60))(7) };
const swiat = (gora, naw) => ({ surface: () => 0, height: gora || (() => 0), grade: () => 0, query: (x, z, r, q) => { q.length = 0; return q; }, nawierzchnia: naw || (() => null) });
const I = (thr, brk, st, hb = 0) => ({ thr, brk, st, hb, analog: true });
/* każdy manewr: ustawienie, sterowanie w funkcji czasu, koniec i wynik */
const MAN = {
  'rozpęd 0-100': { v: 0, f: () => I(1, 0, 0), k: (c, t) => c.u > 27.78 || t > 45, w: (c, t) => t, j: 's' },
  'hamowanie 100-0 sucho': { v: 100, f: () => I(0, 1, 0), k: c => c.u < .3, w: c => Math.abs(c.x), j: 'm' },
  'hamowanie 80-0 mokro': { v: 80, wet: 1, f: () => I(0, 1, 0), k: c => c.u < .3, w: c => Math.abs(c.x), j: 'm' },
  'zmiana pasa 80, znos': { v: 80, f: (c, t) => I(.25, 0, t < 2 ? .3 * Math.sin(t * Math.PI) : 0), k: (c, t) => t > 4, w: c => Math.hypot(c.z, 0), j: 'm' },
  'zakręt, pełny skręt 60': { v: 60, f: () => I(.3, 0, .6), k: (c, t) => t > 3, w: c => c.yaw * 57.3, j: '°' },
  'ręczny 60': { v: 60, f: (c, t) => t < 1 ? I(0, 0, .8, 1) : I(0, 0, 0), k: (c, t) => t > 4 || c.speed < .4, w: c => c.yaw * 57.3, j: '°' },
  'garb 12 cm, 40': { v: 40, g: x => x > 20 && x < 24 ? .12 * Math.sin((x - 20) / 4 * Math.PI) ** 2 : 0, f: () => I(.2, 0, 0), k: (c, t) => c.x > 45 || t > 9, w: (c, t, m) => m.ug * 100, j: 'cm ugięcia' },
  'toczenie 100, 10 s': { v: 100, f: () => I(0, 0, 0), k: (c, t) => t > 10, w: c => c.u * 3.6, j: 'km/h' },
};
let zle = 0; for (const k of auta) for (const m in MAN) { const M = MAN[m], w = {}; for (const q in KL) { const dt0 = KL[q], W = swiat(M.g), c = new Car(SPECS[k], W); c.place(0, 0, 0); c.u = M.v / 3.6; if (c.odpal) c.odpal(); for (const o of c.wh) o.om = c.u / (c.sp.r || .32); let t = 0; const x = { ug: 0 }; while (!M.k(c, t) && t < 60) { const dt = dt0(); c.update(dt, M.f(c, t), M.wet || 0, 0); t += dt; x.ug = Math.max(x.ug, Math.abs(c.heave)); } w[q] = M.w(c, t, x); }
  const o = w[60], r = Math.max(...Object.values(w).map(v => Math.abs(v - o))), gr = Math.max(Math.abs(o) * .04, M.j === '°' ? 5 : M.j === 'm' ? .8 : M.j === 's' ? .15 : .8), zl = !(r <= gr); if (zl) zle++; console.log(zl ? 'ŹLE' : '   ', k.padEnd(8), m.padEnd(26), Object.entries(w).map(([a, v]) => `${a}: ${v.toFixed(2)}`).join('  '), M.j); }
console.log('błędów', zle); process.exitCode = zle ? 1 : 0;
