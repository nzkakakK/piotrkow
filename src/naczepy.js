// Tiry: własna bryła ciągnika siodłowego i naczepa: sztywna oś z tyłu, sworzeń nad tylnym mostem ciągnika, więc naczepa sama ścina zakręty jak prawdziwa
import * as T from 'three';
import { build, mat4, std } from './core.js';
export const HL = 6.8, HW = 1.27, SWO = 5.3, OS = 7.9;
export const KOL = ['#e9e8e3', '#e9e8e3', '#22427c', '#8c1c1f', '#d8d4c8', '#1f5a3c', '#c9781e', '#5b6266', '#17324f', '#e3c02c'], box = (a, b, c) => new T.BoxGeometry(a, b, c), cyl = new T.CylinderGeometry(.5, .5, .34, 14).rotateX(Math.PI / 2), pias = new T.CylinderGeometry(.27, .27, .36, 10).rotateX(Math.PI / 2);
/* bryła naczepy: plandeka (barwiona) i podwozie; te same siatki stoją też odczepione na placach magazynów */
export const bryly = () => {
  const plandeka = build([[box(13.5, 2.62, 2.5), mat4(0, 2.6, 0), '#fff'], ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4, 5, 6].map(i => [box(.05, 2.5, .02), mat4(-6 + i * 2, 2.6, s * 1.255), '#d9d9d9']))]);
  const L = [[box(13.6, .16, 2.54), mat4(0, 1.22, 0), '#33383b'], [box(13.62, .1, 2.55), mat4(0, 3.95, 0), '#c9cccc'], [box(.1, 2.8, 2.55), mat4(-6.78, 2.6, 0), '#d6d7d5'], [box(.03, 2.6, .03), mat4(-6.85, 2.6, 0), '#4b5052'], [box(.1, 2.8, 2.55), mat4(6.78, 2.6, 0), '#d6d7d5'], [box(11.5, .28, .9), mat4(-.4, 1.0, 0), '#23272a'], [box(.14, .16, 2.4), mat4(-6.6, .62, 0), '#e8e6df'], [box(.06, .16, .34), mat4(-6.68, .62, -.8), '#a01512'], [box(.06, .16, .34), mat4(-6.68, .62, .8), '#a01512'], [box(.5, .45, 2.2), mat4(-6.2, .95, 0), '#1b1e20']];
  for (const s of [-1, 1]) { L.push([box(.12, .95, .12), mat4(3.1, .62, s * .75), '#54595c'], [box(4.6, .12, .05), mat4(1.1, .82, s * 1.2), '#aeb3b5'], [box(4.6, .12, .05), mat4(1.1, .55, s * 1.2), '#aeb3b5'], [box(13.4, .05, .02), mat4(0, 1.33, s * 1.275), '#e4b21a']); for (const x of [-1.3, -2.6, -3.9]) L.push([cyl, mat4(x, .5, s * 1.06), '#141516'], [pias, mat4(x, .5, s * 1.07), '#9ea3a5']); }
  return { plandeka, rama: build(L) };
};
/* sam ruch, bez grafiki: używają go też testy */
const RUCH = {
    podepnij(c) { c.nac = { k: Math.random() * KOL.length | 0, x: 0, z: 0, yaw: c.yaw, hl: HL, hw: HW, t: 'naczepa', kc: Math.random() * 8 | 0 }; c.hl = 3.05; c.hw = 1.25; c.tyl = c.hl + 11; this.ruch(c, true); },
    ruch(c, od) { const o = c.nac, h = c.hl - 1.1, hx = c.x - Math.cos(c.yaw) * h, hz = c.z + Math.sin(c.yaw) * h; if (od) { o.ax = hx - Math.cos(c.yaw) * OS; o.az = hz + Math.sin(c.yaw) * OS; } let dx = hx - o.ax, dz = hz - o.az; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; o.ax = hx - dx * OS; o.az = hz - dz * OS; o.yaw = Math.atan2(-dz, dx); o.x = hx - dx * SWO; o.z = hz - dz * SWO; o.v = c.v; },
};
export function createNaczepy(root, n = 26) {
  if (!root) return { ...RUCH, rysuj() { } }; // test bez grafiki
  const { plandeka, rama } = bryly();
  const m = k => std({ roughness: .6 }, { key: k, vhead: 'attribute vec4 aCol; varying vec3 vKo;', vert: 'vKo=aCol.rgb;', fhead: 'varying vec3 vKo;', color: 'diffuseColor.rgb*=vKo;' + (k === 'naczepa' ? ' diffuseColor.rgb*=.86+.2*vn(vec2(vW.x*2.+vW.z*2.,vW.y*.6));' : '') });
  /* ciągnik: kabina z profilu bocznego, owiewki, krata, szyby, zbiorniki, siodło */
  const prof = (P, w, x = 0) => { const s = new T.Shape(); P.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const g = new T.ExtrudeGeometry(s, { depth: w - .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2, steps: 1 }); g.translate(x, 0, -w / 2 + .06); return g; };
  const kabina = build([[prof([[.95, .95], [2.86, .95], [2.9, 1.75], [2.72, 2.0], [2.42, 3.05], [2.2, 3.2], [.95, 3.2]], 2.42), null, '#fff'], [prof([[.85, 3.2], [2.2, 3.2], [1.95, 3.5], [1.2, 3.86], [.85, 3.9]], 2.2), null, '#fff'], ...[-1, 1].flatMap(s => [[box(.55, 2.7, .07), mat4(.62, 2.3, s * 1.17), '#fff'], [box(2.0, .5, .08), mat4(-.3, .78, s * 1.17), '#e6e6e6'], [box(1.0, .42, .05), mat4(2.35, .62, s * 1.2), '#fff']])]);
  const K = [[box(5.9, .24, .9), mat4(-.1, .92, 0), '#22272a'], [box(.06, 1.0, 2.1), mat4(2.62, 2.54, 0, 0, 0, .28), '#0b1014'], [box(.05, .78, 1.7), mat4(2.93, 1.32, 0), '#17191b'], [box(.2, .5, 2.44), mat4(2.86, .58, 0), '#2a2e31'], [box(.7, .1, 1.9), mat4(2.5, 3.13, 0), '#15181a'], [new T.CylinderGeometry(.5, .5, .12, 18), mat4(-1.9, 1.12, 0), '#0f1112'], [box(.2, .9, .5), mat4(.55, 1.9, -.4), '#3b4043'], [box(.1, .14, 2.3), mat4(-3.0, .72, 0), '#e6e3da']];
  for (let i = 0; i < 5; i++) K.push([box(.03, .05, 1.6), mat4(2.965, 1.05 + i * .14, 0), '#8f979b']);
  for (const s of [-1, 1]) { K.push([box(.06, .24, .46), mat4(2.95, .7, s * .92), '#e9eef0'], [box(.05, .1, .2), mat4(2.93, .5, s * .98), '#d98a1f'], [box(.82, .62, .03), mat4(2.02, 2.42, s * 1.215), '#0b1014'], [box(.1, .5, .24), mat4(2.62, 2.45, s * 1.42), '#1a1d1f'], [box(1.3, .56, .5), mat4(-.35, .75, s * .92), '#9aa1a4'], [box(.05, .16, .34), mat4(-3.05, .74, s * .85), '#a01512']); for (const x of [1.95, -1.75]) K.push([cyl, mat4(x, .5, s * (x > 0 ? 1.05 : .98)), '#141516'], [pias, mat4(x, .5, s * (x > 0 ? 1.07 : 1.0)), '#a5aaac']); K.push([box(1.15, .07, .5), mat4(-1.75, 1.07, s * .95), '#1b1e20']); }
  const KC = ['#e7e6e1', '#b3191d', '#1d4f9c', '#e7e6e1', '#2d3134', '#d9781c', '#3f7f3a', '#e6c21f'].map(k => new T.Color(k));
  const CA = new T.InstancedMesh(kabina, m('kabinaT'), n), CB = new T.InstancedMesh(build(K), m('podwozie'), n); CA.setColorAt(0, KC[0]);
  const A = new T.InstancedMesh(plandeka, m('naczepa'), n), B = new T.InstancedMesh(rama, m('podwozie'), n), M = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), s1 = new T.Vector3(1, 1, 1), kol = KOL.map(k => new T.Color(k)); A.setColorAt(0, kol[0]);
  for (const o of [A, B, CA, CB]) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.visible = false; root.add(o); }
  return {
    ...RUCH,
    rysuj(cars, cam, world, fleet, night, bk) { let i = 0; for (const c of cars) { const o = c.nac; if (!o || i >= n) continue; if (Math.abs(o.x - cam.x) > 420 || Math.abs(o.z - cam.z) > 420) continue; const f = world.height(o.x + Math.cos(o.yaw) * 5, o.z - Math.sin(o.yaw) * 5, c.y + .6), t = world.height(o.ax, o.az, c.y + .6); o.y = (f + t) / 2; o.p = Math.atan2(f - t, 7.6); e.set(0, o.yaw, o.p, 'YZX'); M.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e), s1); A.setMatrixAt(i, M); B.setMatrixAt(i, M); A.setColorAt(i, kol[o.k]); e.set(c.roll || 0, c.yaw, (c.pitch || 0) + (c.slope || 0), 'YXZ'); M.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e), s1); CA.setMatrixAt(i, M); CB.setMatrixAt(i, M); CA.setColorAt(i++, KC[o.kc]); fleet.cien(c.x, c.y, c.z, c.yaw, 2.9, 1.2, c.slope || 0); fleet.cien(o.x, o.y, o.z, o.yaw, 6.7, 1.2, o.p); fleet.przod(c.x, c.y, c.z, c.yaw, 3.0, .92, .72, { mij: Math.max(night, .5), l: c.bl === -1 || c.bl === 2 ? bk : 0, r: c.bl > 0 ? bk : 0 }); fleet.ogon(o.x, o.y, o.z, o.yaw, o.p, -6.76, 1.0, { tyl: Math.max(night, .12), stop: c.brake, l: c.bl === -1 || c.bl === 2 ? bk : 0, r: c.bl > 0 ? bk : 0 }); }
      for (const o of [A, B, CA, CB]) { o.count = i; o.visible = i > 0; o.instanceMatrix.needsUpdate = true; } A.instanceColor.needsUpdate = CA.instanceColor.needsUpdate = true; } };
}
