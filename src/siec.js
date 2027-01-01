// Sieć ulic poza Piotrkowem (data/w/siec.bin.gz, zapis: siec() w tools/swiat.py). Dołączana do miejskiej, gdy gracz zbliża się do granicy miasta albo wyznacza trasę w okolicy.
// Same węzły i odcinki wchodzą od razu; skrzyżowania, znaki, pasy ruchu i chodniki liczą się polami 1600 m wokół gracza.
import { gz } from './kafelDane.js';
const POLE = 1600, kl = (i, j) => (i + 500) * 1000 + j + 500;
export function createSiec({ nodes, edges, adj, rules, wpiszBliskie, znaki, bounds: [X0, Z0, X1, Z1] }) {
  const pola = new Map(), zasady = new Set(), pasy = new Set(), sluch = []; let st = null, gotowa = false;
  const pole = (i, j) => pola.get(kl(i, j)) || pola.set(kl(i, j), { w: [], e: [] }).get(kl(i, j));
  async function wczytaj() {
    const buf = await gz('data/w/siec.bin.gz'), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), t = {}; for (const k in h.t) { const [b, o, l] = h.t[k], u = new Uint8Array(buf, 4 + n + o, b === 8 ? l : l * 2); if (b === 8) t[k] = u; else { const r = t[k] = new Int16Array(l); for (let i = 0; i < l; i++) r[i] = u[i] | u[l + i] << 8; } }
    const N0 = nodes.length; for (let i = 0; i < t.wx.length; i++) { const x = t.wi[i * 2] * 400 + t.wx[i] / 20, z = t.wi[i * 2 + 1] * 400 + t.wz[i] / 20; nodes.push([x, z]); adj.push([]); rules.nowyWezel(); pole(Math.floor(x / POLE), Math.floor(z / POLE)).w.push(N0 + i); }
    const nr = (a, b) => { const u = a * 4096 + b; return u < 0 ? -1 - u : N0 + u; }; let q = 0, T = performance.now();
    for (let i = 0; i < t.cl.length; i++) {
      let x = t.pi[i * 2] * 400 + t.px[i] / 20, z = t.pi[i * 2 + 1] * 400 + t.pz[i] / 20; const p = [[x, z]], s = [0]; let L = 0; for (let k = 0; k < t.n[i]; k++, q++) { const dx = t.x[q] / 20, dz = t.z[q] / 20; x += dx; z += dz; L += Math.hypot(dx, dz); p.push([x, z]); s.push(L); } if (L < .3) continue;
      const f = t.f[i], e = { i: edges.length, a: nr(t.ah[i], t.al[i]), b: nr(t.bh[i], t.bl[i]), p, w: t.w[i] / 10, ow: f & 1, cl: t.cl[i], rb: f >> 1 & 1, name: h.nz[t.nz[i]], v: t.v[i], s, L, mia: f >> 2 & 1, grunt: f >> 3 & 1, okol: 1 }; edges.push(e); adj[e.a].push(e); adj[e.b].push(e); wpiszBliskie(e); const m = p[p.length >> 1]; pole(Math.floor(m[0] / POLE), Math.floor(m[1] / POLE)).e.push(e);
      if (i % 1500 === 1499 && performance.now() - T > 9) { await new Promise(r => setTimeout(r, 4)); T = performance.now(); }
    }
    for (const e of edges) if (!e.okol) for (const n of [e.a, e.b]) if (adj[n].some(q => q.okol)) { const [x, z] = nodes[n], P = pole(Math.floor(x / POLE), Math.floor(z / POLE)); if (!P.w.includes(n)) P.w.push(n); }
    gotowa = true;
  }
  const S = { get gotowa() { return gotowa; }, wez: () => st ||= wczytaj().catch(e => { console.warn('sieć dróg', e.message); st = null; }),
    /* pola wokół punktu: najpierw skrzyżowania i znaki, potem pasy ruchu */
    przy(x, z, r = 900) { if (!gotowa) return; const a0 = Math.floor((x - r) / POLE), a1 = Math.floor((x + r) / POLE), b0 = Math.floor((z - r) / POLE), b1 = Math.floor((z + r) / POLE);
      for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const k = kl(i, j); if (pasy.has(k)) continue; pasy.add(k); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const q = kl(i + u, j + v); if (zasady.has(q)) continue; zasady.add(q); const P = pola.get(q); if (P) znaki(rules.dodaj(P.w), P.e, P.w); } const P = pola.get(k); if (P?.e.length) for (const f of sluch) f(P.e); } },
    naPole(f) { sluch.push(f); }, blisko: (x, z, m = 2600) => x < X0 + m || x > X1 - m || z < Z0 + m || z > Z1 - m };
  return S;
}
