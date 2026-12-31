// Kierowca-automat w ośrodku za WORD-em: każde ćwiczenie jedzie raz dobrze i raz źle. sh tools/stery.sh szkola.mjs, AUTA=laguna,maluch
import { Car, SPECS } from '../src/physics.js';
import { createSzkola, CWICZENIA, nawierzchnia, brzeg, ruchGruntu } from '../src/szkola.js';
import { bot } from '../src/instruktor.js';
const W = { surface: (x, z) => brzeg(x, z) < 0 ? 0 : 11, height: () => 0, grade: () => 0, query: (x, z, r, q) => { q.length = 0; return q; }, nawierzchnia, ruchGruntu }, dt = 1 / 60;
let zle = 0; const ziarno = s => () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296);
const CO = (process.env.CO || Object.keys(CWICZENIA).filter(k => k !== 'teren' && k !== 'dach').join() /* teren i rampę sprawdza teren.mjs */).split(',');
const auta = (process.env.AUTA || 'laguna,e90,maluch,suv,wrxsti').split(',');
for (const k of auta) for (const id of CO) { const w = []; for (const dobry of [1, 0]) for (const poz of dobry ? [0, 1, 2] : [1]) { const l = []; for (let n = 0; n < (id === 'tor' ? 1 : 4); n++) { const s = createSzkola(ziarno(n * 7919 + 13)), c = new Car(SPECS[k], W), M = { r: 0 }; s.zacznij(id, poz, c); let i = 0; for (; i < 60 * 250 && s.S.on; i++) { const u = { hb: 0, analog: true, ...bot(id, c, s.S, dobry, M) }; if (s.S.bezHam) u.brk = u.hb = 0; c.update(dt, u, 0, 0); s.S.B.krok(dt, [c]); s.krok(dt, c, u); } l.push(s.S.wynik); } l.sort((a, b) => a.p - b.p); w.push(l); }
  const sr = l => l.reduce((a, q) => a + q.p, 0) / l.length, [a, b, c, z] = w.map(sr), ok = a >= 75 && b >= 60 && z <= (id === 'szarpak' || id === 'tor' ? 78 : 55) && z < b - 19 && w.flat().every(q => Number.isFinite(q.p)); if (!ok) zle++; console.log((ok ? '    ' : 'ŹLE ') + k.padEnd(8), id.padEnd(8), 'dobrze', [a, b, c].map(q => q.toFixed(0).padStart(3)).join(' '), ' źle', z.toFixed(0).padStart(3), ' |', w[1][0].w.join('; ').slice(0, 130)); }
console.log('błędów', zle); process.exitCode = zle ? 1 : 0;
