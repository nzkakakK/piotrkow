// Zderzenie dwóch pełnych aut oraz zaparkowane auta, które po uderzeniu ruszają: od tej chwili liczy je ta sama fizyka co auto gracza (masa, opony na ręcznym, ściany, zgniatanie)
import { clamp, sstep } from './core.js';
import { Car, SPECS, obb } from './physics.js';
import { bryla } from './bryly.js';
export const masaAuta = (t, zap = 1450) => SPECS[t]?.m || zap;
/* obrys auta skrócony o strefy zgniotu */
export const obrys = c => { const k = c.dmg.on ? c.dmg.skrot : [0, 0], d = (k[1] - k[0]) / 2, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return { x: c.x + cs * d, z: c.z - sn * d, yaw: c.yaw, hl: c.sp.hl - (k[0] + k[1]) / 2, hw: c.sp.hw }; };
/* jeden impuls, przeciwne skutki, każde według swojej masy i bezwładności. Zwraca impuls [Ns] */
export function zderzAuta(a, b, zdarz, styk) {
  const X = b.x - a.x, Z = b.z - a.z, r = a.sp.hl + b.sp.hl + .6; if (X * X + Z * Z > r * r) return 0; const o = styk ?? obb(obrys(a), obrys(b)); if (!o) return 0; const wa = bryla(a.sp).wys * .8, wb = bryla(b.sp).wys * .8, [g, nx, nz, px, pz] = o, wys = q => (q.gy || 0) + (Math.cos(q.yaw) * (px - q.x) - Math.sin(q.yaw) * (pz - q.z)) * Math.tan(clamp(q.pitch, -.7, .7)), ya = wys(a), yb = wys(b); /* wysokość w miejscu styku: uniesiony nos przechodzi nad maską */ if (ya + .12 > yb + wb || yb + .12 > ya + wa) return 0;
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), rx = px - b.x, rz = pz - b.z, W = -b.w, vb = [c * b.u + s * b.v + W * rz, -s * b.u + c * b.v - W * rx], rn = rz * nx - rx * nz, om = 1 / (1 / b.sp.m + rn * rn / b.sp.iz), mk = b.sp.m / (a.sp.m + b.sp.m), J = a.impulse(px, pz, nx, nz, Math.min(g, .35) * mk, vb, om);
  b.x -= nx * Math.min(g, .35) * (1 - mk); b.z -= nz * Math.min(g, .35) * (1 - mk); if (!(J > 0)) return 0; const dv = J / b.sp.m, vx = c * b.u + s * b.v - nx * dv, vz = -s * b.u + c * b.v - nz * dv, mo = sstep(6, 20, dv); b.u = c * vx - s * vz; b.v = s * vx + c * vz; b.w += rn * J / b.sp.iz * (.55 + .37 * mo); b.dmg.hitAt(b, px, pz, -nx, -nz, dv); b.hit = Math.max(b.hit, Math.min(1, dv / 9)); if (dv > 3) b.wstrzas(dv, -(c * nx - s * nz), -(s * nx + c * nz));
  if (dv > .5) zdarz?.('blacha', { p: [px, (ya + yb) / 2 + .6, pz], v: [(a.x - (a.px_ ?? a.x)) * 60, 0, 0], n: [nx, nz] }, J / Math.min(a.sp.m, b.sp.m)); return J;
}
/* zaparkowane auto stoi na ręcznym i na biegu: ustępuje dopiero, gdy siła pokona opony */
const POSTOJ = { thr: 0, brk: .22, st: 0, hb: 1, idle: true, analog: true };
export function createRuszone(world, { blisko, ruch, uderz, przenies }) {
  const L = new Set(), A = { L, pog: [0, 0] };
  const zbudz = p => { if (!p.c) { const c = p.c = new Car(SPECS[p.t] || SPECS.hatch5, world); c.place(p.x, p.z, p.yaw, p.y); if (p.dm) for (const k of ['a', 'b', 'eng', 'bend', 'flat', 'n', 'dach', 'kab']) if (p.dm[k] !== undefined) c.dmg[k] = Array.isArray(p.dm[k]) ? [...p.dm[k]] : p.dm[k]; } L.add(p); p.cich = 0; return p.c; };
  A.zbudz = zbudz; A.stop = p => { L.delete(p); };
  /* c: pełne auto (gracz albo inne ruszone). Zwraca największą zmianę prędkości tego auta */
  A.uderz = (c, ja) => { let mx = 0; for (const p of blisko(c.x, c.z, c.gy || 0)) { if (p === ja || p.gone || L.has(p) && ja) continue; const X = p.x - c.x, Z = p.z - c.z, r = p.hl + c.sp.hl + .5; if (X * X + Z * Z > r * r || !obb({ x: c.x, z: c.z, yaw: c.yaw, hl: c.sp.hl, hw: c.sp.hw }, p)) continue; const b = zbudz(p), o = obb(obrys(c), obrys(b)); if (!o) { L.delete(p); continue; } const J = zderzAuta(c, b, null, o); if (J > 0) { const dv = J / Math.min(c.sp.m, b.sp.m); if (dv > .5) uderz(p, o, dv); mx = Math.max(mx, J / c.sp.m); p.dm = b.dmg; } } return mx; };
  A.krok = dt => { if (!L.size) return; const l = [...L]; for (let i = 0; i < l.length; i++) { const p = l[i], c = p.c; if (p.gone) { L.delete(p); continue; } c.update(dt, POSTOJ, A.pog[0], A.pog[1]); if (c.speed > .3) { A.uderz(c, p); ruch(c); } for (let j = i + 1; j < l.length; j++) if (!l[j].gone && zderzAuta(c, l[j].c) > 0) l[j].cich = 0; }
    for (const p of l) { const c = p.c; p.x = c.x; p.z = c.z; p.yaw = c.yaw; p.y = c.gy || 0; p.pitch = c.pitch; p.roll = c.roll; if (c.dmg.any) p.dm = c.dmg; p.wys = c.heave; p.kola = c.wh; if (c.speed < .05 && Math.abs(c.w) < .04 && !c.prz) { if ((p.cich += dt) > .6) { c.u = c.v = c.w = 0; L.delete(p); przenies(p); } } else p.cich = 0; } };
  return A;
}
