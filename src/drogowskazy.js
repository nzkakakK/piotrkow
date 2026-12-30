// Tablice kierunkowe na A1 i S8: 400 m przed zjazdem zapowiedź, przy zjeździe tablica ze strzałkami. Na autostradzie niebieskie, na ekspresowej zielone
import { T, build, mat4, std, canvas, tex } from './core.js';
const A1 = '#1c4fa0', S8 = '#0f6b3c', CELL = 400;
/* [x, z rozwidlenia, barwa, węzeł, w prawo: miejscowości i numery, prosto: miejscowości i numery] */
const T0 = [
  [-1802, 105, A1, 'Piotrków Tryb. Południe', ['Bełchatów', 'Piotrków Tryb.'], ['74'], ['Częstochowa', 'Katowice'], ['A1']],
  [-2047, 1422, A1, 'Piotrków Tryb. Południe', ['Bełchatów', 'Piotrków Tryb.'], ['74'], ['Łódź', 'Warszawa'], ['A1', 'S8']],
  [-1459, -1583, A1, 'Piotrków Tryb. Zachód', ['Warszawa'], ['S8'], ['Łódź', 'Gdańsk'], ['A1']],
  [-1397, -2354, A1, 'Piotrków Tryb. Zachód', ['Warszawa'], ['S8'], ['Częstochowa', 'Katowice'], ['A1']],
  [-1078, -2379, S8, 'Piotrków Tryb. Zachód', ['Łódź', 'Gdańsk'], ['A1'], ['Częstochowa', 'Katowice'], ['A1']],
  [340, -2755, S8, 'Piotrków Tryb. Północ', ['Piotrków Tryb.', 'Tuszyn'], ['12', '91'], ['Warszawa'], ['S8']],
  [748, -2754, S8, 'Piotrków Tryb. Północ', ['Piotrków Tryb.', 'Tuszyn'], ['12', '91'], ['Łódź', 'Katowice'], ['A1']],
  [3944, -2926, S8, '', ['Piotrków Tryb.'], [], ['Warszawa'], ['S8']],
  [4125, -2932, S8, '', ['Piotrków Tryb.'], [], ['Łódź', 'Katowice'], ['A1']],
];
export function createDrogowskazy(world) {
  const { edges, GW } = world, N = GW.nodes, L = [];
  for (const t of T0) { let n = -1, bd = 30; for (const e of edges) if (e.cl === 6 && e.w > 6.5) { const q = N[e.b], d = Math.hypot(q[0] - t[0], q[1] - t[1]); if (d < bd) { bd = d; n = e.b; } } if (n < 0) continue;
    /* cofamy się wzdłuż jezdni od rozwidlenia */
    for (const [cofnij, zap] of [[70, 0], [400, 1]]) { let d = cofnij, k = n, p = null; for (let g = 0; g < 12; g++) { const e = edges.find(q => q.cl === 6 && q.w > 6.5 && q.b === k); if (!e) break; if (e.L < d) { d -= e.L; k = e.a; continue; } let s = e.L - d, i = 1; while (i < e.s.length - 1 && e.s[i] < s) i++; const a = e.p[i - 1], b = e.p[i], l = e.s[i] - e.s[i - 1] || 1, f = (s - e.s[i - 1]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; p = { x: a[0] + (b[0] - a[0]) * f - dz * (e.w / 2 + 6.3), z: a[1] + (b[1] - a[1]) * f + dx * (e.w / 2 + 6.3), dx, dz }; break; } if (p) L.push({ ...p, t, zap }); } }
  const slupy = build([...[-1.9, 1.9].flatMap(x => [[new T.BoxGeometry(.16, 6.3, .16), mat4(x, 3.15, -.14), '#9aa1a5'], [new T.BoxGeometry(.5, .3, .5), mat4(x, .12, -.14), '#a9a8a2']]), [new T.BoxGeometry(5.7, 3.86, .06), mat4(0, 4.45, -.035), '#8c9397']]);
  const rysuj = ({ t, zap }) => { const [, , bg, wezel, pr, pn, st, sn] = t, c = canvas(1024, 690), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 690); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, 996, 662, 26); g.stroke(); g.fillStyle = '#fff'; g.textBaseline = 'middle';
    const num = (x, y, l) => { for (const n of l) { g.font = '700 60px Arial,sans-serif'; const w = g.measureText(n).width + 34; g.fillStyle = '#c8201b'; g.beginPath(); g.roundRect(x, y - 40, w, 80, 9); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(n, x + w / 2, y + 3); x += w + 18; } g.textAlign = 'left'; };
    const strz = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -78); g.lineTo(46, -14); g.lineTo(17, -14); g.lineTo(17, 70); g.lineTo(-17, 70); g.lineTo(-17, -14); g.lineTo(-46, -14); g.fill(); g.restore(); };
    g.textAlign = 'left'; let y = 78; if (wezel) { g.font = '600 50px Arial,sans-serif'; g.fillText(wezel, 60, y); if (zap) { g.textAlign = 'right'; g.fillText('400 m', 964, y); g.textAlign = 'left'; } g.fillRect(14, 128, 996, 6); } else if (zap) { g.font = '600 50px Arial,sans-serif'; g.fillText('Zjazd', 60, y); g.textAlign = 'right'; g.fillText('400 m', 964, y); g.textAlign = 'left'; g.fillRect(14, 128, 996, 6); }
    const blok = (y0, n, m, a) => { strz(108, y0 + 100, a); g.font = '700 82px Arial,sans-serif'; m.forEach((q, i) => g.fillText(q, 210, y0 + (m.length > 1 ? 58 + i * 92 : 100), 560)); num(800, y0 + (m.length > 1 ? 58 : 100), n.slice(0, 1)); if (n[1]) num(800, y0 + 152, n.slice(1)); }; blok(142, sn, st, 0); g.fillStyle = '#fff'; g.fillRect(14, 398, 996, 6); blok(424, pn, pr, .72); return c; };
  const w = (C, x, z) => Math.floor(x / CELL) === C.i && Math.floor(z / CELL) === C.j;
  world.hooks.push({ add(C) { for (const q of L) { if (!w(C, q.x, q.z)) continue; const a = Math.atan2(-q.dx, -q.dz), y = 0; world.inst(C, slupy, world.cm, [[q.x, y, q.z, a]], 420, { cien: 90 }); const m = tex(rysuj(q), { an: 8, clamp: true }), M = std({ map: m, roughness: .5 }, { key: 'drogowskaz', snow: .1, emis: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*.4+.02);' }), g = new T.PlaneGeometry(5.5, 3.7).applyMatrix4(new T.Matrix4().makeRotationY(a).setPosition(q.x, y + 4.45, q.z)); world.mesh(C, g, M, 520, false); C.own.push(m, M); for (const s of [-1.9, 1.9]) world.post(C, q.x - q.dz * s, q.z + q.dx * s, .14); } } });
  return { L };
}
