// Zegary auta: tarcza dobrana do modelu, ekran skrzyni biegów z animacją drążka; ten sam rysunek trafia na ekran gry i na deskę Laguny
import { clamp, damp } from './core.js';
const A0 = 2.36, A1 = 7.06, F = 'Saira,Arial,sans-serif', PI2 = Math.PI * 2; // zakres wskazówki: od lewego dołu, przez górę, do prawego dołu
/* style tarcz */
const STYL = {
  laguna: { max: 240, krok: 20, tlo: ['#1b1e24', '#07080a'], ring: ['#f1f3f5', '#6d737a'], cyf: '#f4f6f8', kr: '#dfe5ea', igla: '#ff3b24', akc: '#ff8a2a', obr: 1 },
  retro: { max: 140, krok: 20, tlo: ['#23211c', '#0e0d0a'], ring: ['#b9b3a2', '#4c483d'], cyf: '#e9e0b8', kr: '#d9cf9f', igla: '#ff7a1c', akc: '#e9c14a', obr: 0 },
  klasyk: { max: 200, krok: 20, tlo: ['#1c1d1f', '#0a0a0b'], ring: ['#4a4c50', '#1d1e20'], cyf: '#ffd27a', kr: '#e0a64a', igla: '#ff5a1e', akc: '#ffb040', obr: 1 },
  nowy: { max: 240, krok: 20, tlo: ['#10161d', '#05080b'], ring: ['#3a4652', '#121820'], cyf: '#e6f1fa', kr: '#7fb4dd', igla: '#ffffff', akc: '#4db4ff', obr: 1, luk: 1 },
  sport: { max: 280, krok: 20, tlo: ['#1b0d0d', '#060303'], ring: ['#c0392f', '#3a0d0a'], cyf: '#ffffff', kr: '#ff9d92', igla: '#ff2a1a', akc: '#ff4636', obr: 1 },
  elek: { max: 220, krok: 20, tlo: ['#0c1416', '#040708'], ring: ['#27474a', '#0c1719'], cyf: '#dff7f4', kr: '#58d6c4', igla: '#58f0d6', akc: '#46e0c4', obr: 0, luk: 1, moc: 1 },
  ciezki: { max: 125, krok: 25, tlo: ['#e9ebe8', '#c3c7c6'], ring: ['#2e3336', '#101214'], cyf: '#16191b', kr: '#30363a', igla: '#d62a18', akc: '#2f8f4a', obr: 1, jasny: 1 },
};
export const stylAuta = s => s.type === 'laguna' ? 'laguna' : s.type === 'maluch' ? 'retro' : s.elek ? 'elek' : s.big ? 'ciezki' : ['klasyk', 'kombi3', 'hatch3', 'mini'].includes(s.type) ? 'klasyk' : ['coupe', 'radiowoz'].includes(s.type) ? 'sport' : 'nowy';
export const skrzynia = s => s.aut ? 'A' : 'M';

/* pozycja drążka: [kolumna, rząd]; R w Lagunie z lewej u góry, w pozostałych za ostatnim biegiem */
const uklad = s => { const n = s.gears.length, k = [], lewo = s.type === 'laguna' || s.type === 'autobus'; for (let i = 0; i < n; i++) k[i + 1] = [(i >> 1) + (lewo ? 1 : 0), i % 2 ? 1 : -1]; k[-1] = lewo ? [0, -1] : n % 2 ? [n >> 1, 1] : [n / 2, n === 4 ? 1 : 1]; if (!lewo && !(n % 2)) k[-1] = [n / 2, 1]; k.kol = Math.max(...Object.values(k).filter(Array.isArray).map(q => q[0])) + 1; return k; };
const G = { sp: null, u: null, x: 0, y: 0, cel: null, t: 1, a: null };
/* dąży po ścieżkach kulisy: najpierw do luzu, potem w bok, na końcu w bieg */
function drazek(c, bieg, dt) {
  if (G.sp !== c.sp) { G.sp = c.sp; G.u = uklad(c.sp); G.x = (G.u.kol - 1) / 2; G.y = 0; }
  const q = bieg === 0 ? [clamp(Math.round(G.x), 0, G.u.kol - 1), 0] : G.u[bieg] || G.u[1], v = 11 * dt; if (Math.abs(G.x - q[0]) > .02) { if (Math.abs(G.y) > .06) G.y -= Math.sign(G.y) * Math.min(Math.abs(G.y), v); else G.x += clamp(q[0] - G.x, -v * 1.4, v * 1.4); } else { G.x = q[0]; G.y += clamp(q[1] - G.y, -v, v); }
}
export const polozenie = () => G.u ? [G.x - (G.u.kol - 1) / 2, G.y] : [0, 0];
export const biegAuta = (c, thr) => c.gear < 0 ? -1 : c.speed < .3 && !thr ? 0 : c.gear;
export const opisBiegu = (c, thr) => { const b = biegAuta(c, thr); return c.sp.aut ? b < 0 ? 'R' : b === 0 ? c.brk > .05 || c.speed < .05 ? 'P' : 'N' : c.sp.gears.length > 1 ? 'D' + b : 'D' : b < 0 ? 'R' : b === 0 ? 'N' : String(b); };

