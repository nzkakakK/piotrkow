// Lotnictwo: lekki samolot i mały śmigłowiec, uproszczona mechanika lotu z siłą nośną, przeciągnięciem i lądowaniem
import { T, U, clamp, damp, wrap } from './core.js';
import { drape, relH } from './teren.js';
import { modele } from './samoloty.js';
import { lotSamolot, lotSmiglowiec, czysc, KLAPY } from './lot.js';
export const AIR = { samolot: { n: 'Samolot', d: 'Lekki górnopłat, 180 KM', air: 1 }, smiglowiec: { n: 'Śmigłowiec', d: 'Czteromiejscowy, do 200 km/h', air: 1 } };
export function createAir(world, scene, game) {
  const { plane, heli } = modele();
  const list = [], mk = (k, x, z, yaw) => { const m = k === 'samolot' ? plane() : heli(); m.rotation.order = 'YZX'; scene.add(m); const a = { k, m, x, z, y: 0, yaw, pitch: 0, roll: 0, v: 0, vx: 0, vy: 0, vz: 0, gam: 0, thr: 0, rpm: 0, gnd: true, kl: 0, klp: 0, spin: 0, hl: 3, hw: k === 'samolot' ? 1.2 : 1.1, home: [x, z, yaw] }; list.push(a); return a; };
  const rw = Math.atan2(4273 - 3460, 2050 - 1549); /* pas od progu południowego ku miastu */ { // oznakowanie pasa: progi, numery kierunków i linia środkowa
    const g = [], dx = Math.cos(rw), dz = -Math.sin(rw), L = Math.hypot(501, 813), bar = (s, o, l, w) => { const q = new T.PlaneGeometry(l, w); q.rotateX(-Math.PI / 2); q.rotateY(rw); q.translate(1549 + dx * s - dz * o, .03, 4273 + dz * s + dx * o); g.push(q); };
    for (const e of [0, 1]) for (let k = -3; k <= 3; k++) if (k) bar(e ? L - 14 : 14, k * 1.7, 18, .9); for (let s = 60; s < L - 50; s += 40) bar(s, 0, 22, .4);
    const P = [], I = []; for (const q of g) { const b = P.length / 3; P.push(...q.attributes.position.array); I.push(...Array.from(q.index.array, i => i + b)); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); const m = new T.Mesh(drape(G), new T.MeshStandardMaterial({ color: '#d5d5cf', roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); m.receiveShadow = true; scene.add(m);
  }
  mk('samolot', 1557, 4260, rw); mk('samolot', 1570, 3522, -1.5); mk('samolot', 1600, 3524, -1.5); mk('smiglowiec', 1700, 3530, .4); mk('smiglowiec', 3538, 38, 1);
  const floor = a => Math.max(0, world.floorAt(a.x, a.z, Math.max(a.y, .1))), q = []; let hint = 0;
  function blocked(a, r) { for (const o of world.query(a.x, a.z, r + 1, q, a.y)) { const h = o.t ? o.r > .25 ? 9 : o.h : o.h; if (h < a.y - .4) continue; let px = o.x, pz = o.z, rr = r + (o.r || 0); if (!o.t) { const vx = o.x1 - o.x0, vz = o.z1 - o.z0, t = clamp(((a.x - o.x0) * vx + (a.z - o.z0) * vz) / (vx * vx + vz * vz || 1), 0, 1); px = o.x0 + vx * t; pz = o.z0 + vz * t; } const dx = a.x - px, dz = a.z - pz, d = Math.hypot(dx, dz) || .01; if (d < rr) return [dx / d, dz / d, rr - d]; } return null; }
  function show(a, dt) { const u = a.m.userData; a.m.position.set(a.x, a.y + u.h, a.z); { /* drżenie na wolnych obrotach i kołysanie w zawisie */ const t = performance.now() / 1000, h = a.k === 'samolot' ? 0 : a.gnd ? 0 : Math.max(0, 1 - Math.hypot(a.vx, a.vz) / 12), b = a.rpm > .05 ? .0022 * (1.3 - a.rpm) : 0; a.m.rotation.set(a.roll + Math.sin(t * 1.3) * .022 * h + Math.sin(t * 47) * b, a.yaw, a.pitch + Math.sin(t * 1.05 + 1) * .018 * h + Math.sin(t * 39) * b); } a.spin += a.rpm * dt * (u.ax === 'x' ? 70 : 34); u.r.rotation[u.ax] = a.spin; u.d.visible = a.rpm > .3; if (u.t) u.t.rotation.z = a.spin * 3; }
  for (const a of list) show(a, 0);
  return { list, klapy(a, d) { if (a.k !== 'samolot') return null; a.klp = clamp((a.klp || 0) + d, 0, 3); return KLAPY[a.klp]; }, near(f) { return list.find(a => a.v < 2 && a.gnd && Math.hypot(a.x - f.x, a.z - f.z) < 5.5); }, get(k, x, z) { if (k === 'samolot') return list[0]; return list.filter(a => a.k === k).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; }, home(a) { [a.x, a.z, a.yaw] = a.home; a.y = 0; czysc(a); show(a, 0); }, show,
    fly(a, c, dt) { // c: roll, pitch (dodatni = nos w górę), yaw, up, dn, ham
      const fl = floor(a), h0 = relH(a.x, a.z); a.y0 = fl; if (a.dead) { a.dead -= dt; a.rpm = damp(a.rpm, 0, 2, dt); a.y = Math.max(fl, a.y - 12 * dt); show(a, dt); if (a.dead <= 0) { game.fade(() => this.home(a)); a.dead = 0; } return; }
      const crash = t => { if (a.dead) return; a.dead = 2.4; a.v = a.vx = a.vz = a.vy = 0; game.bang(14, false); game.big('Rozbity', t, 'bad'); };
      /* wiatr z pogody, przy ziemi słabnie; turbulencja rośnie z wiatrem i w środku dnia */
      const wi = game.wiatr?.() || 0, kw = .7, env = { fl, miekko: a.gnd && world.surface(a.x, a.z) > 6, w: [Math.cos(kw) * wi * 2, 0, Math.sin(kw) * wi * 2], bur: clamp((wi - .45) * .5, .1, 1) }, sam = a.k === 'samolot', ev = (sam ? lotSamolot : lotSmiglowiec)(a, c, Math.min(dt, .05), env);
      a.x += a.vx * dt; a.z += a.vz * dt; for (const [t, v] of ev) t === 'kraksa' ? crash(v) : game.touch(a, v);
      if (!a.dead) { const nis = a.y - fl > 3, b = blocked(a, sam ? nis ? 1.6 : 2.2 : nis ? 3.2 : 2); if (b) { if (a.v > (sam ? 9 : 7)) crash(sam ? 'Przeszkoda na drodze' : 'Wirnik zahaczył o przeszkodę'); else { a.x += b[0] * b[2]; a.z += b[1] * b[2]; const n = a.vx * b[0] + a.vz * b[1]; if (n < 0) { a.vx -= n * b[0]; a.vz -= n * b[1]; } } } }
      const [X0, Z0, X1, Z1] = world.bounds; if (a.x < X0 + 60 || a.x > X1 - 60 || a.z < Z0 + 60 || a.z > Z1 - 60) { a.yaw += wrap(Math.atan2(-((Z0 + Z1) / 2 - a.z), (X0 + X1) / 2 - a.x) - a.yaw) * dt * 1.5; if ((hint -= dt) < 0) { hint = 6; game.toast('Koniec mapy, zawracam'); } a.x = clamp(a.x, X0 + 20, X1 - 20); a.z = clamp(a.z, Z0 + 20, Z1 - 20); } if (!a.gnd) a.y = clamp(a.y + h0 - relH(a.x, a.z), fl - .5, 1400); /* w locie trzyma wysokość bezwzględną, nie nad gruntem */ show(a, dt);
    }, idle(dt, cur) { for (const a of list) { if (a !== cur) { if (a.rpm > .01) { a.rpm = damp(a.rpm, 0, .6, dt); show(a, dt); } } a.m.visible = Math.hypot(a.x - U.uCam.value.x, a.z - U.uCam.value.z) < 2200; } } };
}
