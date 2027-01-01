// Test ruchu bez grafiki: node (przez tools/ruch.sh). Liczy czerwone światła, najechania, zatory i przepustowość w kilku miejscach
import fs from 'fs'; import zlib from 'zlib'; import { createRules } from '../src/drogi.js'; import { createTraffic } from '../src/traffic.js'; import { createPeds } from '../src/peds.js'; import { createMzk } from '../src/mzk.js'; import { obb } from '../src/physics.js';
const GW = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2] + '/data/miasto.json.gz'))), DBG = process.argv[4];
const edges = GW.edges.map((e, i) => ({ i, a: e[0], b: e[1], p: e[2], w: e[3], ow: e[4], cl: e[5], rb: e[6], name: GW.names[e[7]], v: e[8] })); for (const e of edges) { let L = 0; e.s = [0]; for (let k = 1; k < e.p.length; k++) e.s.push(L += Math.hypot(e.p[k][0] - e.p[k - 1][0], e.p[k][1] - e.p[k - 1][1])); e.L = L; }
const adj = GW.nodes.map(() => []); for (const e of edges) { adj[e.a].push(e); adj[e.b].push(e); } const at = (e, s, rev) => { if (rev) s = e.L - s; s = Math.max(0, Math.min(e.L, s)); let k = 1; while (k < e.s.length - 1 && e.s[k] < s) k++; const a = e.p[k - 1], b = e.p[k], l = e.s[k] - e.s[k - 1] || 1, t = (s - e.s[k - 1]) / l; let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; if (rev) { dx = -dx; dz = -dz; } return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz }; };
const rules = createRules(GW, edges, adj, at), SP = {dworzec: [1575, 900],  focus: [418, 806], wojska: [1100, 295], plac: [1797, 1165], rynek: [2323, 1009], lisciasta: [0, 0], armii: [975, 850], sikorskiego: [-460, 1201], rondo: [380, 1410], rbugaj: [4537, 12], rsul: [2834, 1299], rwyz: [1113, 1632], rcas: [392, 1119] };
for (const [n, [X, Z]] of Object.entries(SP)) {
  if (process.argv[3] && process.argv[3] !== n) continue; const W = { edges, adj, nodes: GW.nodes, GW, rules, hooks: [], height: () => 0, floorAt: () => 0, surface: () => 5 }; const tr = createTraffic(W, null, {}), P = { x: X, z: Z, yaw: 0, hl: .3, hw: .3, u: 0, foot: true, car: false, camYaw: 0, ghost: true, y: 0 }, pd = createPeds(W, { people: Array.from({ length: 10 }, () => ({ clips: [{ dist: 1.4, d: 1 }, { d: 2 }, { dist: 2.5, d: 1 }] })) }, tr), mzk = createMzk(W, tr, {}); pd.stops = mzk.waits; tr.count = +process.env.PROFIL || 35; pd.count = +process.env.PIESI || 40; rules.update(0, 12); tr.fill(P); pd.fill(P);
  // PROFIL=65 sh tools/ruch.sh dworzec — czas samego ruchu bez kosztu narzędzi kontrolnych.
  if (process.env.PROFIL) {
    const ms = [], dt = 1 / 30;
    let suma = 0, t = 0;
    for (let i = 0; i < 2400; i++) {
      t += dt;
      rules.update(t, 12);
      const start = performance.now();
      tr.update(dt, P, pd.list);
      pd.update(dt, P);
      mzk.update(dt, P);
      if (i >= 300) ms.push(performance.now() - start);
      for (const p of pd.list) suma += p.x + 3 * p.z;
      for (const c of tr.cars) suma += c.x + 3 * c.z + c.yaw + c.v;
    }
    ms.sort((a,b) => a - b);
    console.log(n, tr.cars.length, 'aut', pd.list.length, 'pieszych', 'ruch + piesi + MZK',
      'ms p50/p95/p99', ...[.5,.95,.99].map(q => ms[Math.floor(ms.length * q)].toFixed(3)), 'suma kontrolna', suma);
    continue;
  }
  let bus = 0, lagm = 0, red = 0, hit = 0, t = 0, vs = 0, vn = 0, jam = 0, pass = 0, pedHit = 0, pedRed = 0, dead = 0; const pairs = new Map(), why = {}, last = new Map(), T = 420, dt = 1 / 30, log = [], long = new Map(), prs = new Set();
  const TOR = process.env.TOR ? [] : null; while (t < T) {
    t += dt; rules.update(t, 12); const before = new Map(tr.cars.map(c => [c, [c.past, c.ap?.M.from]])); tr.update(dt, P, pd.list); pd.update(dt, P); mzk.update(dt, P); if (TOR && (TOR.k = (TOR.k || 0) + 1) % 6 === 0) for (const c of tr.cars) if (Math.abs(c.x - X) < 60 && Math.abs(c.z - Z) < 60) TOR.push([+c.x.toFixed(2), +c.z.toFixed(2), +c.yaw.toFixed(2), +c.v.toFixed(1), Math.round(c.id * 1e6)]);
    for (const c of tr.cars) {
      vs += c.v; vn++; const ap = c.ap?.M.from.ap, st = ap?.j.sig && ap.j.st[ap.ph]; const o = before.get(c); if (o && !o[0] && c.past && o[1] === c.ap?.M.from && (st === 0 || st === 3) && c.v > .5) { red++; if (DBG) log.push(`czerwone t${t.toFixed(0)} ${c.x.toFixed(0)},${c.z.toFixed(0)} v${c.v.toFixed(1)} st${st} g${(ap.sd - (c.ap.d + c.hl)).toFixed(1)} ${c.t} ${c.hist || ''}`); } if (DBG) c.hist = ap?.j.sig ? `${st}:${c.ap.d.toFixed(0)}/${ap.sd.toFixed(0)} L${c.ap.M.from.L.toFixed(0)}` + ' ' + (c.hist || '').slice(0, 60) : '';
      if (c.v < .15) { const l = (long.get(c) || 0) + dt; long.set(c, l); if (l > 60 && l - dt <= 60) { jam++; why[c.why.replace(/\d+/, '')] = (why[c.why.replace(/\d+/, '')] || 0) + 1; if (DBG) log.push(`zator t${t.toFixed(0)} ${c.x.toFixed(0)},${c.z.toFixed(0)} ${c.why} ${c.t}`); } } else long.set(c, 0); if (c.mv && last.get(c) !== c.mv) { last.set(c, c.mv); pass++; }
      for (const o2 of tr.cars) if (o2.id > c.id && Math.abs(o2.x - c.x) < 9 && Math.abs(o2.z - c.z) < 9) { const h = obb({ ...c, hl: c.hl - .1, hw: c.hw - .1 }, { ...o2, hl: o2.hl - .1, hw: o2.hw - .1 }), k = c.id + '_' + o2.id; if (h && h[0] > .3) { if (!pairs.has(k)) { hit++; if (DBG) log.push(`styk t${t.toFixed(0)} ${c.x.toFixed(0)},${c.z.toFixed(0)} ${c.why}/${o2.why} v${c.v.toFixed(1)}/${o2.v.toFixed(1)} mv${+!!c.mv}${+!!o2.mv} ${c.mv && o2.mv ? c.mv.from.ap.ph + '' + o2.mv.from.ap.ph : ''} pas${+(c.path[0] === o2.path[0])} ${c.t}/${o2.t}` + (DBG > 1 ? '\n   ' + [c, o2].map(q => `${q.id}[${q.x.toFixed(1)},${q.z.toFixed(1)} j${q.mv ? q.mv.j.i + (q.mv.j.rb ? 'rb' : '') + ' mp' + q.mp.toFixed(0) + '/' + q.mv.L.toFixed(0) : '-'} ap${q.ap ? q.ap.d.toFixed(0) + 'r' + q.ap.M.from.ap.rank : '-'} ${q.path.slice(0, 5).map(l => (l.c ? 'c' : l.e.i + (l.e.rb ? 'R' : '') + (l.inn ? 'i' : '') + 's' + l.side) + ':' + l.L.toFixed(0)).join('>')} s${q.s.toFixed(1)}]`).join('\n   ') : '')); } pairs.set(k, t); } }
      for (const p of pd.list) if (p.road && Math.abs(p.x - c.x) < 4 && Math.abs(p.z - c.z) < 4 && c.v > .8) { const X = p.x - c.x, Z = p.z - c.z, a = X * Math.cos(c.yaw) - Z * Math.sin(c.yaw), b = X * Math.sin(c.yaw) + Z * Math.cos(c.yaw), k = c.id + 'p' + p.ph0; if (Math.abs(a) < c.hl && Math.abs(b) < c.hw && !prs.has(k)) { prs.add(k); pedHit++; if (DBG) log.push(`pieszy t${t.toFixed(0)} ${p.x.toFixed(0)},${p.z.toFixed(0)} v${c.v.toFixed(1)} ${c.why}`); } }
    }
    for (const p of pd.list) { if (p.board) bus++; if ((p.lag || 0) > 3) lagm++; for (const c of p.e.cr) { if (c.z < 0 || p.bus || p.mate) continue; const s = p.rev ? p.e.L - p.d : p.d, a = p.rev ? s - c.s : c.s - s, on = a < c.w && a > 0; if (on && p.onz !== c.z) { p.onz = c.z; const k = rules.walk(c.z); if (k === 0 && !(p.panic > 0) && t > 3) pedRed++; } } }
  }
  if (TOR) fs.writeFileSync(process.env.TOR, JSON.stringify(TOR));
  console.log(n.padEnd(12), 'aut', tr.cars.length, 'śr. km/h', (vs / vn * 3.6).toFixed(0), 'przejazdy/min', (pass / T * 60).toFixed(0), '| na czerwonym', red, 'styki', hit, 'piesi', pedHit, 'pieszy na czerwonym', pedRed, 'os.', pd.list.length, 'wsiada[kl]', bus, 'odstęp', lagm, '|', 'postój>60s', jam, JSON.stringify(why)); if (DBG) console.log(log.slice(0, 40).join('\n'));
}
