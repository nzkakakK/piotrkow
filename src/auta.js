// Dane nowych modeli aut: wczytanie, tablice rejestracyjne, malowania służb i części dodane do wariantów
import { T, canvas, loadBin } from './core.js';
import { zbudujKolo, osadz, DOBOR } from './kola.js';
/* wariant: bryła bazowa, malowanie i dodatkowe bryły [część, x, y, z, długość, wysokość, szerokość] */
export const TYPY = ['miejski', 'kompakt', 'liftback', 'sedan', 'kombi', 'limuzyna', 'kombi2', 'suv', 'hatch3', 'coupe', 'sedan2', 'elektryk', 'maluch', 'dostawczy', 'radiowoz', 'klasyk', 'van', 'pikap', 'mini', 'hatch5', 'kombi3'];
export const WARIANTY = {
  dostawczy: { b: 'dostawczy', bry: [[3, 2.3, .78, 0, .1, .5, 1.2]] },
  radiowoz: { b: 'radiowoz', liv: 'policja', bry: [[3, -.32, 1.455, 0, .3, .05, 1.06], [18, -.32, 1.515, -.36, .26, .09, .36], [18, -.32, 1.515, .36, .26, .09, .36], [16, -.32, 1.51, 0, .24, .08, .32]] },
  taxi: { b: 'sedan2', liv: 'taxi', bry: [[15, -.2, 1.53, 0, .16, .13, .5], [3, -.2, 1.465, 0, .18, .03, .54]] },
  karetka: { b: 'dostawczy', liv: 'karetka', bry: [[3, 2.3, .78, 0, .1, .5, 1.2], [18, 1.0, 2.5, 0, .3, .13, 1.4], [18, -2.45, 2.5, 0, .14, .12, 1.2]] },
  kurier: { b: 'dostawczy', liv: 'kurier', bry: [[3, 2.3, .78, 0, .1, .5, 1.2]] }, minibus: { b: 'dostawczy', liv: 'minibus', bry: [[3, 2.3, .78, 0, .1, .5, 1.2], [15, .98, 2.5, 0, .1, .16, .8], [2, -.7, 2.5, 0, 1.2, .14, 1.2]] },
};
const wczytajObraz = async (u, px) => { const b = await (await fetch(u)).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let i = await createImageBitmap(b, o); if (i.width > px) { i.close(); i = await createImageBitmap(b, { ...o, resizeWidth: px, resizeHeight: px, resizeQuality: 'high' }); } const t = new T.Texture(i); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
/* położenie lamp z siatki auta: środek ciężkości szkła reflektorów i kloszy tylnych; opis z pliku zostaje tylko tam, gdzie lampy są namalowane na teksturze */
function lampy(m, L) {
  const zb = (cz, w) => { let n = 0, y = 0, z = 0, x = 0; for (let k = 0; k < m.I.length; k += 3) { const [a, b, c] = [m.I[k], m.I[k + 1], m.I[k + 2]]; if (!cz.includes(m.A[a])) continue; const X = (m.P[a * 3] + m.P[b * 3] + m.P[c * 3]) / 3, Y = (m.P[a * 3 + 1] + m.P[b * 3 + 1] + m.P[c * 3 + 1]) / 3, Z = Math.abs(m.P[a * 3 + 2] + m.P[b * 3 + 2] + m.P[c * 3 + 2]) / 3; if (!w(X, Y, Z)) continue; const u = [0, 1, 2].map(i => m.P[b * 3 + i] - m.P[a * 3 + i]), v = [0, 1, 2].map(i => m.P[c * 3 + i] - m.P[a * 3 + i]), f = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); n += f; x += X * f; y += Y * f; z += Z * f; } return n > 1e-4 ? [x / n, y / n, z / n] : null; };
  const p = zb([5], (x, y, z) => x > .9 && y > .45 && y < 1.35 && z > .25), t = zb([6], (x, y, z) => x < -1.1 && y > .55 && z > .3 && y < 1.6), [a, b, c, d, e, f] = L;
  return [p ? p[0] + .05 : a, p ? p[1] : b, p ? p[2] : c, t ? t[0] - .03 : d, t ? t[1] : e, t ? t[2] : f ?? c * 1.05]; }
