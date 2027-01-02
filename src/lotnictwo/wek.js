// Rachunek na wektorach i kwaternionach dla lotnictwa. Bez zależności od grafiki.
// Świat: x wschód, y góra, z południe. Kadłub: x do przodu, y w górę, z na prawe skrzydło.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
/* kwaternion [x, y, z, w]: obrót z układu kadłuba do świata */
export function doSwiata(q, v) { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; }
export const doKadluba = (q, v) => doSwiata([-q[0], -q[1], -q[2], q[3]], v);
export const mnoz = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const norm = q => { const l = 1 / Math.hypot(...q); return q.map(v => v * l); };
/* obrót o wektor kąta zapisany w układzie kadłuba */
export function obroc(q, r) { const a = len(r); if (a < 1e-12) return q; const s = Math.sin(a / 2) / a; return norm(mnoz(q, [r[0] * s, r[1] * s, r[2] * s, Math.cos(a / 2)])); }
/* kurs (yaw jak w reszcie gry: 0 na wschód, rośnie w lewo), pochylenie (nos w górę) i przechylenie (prawe skrzydło w dół) */
export function zKatow(yaw, pitch = 0, roll = 0) { const o = (i, a) => { const q = [0, 0, 0, Math.cos(a / 2)]; q[i] = Math.sin(a / 2); return q; }; return norm(mnoz(mnoz(o(1, yaw), o(2, pitch)), o(0, roll))); }
export function katy(q) { const f = doSwiata(q, [1, 0, 0]), u = doSwiata(q, [0, 1, 0]), r = doSwiata(q, [0, 0, 1]); return { yaw: Math.atan2(-f[2], f[0]), pitch: Math.asin(clamp(f[1], -1, 1)), roll: Math.atan2(-r[1], u[1]) }; }
export function qlerp(a, b, t) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return norm(a.map((v, i) => v + (b[i] * s - v) * t)); }
