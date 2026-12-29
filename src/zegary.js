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
  elek: { max: 240, krok: 20, tlo: ['#0c1416', '#040708'], ring: ['#27474a', '#0c1719'], cyf: '#dff7f4', kr: '#58d6c4', igla: '#58f0d6', akc: '#46e0c4', obr: 0, luk: 1, moc: 1 },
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

/* Wskaźniki na ekranie gry: jedna karta 340 × 172 w tym samym stylu dla każdego auta. Góra: pasek obrotów (w elektryku mocy i odzysku), środek: bieg, skrzynia i prędkość, dół: kontrolki i paliwo */
let W1 = 0, W2 = 0, W3 = 0, EK = 0; const POM = '#ffb52e', CZER = '#ff4b3a', ZIEL = '#46e07a', NIEB = '#5aa7ff', JAS = '#f4f6f8', SZA = '#9fabb4', TL = { c: null, k: '' }, N = 44, PX = 16, PW = 308;
const slup = i => 9 + 15 * (i / (N - 1)) ** 1.6; // wysokość słupka rośnie z obrotami
/* znaki kontrolek narysowane kreską, pole 24 × 24 wokół środka */
const reflektor = (x, pr) => { x.beginPath(); x.moveTo(1, -6.5); x.bezierCurveTo(10, -6.5, 10, 6.5, 1, 6.5); x.closePath(); x.stroke(); for (const k of [-4.5, -1.5, 1.5, 4.5]) { x.moveTo(-2, k); x.lineTo(-9, k + (pr ? 0 : 2.4)); } x.stroke(); };
const ZNAK = {
  l: x => { x.beginPath(); x.moveTo(-10, 0); x.lineTo(-1, -8); x.lineTo(-1, -3.6); x.lineTo(9, -3.6); x.lineTo(9, 3.6); x.lineTo(-1, 3.6); x.lineTo(-1, 8); x.closePath(); x.fill(); }, r: x => { x.scale(-1, 1); ZNAK.l(x); },
  mij: x => reflektor(x, 0), dro: x => reflektor(x, 1), mgl: x => { reflektor(x, 0); x.beginPath(); x.moveTo(-5, -8); x.bezierCurveTo(-8, -3, -2, 2, -5.5, 8); x.stroke(); },
  recz: x => { x.beginPath(); x.arc(0, 0, 6.2, 0, PI2); x.stroke(); x.beginPath(); x.arc(0, 0, 9.4, 2.4, 3.9); x.stroke(); x.beginPath(); x.arc(0, 0, 9.4, -.75, .75); x.stroke(); x.font = `700 10px ${F}`; x.fillText('P', 0, .8); },
  esp: x => { x.beginPath(); x.roundRect(-5, -8, 10, 6.5, 2); x.stroke(); x.beginPath(); x.moveTo(-4, 1); x.bezierCurveTo(-8, 4, 0, 5, -5, 9); x.moveTo(4, 1); x.bezierCurveTo(0, 4, 8, 5, 3, 9); x.stroke(); },
};
const KON = [['l', ZIEL], ['r', ZIEL], ['mij', ZIEL], ['dro', NIEB], ['mgl', POM], ['recz', CZER], ['esp', POM]];
const kontrolka = (x, k, i, kol) => { x.save(); x.translate(28 + i * 26, 151); x.lineWidth = 1.7; x.strokeStyle = x.fillStyle = kol; x.textAlign = 'center'; x.textBaseline = 'middle'; ZNAK[k](x); x.restore(); };
const dystrybutor = (x, kol) => { x.strokeStyle = x.fillStyle = kol; x.lineWidth = 1.6; x.beginPath(); x.roundRect(224, 143, 9, 16, 1.5); x.moveTo(222, 159); x.lineTo(235, 159); x.moveTo(233, 147); x.lineTo(237, 150); x.lineTo(237, 156); x.stroke(); x.fillRect(226, 145.5, 5, 4.5); }, piorun = (x, kol) => { x.fillStyle = kol; x.beginPath(); x.moveTo(231, 142); x.lineTo(223, 153); x.lineTo(228.5, 153); x.lineTo(226.5, 161); x.lineTo(235.5, 149); x.lineTo(229.8, 149); x.closePath(); x.fill(); };
/* skrzynia: w manualu mała kulisa z drążkiem, w automacie P R N D i słupki biegów */
function skrzynka(x, c, b, thr, dt, tlo) {
  const X = 92, Y = 62, W = 92, H = 66;
  if (c.sp.aut || c.sp.gears.length < 2) {
    const L = ['P', 'R', 'N', 'D'], o = opisBiegu(c, thr)[0]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 17px ${F}`;
    if (tlo) { x.fillStyle = SZA; L.forEach((t, k) => x.fillText(t, X + 12 + k * 22, Y + 18)); return; } const i = Math.max(0, L.indexOf(o)); G.a = G.a === null ? i : damp(G.a, i, 14, dt); x.fillStyle = POM; x.beginPath(); x.roundRect(X + 1 + G.a * 22, Y + 5, 22, 25, 5); x.fill(); x.fillStyle = '#160d04'; x.fillText(o, X + 12 + i * 22, Y + 18);
    if (c.sp.hyb) { /* hybryda: co teraz napędza koła */ const q = c.hy, ev = !q || q.ev; x.fillStyle = ev ? ZIEL : '#ffffff1f'; x.beginPath(); x.roundRect(X + 1, Y + 38, 34, 21, 5); x.fill(); x.fillStyle = ev ? '#06150b' : '#ffffff66'; x.font = `700 14px ${F}`; x.fillText('EV', X + 18, Y + 49); x.textAlign = 'left'; x.fillStyle = SZA; x.font = `600 12.5px ${F}`; x.fillText(ev ? 'silnik stoi' : `${Math.round((c.rpm || 0) / 100) * 100}`, X + 41, Y + 49); return; }
    const n = c.sp.gears.length; if (n > 1) for (let k = 0; k < n; k++) { x.fillStyle = k + 1 === b ? POM : k + 1 < b ? '#ffb52e70' : '#ffffff26'; x.fillRect(X + 1 + k * 88 / n, Y + 46, 88 / n - 3, 7); } return;
  }
  const u = G.u || uklad(c.sp), n = u.kol, px = k => X + 10 + (n > 1 ? k / (n - 1) : .5) * (W - 20), py = r => Y + H / 2 + r * 15;
  if (tlo) { const v = uklad(c.sp), m = v.kol, qx = k => X + 10 + (m > 1 ? k / (m - 1) : .5) * (W - 20); x.strokeStyle = '#ffffff33'; x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(qx(0), py(0)); x.lineTo(qx(m - 1), py(0)); for (const q of Object.values(v)) if (Array.isArray(q)) { x.moveTo(qx(q[0]), py(0)); x.lineTo(qx(q[0]), py(q[1])); } x.stroke(); x.lineCap = 'butt'; x.fillStyle = SZA; x.font = `600 12.5px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const k in v) if (Array.isArray(v[k])) x.fillText(+k < 0 ? 'R' : k, qx(v[k][0]), py(v[k][1] * 1.75)); return; }
  x.fillStyle = POM; x.beginPath(); x.arc(px(G.x), py(G.y), 6.5, 0, PI2); x.fill();
}
/* s: stan kontrolek { l, r, mij, dro, mgl, recz, esp, pal: 0–1 } */
export function zegary(x, c, thr, dt, s = {}) {
  const S = c.sp, W = x.canvas.width, k0 = W / 340, hy = S.hyb ? c.hy || { soc: .6, ev: true, kw: 0 } : null, el = !!S.elek || !!hy, red = S.red, m = Math.ceil(red / 1000 + .4) * 1000, k = [S.type, S.d, red, W, el, document.fonts?.status, !!hy].join(), b = biegAuta(c, thr), man = !S.aut && S.gears.length > 1; W1 = damp(W1, c.kmh, 18, dt); W2 = damp(W2, c.rpm || 0, 18, dt); if (man) drazek(c, c.shift > .06 ? 0 : b, dt);
  const zero = Math.round(N * .28), hw = i => el ? 16 : slup(i), kr = i => PX + i * PW / N;
  if (TL.k !== k) { TL.k = k; TL.c ||= document.createElement('canvas'); TL.c.width = W; TL.c.height = x.canvas.height; const t = TL.c.getContext('2d'); t.scale(k0, k0); t.fillStyle = '#0d1116c4'; t.beginPath(); t.roundRect(0, 0, 340, 172, 10); t.fill();
    for (let i = 0; i < N; i++) { t.fillStyle = !el && (i + .5) / N * m >= red * .95 ? '#ff4b3a66' : '#ffffff24'; t.fillRect(kr(i), 38 - hw(i), PW / N - 2, hw(i)); }
    t.fillStyle = SZA; t.font = `600 12px ${F}`; t.textBaseline = 'middle'; if (hy) { t.textAlign = 'left'; t.fillText('ładuje', PX, 48); t.textAlign = 'center'; t.fillStyle = ZIEL; t.fillText('na prądzie', kr(zero) + PW * .19, 48); t.fillStyle = SZA; t.textAlign = 'right'; t.fillText('z silnikiem', PX + PW, 48); } else if (el) { t.textAlign = 'left'; t.fillText('odzysk', PX, 48); t.textAlign = 'right'; t.fillText('moc', PX + PW, 48); } else { const kk = m <= 3000 ? 500 : 1000; for (let v = 0; v <= m; v += kk) { t.textAlign = v === 0 ? 'left' : v === m ? 'right' : 'center'; t.fillStyle = v >= red * .95 ? '#ff8a7d' : SZA; t.fillText(String(v / 1000).replace('.', ','), PX + PW * v / m, 48); } }
    t.fillStyle = '#ffffff14'; t.beginPath(); t.roundRect(16, 62, 62, 66, 8); t.fill(); skrzynka(t, c, b, thr, dt, 1); t.textAlign = 'right'; t.textBaseline = 'alphabetic'; t.fillStyle = SZA; t.font = `600 14px ${F}`; t.fillText('km/h', 324, 123); KON.forEach(([z], i) => kontrolka(t, z, i, '#ffffff2e')); t.fillStyle = '#ffffff24'; t.beginPath(); t.roundRect(244, 147, 80, 8, 4); t.fill(); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, x.canvas.height); x.drawImage(TL.c, 0, 0); x.setTransform(k0, 0, 0, k0, 0, 0);
  if (el) { /* wskaźnik mocy: z prawdziwego bilansu; w lewo ładowanie, w prawo moc na kołach */ const e = c.ekw || 0, lad = hy ? S.hyb.kw : Math.min(c.kwMax, 120), cel = e < -.6 && !(c.nkw > 1) ? e / lad : (c.nkw || 0) / (hy ? S.hyb.ice + S.hyb.kw * .6 : c.kwMax), p = W3 = damp(W3, clamp(cel, -1, 1), 9, dt), do_ = p < 0 ? zero + p * zero : zero + p * (N - zero); for (let i = 0; i < N; i++) { const on = p < 0 ? i < zero && i >= do_ : i >= zero && i < do_; if (!on) continue; x.fillStyle = p < 0 || hy && hy.ev ? ZIEL : i > N * .85 ? POM : JAS; x.fillRect(kr(i), 38 - hw(i), PW / N - 2, hw(i)); } x.fillStyle = JAS; x.fillRect(kr(zero) - 2, 18, 2, 22); EK = damp(EK, e, 6, dt); const w = Math.round(Math.abs(EK)); if (w) { x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = `700 13px ${F}`; x.fillStyle = EK < 0 ? ZIEL : SZA; x.fillText(EK < 0 ? `+${w} kW do baterii` : `${w} kW z baterii`, 92, 131); } }
  else { const n = W2 / m * N; for (let i = 0; i < N && i < n; i++) { const o = (i + .5) / N * m; x.globalAlpha = Math.min(1, n - i); x.fillStyle = o >= red * .95 ? CZER : o >= red * .8 ? POM : JAS; x.fillRect(kr(i), 38 - hw(i), PW / N - 2, hw(i)); } x.globalAlpha = 1; }
  if (S.tryby && c.tryb !== 1) { x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = c.tryb ? CZER : ZIEL; x.font = `700 13px ${F}`; x.fillText(c.tryb ? 'SPORT' : 'EKO', 324, 72); }
  if (hy) { /* poziom baterii trakcyjnej nad paliwem */ const n = 8, on = Math.ceil(hy.soc * n - .01); for (let i = 0; i < n; i++) { x.fillStyle = i < on ? hy.soc < .28 ? POM : ZIEL : '#ffffff24'; x.fillRect(244 + i * 10, 136, 8, 6); } }
  const goni = !el && W2 > red * .93; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = goni ? CZER : b < 0 ? POM : JAS; x.font = `700 52px ${F}`; const op = S.aut && b > 0 && S.gears.length > 1 && !hy ? String(b) : hy ? opisBiegu(c, thr)[0] : opisBiegu(c, thr); x.fillText(op, 47, 98); skrzynka(x, c, b, thr, dt, 0);
  x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillStyle = JAS; x.font = `700 62px ${F}`; x.fillText(Math.round(W1), 286, 124);
  KON.forEach(([z, kol], i) => { if (s[z]) kontrolka(x, z, i, kol); }); const pal = clamp(s.pal ?? 1, 0, 1), ma = pal < .12, kp = ma ? CZER : JAS; S.elek ? piorun(x, ma ? CZER : SZA) : dystrybutor(x, ma ? CZER : SZA); if (pal > .01) { x.fillStyle = kp; x.beginPath(); x.roundRect(244, 147, Math.max(8, 80 * pal), 8, 4); x.fill(); }
}
/* tarcze w desce Laguny */
export function deskaLaguny(e, c, thr, dt) {
  const x = e.c.getContext('2d'), st = STYL.laguna, w = e.c.width, h = e.c.height, r = h * .49; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#050507'; x.fillRect(0, 0, w, h); kolo(x, r + 4, h / 2, r, st); skala(x, r + 4, h / 2, r, st, 6, 1, v => v, 4.6, '#e8301f', .17); igla(x, r + 4, h / 2, r, st, (c.rpm || 0) / 6000); kolo(x, w - r - 4, h / 2, r, st); skala(x, w - r - 4, h / 2, r, st, 240, 40, v => v, undefined, '', .13); igla(x, w - r - 4, h / 2, r, st, c.kmh / 240);
  x.fillStyle = '#0d1116'; x.beginPath(); x.roundRect(w / 2 - 82, 26, 164, h - 52, 12); x.fill(); x.fillStyle = '#ffb066'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 92px ${F}`; x.fillText(opisBiegu(c, thr), w / 2, h * .36); x.font = `700 58px ${F}`; x.fillStyle = '#f2f4f6'; x.fillText(Math.round(c.kmh), w / 2, h * .68); x.font = `500 20px ${F}`; x.fillText('km/h', w / 2, h * .84); e.t.needsUpdate = true;
}
export function radioLaguny(e, godz, ulica, temp) { const x = e.c.getContext('2d'), w = e.c.width, h = e.c.height, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16202b'); g.addColorStop(1, '#0a0f15'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ff9d4a'; x.fillRect(0, h - 8, w, 3); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = `700 74px ${F}`; x.fillText(godz, 26, 66); x.textAlign = 'right'; x.font = `600 40px ${F}`; x.fillStyle = '#ffc795'; x.fillText(temp + '°C', w - 26, 62); x.textAlign = 'left'; x.fillStyle = '#bcd0e0'; x.font = `500 34px ${F}`; x.fillText(ulica || 'Piotrków Trybunalski', 26, 142, w - 52); e.t.needsUpdate = true; }
