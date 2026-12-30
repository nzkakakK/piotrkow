// Szlabany w miejscach znanych z mapy: podnoszą się przed wolno jadącym autem, a uderzone z rozpędu pękają
import { T, build, mat4, lerp, clamp } from './core.js';
import LISTA from './szlabany.json';
const box = (w, h, d) => new T.BoxGeometry(w, h, d);
/* ramię w pasy od osi obrotu wzdłuż x; pęka za pierwszym polem, kikut z przeciwwagą zostaje */
export const ramie = L => { const n = Math.max(3, Math.round(L / .6)), p = i => [box(L / n, .09, .06), mat4((i + .5) * L / n, 0, 0), i % 2 ? '#d0201a' : '#f4f2ec'], l = Array.from({ length: n }, (_, i) => p(i)); return { kikut: build([l[0], [box(.7, .3, .12), mat4(-.4, 0, 0), '#5a5f62'], [box(.05, .16, .05), mat4(L / n + .02, .02, 0, 0, 0, .5), '#d9c49a']]), reszta: build(l.slice(1)) }; };
/* para siatek w grupie `A` i przeszkoda, którą rozbija auto; zwraca sterownik */
export function lamane(world, A, L, seg, br) {
  const g = ramie(L), k = new T.Mesh(g.kikut, world.cm), m = new T.Mesh(g.reszta, world.cm); k.castShadow = m.castShadow = true; A.add(k, m);
  const o = world.segs(null, seg[0], seg[1], 1.3, { br, off: true, bryla: () => { m.updateWorldMatrix(true, false); m.visible = false; return { geo: m.geometry, mat: m.material, m: m.matrixWorld.clone() }; } }), q = { o, zl: false, ustaw(zamk) { q.zl = !m.visible; o.off = q.zl || !zamk; }, napraw() { m.visible = true; q.zl = false; } }; return q;
}
export function createSzlabany(world, dod = []) {
  const S = [...LISTA, ...dod].map(([x, z, a, w]) => {
    const dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx, L = w + .5, px = x + nx * (w / 2 + .45), pz = z + nz * (w / 2 + .45), P = new T.Group(), A = new T.Group(); P.position.set(px, 0, pz); P.rotation.y = Math.atan2(nz, -nx); A.position.set(0, .98, 0); P.add(A);
    const b = new T.Mesh(build([[box(.34, 1.1, .34), mat4(0, .55, .22), '#e8a020'], [box(.36, .1, .36), mat4(0, 1.12, .22), '#3a3f42'], [box(.1, .9, .1), mat4(L - .1, .45, .1), '#8d9396'], [box(.16, .16, .05), mat4(0, .8, .41), '#d0201a', .4]]), world.cm); b.castShadow = true; P.add(b); world.root.add(P);
    world.post(null, px, pz, .24, { br: 'szlabanS', bryla: () => { b.updateWorldMatrix(true, false); b.visible = A.visible = false; r.off = 1; q.o.off = true; return { geo: b.geometry, mat: b.material, m: b.matrixWorld.clone() }; }, after() { r.slup = this; } });
    const q = lamane(world, A, L, [[px, pz], [px - nx * L, pz - nz * L]], 'szlaban'), r = { x, z, dx, dz, P, A, b, q, k: 0, t: 0 }; return r;
  });
  const zyje = c => c && !c.czekaBr && Math.abs(c.v ?? c.u ?? 0) < 60;
  return { list: S, update(dt, P, cars) {
    for (const s of S) {
      const d = Math.hypot(P.x - s.x, P.z - s.z); s.P.visible = d < 260 && !!world.cellAt(s.x, s.z)?.on; if (d > 300) { if (s.q.zl || s.off) { s.q.napraw(); s.off = 0; s.b.visible = s.A.visible = true; if (s.slup) s.slup.off = false, s.slup = null; } continue; }
      if (s.off) continue; let want = 0; if (P.car && d < 9.5 && Math.abs(P.u) < 8.5) want = 1; if (!want) for (const c of cars) if (zyje(c) && Math.abs(c.x - s.x) < 17 && Math.abs(c.z - s.z) < 17) { want = 1; break; }
      if (want) s.t = 2.5; else s.t -= dt; s.k = clamp(s.k + (s.t > 0 ? dt : -dt) / 1.5, 0, 1); s.A.rotation.z = lerp(.01, 1.42, s.k * s.k * (3 - 2 * s.k)); s.q.ustaw(s.k < .45);
    }
  } };
}
