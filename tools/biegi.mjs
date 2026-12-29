// Szuka krążenia między biegami u wszystkich aut: AUTA=laguna,maluch sh tools/stery.sh biegi.mjs
import { Car, SPECS } from '../src/physics.js';
let NACH = 0, W0 = 0; const W = { surface: () => 0, height: (x) => x * NACH, query: (x, z, r, q) => { q.length = 0; return q; }, grade: () => NACH }, dt = 1 / 60;
const G = { stały: g => () => g, 'pulsowanie W': (g, o) => t => t % o < o * .55 ? g : 0, 'do prędkości': v => (t, c) => c.kmh < v ? 1 : 0 };
const auta = process.env.AUTA ? process.env.AUTA.split(',') : Object.keys(SPECS).filter(k => !SPECS[k].elek && SPECS[k].gears.length > 1);
let razem = 0, zle = new Map(), pierwsze = '';
for (const k of auta) for (const n of [0, .06]) for (const mokro of [0, 1]) for (const [op, f] of [...[.2, .3, .4, .5, .6, .7, .85, 1].map(g => ['gaz ' + g, G.stały(g)]), ...[.5, 1, 2].map(o => ['W co ' + o + ' s', G['pulsowanie W'](1, o)]), ...[15, 25, 35, 50].map(v => ['trzyma ' + v, G['do prędkości'](v)])]) {
  NACH = n; const c = new Car(SPECS[k], W); c.place(0, 0, 0, 0); const h = []; let g = c.gear;
  for (let t = 0; t < 24; t += dt) { c.update(dt, { thr: f(t, c), brk: 0, st: 0, hb: 0, analog: true }, mokro, 0); if (c.gear !== g) { h.push([t, g, c.gear]); g = c.gear; } }
  let p = 0; for (let i = 1; i < h.length; i++) if (h[i][2] === h[i - 1][1] && h[i][0] - h[i - 1][0] < 4) p++; if (p > 2) { razem++; zle.set(k, (zle.get(k) || 0) + 1); if (!pierwsze || k === 'laguna' && !pierwsze.startsWith('laguna')) pierwsze = `${k}, ${op}, nachylenie ${n * 100}%, ${mokro ? 'mokro' : 'sucho'}: powrotów ${p} w 40 s; ` + h.slice(0, 10).map(q => `${q[0].toFixed(1)}s ${q[1]}→${q[2]}`).join(' '); } }
console.log('aut', auta.length, 'przypadków z krążeniem', razem, 'z', auta.length * 90); console.log(pierwsze); console.log([...zle].sort((a, b) => b[1] - a[1]).slice(0, 14).join(' | '));
