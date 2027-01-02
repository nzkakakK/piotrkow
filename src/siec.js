// Sieć ulic poza Piotrkowem (data/w/siec.bin.gz, zapis: siec() w tools/swiat.py). Dołączana do miejskiej, gdy gracz zbliża się do granicy miasta albo wyznacza trasę w okolicy.
// Same węzły i odcinki wchodzą od razu; skrzyżowania, znaki, pasy ruchu i chodniki liczą się polami 1600 m wokół gracza.
import { gz } from './kafelDane.js'; import { prywatneZmiany, nalozWiadukty } from './prywatne.js';
const POLE = 1600, kl = (i, j) => (i + 500) * 1000 + j + 500;
export function createSiec({ nodes, edges, adj, rules, wpiszBliskie, znaki, nowyKor, podnies, bounds: [X0, Z0, X1, Z1] }) {
  const pola = new Map(), zasady = new Set(), pasy = new Set(), sluch = []; let st = null, gotowa = false, sg = []; const zSwiatlami = A => { const H = A.filter(a => a.j.sig && a.len > 3); if (H.length) S.sygnaly?.(H); return A; };
  const pole = (i, j) => pola.get(kl(i, j)) || pola.set(kl(i, j), { w: [], e: [], k: [] }).get(kl(i, j));
  // Przy dołączeniu okolicy przeglądarka musi nadal obsługiwać klatki.
  // Sprawdzaj czas w każdej fazie, również podczas budowy listy węzłów.
  const oddaj=()=>new Promise(r=>setTimeout(r,1));
  async function wczytaj() {
    let T=performance.now();
    const przerwa=async()=>{await oddaj();T=performance.now();};
    const czas=()=>performance.now()-T>=1.4;
    const buf = await gz('data/w/siec.bin.gz'), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), t = {}; for (const k in h.t) { const [b, o, l] = h.t[k], u = new Uint8Array(buf, 4 + n + o, b === 8 ? l : l * 2); if (b === 8) t[k] = u; else { const r = t[k] = new Int16Array(l); for (let i = 0; i < l; i++) {
        r[i] = u[i] | u[l + i] << 8;
        if((i&8191)===8191 && czas())await przerwa();
      } } }
    sg = h.sg || []; const N0 = nodes.length; for (let i = 0; i < t.wx.length; i++) { if((i&127)===0 && czas())await przerwa(); const x = t.wi[i * 2] * 400 + t.wx[i] / 20, z = t.wi[i * 2 + 1] * 400 + t.wz[i] / 20; nodes.push([x, z]); adj.push([]); rules.nowyWezel(); pole(Math.floor(x / POLE), Math.floor(z / POLE)).w.push(N0 + i); }
    /* wiadukty: węzeł 400 m -> korytarze, żeby każdy odcinek sprawdzać tylko z najbliższymi */ const kor = new Map(); for (const c of nalozWiadukty(await gz('data/w/wiadukty.json.gz').then(b => JSON.parse(new TextDecoder().decode(b))).catch(() => []), await prywatneZmiany(), (x, z) => x < X0 || z < Z0 || x > X1 || z > Z1)) { const q = nowyKor(c), m = c.p[c.p.length >> 1]; pole(Math.floor(m[0] / POLE), Math.floor(m[1] / POLE)).k.push(q); for (let i = Math.floor(q.b[0] / 400); i <= Math.floor(q.b[2] / 400); i++) for (let j = Math.floor(q.b[1] / 400); j <= Math.floor(q.b[3] / 400); j++) (kor.get(kl(i, j)) || kor.set(kl(i, j), []).get(kl(i, j))).push(q); }
    const nr = (a, b) => { const u = a * 4096 + b; return u < 0 ? -1 - u : N0 + u; }; let q = 0;
    for (let i = 0; i < t.cl.length; i++) {
      let x = t.pi[i * 2] * 400 + t.px[i] / 20, z = t.pi[i * 2 + 1] * 400 + t.pz[i] / 20; const p = [[x, z]], s = [0]; let L = 0; for (let k = 0; k < t.n[i]; k++, q++) { const dx = t.x[q] / 20, dz = t.z[q] / 20; x += dx; z += dz; L += Math.hypot(dx, dz); p.push([x, z]); s.push(L); } if (L < .3) continue;
      const f = t.f[i], e = { i: edges.length, a: nr(t.ah[i], t.al[i]), b: nr(t.bh[i], t.bl[i]), p, w: t.w[i] / 10, ow: f & 1, cl: t.cl[i], rb: f >> 1 & 1, name: h.nz[t.nz[i]], v: t.v[i], s, L, mia: f >> 2 & 1, grunt: f >> 3 & 1, okol: 1 }; { let K; const gest = (od, f) => { for (let k = 1; k < p.length; k++) { const [a, b] = p[k - 1], [c, d] = p[k], m = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / od)); for (let u = 0; u <= m; u++) f(a + (c - a) * u / m, b + (d - b) * u / m, u, k); } }; if (kor.size) gest(150, (X, Z) => { const lista=kor.get(kl(Math.floor(X / 400), Math.floor(Z / 400))); if(!lista)return; for (const c of lista) if (X > c.b[0] - 160 && X < c.b[2] + 160 && Z > c.b[1] - 160 && Z < c.b[3] + 160) (K ||= new Set()).add(c); }); if (K) { const q = []; gest(20, (X, Z, u, k) => { if (u || k === 1) q.push([X, Z]); }); e.p = q; for (const c of K) podnies(c, e); /* punkty są gęstsze także wtedy, gdy wiadukt leży tylko obok: odległości zawsze od nowa */ { e.s = [0]; e.L = 0; for (let k = 1; k < e.p.length; k++) e.s.push(e.L += Math.hypot(e.p[k][0] - e.p[k - 1][0], e.p[k][1] - e.p[k - 1][1])); } } } edges.push(e); adj[e.a].push(e); adj[e.b].push(e); wpiszBliskie(e); const m = p[p.length >> 1]; pole(Math.floor(m[0] / POLE), Math.floor(m[1] / POLE)).e.push(e);
      if ((i&63)===63 && czas())await przerwa();
    }
    for(let i=0;i<edges.length;i++){
      const e=edges[i];
      if(e.okol)break; // odcinki spoza miasta dopisujemy na końcu
      if((i&255)===0 && czas())await przerwa();
      /* wiadukt tuż przy granicy podnosi też miejski koniec ulicy */ if (kor.size) { let zm = 0; const byly = new Set(); for (const [X, Z] of e.p) for (const c of kor.get(kl(Math.floor(X / 400), Math.floor(Z / 400))) || []) if (!byly.has(c)) { byly.add(c); const p0 = e.p; podnies(c, e); if (e.p !== p0) zm = 1; } if (zm) { e.s = [0]; e.L = 0; for (let k = 1; k < e.p.length; k++) e.s.push(e.L += Math.hypot(e.p[k][0] - e.p[k - 1][0], e.p[k][1] - e.p[k - 1][1])); wpiszBliskie(e); } }
      for (const n of [e.a, e.b]) if (adj[n].some(q => q.okol)) { const [x, z] = nodes[n], P = pole(Math.floor(x / POLE), Math.floor(z / POLE)); if (!P.w.includes(n)) P.w.push(n); }
    }
    gotowa = true;
  }
  const S = { get gotowa() { return gotowa; }, wez: () => st ||= wczytaj().catch(e => { console.warn('sieć dróg', e.message); st = null; }),
    /* pola wokół punktu: najpierw skrzyżowania i znaki, potem pasy ruchu */
    przy(x, z, r = 900) { if (!gotowa) return; const a0 = Math.floor((x - r) / POLE), a1 = Math.floor((x + r) / POLE), b0 = Math.floor((z - r) / POLE), b1 = Math.floor((z + r) / POLE);
      for (let i = a0; i <= a1; i++) for (let j = b0; j <= b1; j++) { const k = kl(i, j); if (pasy.has(k)) continue; pasy.add(k); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const q = kl(i + u, j + v); if (zasady.has(q)) continue; zasady.add(q); const P = pola.get(q); if (P) znaki(zSwiatlami(rules.dodaj(P.w, sg)), P.e, P.w); } const P = pola.get(k); if (P?.k.length) S.wiadukty?.(P.k); if (P?.e.length) for (const f of sluch) f(P.e); } },
    naPole(f) { sluch.push(f); }, blisko: (x, z, m = 2600) => x < X0 + m || x > X1 - m || z < Z0 + m || z > Z1 - m };
  return S;
}