export async function loadAuta(px = 2048) {
  const A = {}; await Promise.all(TYPY.map(async k => { const { buf, at, head } = await loadBin(`data/auta/${k}.bin.gz`), dv = new DataView(buf), lin = [...Array(256)].map((_, i) => new T.Color().setRGB(i / 255, 0, 0, T.SRGBColorSpace).r);
    const siatka = h => { const n = h.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n), C = new Float32Array(n * 4), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const o = at + h.v + i * 20; for (let j = 0; j < 3; j++) { P[i * 3 + j] = dv.getInt16(o + j * 2, true) / 5000; N[i * 3 + j] = dv.getInt8(o + 8 + j) / 127; C[i * 4 + j] = lin[dv.getUint8(o + 12 + j)]; } const p = dv.getUint8(o + 6); A[i] = p === 14 ? 5 : p; C[i * 4 + 3] = dv.getUint8(o + 7); U[i * 2] = dv.getUint16(o + 16, true) / 65535; U[i * 2 + 1] = dv.getUint16(o + 18, true) / 65535; } return { P, N, A, C, U, I: new (h.w === 2 ? Uint16Array : Uint32Array)(buf, at + h.i, h.c) }; };
    A[k] = { ...head, lods: head.lods.map(siatka), kolo: head.kolo.map(siatka), wn: head.wn && siatka(head.wn), tex: head.tex ? await wczytajObraz(`assets/auta/${k}.webp`, px) : null }; A[k].lamps = lampy(A[k].lods[0], A[k].lamps); for (const w of ['w', 'wheels']) if (A[k][w]) A[k][w] = osadz(A[k].kolo[0], A[k][w]); A[k].kolo = [0, 1].map(i => zbudujKolo(DOBOR[k], i)); if (k === 'liftback') for (const g of A[k].lods) for (let i = 0; i < g.I.length; i += 3) { /* czarna klapa bagażnika w barwie nadwozia */ const t = [g.I[i], g.I[i + 1], g.I[i + 2]]; const sr = j => (g.P[t[0] * 3 + j] + g.P[t[1] * 3 + j] + g.P[t[2] * 3 + j]) / 3; if (t.every(q => g.A[q] === 3 || g.A[q] === 0) && sr(0) < -1.8 && sr(1) > .62 && sr(1) < 1.07) for (const q of t) g.A[q] = 0; }
    if (k === 'suv') { /* opony wtopione w nadwozie znikają, zostają obracające się koła */ const w = A[k].wheels; for (const g of A[k].lods) { const I = []; for (let i = 0; i < g.I.length; i += 3) { const t = [g.I[i], g.I[i + 1], g.I[i + 2]], ko = [w[0], w[1]].some(x => t.every(q => Math.hypot(g.P[q * 3] - x, g.P[q * 3 + 1] - .355) < .362 && Math.abs(g.P[q * 3 + 2]) > .58)); if (!ko) I.push(...t); } g.I = new g.I.constructor(I); } w[2] = .345; }
    if (k === 'maluch') A[k].lods = A[k].lods.map(q => doloz(q, [], [[3, 1.0, .575, 0, .70, .07, 1.16], [3, -1.02, .43, 0, .56, .34, .86], [3, .1, .235, 0, 2.3, .05, 1.02], [3, .98, .46, 0, .5, .34, .84]])); /* komora silnika, podłoga i bagażnik: bez nich nadwozie było na wylot */ }));
  return A;
}
/* dokłada do siatki tablice (część 24) i bryły wariantu */
export function doloz(g, tab, bry = []) {
  const P = [...g.P], N = [...g.N], A = [...g.A], C = [...g.C], U = [...g.U], I = [...g.I], quad = (v, n, p, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const b = A.length; v.forEach((q, i) => { P.push(...q); N.push(...n); A.push(p); C.push(...KOL[p] || [0, 0, 0], 0); U.push(...uv[i]); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const KOL = { 2: [.02, .02, .024], 3: [.01, .01, .012] };
  tab.forEach(([x, y, z], i) => { const s = i ? -1 : 1, w = .26, h = .057; quad([[x, y - h, z + s * w], [x, y - h, z - s * w], [x, y + h, z - s * w], [x, y + h, z + s * w]], [s, 0, 0], 24); });
  for (const [p, x, y, z, a, b, c] of bry) { const g = new T.BoxGeometry(a, b, c), q = g.attributes.position.array, n = g.attributes.normal.array, o = A.length; for (let i = 0; i < 24; i++) { P.push(q[i * 3] + x, q[i * 3 + 1] + y, q[i * 3 + 2] + z); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); A.push(p); C.push(...KOL[p] || [0, 0, 0], 0); U.push(0, 0); } for (const i of g.index.array) I.push(i + o); }
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), C: new Float32Array(C), U: new Float32Array(U), I: A.length > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
const naTekst = (c, mip = 1) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = false; t.flipY = true; if (!mip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } return t; };
/* 32 polskie tablice: głównie powiat piotrkowski i sąsiedzi */
export function tablice() {
  const c = canvas(2048, 1024), x = c.getContext('2d'), L = 'ACEFGHJKLMNPRSTUWXY', PR = ['EP', 'EP', 'EP', 'EP', 'EPI', 'EPI', 'EPI', 'ERA', 'EBE', 'EOP', 'ETM', 'EL', 'EL', 'WX', 'SC', 'EPJ'], r = (i, n) => Math.floor(Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 * n);
  for (let i = 0; i < 32; i++) { const X = i % 4 * 512, Y = (i >> 2) * 128, p = PR[r(i, PR.length)], s = p.length === 2 ? `${1 + r(i + 40, 9)}${r(i + 80, 10)}${r(i + 120, 10)}${r(i + 160, 10)}${r(i + 200, 2) ? L[r(i + 240, L.length)] : r(i + 280, 10)}` : `${r(i + 40, 10)}${r(i + 80, 10)}${L[r(i + 120, L.length)]}${L[r(i + 160, L.length)]}${r(i + 200, 10)}`;
    x.fillStyle = '#17181a'; x.fillRect(X, Y, 512, 128); x.fillStyle = '#f1f1ec'; x.fillRect(X + 8, Y + 8, 496, 112); x.fillStyle = '#123c9c'; x.fillRect(X + 8, Y + 8, 46, 112); x.fillStyle = '#ffd400'; for (let k = 0; k < 12; k++) { const a = k / 6 * Math.PI; x.fillRect(X + 29 + Math.cos(a) * 14, Y + 40 + Math.sin(a) * 14, 4, 4); } x.fillStyle = '#fff'; x.font = '700 30px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PL', X + 31, Y + 96); x.fillStyle = '#111'; x.font = '700 104px "Arial Narrow",Arial,sans-serif'; x.fillText(p + ' ' + s, X + 280, Y + 69, 428); }
  return naTekst(c);
}
/* malowanie: górna ćwiartka to prawy bok, druga lewy bok (oba czytane od lewej), trzecia tył; półprzezroczyste pola to szyby */
export function malowanie(rodzaj, hl, top, hw) {
  const c = canvas(2048, 2048), x = c.getContext('2d'), H = 682, kx = 2048 / (2 * hl), ky = H / top;
  const bok = i => { const X = v => i ? (hl - v) * kx : (v + hl) * kx, Y = y => i * H + H - y * ky; return {
    pas(kol, a, b, y0, y1) { x.fillStyle = kol; x.fillRect(Math.min(X(a), X(b)), Y(y1), Math.abs(X(a) - X(b)), (y1 - y0) * ky); }, tekst(t, kol, px, y, h, w, st = '700') { x.save(); x.translate(X(px), Y(y)); x.scale(kx / ky, 1); x.fillStyle = kol; x.font = `${st} ${h * ky * 1.35}px Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0, w * ky); x.restore(); }, X, Y }; };
  const tyl = { pas(kol, a, b, y0, y1) { x.fillStyle = kol; x.fillRect((a / hw * .5 + .5) * 2048, 3 * H - y1 * ky, (b - a) / hw * 1024, (y1 - y0) * ky); }, tekst(t, kol, z, y, h, w) { x.save(); x.translate((z / hw * .5 + .5) * 2048, 3 * H - y * ky); x.scale(1024 / hw / ky, 1); x.fillStyle = kol; x.font = `700 ${h * ky * 1.35}px Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0, w * ky); x.restore(); } };
  for (const i of [0, 1]) { const b = bok(i);
    if (rodzaj === 'policja') { b.pas('#1b3f9e', -hl, hl, .5, .82); b.pas('#e9ecee', -hl, hl, .82, .845); b.pas('#e9ecee', -hl, hl, .475, .5); b.tekst('POLICJA', '#f2f4f5', -.05, .655, .2, 1.35); b.tekst('997 · 112', '#f2f4f5', -1.62, .72, .07, .5); }
    if (rodzaj === 'taxi') { for (let k = 0; k < 44; k++) for (const j of [0, 1]) if ((k + j) % 2) b.pas('#17181b', -hl + k * hl / 22, -hl + (k + 1) * hl / 22, .56 + j * .05, .61 + j * .05); b.tekst('TAXI', '#17181b', .45, .76, .13, .6); b.tekst('PIOTRKÓW TRYB.', '#17181b', -.55, .75, .06, .7); }
    if (rodzaj === 'karetka') { b.pas('#c8161d', -hl, hl, .95, 1.2); b.pas('#1f4fa3', -hl, hl, 1.24, 1.31); b.tekst('AMBULANS', '#c8161d', -.95, 1.58, .22, 1.7); b.tekst('P', '#fff', 1.05, 1.075, .16, .3); b.tekst('RATOWNICTWO MEDYCZNE', '#fff', -1, 1.075, .11, 2.2); x.save(); x.translate(b.X(-2.2), b.Y(1.85)); x.scale(kx / ky, 1); x.fillStyle = '#1f4fa3'; for (const q of [0, 1, 2]) { x.rotate(Math.PI / 3); x.fillRect(-.24 * ky, -.07 * ky, .48 * ky, .14 * ky); } x.restore(); }
    if (rodzaj === 'kurier') { const g = x.createLinearGradient(b.X(-hl), 0, b.X(.6), 0); g.addColorStop(0, '#d9541e'); g.addColorStop(1, '#f08a24'); x.fillStyle = g; x.beginPath(); x.moveTo(b.X(-hl), b.Y(.5)); x.lineTo(b.X(-.2), b.Y(.5)); x.lineTo(b.X(.55), b.Y(2.4)); x.lineTo(b.X(-hl), b.Y(2.4)); x.fill(); b.tekst('TRYB KURIER', '#fff', -1.3, 1.62, .27, 2.1, 'italic 900'); b.tekst('paczka jeszcze dziś', '#fff', -1.3, 1.28, .12, 1.8); }
    if (rodzaj === 'minibus') { x.fillStyle = 'rgba(20,28,34,.5)'; for (let k = 0; k < 3; k++) { const a = b.X(.62 - k * 1.02), e = b.X(-.32 - k * 1.02); x.beginPath(); x.roundRect(Math.min(a, e), b.Y(2.08), Math.abs(a - e), .72 * ky, 26); x.fill(); } b.pas('#1f6fa8', -hl, hl, .98, 1.16); b.pas('#e8b62c', -hl, hl, .92, .96); b.tekst('BUS PODMIEJSKI', '#fff', -1, 1.07, .12, 1.8); } }
  if (rodzaj === 'policja') { tyl.pas('#1b3f9e', -hw, hw, .5, .7); tyl.tekst('POLICJA', '#f2f4f5', 0, .61, .13, 1); }
  if (rodzaj === 'taxi') tyl.tekst('TAXI', '#17181b', .45, .92, .08, .3);
  if (rodzaj === 'karetka') { tyl.pas('#c8161d', -hw, hw, 1.05, 1.25); tyl.tekst('AMBULANS', '#c8161d', 0, 1.75, .2, 1.5); } if (rodzaj === 'kurier') { tyl.pas('#d9541e', -hw, hw, 1.0, 2.4); tyl.tekst('TRYB KURIER', '#fff', 0, 1.75, .2, 1.6); }
  if (rodzaj === 'minibus') { x.fillStyle = 'rgba(20,28,34,.5)'; for (const z of [-.45, .45]) { x.beginPath(); x.roundRect((z / hw * .5 + .5) * 2048 - 330, 3 * H - 2.08 * ky, 660, .68 * ky, 26); x.fill(); } }
  return naTekst(c);
}
/* lakiery wzorowane na fabrycznych paletach poszczególnych roczników; powtórzenie = częściej spotykany kolor */
const L = { biel: '#e3e4e2', bielP: '#d9dad6', czern: '#0a0b0d', czernP: '#101318', srebro: '#9b9fa2', srebroC: '#7f8487', szary: '#4c5054', grafit: '#25282c', granat: '#0d1a33', granatC: '#152a4d' };
const PAL = {
  miejski: [L.srebro, L.srebro, L.czern, L.biel, L.szary, '#7d0f14', '#1d4a80', '#3d4f5c', '#b51a1c'], // srebro, czerwień magma, błękit
  kompakt: [L.czern, L.czern, L.srebro, L.srebroC, L.granat, L.granatC, L.grafit, '#8c1216', '#14312a', L.biel], // golf z przełomu wieków
  liftback: [L.biel, L.biel, L.szary, L.czernP, L.srebro, L.grafit, '#16365f', '#6e0f16', '#33443f'],
  sedan: [L.czern, L.srebro, L.srebroC, L.granat, L.granat, L.grafit, '#12302a', '#4d1016', '#6f6a5c'], // lata 90.: granat, zieleń butelkowa, bordo
  kombi: [L.srebro, L.srebro, L.granat, L.czern, L.grafit, '#12302a', '#4d1016', L.srebroC],
  limuzyna: [L.czern, L.czern, L.grafit, L.srebro, L.szary, L.granat, L.biel, '#3a2c22'],
  kombi2: [L.biel, L.szary, L.szary, L.czern, L.srebro, '#1a2f45', '#4a4136', '#701116'],
  suv: ['#5a3c23', L.szary, L.szary, L.biel, L.biel, L.czern, '#8c3a12', '#26374a', '#4e5040', L.srebro], // brąz, pomarańcz Atacama, khaki
  hatch3: ['#96141a', '#7c1016', L.granat, L.srebroC, '#0f3b33', L.czern, '#2a1f45', L.biel],
  coupe: [L.czern, L.biel, '#a11217', L.szary, '#15406f', L.srebro, '#c2901a'],
  sedan2: [L.srebro, L.srebro, L.biel, L.biel, L.grafit, L.szary, L.czern, '#3e3029', '#5f0e15'],
  elektryk: [L.biel, L.biel, L.biel, L.czern, L.grafit, L.szary, '#12305c', '#8a0e14'],
  maluch: ['#b8231b', '#b8231b', '#d8d2bd', '#c98d1c', '#1f4d86', '#2d5a37', '#cfcfc8', '#7a4a22'], // kolory z lat 70. i 80.
  dostawczy: [L.biel, L.biel, L.biel, L.biel, L.biel, L.srebro, L.szary, '#1b2e52', '#8f1518'],
  klasyk: [L.srebroC, L.granat, '#12302a', '#4d1016', L.biel, L.czern, '#5d5a4e', '#7c1016'],
  van: [L.srebro, L.srebro, L.grafit, L.granat, L.czern, '#4b463b', '#3c1318', '#1c3a3a'],
  pikap: [L.biel, L.biel, L.czern, L.szary, L.srebro, '#2e3a2c', '#5a1013'],
  mini: ['#a5161b', L.srebro, L.srebro, L.biel, '#12302a', '#1d3f73', '#b98e22', L.czern],
  hatch5: [L.srebro, L.srebro, L.biel, L.czern, L.szary, L.grafit, '#17396b', '#8c1216'],
  kombi3: [L.granat, '#12302a', '#4d1016', L.srebroC, L.srebroC, L.biel, L.czern],
  taxi: [L.biel, L.bielP, L.srebro, L.czern], radiowoz: ['#a9adb0'], karetka: ['#dfe0dc'], kurier: [L.biel], minibus: [L.biel, L.srebro, L.bielP],
};
export const LAKIERY = Object.fromEntries(Object.entries(PAL).map(([k, l]) => [k, l.map(c => new T.Color(c))]));
