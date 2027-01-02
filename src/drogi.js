// Organizacja ruchu: skrzyżowania, fazy świateł, pierwszeństwo, linie zatrzymania, znaki pionowe i poziome. Liczone raz przy starcie.
// Ulice są pocięte na krótkie odcinki (przy każdym dojściu chodnika), dlatego wlot to łańcuch odcinków cofający się przez węzły stopnia 2
import { wrap } from './core.js'; import { ulozZnaki } from './znaki.js';
const YEL = 3, CLR = 2, RY = 1.4; // żółte, wszystkie czerwone, czerwone z żółtym [s]
export function createRules(GW, edges, adj, at) {
  const N = GW.nodes, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), jn = new Array(N.length).fill(-1), J = [], isRb = N.map((_, n) => adj[n].some(e => e.rb)), zebs = new Map(), big = n => adj[n].length > 2;
  GW.zebra.forEach((z, i) => (zebs.get(z[4]) || zebs.set(z[4], []).get(z[4])).push([z[5], i]));
  const away = (q, s) => q.d + (q.out ? q.e.L - s : s); // odległość punktu s odcinka łańcucha od węzła
  /* odcinki od węzła n wzdłuż e aż do następnego skrzyżowania: [{ e, out: kierunek od węzła, d: odległość początku }] */
  const chain = (n, e, max = 60) => { const r = []; let d = 0; for (let k = 0; k < 40 && d < max; k++) { const out = e.a === n ? 0 : 1; r.push({ e, out, d }); d += e.L; n = out ? e.a : e.b; if (adj[n].length !== 2) break; const q = adj[n][0] === e ? adj[n][1] : adj[n][0]; if (q === e || q.rb !== e.rb) break; e = q; } r.end = n; r.L = d; return r; };
  const near = p => { let b = null, bd = 9; for (const e of edges) { const q = e.p; if (Math.min(D(q[0], p), D(q.at(-1), p)) > e.L + 9) continue; for (let k = 1; k < q.length; k++) { const vx = q[k][0] - q[k - 1][0], vz = q[k][1] - q[k - 1][1], l = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((p[0] - q[k - 1][0]) * vx + (p[1] - q[k - 1][1]) * vz) / l)), d = Math.hypot(q[k - 1][0] + vx * t - p[0], q[k - 1][1] + vz * t - p[1]); if (d < bd - .01) { bd = d; b = { e, s: e.s[k - 1] + Math.sqrt(l) * t }; } } } return b; };
  const ends = o => { if (!o.e) return []; const r = []; for (const [n, d] of [[o.e.a, o.s], [o.e.b, o.e.L - o.s]]) { if (big(n)) { r.push([n, d]); continue; } const q = adj[n].find(x => x !== o.e); if (!q) continue; const c = chain(n, q, 45); if (big(c.end)) r.push([c.end, d + c.L]); } return r; }; // najbliższe skrzyżowania po obu stronach punktu
  const add = (nodes, o) => { const j = { i: J.length, nodes: [...nodes], ap: [], x: 0, z: 0, st: [0, 0], ...o }; for (const n of j.nodes) { jn[n] = j.i; j.x += N[n][0] / j.nodes.length; j.z += N[n][1] / j.nodes.length; } J.push(j); return j; };
  /* dołącza do zbioru węzły połączone krótkim łańcuchem, razem z węzłami pośrednimi */
  const grow = (S, max, ok) => { for (let k = 0; k < 6; k++) for (const n of [...S]) if (big(n)) for (const e of adj[n]) { if (e.rb) continue; const c = chain(n, e, max); if (!big(c.end) || c.L > max || isRb[c.end] || c.end === n || !ok(c.end)) continue; let m = n; for (const q of c) { m = q.out ? q.e.a : q.e.b; S.add(m); } } return S; };

  /* ---------- skrzyżowania ze światłami: grupy punktów sygnalizatorów ---------- */
  const groups = []; for (const p of GW.signals) { const hit = groups.filter(g => g.some(q => D(p, q) < 70)); const g = [p, ...hit.flat()]; for (const h of hit) groups.splice(groups.indexOf(h), 1); groups.push(g); }
  const lone = []; for (const g of groups) {
    const c = [g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length], on = g.map(p => ({ p, ...near(p) })).filter(o => o.e), seed = new Set(), R = Math.max(...g.map(p => D(p, c)));
    for (const o of on) for (const [n, d] of ends(o)) if (!isRb[n] && d < 40 && (g.length < 3 ? d < 24 : D(N[n], c) < R + 2)) seed.add(n);
    if (!seed.size) { lone.push(...on); continue; } add(grow(seed, 48, n => D(N[n], c) < Math.max(R + 2, 12) && jn[n] < 0), { sig: true, pts: on });
  }
  /* ---------- pozostałe skrzyżowania: bliskie węzły łączone w jedno, węzły ronda osobno ---------- */
  for (let n = 0; n < N.length; n++) if (jn[n] < 0 && big(n)) add(isRb[n] ? [n] : grow(new Set([n]), 22, m => jn[m] < 0 && D(N[m], N[n]) < 30), { sig: false, rb: isRb[n] });
  const inner = e => jn[e.a] >= 0 && jn[e.a] === jn[e.b] && !e.rb && e.L < 50, half = n => big(n) ? Math.max(...adj[n].map(e => e.w)) / 2 + 2.6 : .3;
  const tag = new Map(GW.prio.map(([k, rev, t]) => [k * 2 + rev, t]));

  /* ---------- wloty: ranga (3 droga z pierwszeństwem, 2 równorzędne, 1 ustąp, 0.5 stop), faza, sd: odległość linii zatrzymania od węzła ---------- */
  const aps = new Map(), zeb = GW.zebra.map(() => null); // zeb: przejście -> { j, ph }, ph = faza aut, które je przecinają
  const wloty = J => { for (const j of J) {
    for (const n of j.nodes) if (big(n)) for (const e of new Set(adj[n])) { if (inner(e)) continue; const c = chain(n, e, 80); if (e.ow && e.b !== n) { j.sig && c.length && (j.outs ||= []).push(c); continue; } const rev = e.b === n ? 0 : 1, a = { e, rev, j, n, c, len: c.L, rank: 2, sign: null, ph: 0 }; a.at = d => { let k = c.length - 1; while (k && c[k].d > d) k--; const q = c[k]; return at(q.e, q.e.L - (d - q.d), q.out ? 0 : 1); }; const q = a.at(Math.min(5, c.L * .7)); a.dx = q.dx; a.dz = q.dz; a.sd = half(n); j.ap.push(a); aps.set(e.i * 2 + rev, a); }
    const A = j.ap, mc = Math.max(...A.map(a => a.e.cl), 0), top = A.filter(a => a.e.cl === mc), dot = (a, b) => a.dx * b.dx + a.dz * b.dz;
    if (j.rb) for (const a of A) { a.rank = a.e.rb ? 10 : 1; if (!a.e.rb) a.sign = 'rondo'; }
    else {
      const T = A.map(a => { for (const q of a.c) if (q.d < 38) { const t = tag.get(q.e.i * 2 + (q.out ? 0 : 1)); if (t) return t; } return 0; }); let main;
      if (T.some(Boolean)) main = A.filter((a, i) => !T[i] && A.every((b, k) => T[k] || b.e.cl <= a.e.cl));
      else if (top.length === A.length && mc < 4) main = null; // osiedle: skrzyżowanie równorzędne
      else if (top.length !== 2) { let bs = -1e9, o = null; const P = top.length > 2 ? top : A; for (const a of top) for (const b of P) { if (a === b) continue; const s = -dot(a, b) + (a.e.name && a.e.name === b.e.name ? .8 : 0) + b.e.cl * .1; if (s > bs) { bs = s; o = [a, b]; } } main = o ? A.filter(a => o.includes(a) || a.e.cl === mc && o.some(b => a.e.name && a.e.name === b.e.name && Math.abs(dot(a, b)) > .7)) : top; }
      else main = top;
      A.forEach((a, i) => { a.rank = T[i] === 2 ? .5 : T[i] ? 1 : !main ? 2 : main.includes(a) ? 3 : 1; a.sign = A.length < 2 ? null : a.rank === .5 ? 'stop' : a.rank === 1 ? 'ustap' : a.rank === 3 && mc > 3 ? 'glowna' : a.rank === 2 && a.len > 45 && A.length > 3 ? 'rowne' : null; });
    }
    if (!j.sig) continue;
    let m = top[0]; for (const a of top) if (a.e.w > m.e.w) m = a; j.ax = [m.dx, m.dz]; for (const a of A) a.ph = Math.abs(dot(a, m)) > .707 ? 0 : 1; j.g = [19, A.some(a => a.ph && a.e.cl > 3) ? 16 : 13]; const phz = i => +(Math.abs(Math.cos(GW.zebra[i][2]) * j.ax[0] + Math.sin(GW.zebra[i][2]) * j.ax[1]) < .707);
    for (const c of [...A.map(a => a.c), ...(j.outs || [])]) for (const q of c) for (const [zs, i] of zebs.get(q.e.i) || []) if (away(q, zs) < 34) zeb[i] ||= { j, ph: phz(i) };
    for (const n of j.nodes) for (const e of adj[n]) if (inner(e)) for (const [, i] of zebs.get(e.i) || []) zeb[i] ||= { j, ph: phz(i) };
    for (const a of A) { for (const o of j.pts) for (const q of a.c) if (o.e === q.e && away(q, o.s) < 45) a.sd = Math.max(a.sd, away(q, o.s)); for (const q of a.c) for (const [zs] of zebs.get(q.e.i) || []) { const d = away(q, zs); if (d < Math.max(28, a.sd + 5)) a.sd = Math.max(a.sd, d + 3.4); } a.sd = Math.min(a.sd, a.len - .5); }
  } }; wloty(J);
  /* skrzyżowania poza miastem dochodzą później (siec.js): te same zasady, zwraca nowe wloty */
  const nowyWezel = () => { jn.push(-1); isRb.push(false); }, dodaj = (ns, sygn = []) => { const o = J.length; for (const n of ns) if (adj[n].some(e => e.rb)) isRb[n] = true; for (const n of ns) if (jn[n] < 0 && big(n)) add(isRb[n] ? [n] : (s => grow(new Set([n]), s ? 40 : 22, m => jn[m] < 0 && D(N[m], N[n]) < (s ? 46 : 30)))(sygn.some(p => D(p, N[n]) < 34)), { sig: false, rb: isRb[n] }); const l = J.slice(o); for (const j of l) if (!j.rb && Math.max(...j.nodes.flatMap(n => adj[n].map(e => e.cl))) > 2 && sygn.some(p => D(p, [j.x, j.z]) < 34)) { j.sig = true; j.pts = []; lit.push(j); } wloty(l); for (const j of l) if (j.sig) heads.push(...j.ap.filter(a => a.len > 3)); return l.flatMap(j => j.ap); };
  /* ---------- samodzielne przejścia ze światłami ---------- */
  const solo = [], soloAt = i => { const z = GW.zebra[i], e = edges[z[4]]; let j = solo.find(q => Math.hypot(q.x - z[0], q.z - z[1]) < 34); if (!j) solo.push(j = { i: J.length + solo.length, nodes: [], ap: [], x: z[0], z: z[1], st: [0, 0], sig: true, ped: true, g: [26, 13] }); zeb[i] = { j, ph: 0 }; for (const rev of e.ow ? [0] : [0, 1]) { let q = e, r = rev, s = (rev ? e.L - z[5] : z[5]) - 3.4; while (s < .5) { const n = r ? q.b : q.a, w = adj[n].length === 2 && adj[n].find(x => x !== q); if (!w) { s = .5; break; } r = w.b === n ? 0 : 1; q = w; s += w.L; } j.ap.push({ e: q, rev: r, j, rank: 3, ph: 0, solo: true, len: q.L, sd: 0, at: () => at(q, s, r), z: i, k: e, kr: rev }); } };
  for (const o of lone) { let b = -1, bd = 14; GW.zebra.forEach((z, i) => { const d = Math.hypot(z[0] - o.p[0], z[1] - o.p[1]); if (d < bd && !zeb[i]) { bd = d; b = i; } }); if (b >= 0) soloAt(b); }
  GW.zebra.forEach((z, i) => { if (z[6] && !zeb[i] && edges[z[4]].cl > 3) soloAt(i); });
  const lit = [...J.filter(j => j.sig), ...solo], heads = lit.flatMap(j => j.ap).filter(a => a.len > 3);

  /* stan świateł: 0 czerwone, 1 żółte, 2 zielone, 3 czerwone z żółtym, 4 pulsujące żółte (noc) */
  let night = false; const phase = (c, g, T) => c < g ? 2 : c < g + YEL ? 1 : c > T - RY ? 3 : 0;
  function update(t, hour) { night = hour >= 23 || hour < 5; for (const j of lit) { if (night) { j.st[0] = j.st[1] = 4; j.w = null; continue; } const T = j.g[0] + j.g[1] + 2 * (YEL + CLR), c = (t + j.i * 17) % T, o = j.g[0] + YEL + CLR, c1 = (c - o + T) % T; j.st[0] = phase(c, j.g[0], T); j.st[1] = phase(c1, j.g[1], T); j.w = [j.g[1] - c1, j.g[0] - c]; } }
  /* pieszy: 0 stój, 1 idź, 2 zielone miga (nie wchodź), -1 bez świateł */
  const walk = i => { const z = zeb[i]; if (!z || !z.j.w) return -1; return z.j.st[1 - z.ph] !== 2 ? 0 : z.j.w[z.ph] > 4.5 ? 1 : 2; };
  /* możliwe kierunki z wlotu: [w lewo, prosto, w prawo] */
  const ways = a => { const r = [0, 0, 0]; for (const n of a.j.nodes) if (big(n)) for (const e of adj[n]) { if (inner(e) || e === a.e || e.cl < 2 || e.ow && e.a !== n || ban.has(a.e.i * 1e5 + e.i)) continue; const q = at(e, Math.min(4, e.L / 2), e.a === n ? 0 : 1), t = wrap(Math.atan2(q.dz, q.dx) - Math.atan2(a.dz, a.dx)); if (Math.abs(t) < 2.6) r[t < -.6 ? 0 : t > .6 ? 2 : 1] = 1; } return r; };
  const ban = new Set(GW.zakaz.map(([a, b]) => a * 1e5 + b));
  const zn = ulozZnaki(GW, edges, at, { inner, half, chain });
  return { dodaj, nowyWezel, zn, J, jn, isRb, inner, half, aps, heads, zeb, walk, ways, update, lit, big, chain, ban, get night() { return night; } };
}
