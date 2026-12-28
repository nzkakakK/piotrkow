// Pomiar wpływu uszkodzeń na jazdę bez grafiki (zbudowane przez esbuild, uruchamia tools/szkody.sh)
import { Car, SPECS } from '../src/physics.js';
const W = { surface: () => 0, height: () => 0, query: () => [] }, dt = 1 / 60;
const st = { sprawny: () => {}, 'silnik 0.4': d => { d.eng = .4; }, 'silnik 0.2': d => { d.eng = .2; }, 'silnik 0': d => { d.eng = 0; }, 'opona PP': d => { d.flat[1] = 1; }, 'zawieszenie LP': d => { d.bend[0] = .8; }, wrak: d => { d.eng = .2; d.flat = [1, 0, 1, 0]; d.bend = [1, .3, .5, 0]; } };
for (const k of ['laguna', 'autobus']) for (const [n, f] of Object.entries(st)) {
  const mk = u => { const c = new Car(SPECS[k], W); c.dmg.n = 1; f(c.dmg); c.u = u; for (const w of c.wh) w.om = u / c.sp.r; if (u) c.gear = Math.min(4, c.sp.gears.length); return c; };
  const a = mk(0); let t = 0, t100 = 0; while (t < 40) { a.dmg.eng = Math.max(a.dmg.eng, n === 'wrak' || n === 'silnik 0.2' ? .2 : 0); a.update(dt, { thr: 1, brk: 0, st: 0 }, 0, 0); t += dt; if (!t100 && a.kmh > 80) t100 = t; }
  const b = mk(22); let m = 0; while (b.u > .1 && m++ < 2000) b.update(dt, { thr: 0, brk: 1, st: 0 }, 0, 0); const p = mk(20); for (let i = 0; i < 120; i++) p.update(dt, { thr: .4, brk: 0, st: 0 }, 0, 0);
  const l = mk(20); let g = 0; for (let i = 0; i < 150; i++) { l.update(dt, { thr: .4, brk: 0, st: 1 }, 0, 0); g = Math.max(g, Math.abs(l.ay) / 9.81); }
  console.log(k.padEnd(8), n.padEnd(15), '0-80', t100 ? t100.toFixed(1) : '--', 'vmax', a.kmh.toFixed(0), 'hamowanie 80', b.odo.toFixed(0) + ' m', 'zjazd po 2 s', p.z.toFixed(1) + ' m', 'boczne', g.toFixed(2) + ' g');
}
/* zderzenia: mur na wprost, mur połową przodu, słup, mur pod kątem */
const wall = { 'mur': [{ x0: 5, z0: -6, x1: 5, z1: 6 }], 'mur lewą połową': [{ x0: 5, z0: -6, x1: 5, z1: 0 }], 'słup': [{ t: 1, x: 5, z: .2, r: .2 }], 'mur 30°': [{ x0: 2, z0: 1.4, x1: 12, z1: -4.4 }] };
for (const [n, q] of Object.entries(wall)) for (const v of [25, 50, 80, 120]) { const c = new Car(SPECS.laguna, { ...W, query: () => q }); c.u = v / 3.6; for (const w of c.wh) w.om = c.u / c.sp.r; c.gear = 3; for (let i = 0; i < 90; i++) c.update(dt, { thr: .1, brk: 0, st: 0 }, 0, 0); const d = c.dmg, f = a => a.map(x => x.toFixed(2)).join(' '); console.log(n.padEnd(16), String(v).padStart(3), 'km/h  rogi', f(d.a), ' boki', f(d.b), ' silnik', d.eng.toFixed(2), ' zaw.', f(d.bend), ' opony', d.flat.join(''), ' koszt', d.cost, ' v po', c.kmh.toFixed(0)); }
