// Pojazdy: lekka Laguna gracza z pełnego modelu aplikacji „laguna” oraz auta z ruchu ulicznego budowane z prostych brył.
// Wynik: ../data/laguna.bin.gz i ../data/vehicles.bin.gz. Uruchom: node vehicles.mjs <laguna.bin.gz z aplikacji laguna>
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
await S.ready;
const LAG = new URL('../data/laguna.bin.gz', import.meta.url);

/* ---------- Laguna: z pełnego modelu CAD robi lekką bryłę z ruchomymi drzwiami ---------- */
{
  const raw = gunzipSync(readFileSync(process.argv[2])), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), hl = new DataView(ab).getUint32(0, true), head = JSON.parse(Buffer.from(ab, 4, hl)), at = 4 + hl;
  const MAT = { satinBlack: 'trim', under: 'trim', grille: 'trim', carpet: 'trim', cabin: 'cabin', seat: 'cabin', satin: 'chrome', mirror: 'chrome', badge: 'chrome', rimEdge: 'rim', blinkBase: 'lampRed' }, DROP = ['engine', 'reservoir', 'lens', 'disc', 'fog', 'roomLamp'], GRP = { hood: 'body', fuel: 'body', caliper: null, disc: null };
  const BUD = { paint: [9000, .006], glass: [600, .008], black: [1100, .01], trim: [1300, .02], cabin: [900, .04], chrome: [1100, .008], rim: [700, .015], tyre: [180, .02], lampBowl: [420, .012], lampRed: [420, .008] }, src = new Map(), out = [], bufs = []; let off = 0;
  const push = a => { const d = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - d.length % 4) % 4), o = off; bufs.push(d, pad); off += d.length + pad.length; return o; };
  for (const h of head) {
    if (DROP.includes(h.mat) || GRP[h.group] === null) continue; const p = new Int16Array(ab, at + h.p, h.n * 3), q = new Int16Array(ab, at + h.q, h.n * 3), ix = h.w === 4 ? new Uint32Array(ab, at + h.i, h.c) : new Uint16Array(ab, at + h.i, h.c);
    const g = h.mat === 'plate' ? h.group : GRP[h.group] || h.group, k = g + '|' + (MAT[h.mat] || h.mat); if (!src.has(k)) src.set(k, { p: [], n: [], i: [] }); const o = src.get(k), b = o.p.length / 3; for (const v of p) o.p.push(v / 1e4); for (const v of q) o.n.push(v / 32767); for (const v of ix) o.i.push(v + b);
  }
  const tot = {}; for (const [k, o] of src) { const m = k.split('|')[1]; tot[m] = (tot[m] || 0) + o.i.length; }
  let sum = 0; for (const [k, o] of src) {
    const [group, mat] = k.split('|'); let P = o.p, N = o.n, I = o.i;
    if (mat !== 'plate') {
      const [t, e] = BUD[mat] || [120, .03], target = Math.max(12, Math.round(t * o.i.length / tot[mat])) * 3; let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g = mergeVertices(g, 2e-3); g.computeVertexNormals(); P = g.attributes.position.array; N = g.attributes.normal.array; I = new Uint32Array(g.index.array);
      if (I.length > target) I = S.simplifyWithAttributes(I, P, 3, N, 3, [.12, .12, .12], null, target, e, ['Prune'])[0]; if (I.length > target * 1.7) I = S.simplify(I, P, 3, target, e * 2.5, ['Prune'])[0];
    }
    const m = new Map(), p = [], n = [], ii = []; for (const v of I) { let j = m.get(v); if (j === undefined) { m.set(v, j = p.length / 3); for (let c = 0; c < 3; c++) { p.push(Math.round(P[v * 3 + c] * 1e4)); n.push(Math.round((N[v * 3 + c] || 0) * 32767)); } } ii.push(j); }
    if (!ii.length) continue; sum += ii.length / 3; out.push({ group, mat, n: p.length / 3, c: ii.length, w: 2, p: push(Int16Array.from(p)), q: push(Int16Array.from(n)), i: push(Uint16Array.from(ii)) });
  }
  let h = Buffer.from(JSON.stringify(out)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }); writeFileSync(LAG, z); console.log('laguna', sum, 'trójkątów', out.length, 'części', z.length, 'B');
}

