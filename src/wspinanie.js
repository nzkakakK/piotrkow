// Wspinanie: niski murek pokonuje się kolanem, wyższy trzeba złapać rękami i się podciągnąć. Klawisz skoku przy krawędzi sam wybiera sposób.
import { clamp, wrap } from './core.js';
const ez = t => t * t * (3 - 2 * t), key = (t, k) => { if (t <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (t <= k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ez((t - k[i - 2]) / (k[i] - k[i - 2])); return k[k.length - 1]; };
const MIN = .3, KOLANO = 1.12, WSPOR = 1.62, MAX = 2.45;
const gora = o => o.top ?? o.hi ?? o.h;
export function createWspinanie({ world, foot, motion, audio, view }) {
  const q = [], q2 = []; let na = false, held = false, W = null;
  const rzut = (o, x, z) => { const vx = o.x1 - o.x0, vz = o.z1 - o.z0, t = clamp(((x - o.x0) * vx + (z - o.z0) * vz) / (vx * vx + vz * vz || 1), 0, 1); return [o.x0 + vx * t, o.z0 + vz * t]; };
  /* krawędź przed postacią, na którą da się wejść */
  function szukaj(yaw = foot.yaw) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), L = []; let mur = 9;
    for (const f of world.krawedzie || []) { const k = f(foot); if (k) L.push({ ...k, d: Math.hypot(k.x - foot.x, k.z - foot.z) }); }
    for (const o of world.query(foot.x, foot.z, 1.5, q, foot.y)) { if (o.t || o.off) continue; const [x, z] = rzut(o, foot.x, foot.z), d = Math.hypot(x - foot.x, z - foot.z), top = gora(o); if (d > 1.7 || d > .05 && ((x - foot.x) * fx + (z - foot.z) * fz) / d < .4) continue; if (!(top > 0) || top - foot.y > MAX) { mur = Math.min(mur, d); continue; } if (top - foot.y > MIN) L.push({ x, z, top, d, po: o.po }); }
    L.sort((a, b) => a.d - b.d); const k = L[0]; if (!k || k.d > .95 || mur < k.d + .3) return null;
    /* druga ściana tego samego murka daje jego grubość */
    let gr = k.w || 0; if (!gr) for (const b of L) if (b !== k && Math.abs(b.top - k.top) < .06 && b.d - k.d > .08 && b.d - k.d < .75) { gr = b.d - k.d; break; } const w = gr ? gr / 2 : k.po ? .42 : .1, nx = k.d > .05 ? (k.x - foot.x) / k.d : fx, nz = k.d > .05 ? (k.z - foot.z) / k.d : fz, X = k.x + nx * w, Z = k.z + nz * w;
    for (const o of world.query(X, Z, .5, q2, k.top)) { if (!o.t && gora(o) < k.top + .4) continue; const [x, z] = o.t ? [o.x, o.z] : rzut(o, X, Z); if (Math.hypot(x - X, z - Z) < .2 + (o.r || 0)) return null; }
    return { x: X, z: Z, top: k.top, nx, nz, d: k.d, dh: k.top - foot.y };
  }
  function start(k) {
    const typ = k.dh < KOLANO ? 'kolano' : k.dh < WSPOR ? 'wspor' : 'podciag'; W = { typ, t: 0, d: typ === 'kolano' ? .72 + k.dh * .24 : typ === 'wspor' ? 1.45 : 2.25, x0: foot.x, z0: foot.z, y0: foot.y, k, yaw: Math.atan2(k.nx, k.nz), dzw: 0 };
    /* przed murkiem ciało zatrzymuje się o pół stopy od ściany */ const s = Math.max(0, k.d - .3); W.xs = foot.x + k.nx * s; W.zs = foot.z + k.nz * s; foot.v = 0; foot.vy = 0; motion.J.air = false; motion.J.t = -1; motion.J.land = 0; motion.J.held = true; motion.wsp = { c: typ, p: 0 };
  }
  return {
    get on() { return !!W; }, get na() { return na; }, szukaj, stop() { W = null; motion.wsp = null; },
    /* podłoga na murku albo na niskim dachu; pytamy tylko wtedy, gdy postać jest nad ziemią */
    podloga(x, z, y) { na = false; if (y < .25) return 0; let b = 0; for (const o of world.query(x, z, 7, q2, y - 1.4)) { if (o.t || o.off) continue; const g = gora(o); if (!(g > .2) || g > y + .42 || g < b) continue; const [px, pz] = rzut(o, x, z); if (Math.hypot(px - x, pz - z) < .3 || o.po && world.inPoly(x, z, o.po)) b = g; } na = b > .2; return b; },
    /* czy przeszkoda leży już pod nogami */ pod: o => !o.t && gora(o) <= foot.y + .32 && gora(o) > 0,
    klawisz(chce, wolno) { const nowy = chce && !held; held = chce; if (W || !wolno || !(nowy || chce && motion.air && foot.vy < 2.4)) return false; const k = szukaj(); if (!k) return false; start(k); return true; },
    krok(dt) {
      const w = W, k = w.k; w.t += dt; const u = Math.min(1, w.t / w.d); let y, f, a; if (w.typ === 'kolano') { a = key(u, [0, 0, .22, 1]); f = key(u, [.3, 0, .84, 1]); y = key(u, [.1, 0, .34, .16, .7, 1]) * k.dh; } else if (w.typ === 'wspor') { a = key(u, [0, 0, .16, 1]); f = key(u, [.5, 0, .9, 1]); y = key(u, [0, 0, .12, -.02, .3, .05, .56, .62, .84, 1]) * k.dh; } else { const h = Math.max(0, k.dh - 2.0); a = key(u, [0, 0, .14, 1]); f = key(u, [.62, 0, .93, 1]); y = u < .34 ? key(u, [.1, 0, .2, h]) : key(u, [.36, h, .64, k.dh - .66, .74, k.dh - .5, .92, k.dh]); }
      const sx = w.x0 + (w.xs - w.x0) * a, sz = w.z0 + (w.zs - w.z0) * a; foot.x = sx + (k.x - w.xs) * f; foot.z = sz + (k.z - w.zs) * f; foot.y = w.y0 + y; foot.yaw += wrap(w.yaw - foot.yaw) * Math.min(1, dt * 14); foot.v = 0; foot.vy = 0; motion.wsp = { c: w.typ, p: Math.min(.999, u) };
      const dz = w.typ === 'kolano' ? [.2, .62, .9] : w.typ === 'wspor' ? [.15, .6, .9] : [.2, .7, .92]; while (w.dzw < 3 && u > dz[w.dzw]) { audio.step(w.dzw ? 1 : 0); w.dzw++; } if (w.typ === 'podciag' && u > .19 && !w.wst) { w.wst = 1; view.shake = Math.min(1, view.shake + .05); }
      if (u >= 1) { foot.x = k.x; foot.z = k.z; foot.y = k.top; na = true; W = null; motion.wsp = null; }
    },
  };
}
