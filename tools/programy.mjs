// Programy ośrodka: każde ćwiczenie i poziom istnieje, opony i auta też. sh tools/stery.sh programy.mjs
import { PROGRAMY, PAKIETY } from '../src/programy.js'; import { CWICZENIA } from '../src/szkola.js'; import { OPONY } from '../src/opony.js'; import { TESTY } from '../src/zderzenie.js'; import { SPECS } from '../src/physics.js';
let zle = 0; const e = t => { zle++; console.log('ŹLE', t); };
for (const [k, q] of Object.entries(PROGRAMY)) for (const [id, p, u] of q.l) { if (!CWICZENIA[id]) e(`${k} ${id}`); if (!(p >= 0 && p < 3)) e(`${k} poziom`); if (u?.opony && !OPONY[u.opony]) e(`${k} ${u.opony}`); }
for (const [k, q] of Object.entries(PAKIETY)) for (const [id, v, s] of q.l) { if (!TESTY[id] || !v) e(`${k} ${id}`); if (id === 'auto' && !SPECS[s]) e(`${k} ${s}`); }
console.log('błędów', zle); process.exitCode = zle ? 1 : 0;
