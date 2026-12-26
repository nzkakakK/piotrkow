// Pojazdy do ruchu ulicznego: uproszczona bryła Laguny z aplikacji „laguna”, jej warianty nadwozia oraz autobus i dostawczak.
// Wynik: ../data/vehicles.bin.gz. Uruchom: node vehicles.mjs
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
await S.ready;
const PART = { paint: 0, glass: 1, black: 2, trim: 3, satinBlack: 2, under: 3, grille: 3, chrome: 4, satin: 4, mirror: 4, badge: 4, lens: 5, lampBowl: 4, beam: 5, drl: 5, fog: 5, tail: 6, lampRed: 14, lampClear: 9, brake: 7, blinkF: 8, blinkR: 9, reverse: 10, tyre: 11, rim: 12, rimEdge: 12, disc: 12, plate: 13, white: 15 };
const raw = gunzipSync(readFileSync(new URL('../data/laguna.bin.gz', import.meta.url))), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), hl = new DataView(ab).getUint32(0, true), head = JSON.parse(Buffer.from(ab, 4, hl)), at = 4 + hl;
const src = new Map();
for (const h of head) {
  if (PART[h.mat] === undefined || h.mat === 'lens') continue; const key = ['wheel', 'disc', 'caliper'].includes(h.group) ? 'w' : 'b'; if (h.group === 'disc' || h.group === 'caliper') continue;
  const p = new Int16Array(ab, at + h.p, h.n * 3), n = new Int16Array(ab, at + h.q, h.n * 3), ix = h.w === 4 ? new Uint32Array(ab, at + h.i, h.c) : new Uint16Array(ab, at + h.i, h.c);
  const k = key + PART[h.mat]; if (!src.has(k)) src.set(k, { p: [], n: [], i: [] }); const o = src.get(k), b = o.p.length / 3;
  for (const v of p) o.p.push(v / 1e4); for (const v of n) o.n.push(v / 32767); for (const v of ix) o.i.push(v + b);
}
function simp(o, target, err) {
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setIndex(o.i);
  const q = g.attributes.normal.array; for (let i = 0; i < q.length; i++) q[i] = Math.round(q[i] * 12) / 12; g = mergeVertices(g, 5e-4);
  let I = new Uint32Array(g.index.array); const P = g.attributes.position.array, N = g.attributes.normal.array;
  if (I.length > target * 3) I = S.simplifyWithAttributes(I, P, 3, N, 3, [.25, .25, .25], null, target * 3, err, ['Prune'])[0];
  if (I.length > target * 4.5) I = S.simplifySloppy(I, P, 3, null, target * 3, .05)[0];
  const m = new Map(), out = { p: [], n: [], i: [] }; for (const v of I) { let j = m.get(v); if (j === undefined) { m.set(v, j = out.p.length / 3); out.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; out.n.push(N[v * 3] / l, N[v * 3 + 1] / l, N[v * 3 + 2] / l); } out.i.push(j); } return out;
}
const BUD = [{ 0: [9000, .004], 1: [900, .003], 2: [2600, .01], 3: [1800, .02], 4: [1300, .02], d: [350, .02] }, { 0: [1500, .03], 1: [220, .02], 2: [350, .06], 3: [260, .08], 4: [140, .06], d: [60, .05] }];
const base = BUD.map(B => { const o = {}; for (const [k, v] of src) if (k[0] === 'b') { const id = +k.slice(1), [t, e] = B[id] || B.d; o[id] = simp(v, t, e); } return o; });
const wheel = [[1500, .003], [160, .04]].map(([t, e]) => { const o = {}; for (const [k, v] of src) if (k[0] === 'w') o[+k.slice(1)] = simp(v, +k.slice(1) === 11 ? t * .45 : +k.slice(1) === 12 ? t : t * .2, e); return o; });
const ss = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const id = (x, y, z) => [x, y, z];
const VAR = {
  kombi: [id, 1.378, -1.378, 1],
  kompakt: [(x, y, z) => [x < -.2 ? -.2 + (x + .2) * .8 : x > 1.4 ? 1.4 + (x - 1.4) * .85 : x, y > .5 ? .5 + (y - .5) * 1.07 : y, z * .97], 1.378, -1.142, .96],
  liftback: [(x, y, z) => [x < -.6 ? x + ss(-.6, -1.5, x) * Math.max(0, y - .98) * 1.55 : x, y, z], 1.378, -1.378, .98],
  suv: [(x, y, z) => [x < -.4 ? -.4 + (x + .4) * .93 : x, y + .1 + (y > .4 ? (y - .4) * .13 : 0), z * 1.03], 1.378, -1.31, 1.14],
};
function deform(o, f) {
  const p = [], n = [], e = 1e-3; for (let i = 0; i < o.p.length; i += 3) {
    const a = [o.p[i], o.p[i + 1], o.p[i + 2]], b = f(...a); p.push(...b); const J = []; for (let k = 0; k < 3; k++) { const c = a.slice(); c[k] += e; const d = f(...c); J.push(d.map((v, q) => (v - b[q]) / e)); }
    const M = new T.Matrix3().set(J[0][0], J[1][0], J[2][0], J[0][1], J[1][1], J[2][1], J[0][2], J[1][2], J[2][2]).invert().transpose(); const v = new T.Vector3(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(M).normalize(); n.push(v.x, v.y, v.z);
  } return { p, n, i: o.i };
}
const bufs = []; let off = 0; const push = a => { const d = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - d.length % 4) % 4), o = off; bufs.push(d, pad); off += d.length + pad.length; return o; };
function pack(parts) { // scala części z numerem materiału w wierzchołku
  const P = [], N = [], I = []; let b = 0; for (const [id, o] of parts) { for (let i = 0; i < o.p.length; i += 3) { P.push(o.p[i] * 1000, o.p[i + 1] * 1000, o.p[i + 2] * 1000, 0); N.push(o.n[i] * 127, o.n[i + 1] * 127, o.n[i + 2] * 127, id); } for (const v of o.i) I.push(v + b); b += o.p.length / 3; }
  return { n: b, c: I.length, p: push(Int16Array.from(P, Math.round)), q: push(Int8Array.from(N, Math.round)), i: push(Uint16Array.from(I)) };
}
const out = {};
for (const [k, [f, xf, xr, r]] of Object.entries(VAR)) out[k] = { lods: base.map(B => pack(Object.entries(B).map(([i, o]) => [+i, deform(o, f)]))), wheels: [xf, xr, .331 * r, .79 * (k === 'suv' ? 1.03 : k === 'kompakt' ? .97 : 1)] };
/* autobus i dostawczak: bryły budowane z profili */
const geo = (g, m = new T.Matrix4()) => { g = g.index ? g : mergeVertices(g); g.applyMatrix4(m); return { p: [...g.attributes.position.array], n: [...g.attributes.normal.array], i: [...g.index.array] }; };
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
const join = l => { const o = { p: [], n: [], i: [] }; for (const q of l) { const b = o.p.length / 3; o.p.push(...q.p); o.n.push(...q.n); o.i.push(...q.i.map(v => v + b)); } return o; };
const box = (w, h, d, x, y, z, r = .03) => geo(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), M(x, y, z));
const prof = (pts, w, bev) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 4, curveSegments: 6 }); g.translate(0, 0, -(w - 2 * bev) / 2); return geo(g); };
const cut = (pts, holes) => { const r = []; for (const p of pts) r.push(p); return r; };
const arch = (x, r, y0, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [x + Math.cos(a) * r, y0 + Math.sin(a) * r * 1.02]; });
{ // autobus 12 m
  const L = 6, a1 = 3.35, a2 = -2.75, y0 = .33, pts = [[L - .12, y0], ...arch(a1, .56, y0).map(p => p), ...arch(a2, .56, y0), [-L, y0], [-L, 2.7], [-L + .25, 2.98], [L - .5, 2.98], [L - .12, 2.72], [L, 1.2]];
  const P = [prof(pts, 2.54, .1)], G = [], D = [], W = [];
  for (const s of [-1, 1]) { const z = s * 1.262; for (let i = 0; i < 7; i++) { const x = -4.95 + i * 1.5; G.push(box(1.42, 1.18, .03, x, 1.98, z, .01)); } D.push(box(11.4, 1.26, .02, -.05, 1.98, s * 1.256, .005)); D.push(box(11.2, .05, .02, 0, .62, s * 1.262, .005)); }
  for (const x of [4.75, .3, -4.4]) { G.push(box(1.25, 2.1, .04, x, 1.5, 1.268, .01)); D.push(box(.05, 2.1, .06, x, 1.5, 1.275, .01)); }
  G.push(box(.05, 1.5, 2.3, L - .045, 1.9, 0, .02)); G[G.length - 1] = geo(new RoundedBoxGeometry(.06, 1.42, 2.3, 2, .02), M(L - .05, 1.93, 0, 0, 0, .06)); D.push(box(.04, .34, 1.9, L - .1, 2.72, 0, .01)); G.push(box(.04, .95, 2.0, -L - .005, 2.05, 0, .01)); D.push(box(3, .22, 1.7, -2.5, 3.05, 0, .08), box(.05, .3, 2.3, L + .0, .5, 0, .02), box(.05, .3, 2.3, -L, .5, 0, .02));
  for (const s of [-1, 1]) { D.push(box(.12, .5, .22, L + .18, 2.35, s * 1.42, .04), box(.3, .04, .04, L + .05, 2.6, s * 1.38, .01)); }
  const li = (x, y, z, w, h) => box(.05, h, w, x, y, z, .015);
  out.autobus = { lods: [0, 1].map(() => pack([[0, join(P)], [1, join(G)], [2, join(D)], [5, join([-1, 1].map(s => li(L - .01, .82, s * .95, .4, .2)))], [8, join([-1, 1].map(s => li(L - .03, 1.02, s * 1.05, .2, .08)))], [6, join([-1, 1].map(s => li(-L, 1.05, s * 1.12, .16, .3)))], [7, join([-1, 1].map(s => li(-L, 1.35, s * 1.12, .16, .2)))], [9, join([-1, 1].map(s => li(-L, .82, s * 1.12, .16, .14)))], [13, join([li(L + .03, .52, 0, .52, .11), li(-L - .03, .7, 0, .52, .11)])], [15, box(.03, .22, 1.5, L - .075, 2.72, 0, .005)]])), wheels: [a1, a2, .48, 1.08] };
}
{ // dostawczak
  const a1 = 1.85, a2 = -1.75, y0 = .34, L = 2.85, pts = [[L - .05, y0], ...arch(a1, .43, y0), ...arch(a2, .43, y0), [-L, y0], [-L + .02, 2.2], [-L + .15, 2.45], [1.1, 2.48], [1.45, 2.36], [2.12, 1.28], [2.7, 1.08], [L, .85], [L, .5]];
  const D = [], G = [];
  const wg = new T.Shape([[1.05, 1.32], [1.05, 2.05], [1.42, 2.05], [1.86, 1.32]].map(p => new T.Vector2(...p)));
  for (const s of [-1, 1]) { const z = s * .985; const e = new T.ExtrudeGeometry(wg, { depth: .02, bevelEnabled: false }); G.push(geo(e, M(-.1, 0, z - .01))); D.push(box(.012, 1.7, .012, .92, 1.3, z, .003), box(.012, 1.3, .012, 1.9, .95, z, .003), box(3.6, .03, .02, -.9, 1.42, z, .005), box(3.4, .16, .03, -.0, .62, z, .01), box(.14, .3, .2, 1.72, 1.5, s * 1.14, .05), box(.18, .035, .03, .7, 1.2, z + s * .01, .01)); }
  G.push(geo(new RoundedBoxGeometry(.03, 1.17, 1.66, 2, .01), M(1.815, 1.83, 0, 0, 0, .556)));
  for (const s of [-1, 1]) G.push(box(.03, .6, .7, -L + .005, 1.75, s * .42, .01)); D.push(box(.02, 1.9, .015, -L + .0, 1.35, 0, .004), box(.12, .28, 1.9, L - .02, .48, 0, .05), box(.12, .2, 1.9, -L, .42, 0, .04), box(.05, .16, 1.1, L - .02, .88, 0, .02));
  const li = (x, y, z, w, h, d = .06) => box(d, h, w, x, y, z, .02);
  out.dostawczy = { lods: [0, 1].map(() => pack([[0, prof(pts, 1.98, .09)], [1, join(G)], [2, join(D)], [5, join([-1, 1].map(s => li(L - .12, .98, s * .78, .32, .2, .22)))], [8, join([-1, 1].map(s => li(L - .02, .8, s * .82, .2, .06)))], [6, join([-1, 1].map(s => li(-L, 1.2, s * .9, .12, .28)))], [7, join([-1, 1].map(s => li(-L, 1.46, s * .9, .12, .2)))], [9, join([-1, 1].map(s => li(-L, .98, s * .9, .12, .12)))], [13, join([li(L + .045, .5, 0, .52, .11, .02), li(-L - .02, .75, 0, .52, .11, .02)])]])), wheels: [a1, a2, .36, .86] };
}
const wh = wheel.map(o => pack(Object.entries(o).map(([i, g]) => [+i, g])));
let h = Buffer.from(JSON.stringify({ types: out, wheel: wh })); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
const z = gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }); writeFileSync(new URL('../data/vehicles.bin.gz', import.meta.url), z);
console.log(z.length, Object.entries(out).map(([k, v]) => k + ' ' + v.lods.map(q => q.c / 3 | 0)).join(' | '), 'koło', wh.map(q => q.c / 3 | 0), Object.entries(base[0]).map(([k, o]) => k + ':' + o.i.length / 3).join(' '), '/', Object.entries(base[1]).map(([k, o]) => k + ':' + o.i.length / 3).join(' '));
