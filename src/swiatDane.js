// Świat za miastem: odczyt wektorowego kafla 3,2 x 3,2 km (data/w/i_j.bin.gz, zapis: tools/swiat.py).
import { gz } from './kafelDane.js';
export const SW = { X0: -60000, Z0: -28000, NI: 32, NJ: 24, TS: 3200, CS: 400 };
export const nrSwiata = (i, j) => { const a = Math.floor((i * 400 - SW.X0) / SW.TS), b = Math.floor((j * 400 - SW.Z0) / SW.TS); return a >= 0 && b >= 0 && a < SW.NI && b < SW.NJ ? [a, b] : null; };
export function rozbierz(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), t = {}, a0 = 4 + n;
  for (const k in h.t) { const [b, o, l] = h.t[k], u = new Uint8Array(buf, a0 + o, b === 8 ? l : l * 2); if (b === 8) t[k] = u; else { const r = t[k] = new Int16Array(l); for (let i = 0; i < l; i++) r[i] = u[i] | u[l + i] << 8; } }
  const pusty = new Int16Array(0); for (const k of ['gl', 'gr', 'gn', 'gx', 'gz', 'bn', 'bx', 'bz', 'bt', 'bh', 'bf', 'rk', 'rw', 'rf', 'rn', 'rx', 'rz', 'las', 'px', 'pz', 'pa']) t[k] ||= pusty;
  const O = { x0: h.x, z0: h.z, m: h.m || [], las: t.las, sl: [t.px, t.pz, t.pa], pu: h.p || {}, el: h.e || [], cells: [], domy: [], odc: [] }; let p = 0, r = 0, q = 0, b = 0, v = 0, d = 0, w = 0, nr = 0;
  const pier = (X, Z, o, l, x0, z0) => { const a = []; let x = 0, z = 0; for (let i = 0; i < l; i++) { x += X[o + i]; z += Z[o + i]; a.push([x0 + x / 20, z0 + z / 20]); } return a; };
  for (let k = 0; k < 64; k++) {
    const x0 = h.x + k % 8 * 400, z0 = h.z + (k >> 3) * 400; if (t.ng[k] < 0) { O.cells.push(null); continue; } const C = { x0, z0, g: [], b: [], r: [] }; O.cells.push(C);
    for (let i = 0; i < t.ng[k]; i++, p++) { const R = []; for (let j = 0; j < t.gr[p]; j++, r++) { R.push(pier(t.gx, t.gz, q, t.gn[r], 0, 0)); q += t.gn[r]; } C.g.push([t.gl[p], R]); }
    for (let i = 0; i < t.nb[k]; i++, b++) { const P = pier(t.bx, t.bz, v, t.bn[b], x0 - 100, z0 - 100); v += t.bn[b]; let A = 0, X = 0, Z = 0; for (let j = 0; j < P.length; j++) { const [ax, az] = P[j], [bx, bz] = P[(j + 1) % P.length], c = (ax - x0) * (bz - z0) - (bx - x0) * (az - z0); A += c; X += (ax + bx - 2 * x0) * c; Z += (az + bz - 2 * z0) * c; } if (Math.abs(A) < 4) continue; if (A > 0) P.reverse(); /* obwód zawsze w tę samą stronę: na zewnątrz jest (-dz, dx) */
      const o = { p: P, a: Math.abs(A) / 2, x: x0 + X / (3 * A), z: z0 + Z / (3 * A), t: t.bt[b], h: t.bh[b] / 5, f: t.bf[b], nr: nr++ }; C.b.push(o); O.domy.push(o); }
    for (let i = 0; i < t.nr[k]; i++, d++) { const P = pier(t.rx, t.rz, w, t.rn[d], x0, z0); w += t.rn[d]; const o = { k: t.rk[d], w: t.rw[d] / 10, f: t.rf[d], p: P, nr: d }; C.r.push(o); for (let j = 1; j < P.length; j++) O.odc.push([...P[j - 1], ...P[j], o]); }
  }
  return O;
}
/* kilka ostatnich kafli zostaje w pamięci: z jednego powstają 64 kafle po 400 m */
const pam = new Map(); export function kafelWektorowy(a, b, url, foto) { const k = a + '_' + b; let q = pam.get(k); if (q) { pam.delete(k); pam.set(k, q); return q; }
  q = Promise.all([gz(url).then(rozbierz), foto ? foto().catch(() => null) : null]).then(([O, f]) => { O.foto = f; return O; }); q.catch(() => pam.delete(k)); pam.set(k, q); while (pam.size > 6) pam.delete(pam.keys().next().value); return q; }
