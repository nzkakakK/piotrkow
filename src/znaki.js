// Znaki pionowe odczytane ze zdjęć ulic (GW.znaki): przypisanie do odcinka i kierunku jazdy oraz ich skutki dla kierowców
const LV = { 15: 20, 4: 30, 7: 40, 8: 50, 9: 60, 10: 70, 11: 90 };
/* zwraca { L: [{ t, e, rev, s }], lim, nw, nc }: s liczone w kierunku jazdy; lim: ograniczenia prędkości, nw: zakaz wyprzedzania, nc: zakaz ciężarówek; klucz odcinka = e.i * 2 + rev */
export function ulozZnaki(GW, edges, at, rules) {
  const L = [], lim = new Map(), nw = new Map(), nc = new Set(), sgr = new Map(), key = (i, j) => (i + 4000) * 9973 + j, C = 40;
  for (const e of edges) for (let s = 0; s < e.L + 12; s += 12) { const q = at(e, Math.min(s, e.L)), k = key(Math.floor(q.x / C), Math.floor(q.z / C)); (sgr.get(k) || sgr.set(k, []).get(k)).push([e, Math.min(s, e.L), q]); }
  for (const [x, z, t, h] of GW.znaki || []) {
    const vx = Math.sin(h * Math.PI / 180), vz = -Math.cos(h * Math.PI / 180); let b = null, bd = 22;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of sgr.get(key(Math.floor(x / C) + i, Math.floor(z / C) + j)) || []) { const [e, , q] = c, d = Math.hypot(q.x - x, q.z - z), k = q.dx * vx + q.dz * vz; if (d < bd && Math.abs(k) > .75 && (!e.ow || k > 0) && !rules.inner(e) && !e.rb) { bd = d; b = [c, k < 0 ? 1 : 0]; } }
    if (!b || t === 16 && !b[0][0].ow) continue; const [[e, s0], rev] = b; let s = s0, m = 1e9;
    for (let q1 = Math.max(0, s0 - 14); q1 <= Math.min(e.L, s0 + 14); q1++) { const q = at(e, q1), d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; s = q1; } }
    s = Math.max(Math.min(e.L / 2, rules.half(e.a) + 1), Math.min(Math.max(e.L / 2, e.L - rules.half(e.b) - 1), s)); if (rev) s = e.L - s; const v = LV[t];
    if (v && (Math.abs(v - e.v) > 40 || v > e.v && e.cl < 4)) continue; // znak z sąsiedniej drogi albo dawny objazd
    if (L.some(o => o.t === t && o.e === e && o.rev === rev && Math.abs(o.s - s) < 25)) continue; L.push({ t, e, rev, s });
    /* skutek znaku trwa do najbliższego skrzyżowania */
    if (!v && t !== 21 && t !== 18) continue; const c = rules.chain(rev ? e.b : e.a, e, s + 500);
    for (const q of c) { const k = q.e.i * 2 + q.out, od = q.e === e ? s : 0; if (v) (lim.get(k) || lim.set(k, []).get(k)).push([od, v]); else if (t === 21) nw.set(k, Math.min(nw.get(k) ?? 1e9, od)); else nc.add(k); }
  }
  /* przy kilku znakach na odcinku: ten postawiony na nim samym ma pierwszeństwo przed przejętym z poprzedniego */
  for (const l of lim.values()) l.sort((a, b) => a[0] - b[0]);
  return { L, lim, nw, nc };
}