/* ---------- auta z ruchu ulicznego: proste bryły z przekrojów ---------- */
const Fc = () => ({ p: [], n: [], i: [] });
function poly(o, pts, c) { // wypukły wielokąt zwrócony na zewnątrz względem punktu c
  const a = new T.Vector3(...pts[0]), n = new T.Vector3(); for (let k = 2; k < pts.length && n.lengthSq() < 1e-9; k++) n.copy(new T.Vector3(...pts[k - 1]).sub(a).cross(new T.Vector3(...pts[k]).sub(a))); if (n.lengthSq() < 1e-12) return; n.normalize(); const m = pts.reduce((s, q) => s.add(new T.Vector3(...q)), new T.Vector3()).multiplyScalar(1 / pts.length).sub(new T.Vector3(...c)); if (n.dot(m) < 0) { pts = [...pts].reverse(); n.negate(); }
  const b = o.p.length / 3; for (const q of pts) { o.p.push(...q); o.n.push(n.x, n.y, n.z); } for (let k = 2; k < pts.length; k++) o.i.push(b, b + k - 1, b + k);
}
const mid = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
/* st: przekroje nadwozia [x, wysokość góry, szerokość 0..1]; cab: [x podstawy szyby, x dachu z przodu, x dachu z tyłu, x podstawy tylnej szyby]; win: podział bocznych szyb */
function auto({ W, sill = .24, belt, roof, st, cab, win, ax, r, tr, box: square = 0, lamp = 'rect', rails = 0 }) {
  const O = {}, part = k => O[k] ||= Fc(), C = [0, .6, 0], ring = ([x, y, w]) => { const z = W * w, h = y - sill; return [[x, sill, z * .92], [x, sill + h * .45, z], [x, y - .05, z * .97], [x, y, z * .88]]; };
  const R = st.map(ring); for (let i = 1; i < R.length; i++) for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const f = q => [q[0], q[1], q[2] * s], a = R[i - 1], b = R[i]; if (k < 3) poly(part(0), [f(a[k]), f(a[k + 1]), f(b[k + 1]), f(b[k])], [(a[0][0] + b[0][0]) / 2, .5, 0]); else poly(part(0), [f(a[3]), [a[3][0], a[3][1], 0], [b[3][0], b[3][1], 0], f(b[3])], [(a[0][0] + b[0][0]) / 2, 0, 0]); }
  for (const q of [R[0], R.at(-1)]) poly(part(0), [...q, ...q.map(v => [v[0], v[1], -v[2]]).reverse()], C); poly(part(3), [[st[0][0], sill, W * .85], [st.at(-1)[0], sill, W * .85], [st.at(-1)[0], sill, -W * .85], [st[0][0], sill, -W * .85]], [0, 1, 0]);
  /* kabina */
  const b = belt - .01, zb = W * .87, zt = W * (square ? .8 : .72), A = [[cab[0], b, zb], [cab[3], b, zb]], D = [[cab[1], roof - .03, zt], [cab[2], roof - .03, zt]], F = q => [q[0], q[1], -q[2]], cc = [(cab[1] + cab[2]) / 2, (belt + roof) / 2, 0];
  for (const f of [q => q, F]) poly(part(0), [A[0], A[1], D[1], D[0]].map(f), cc); poly(part(0), [A[0], D[0], F(D[0]), F(A[0])], cc); poly(part(0), [A[1], D[1], F(D[1]), F(A[1])], cc); const T1 = [cab[1] - .1, roof, zt * .84], T2 = [cab[2] + .1, roof, zt * .84]; for (const f of [q => q, F]) poly(part(0), [D[0], D[1], T2, T1].map(f), cc); poly(part(0), [D[0], T1, F(T1), F(D[0])], cc); poly(part(0), [D[1], T2, F(T2), F(D[1])], cc); poly(part(0), [T1, T2, F(T2), F(T1)], cc);
  const pane = (a, b2, c, d, u0, u1, v0, v1, n) => { const q = (u, v) => { const p = mid(mid(a, b2, u), mid(d, c, u), v); return [p[0] + n[0] * .012, p[1] + n[1] * .012, p[2] + n[2] * .012]; }; return [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)]; };
  for (const s of [1, -1]) { const f = q => [q[0], q[1], q[2] * s]; for (const [u0, u1] of win) poly(part(1), pane(f(A[0]), f(A[1]), f(D[1]), f(D[0]), u0, u1, .1, .9, [0, 0, s]), cc); }
  poly(part(1), pane(F(A[0]), A[0], D[0], F(D[0]), .05, .95, .1, .92, [1, .3, 0]), cc); poly(part(1), pane(F(A[1]), A[1], D[1], F(D[1]), .08, .92, square ? .3 : .15, .9, [-1, .3, 0]), cc);
  /* nadkola, progi, zderzaki, światła */
  const wAt = x => { let i = 1; while (i < st.length - 1 && st[i][0] > x) i++; const a = st[i - 1], q = st[i], t = (x - a[0]) / (q[0] - a[0] || 1); return W * (a[2] + (q[2] - a[2]) * t); };
  for (const x of ax) for (const s of [1, -1]) { const q = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; q.push([x + Math.cos(a) * r * 1.2, Math.max(sill - .02, r + Math.sin(a) * r * 1.2 - .02), s * (wAt(x) + .008)]); } poly(part(3), [[x + r * 1.2, sill - .02, q[0][2]], ...q, [x - r * 1.2, sill - .02, q[0][2]]], [x, .5, 0]); }
  const add = (k, w, h, d, x, y, z, m) => { const g = new T.BoxGeometry(w, h, d); if (m) g.applyMatrix4(m); g.translate(x, y, z); const o = part(k), v = o.p.length / 3; o.p.push(...g.attributes.position.array); o.n.push(...g.attributes.normal.array); o.i.push(...Array.from(g.index.array, i => i + v)); };
  const x0 = st[0][0], x1 = st.at(-1)[0], wf = W * st[0][2], wr = W * st.at(-1)[2], yf = st[0][1], yr = st.at(-1)[1]; add(2, .16, .17, wf * 2 + .04, x0, sill + .12, 0); add(2, .16, .17, wr * 2 + .04, x1, sill + .13, 0); add(2, .03, (yf - sill) * .24, wf * .95, x0 + .005, yf - (yf - sill) * .24, 0);
  for (const s of [1, -1]) { const y = yf - (yf - sill) * .24, h = (yf - sill) * .28; if (lamp === 'round') { const g = new T.CylinderGeometry(h * .62, h * .62, .05, 10); g.rotateZ(Math.PI / 2); g.translate(x0 + .01, y, s * wf * .74); const o = part(5), v = o.p.length / 3; o.p.push(...g.attributes.position.array); o.n.push(...g.attributes.normal.array); o.i.push(...Array.from(g.index.array, i => i + v)); } else add(5, .05, h, wf * .3, x0 + .005, y, s * wf * .72); add(8, .06, h * .9, wf * .1, x0 - .005, y, s * wf * .93); const yt = yr - (yr - sill) * .3, ht = (yr - sill) * .3; add(6, .05, ht, wr * .2, x1 - .005, yt, s * wr * .82); add(7, .05, ht, wr * .12, x1 - .005, yt, s * wr * .66); add(9, .06, ht, wr * .08, x1, yt, s * wr * .95);
    add(2, .16, .11, .18, cab[0] - .28, belt + .09, s * (W + .06)); for (const x of win.slice(0, -1).map(q => mid(A[0], A[1], q[1] + .02)[0])) add(2, .018, belt - sill - .12, .012, x, (belt + sill) / 2 + .02, s * (W * .985)); for (const q of win.slice(0, 2)) add(2, .15, .03, .03, mid(A[0], A[1], q[1] - .07)[0], belt - .13, s * W); add(2, ax[0] - ax[1] - r * 2.5, .05, .02, (ax[0] + ax[1]) / 2, sill + .2, s * (W * .985 + .006)); if (rails) add(2, (cab[1] - cab[2]) * .9, .035, .035, (cab[1] + cab[2]) / 2, roof + .04, s * zt * .86); }
  add(13, .02, .11, .5, x0 + .09, sill + .13, 0); add(13, .02, .11, .5, x1 - .03, yr - (yr - sill) * .32, 0); return O;
}
const CARS = {
  kombi: [auto({ W: .88, belt: .92, roof: 1.44, st: [[2.36, .66, .84], [2.1, .78, .97], [1.1, .92, 1], [-1.9, .95, 1], [-2.36, .9, .93]], cab: [1.18, .38, -1.72, -2.24], win: [[.17, .42], [.45, .68], [.71, .9]], ax: [1.378, -1.378], r: .331, rails: 1 }), 1.378, -1.378, .331, .79],
  kompakt: [auto({ W: .82, belt: .9, roof: 1.42, box: 1, st: [[2.06, .74, .92], [1.92, .82, .99], [.98, .9, 1], [-1.5, .92, 1], [-1.86, .88, .95]], cab: [1.0, .42, -1.32, -1.78], win: [[.2, .56], [.6, .88]], ax: [1.3, -1.142], r: .3, lamp: 'round' }), 1.3, -1.142, .3, .75],
  liftback: [auto({ W: .86, belt: .9, roof: 1.4, st: [[2.26, .72, .93], [2.16, .8, .99], [.96, .9, 1], [-1.6, .94, 1], [-2.22, .92, .96]], cab: [.98, .3, -.96, -1.98], win: [[.18, .43], [.46, .71], [.74, .84]], ax: [1.378, -1.378], r: .318, box: 1 }), 1.378, -1.378, .318, .775],
  suv: [auto({ W: .93, sill: .36, belt: 1.08, roof: 1.68, st: [[2.26, .84, .9], [2.08, .96, .99], [1.06, 1.06, 1], [-1.8, 1.1, 1], [-2.24, 1.04, .95]], cab: [1.08, .4, -1.66, -2.1], win: [[.17, .43], [.46, .7], [.73, .9]], ax: [1.378, -1.31], r: .377, rails: 1 }), 1.378, -1.31, .377, .82],
};
const wheel = [12, 8].map(n => { const O = { 11: Fc(), 12: Fc(), 3: Fc() }, R0 = .331, w = .11, c = (r, z, k) => [Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r, z]; for (let k = 0; k < n; k++) { poly(O[11], [c(R0, -w, k), c(R0, w * .8, k), c(R0, w * .8, k + 1), c(R0, -w, k + 1)], [0, 0, 0]); poly(O[11], [c(R0, w * .8, k), c(R0 * .66, w, k), c(R0 * .66, w, k + 1), c(R0, w * .8, k + 1)], [0, 0, 0]); poly(O[k % 2 && n > 8 ? 3 : 12], [c(R0 * .66, w * .9, k), c(R0 * .66, w * .9, k + 1), [0, 0, w * 1.05]], [0, 0, 0]); } poly(O[11], Array.from({ length: n }, (_, k) => c(R0, -w, k)), [0, 0, 0]); return O; });
const bufs = []; let off = 0; const push = a => { const d = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - d.length % 4) % 4), o = off; bufs.push(d, pad); off += d.length + pad.length; return o; };
function pack(parts) { // scala części z numerem materiału w wierzchołku
  const P = [], N = [], I = []; let b = 0; for (const [id, o] of parts) { for (let i = 0; i < o.p.length; i += 3) { P.push(o.p[i] * 1000, o.p[i + 1] * 1000, o.p[i + 2] * 1000, 0); N.push(o.n[i] * 127, o.n[i + 1] * 127, o.n[i + 2] * 127, id); } for (const v of o.i) I.push(v + b); b += o.p.length / 3; }
  return { n: b, c: I.length, p: push(Int16Array.from(P, Math.round)), q: push(Int8Array.from(N, Math.round)), i: push(Uint16Array.from(I)) };
}
const out = {};
for (const [k, [o, xf, xr, r, tr]] of Object.entries(CARS)) { const g = pack(Object.entries(o).map(([i, q]) => [+i, q])); out[k] = { lods: [g, g], wheels: [xf, xr, r, tr] }; }
/* autobus i dostawczak: bryły budowane z profili */
const geo = (g, m = new T.Matrix4()) => { if (!g.index) { g.setIndex([...Array(g.attributes.position.count).keys()]); } g.applyMatrix4(m); return { p: [...g.attributes.position.array], n: [...g.attributes.normal.array], i: [...g.index.array] }; };
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
const join = l => { const o = { p: [], n: [], i: [] }; for (const q of l) { const b = o.p.length / 3; o.p.push(...q.p); o.n.push(...q.n); o.i.push(...q.i.map(v => v + b)); } return o; };
const box = (w, h, d, x, y, z, r = .03) => geo(new T.BoxGeometry(w, h, d), M(x, y, z));
const prof = (pts, w, bev) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -(w - 2 * bev) / 2); return geo(g); };
const cut = (pts, holes) => { const r = []; for (const p of pts) r.push(p); return r; };
const arch = (x, r, y0, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [x + Math.cos(a) * r, y0 + Math.sin(a) * r * 1.02]; });
{ // autobus 12 m
  const L = 6, a1 = 3.35, a2 = -2.75, y0 = .33, pts = [[L - .12, y0], ...arch(a1, .56, y0).map(p => p), ...arch(a2, .56, y0), [-L, y0], [-L, 2.7], [-L + .25, 2.98], [L - .5, 2.98], [L - .12, 2.72], [L, 1.2]];
  const P = [prof(pts, 2.54, .1)], G = [], D = [], W = [];
  for (const s of [-1, 1]) { const z = s * 1.262; for (let i = 0; i < 7; i++) { const x = -4.95 + i * 1.5; G.push(box(1.42, 1.18, .03, x, 1.98, z, .01)); } D.push(box(11.4, 1.26, .02, -.05, 1.98, s * 1.256, .005)); D.push(box(11.2, .05, .02, 0, .62, s * 1.262, .005)); }
  for (const x of [4.75, .3, -4.4]) { G.push(box(1.25, 2.1, .04, x, 1.5, 1.268, .01)); D.push(box(.05, 2.1, .06, x, 1.5, 1.275, .01)); }
  G.push(box(.05, 1.5, 2.3, L - .045, 1.9, 0, .02)); G[G.length - 1] = geo(new T.BoxGeometry(.06, 1.42, 2.3), M(L - .05, 1.93, 0, 0, 0, .06)); D.push(box(.04, .34, 1.9, L - .1, 2.72, 0, .01)); G.push(box(.04, .95, 2.0, -L - .005, 2.05, 0, .01)); D.push(box(3, .22, 1.7, -2.5, 3.05, 0, .08), box(.05, .3, 2.3, L + .0, .5, 0, .02), box(.05, .3, 2.3, -L, .5, 0, .02));
  for (const s of [-1, 1]) { D.push(box(.12, .5, .22, L + .18, 2.35, s * 1.42, .04), box(.3, .04, .04, L + .05, 2.6, s * 1.38, .01)); }
  const li = (x, y, z, w, h) => box(.05, h, w, x, y, z, .015);
  out.autobus = { lods: [0, 1].map(() => pack([[0, join(P)], [1, join(G)], [2, join(D)], [5, join([-1, 1].map(s => li(L - .01, .82, s * .95, .4, .2)))], [8, join([-1, 1].map(s => li(L - .03, 1.02, s * 1.05, .2, .08)))], [6, join([-1, 1].map(s => li(-L, 1.05, s * 1.12, .16, .3)))], [7, join([-1, 1].map(s => li(-L, 1.35, s * 1.12, .16, .2)))], [9, join([-1, 1].map(s => li(-L, .82, s * 1.12, .16, .14)))], [13, join([li(L + .03, .52, 0, .52, .11), li(-L - .03, .7, 0, .52, .11)])], [15, box(.03, .22, 1.5, L - .075, 2.72, 0, .005)]])), wheels: [a1, a2, .48, 1.08] };
}
{ // dostawczak
  const a1 = 1.85, a2 = -1.75, y0 = .34, L = 2.85, pts = [[L - .05, y0], ...arch(a1, .43, y0), ...arch(a2, .43, y0), [-L, y0], [-L + .02, 2.2], [-L + .15, 2.45], [1.1, 2.48], [1.45, 2.36], [2.12, 1.28], [2.7, 1.08], [L, .85], [L, .5]];
  const D = [], G = [];
  const wg = new T.Shape([[1.05, 1.32], [1.05, 2.05], [1.42, 2.05], [1.86, 1.32]].map(p => new T.Vector2(...p)));
  for (const s of [-1, 1]) { const z = s * .985; const e = new T.ExtrudeGeometry(wg, { depth: .02, bevelEnabled: false }); G.push(geo(e, M(-.1, 0, z - .01))); D.push(box(.012, 1.7, .012, .92, 1.3, z, .003), box(.012, 1.3, .012, 1.9, .95, z, .003), box(3.6, .03, .02, -.9, 1.42, z, .005), box(3.4, .16, .03, -.0, .62, z, .01), box(.14, .3, .2, 1.72, 1.5, s * 1.14, .05), box(.18, .035, .03, .7, 1.2, z + s * .01, .01)); }
  G.push(geo(new T.BoxGeometry(.03, 1.17, 1.66), M(1.815, 1.83, 0, 0, 0, .556)));
  for (const s of [-1, 1]) G.push(box(.03, .6, .7, -L + .005, 1.75, s * .42, .01)); D.push(box(.02, 1.9, .015, -L + .0, 1.35, 0, .004), box(.12, .28, 1.9, L - .02, .48, 0, .05), box(.12, .2, 1.9, -L, .42, 0, .04), box(.05, .16, 1.1, L - .02, .88, 0, .02));
  const li = (x, y, z, w, h, d = .06) => box(d, h, w, x, y, z, .02);
  out.dostawczy = { lods: [0, 1].map(() => pack([[0, prof(pts, 1.98, .09)], [1, join(G)], [2, join(D)], [5, join([-1, 1].map(s => li(L - .12, .98, s * .78, .32, .2, .22)))], [8, join([-1, 1].map(s => li(L - .02, .8, s * .82, .2, .06)))], [6, join([-1, 1].map(s => li(-L, 1.2, s * .9, .12, .28)))], [7, join([-1, 1].map(s => li(-L, 1.46, s * .9, .12, .2)))], [9, join([-1, 1].map(s => li(-L, .98, s * .9, .12, .12)))], [13, join([li(L + .045, .5, 0, .52, .11, .02), li(-L - .02, .75, 0, .52, .11, .02)])]])), wheels: [a1, a2, .36, .86] };
}
const wh = wheel.map(o => pack(Object.entries(o).map(([i, g]) => [+i, g])));
let h = Buffer.from(JSON.stringify({ types: out, wheel: wh })); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
const z = gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }); writeFileSync(new URL('../data/vehicles.bin.gz', import.meta.url), z);
console.log('ruch', z.length, 'B', Object.entries(out).map(([k, v]) => k + ' ' + v.lods.map(q => q.c / 3 | 0)).join(' | '), 'koło', wh.map(q => q.c / 3 | 0));