function kolo(x, cx, cy, r, st) {
  let g = x.createRadialGradient(cx, cy - r * .35, r * .1, cx, cy, r); g.addColorStop(0, st.tlo[0]); g.addColorStop(1, st.tlo[1]); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, PI2); x.fill();
  g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, st.ring[0]); g.addColorStop(.5, st.ring[1]); g.addColorStop(1, st.ring[0]); x.strokeStyle = g; x.lineWidth = r * .055; x.beginPath(); x.arc(cx, cy, r * .97, 0, PI2); x.stroke(); x.strokeStyle = '#0007'; x.lineWidth = r * .02; x.beginPath(); x.arc(cx, cy, r * .93, 0, PI2); x.stroke();
}
function skala(x, cx, cy, r, st, max, krok, opis, od, kolOd, fs = .125) { // podziałka i cyfry; od: początek czerwonego pola
  const n = Math.round(max / krok), ma = 4; for (let i = 0; i <= n * ma; i++) { const v = i / (n * ma), a = A0 + (A1 - A0) * v, d = i % ma === 0, red = od !== undefined && v * max >= od - 1e-6; x.strokeStyle = red ? kolOd : d ? st.cyf : st.kr; x.globalAlpha = d ? 1 : .65; x.lineWidth = r * (d ? .024 : .011); const r0 = r * (d ? .79 : .835), c = Math.cos(a), s = Math.sin(a); x.beginPath(); x.moveTo(cx + c * r0, cy + s * r0); x.lineTo(cx + c * r * .895, cy + s * r * .895); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = st.cyf; x.font = `600 ${r * fs}px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= n; i++) { const a = A0 + (A1 - A0) * i / n; x.fillText(opis(i * krok), cx + Math.cos(a) * r * .655, cy + Math.sin(a) * r * .655); }
}
function igla(x, cx, cy, r, st, f, dl = .84) {
  const a = A0 + (A1 - A0) * clamp(f, 0, 1.02); x.save(); x.translate(cx, cy); x.rotate(a); x.shadowColor = st.jasny ? '#0006' : st.igla; x.shadowBlur = r * .06; x.fillStyle = st.igla; x.beginPath(); x.moveTo(-r * .14, -r * .02); x.lineTo(r * dl, -r * .008); x.lineTo(r * dl, r * .008); x.lineTo(-r * .14, r * .02); x.closePath(); x.fill(); x.restore();
  const g = x.createRadialGradient(cx, cy - r * .03, 0, cx, cy, r * .11); g.addColorStop(0, '#5a5f66'); g.addColorStop(1, '#101214'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * .105, 0, PI2); x.fill();
}
const luk = (x, cx, cy, r, f, kol, w) => { x.lineCap = 'round'; x.strokeStyle = kol; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, A0, A0 + (A1 - A0) * clamp(f, .001, 1)); x.stroke(); x.lineCap = 'butt'; };

/* mały ekran skrzyni: kulisa z drążkiem albo pasek P R N D */
export function ekranSkrzyni(x, X, Y, W, H, c, thr, st, dt) {
  const b = biegAuta(c, thr), o = opisBiegu(c, thr); x.fillStyle = '#05080be8'; x.strokeStyle = st.jasny ? '#30363a' : st.ring[0] + '88'; x.lineWidth = W * .012; x.beginPath(); x.roundRect(X, Y, W, H, W * .07); x.fill(); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; const akc = st.jasny ? '#6fd08a' : st.akc;
  if (c.sp.aut) {
    const L = ['P', 'R', 'N', 'D'], i = L.indexOf(o[0]); G.a = G.a === null ? i : damp(G.a, i, 14, dt); const px = k => X + W * (.17 + k * .22), py = Y + H * .28; x.fillStyle = akc; x.globalAlpha = .95; x.beginPath(); x.roundRect(px(G.a) - W * .1, py - H * .17, W * .2, H * .34, W * .04); x.fill(); x.globalAlpha = 1; L.forEach((t, k) => { const w = clamp(1 - Math.abs(G.a - k), 0, 1); x.fillStyle = w > .5 ? '#061014' : '#a9b6c0'; x.font = `700 ${H * .26}px ${F}`; x.fillText(t, px(k), py + H * .015); });
    const n = c.sp.gears.length; if (n > 1) { const w = W * .8 / n; for (let k = 0; k < n; k++) { const on = b === k + 1; x.fillStyle = on ? akc : k + 1 < b ? akc + '66' : '#33404a'; const h = H * (.10 + .15 * (k + 1) / n) * (on && c.shift > 0 ? .75 : 1); x.beginPath(); x.roundRect(X + W * .1 + k * w + w * .1, Y + H * .86 - h, w * .8, h, 3); x.fill(); } x.fillStyle = '#cfd8de'; x.font = `600 ${H * .11}px ${F}`; x.fillText(b > 0 ? `bieg ${b} z ${n}` : 'automat', X + W / 2, Y + H * .55); } else { x.fillStyle = '#cfd8de'; x.font = `600 ${H * .13}px ${F}`; x.fillText('jeden bieg', X + W / 2, Y + H * .72); }
    return;
  }
  drazek(c, c.shift > .06 ? 0 : b, dt); const u = G.u, n = u.kol, bw = W * .62, px = k => X + W * .08 + (n > 1 ? k / (n - 1) : .5) * bw * .92 + bw * .04, py = r => Y + H * .5 + r * H * .235;
  x.strokeStyle = '#46525c'; x.lineWidth = W * .034; x.lineCap = 'round'; x.beginPath(); x.moveTo(px(0), py(0)); x.lineTo(px(n - 1), py(0)); for (const [k, q] of Object.entries(u)) if (Array.isArray(q)) { x.moveTo(px(q[0]), py(0)); x.lineTo(px(q[0]), py(q[1])); } x.stroke(); x.lineCap = 'butt';
  x.font = `700 ${H * .15}px ${F}`; for (const k in u) { const q = u[k]; if (!Array.isArray(q)) continue; const on = +k === b; x.fillStyle = on ? akc : '#93a0aa'; x.fillText(+k < 0 ? 'R' : k, px(q[0]), py(q[1] * 1.63)); }
  const gx = px(G.x), gy = py(G.y), g = x.createRadialGradient(gx - W * .012, gy - W * .015, 0, gx, gy, W * .055); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, akc); g.addColorStop(1, '#20150c'); x.fillStyle = g; x.beginPath(); x.arc(gx, gy, W * .052, 0, PI2); x.fill();
  x.fillStyle = akc; x.font = `700 ${H * .46}px ${F}`; x.fillText(o, X + W * .855, Y + H * .47); x.fillStyle = '#93a0aa'; x.font = `600 ${H * .10}px ${F}`; x.fillText('manual', X + W * .855, Y + H * .80);
}
let W1 = 0, W2 = 0; // wygładzone wskazówki
/* zegary na ekranie gry, układ 460 × 300: prędkościomierz z prawej, obrotomierz albo moc z lewej, pod nim skrzynia */
const TL = { c: null, k: '' };
export function zegary(x, c, thr, dt) {
  const kt = stylAuta(c.sp), st = STYL[kt], W = x.canvas.width, S = W / 460, max = st.max, cx = 312, cy = 150, r = 140, r2 = 68, ax = 92, ay = 84, red = c.sp.red, m = Math.ceil(red / 1000 + .4) * 1000, k = [kt, red, W, document.fonts?.status].join(); W1 = damp(W1, c.kmh, 14, dt); W2 = damp(W2, c.rpm || 0, 16, dt);
  if (TL.k !== k) { TL.k = k; TL.c ||= document.createElement('canvas'); TL.c.width = W; TL.c.height = x.canvas.height; const t = TL.c.getContext('2d'); t.scale(S, S); t.shadowColor = '#000a'; t.shadowBlur = 14 * S; kolo(t, cx, cy, r, st); t.shadowBlur = 10 * S; kolo(t, ax, ay, r2, st); t.shadowBlur = 0; if (st.luk) luk(t, cx, cy, r * .865, 1, '#ffffff14', 9); skala(t, cx, cy, r, st, max, st.krok, v => v, undefined, '', max > 200 ? .108 : .125); t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = st.cyf; t.globalAlpha = .75; t.font = `500 ${r * .105}px ${F}`; t.fillText('km/h', cx, cy + r * .67); if (st.moc) { t.globalAlpha = 1; luk(t, ax, ay, r2 * .8, 1, '#ffffff18', 9); } else { t.globalAlpha = .7; t.font = `500 9px ${F}`; t.fillText('×1000', ax, ay + r2 * .5); t.globalAlpha = 1; skala(t, ax, ay, r2, st, m / 1000, 1, v => v, red / 1000 * .96, '#e8301f', m > 7000 ? .16 : .19); } }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, x.canvas.height); x.drawImage(TL.c, 0, 0); x.setTransform(S, 0, 0, S, 0, 0);
  if (st.luk) luk(x, cx, cy, r * .865, W1 / max, st.akc, 9); igla(x, cx, cy, r, st, W1 / max, st.luk ? .76 : .84); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = st.cyf; x.font = `700 ${r * .36}px ${F}`; x.fillText(Math.round(c.kmh), cx, cy + r * .44);
  if (st.moc) { const p = clamp(c.thr > .02 ? c.moc || 0 : c.speed > 2 ? -Math.max(.18, c.brk || 0) : 0, -1, 1); luk(x, ax, ay, r2 * .8, Math.abs(p), p < 0 ? '#5dff8a' : st.akc, 9); x.fillStyle = st.cyf; x.font = `700 24px ${F}`; x.fillText(Math.round(Math.abs(p) * 100), ax, ay - 2); x.font = `500 11px ${F}`; x.fillText(p < 0 ? 'odzysk %' : 'moc %', ax, ay + 20); } else igla(x, ax, ay, r2, st, W2 / m);
  ekranSkrzyni(x, 6, 170, 172, 112, c, thr, st, dt);
}
/* tarcze w desce Laguny */
export function deskaLaguny(e, c, thr, dt) {
  const x = e.c.getContext('2d'), st = STYL.laguna, w = e.c.width, h = e.c.height, r = h * .49; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#050507'; x.fillRect(0, 0, w, h); kolo(x, r + 4, h / 2, r, st); skala(x, r + 4, h / 2, r, st, 6, 1, v => v, 4.6, '#e8301f', .17); igla(x, r + 4, h / 2, r, st, (c.rpm || 0) / 6000); kolo(x, w - r - 4, h / 2, r, st); skala(x, w - r - 4, h / 2, r, st, 240, 40, v => v, undefined, '', .13); igla(x, w - r - 4, h / 2, r, st, c.kmh / 240);
  x.fillStyle = '#0d1116'; x.beginPath(); x.roundRect(w / 2 - 82, 26, 164, h - 52, 12); x.fill(); x.fillStyle = '#ffb066'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 92px ${F}`; x.fillText(opisBiegu(c, thr), w / 2, h * .36); x.font = `700 58px ${F}`; x.fillStyle = '#f2f4f6'; x.fillText(Math.round(c.kmh), w / 2, h * .68); x.font = `500 20px ${F}`; x.fillText('km/h', w / 2, h * .84); e.t.needsUpdate = true;
}
export function radioLaguny(e, godz, ulica, temp) { const x = e.c.getContext('2d'), w = e.c.width, h = e.c.height, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16202b'); g.addColorStop(1, '#0a0f15'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ff9d4a'; x.fillRect(0, h - 8, w, 3); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = `700 74px ${F}`; x.fillText(godz, 26, 66); x.textAlign = 'right'; x.font = `600 40px ${F}`; x.fillStyle = '#ffc795'; x.fillText(temp + '°C', w - 26, 62); x.textAlign = 'left'; x.fillStyle = '#bcd0e0'; x.font = `500 34px ${F}`; x.fillText(ulica || 'Piotrków Trybunalski', 26, 142, w - 52); e.t.needsUpdate = true; }
