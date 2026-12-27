// Okolica dworca: kładka dla pieszych nad torami przy ul. Słowackiego i wiaty Powiatowego Centrum Przesiadkowego
import { T, build, colMat, mat4, canvas, tex, std } from './core.js';
const box = (w, h, d) => new T.BoxGeometry(w, h, d), H = 6.9, W = 1.6, C = { deck: '#8d9294', beam: '#4b6a72', rail: '#3d5a62', step: '#a3a5a2', roof: '#55636b', glass: '#a9c4c8' };
export function createSquare(world) {
  const G = [], hd = (a, b) => -Math.atan2(b[1] - a[1], b[0] - a[0]), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), legs = [];
  /* odcinek kładki: od punktu a na wysokości ya do b na yb; w: połowa szerokości, no: strona bez poręczy [od, do] w metrach */
  const leg = (a, b, ya, yb, w, gaps = []) => {
    const L = len(a, b), r = hd(a, b), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = -dz, nz = dx, at = (s, o) => [a[0] + dx * s + nx * o, a[1] + dz * s + nz * o], y = s => ya + (yb - ya) * s / L, flat = ya === yb, put = (g, s, o, yy, c, rz = 0) => { const p = at(s, o); G.push([g, mat4(p[0], yy, p[1], 0, r, rz), c]); };
    legs.push({ a, dx, dz, L, w, y }); const tilt = Math.atan2(yb - ya, L), sl = Math.hypot(L, yb - ya);
    if (flat) { put(box(L, .18, w * 2), L / 2, 0, ya - .09, C.deck); for (const o of [-w, w]) put(box(L, .7, .16), L / 2, o, ya - .3, C.beam); }
    else { const n = Math.round(Math.abs(yb - ya) / .17); for (let i = 0; i < n; i++) { const s = (i + .5) * L / n, top = Math.min(y(s - L / n / 2), y(s + L / n / 2)) + Math.abs(yb - ya) / n; put(box(L / n + .04, .07, w * 2), s, 0, top - .035, C.step); } for (const o of [-w, w]) put(box(sl, .34, .1), L / 2, o, (ya + yb) / 2 - .12, C.beam, tilt); }
    for (const o of [-w, w]) { const cuts = [0, ...gaps.filter(g => g[0] === Math.sign(o)).flatMap(g => [g[1], g[2]]), L]; for (let i = 0; i < cuts.length; i += 2) { const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2, l = q - p; if (l < .2) continue; for (const h of [.35, .7, 1.1]) put(box(l / Math.cos(tilt), .05, .05), m, o, y(m) + h, C.rail, tilt); for (let s = p; s <= q + .01; s += l / Math.ceil(l / 1.6)) put(box(.06, 1.1, .06), Math.min(s, q), o, y(s) + .55, C.rail); for (let s = p; s < q - .01; s += 1.4) { const e = Math.min(q, s + 1.4), lo = Math.min(y(s), y(e)); if (lo > .5) world.segs(null, at(s, o), at(e, o), 1.2, { lo: lo - .2, hi: lo + 3.2 }); } } }
  };
  const A = [1503.3, 884.1], B = [1538.3, 888.4], L = len(A, B), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], on = s => [A[0] + u[0] * s, A[1] + u[1] * s], s2 = 16.5, s1 = 33, up = (s, d) => [on(s)[0] + u[1] * d, on(s)[1] - u[0] * d];
  leg(A, B, H, H, W, [[-1, s2 - 1.05, s2 + 1.05], [-1, s1 - 1.05, s1 + 1.05]]);
  leg([1490, 886], A, .1, H, 1.2); leg([1537.6, 873], up(s1, W), .38, H, 1); leg([1521.7, 871], up(s2, W), .38, H, 1); leg([1550.4, 891], B, .1, H, 1.2);
  for (const s of [.6, 8.6, s2 + .6, 26.6, L - .6]) for (const o of [-1.2, 1.2]) { const p = up(s, o); if (s === 8.6 || s === 26.6) continue; G.push([box(.34, H - .5, .34), mat4(p[0], (H - .5) / 2, p[1], 0, hd(A, B)), C.beam]); world.post(null, p[0], p[1], .25); }
  world.floors.push((x, z, y) => { if (x < 1488 || x > 1552 || z < 869 || z > 893) return; let h; for (const l of legs) { const px = x - l.a[0], pz = z - l.a[1], s = px * l.dx + pz * l.dz, o = Math.abs(-px * l.dz + pz * l.dx); if (s < -.1 || s > l.L + .1 || o > l.w + .05) continue; const q = l.y(Math.max(0, Math.min(l.L, s))); if (q < y + .75 && (h === undefined || q > h)) h = q; } return h; });
  /* wiaty na peronach: skośne stanowiska 1-5 i dwa perony wzdłuż placu */
  const sh = (c, dir, l, label) => {
    const r = -Math.atan2(dir[1], dir[0]), M = mat4(c[0], c[2] || .1, c[1], 0, r), m = (x, y, z, rx = 0, rz = 0) => new T.Matrix4().multiplyMatrices(M, mat4(x, y, z, rx, 0, rz)), n = Math.max(2, Math.round(l / 3.5));
    G.push([box(l, .12, 2.5), m(0, 2.85, 0, .06), C.roof], [box(l, .2, .08), m(0, 2.86, 1.25), C.beam]); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * (l - .8); G.push([box(.12, 2.8, .12), m(x, 1.4, -.55), C.beam]); const p = [c[0] + dir[0] * x + dir[1] * .55, c[1] + dir[1] * x - dir[0] * .55]; world.post(null, p[0], p[1], .15); }
    G.push([box(Math.min(l - 1, 4), .07, .42), m(0, .48, -.2), '#8a5a34'], [box(.1, .45, .36), m(-1.2, .23, -.2), C.beam], [box(.1, .45, .36), m(1.2, .23, -.2), C.beam]);
    const cv = canvas(128), x = cv.getContext('2d'); x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = `800 ${label.length > 1 ? 66 : 96}px Saira,Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, 64, 70);
    const o = new T.Mesh(new T.PlaneGeometry(.7, .7), std({ map: tex(cv, { clamp: true }), side: T.DoubleSide }, { key: 'nr', snow: 0, emis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*.7;' })); o.position.set(c[0] + dir[0] * (l / 2 - .1), 2.45, c[1] + dir[1] * (l / 2 - .1)); o.rotation.y = r + Math.PI / 2; world.root.add(o);
  };
  const d = [.78, -.626]; [[1621.6, 804.1, '1'], [1622.3, 796.5, '2'], [1623, 789.4, '3'], [1624, 781.9, '4'], [1625, 774.4, '5']].forEach(([x, z, n]) => sh([x, z], d, 7.5, n));
  sh([1643.2, 738], [.13, -.9915], 12, '6'); sh([1652.7, 736.1], [.13, -.9915], 12, '8');
  sh([1533.2, 742, .38], [.1003, -.995], 20, '1'); // wiata na peronie 2
  const o = new T.Mesh(build(G), colMat({ side: T.DoubleSide }, { key: 'plac' })); o.castShadow = o.receiveShadow = true; world.root.add(o);
}
