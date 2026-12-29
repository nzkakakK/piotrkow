// Dobiera silnik, opór, przełożenie i hamulce aut do osiągów z tabeli KAT w src/physics.js: sh tools/stery.sh kalibruj.mjs
import { Car, SPECS, KAT, WER, wersja, TEMPO, HAM, zastroj } from '../src/physics.js';
const W = { surface: () => 0, height: () => 0, query: (x, z, r, q) => { q.length = 0; return q; }, grade: () => 0 }, I = { thr: 0, brk: 0, st: 0, hb: 0, analog: true }, dt = 1 / 60;
const mk = k => { const c = new Car(SPECS[k], W); c.bezEsp = !!SPECS[k].bezEsp; c.place(0, 0, 0, 0); return c; };
const t100 = (k, m = 60) => { const c = mk(k); for (let t = 0; t < m; t += dt) { c.update(dt, { ...I, thr: 1 }, 0, 0); if (c.kmh > 100) return t; } return m; };
const vmax = (k, v0) => { const c = mk(k); c.u = v0 / 3.6 * .97; for (const w of c.wh) w.om = c.u / c.sp.r; c.gear = c.sp.gears.length; for (let t = 0; t < 40; t += dt) c.update(dt, { ...I, thr: 1 }, 0, 0); return c.kmh; };
const ham = k => { const c = mk(k); c.u = 100 / 3.6; for (const w of c.wh) w.om = c.u / c.sp.r; c.gear = c.sp.gears.length; for (let t = 0; t < 12 && c.speed > .3; t += dt) c.update(dt, { ...I, brk: 1 }, 0, 0); return Math.abs(c.x); };
const out = {}, W_ = {}; for (const t in WER) WER[t].forEach((w, i) => { const k = t + '#' + (i + 1); SPECS[k] = wersja(t, i + 1); W_[k] = [0, w[2], w[3], KAT[t][3]]; }); /* TYLKO=wzór liczy same pasujące */
for (const k of Object.keys({ ...KAT, ...W_ })) { if (process.env.TYLKO && !new RegExp(process.env.TYLKO).test(k)) continue; const S = SPECS[k], [, t0, vm, dh] = KAT[k] || W_[k], cel = k === 'maluch' ? 25 : S.elek ? t0 * .9 : t0 * TEMPO, st = S.gears.at(-1); const usta = f => { S.fd = f * S.red * Math.PI / 30 * S.r / (vm / 3.6) / st; }; usta(S.elek ? .95 : S.petrol ? .93 : .88); let a = .4, b = 8;
  for (let r = 0; r < 4; r++) { a = .4; b = 4; for (let i = 0; i < 13; i++) { S.pw = (a + b) / 2; t100(k) > cel ? a = S.pw : b = S.pw; } if (S.pw > 3.9) { /* ogranicza przyczepność, nie silnik: najmniejsza moc, która daje prawie to samo */ const naj = t100(k); a = .4; b = 4; for (let i = 0; i < 11; i++) { S.pw = (a + b) / 2; t100(k) > naj * 1.03 ? a = S.pw : b = S.pw; } S.pw = b; } let c0 = .2, c1 = 9; for (let i = 0; i < 11; i++) { S.cda = (c0 + c1) / 2; vmax(k, vm) > vm ? c0 = S.cda : c1 = S.cda; } }
  a = 1000; b = 14000; for (let i = 0; i < 11; i++) { S.brake = (a + b) / 2; ham(k) > dh * HAM ? a = S.brake : b = S.brake; }
  out[k] = [+S.pw.toFixed(3), +S.cda.toFixed(3), +S.fd.toFixed(3), Math.round(S.brake)]; console.log(k, JSON.stringify(out[k]), t100(k).toFixed(1), cel.toFixed(1), vmax(k, vm).toFixed(0), vm, ham(k).toFixed(0), (dh * HAM).toFixed(0)); }
import('node:fs').then(f => process.env.ZAPIS && f.writeFileSync(process.env.ZAPIS, JSON.stringify(out)));
console.log('KAL ' + JSON.stringify(out).slice(1, -1).replace(/"/g, ''));
