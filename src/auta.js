import {detale,oczysc} from './prezentacja/nadwozie.js';
import {atlasy} from './prezentacja/atlas.js';
// Dane nowych modeli aut: wczytanie, tablice rejestracyjne, malowania służb i części dodane do wariantów
import { rokAuta } from './katalog.js';
import { T, canvas, loadBin, sstep } from './core.js';
import { NOWE, NOWE_TYPY } from './nowe.js';
import { GOT, PRYW } from './gotowe.js';
import { adresPliku } from './prywatne.js';
import { rysujTablice, WYM } from './tablica.js';
import { zbudujKolo, osadz, DOBOR } from './kola.js';
/* wariant: bryła bazowa, malowanie i dodatkowe bryły [część, x, y, z, długość, wysokość, szerokość]; y jako napis liczy się od dachu. el: elektryk z zieloną tablicą, kolo: wzór felgi */
export const EL = new Set(['elektryk', 'miejskiE', 'hatchE', 'suvE', 'kombiE', 'kurierE', 'taxiE']);
export const TYPY = ['miejski', 'kompakt', 'liftback', 'sedan', 'kombi', 'limuzyna', 'kombi2', 'suv', 'hatch3', 'coupe', 'sedan2', 'elektryk', 'maluch', 'dostawczy', 'radiowoz', 'klasyk', 'van', 'pikap', 'mini', 'hatch5', 'kombi3'];
TYPY.push(...NOWE_TYPY, 'grandtour'); for (const k in NOWE) if (NOWE[k][7][0][1] === 'E') EL.add(k);
/* pierwsza partia ma tekstury warte pełnej rozdzielczości na Ultra */
export const STARE = new Set(TYPY.filter(k => !NOWE[k] && k !== 'grandtour'));
const belka = x => [[3, x, '-.005', 0, .26, .035, 1.06], [18, x, '+.045', -.36, .25, .075, .37], [18, x, '+.045', .36, .25, .075, .37], [16, x, '+.04', 0, .23, .065, .33]];
export const WARIANTY = {
  miejskiE: { b: 'miejski', kolo: 'aero' }, hatchE: { b: 'hatch5', kolo: 'aero' }, suvE: { b: 'suv', kolo: 'dwojki' }, kombiE: { b: 'kombi2', kolo: 'aero' }, kurierE: { b: 'dostawczy', liv: 'kurierE', kolo: 'kolpak9', bry: [[3, 2.3, .78, 0, .1, .5, 1.2]] },
  taxiE: { b: 'elektryk', liv: 'taxi', bry: [[15, -.1, '+.05', 0, .16, .13, .5], [3, -.1, '-.01', 0, .18, .03, .54]] }, elka: { b: 'miejski', liv: 'elka', kolo: 'kolpak9', bry: [[18, -.05, '+.10', 0, .05, .24, .30], [3, -.05, '-.01', 0, .16, .03, .36]] },
  strazm: { b: 'suv', liv: 'strazm', kolo: 'stal', bry: [[3, -.05, '-.005', 0, .28, .04, 1.04], [18, -.05, '+.05', -.35, .24, .09, .34], [18, -.05, '+.05', .35, .24, .09, .34]] }, ochrona: { b: 'hatch5', liv: 'ochrona', kolo: 'stalcz', bry: [[15, -.1, '+.03', 0, .14, .07, .7], [3, -.1, '-.01', 0, .17, .03, .78]] },
  pomoc: { b: 'pikap', liv: 'pomoc', kolo: 'stal', bry: [[15, .3, '+.05', -.34, .2, .1, .3], [15, .3, '+.05', .34, .2, .1, .3], [3, .3, '-.005', 0, .24, .04, 1.04], [2, -1.7, 1.55, 0, 1.7, .09, .10], [2, -.98, 1.33, 0, .12, .5, .12], [17, -2.5, 1.52, 0, .16, .2, .16], [3, -2.62, 1.22, 0, .03, .55, .03]] }, poczta: { b: 'van', liv: 'poczta', kolo: 'kolpak' },
  dostawczy: { b: 'dostawczy', bry: [[3, 2.3, .78, 0, .1, .5, 1.2]] },
  radiowoz: { b: 'radiowoz', liv: 'policja', bry: [[3, -.32, 1.455, 0, .3, .05, 1.06], [18, -.32, 1.515, -.36, .26, .09, .36], [18, -.32, 1.515, .36, .26, .09, .36], [16, -.32, 1.51, 0, .24, .08, .32]] },
  /* belki sygnałowe: x, wysokość nad dachem, z, wymiary; 18 niebieski klosz, 16 biały środek, 3 podstawa */
  radiowozN: { b: 'niro', liv: 'policjaN', kolo: 'stal', bry: belka(-.15) }, radiowozC: { b: 'cx5', liv: 'policjaN', bry: belka(-.15) }, radiowozT: { b: 'sedan2', liv: 'policjaN', kolo: 'stal', bry: belka(-.2) }, radiowozB: { b: 'm3g80', liv: 'policjaS', bry: belka(-.15) }, radiowozV: { b: 't6', liv: 'policjaN', kolo: 'stal', bry: belka(.75) },
  taxi: { b: 'sedan2', liv: 'taxi', bry: [[15, -.2, 1.53, 0, .16, .13, .5], [3, -.2, 1.465, 0, .18, .03, .54]] },
  karetka: { b: 'dostawczy', liv: 'karetka', bry: [[3, 2.3, .78, 0, .1, .5, 1.2], [18, 1.0, 2.5, 0, .3, .13, 1.4], [18, -2.45, 2.5, 0, .14, .12, 1.2]] },
  kurier: { b: 'dostawczy', liv: 'kurier', bry: [[3, 2.3, .78, 0, .1, .5, 1.2]] }, minibus: { b: 'dostawczy', liv: 'minibus', bry: [[3, 2.3, .78, 0, .1, .5, 1.2], [15, .98, 2.5, 0, .1, .16, .8], [2, -.7, 2.5, 0, 1.2, .14, 1.2]] },
};
const wczytajObraz = async (u, px) => { const b = await (await fetch(u)).blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let i = await createImageBitmap(b, o); if (i.width > px) { i.close(); i = await createImageBitmap(b, { ...o, resizeWidth: px, resizeHeight: px, resizeQuality: 'high' }); } const t = new T.Texture(i); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
/* auta z lampami namalowanymi na teksturze: środki policzone z samej tekstury [przód x, y, z, tył x, y, z] */
const LAMPY_TEX = { miejski: [1.895, .726, .60, -1.895, .899, .668], kombi: [2.161, .66, .55, -2.161, .794, .685], p208: [1.924, .70, .63, -1.924, .948, .606] };
/* położenie lamp z siatki auta: środek ciężkości szkła reflektorów i kloszy tylnych; opis z pliku zostaje tylko tam, gdzie lampy są namalowane na teksturze */
/* trzecie światło stopu: gdy model go nie ma, listwa u góry tylnej szyby (auta od połowy lat 90.) */
const BEZ3 = new Set(['autobus', 'citaro', 'actros', 'scania', 'daf', 'ciezarowka', 'smieciarka', 'traktor', 'karetka', 'kosiarka']);
export const ma3 = m => { /* musi być naprawdę widoczne: cała listwa z tyłu, wysoko i pośrodku */ let g = 0; for (let i = 0; i < m.P.length; i += 3) if (m.P[i] < .3) g = Math.max(g, m.P[i + 1]); let f = 0; for (let k = 0; k < m.I.length; k += 3) { const t = [m.I[k], m.I[k + 1], m.I[k + 2]]; if (m.A[t[0]] !== 7 || !t.every(i => m.P[i * 3] < -.4 && m.P[i * 3 + 1] > g * .58 && Math.abs(m.P[i * 3 + 2]) < .45) || m.N[t[0] * 3] > -.2) continue; const [a, b, c] = t.map(i => [m.P[i * 3 + 1], m.P[i * 3 + 2]]); f += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; } return f > .0022; };
/* wiele modeli ma własną lampę w spojlerze albo nad szybą, ale opisaną jak zwykłe światło pozycyjne: staje się światłem stopu i nic nie trzeba dokładać */
export function wlasne3(L) { const m0 = L[0]; let g = 0, y0 = 9, y1 = -9, z = 0; for (let i = 0; i < m0.P.length; i += 3) if (m0.P[i] < .3) g = Math.max(g, m0.P[i + 1]); const pas = (m, t) => t.every(i => m.A[i] === 6 && m.P[i * 3] < -.4 && m.P[i * 3 + 1] > g * .62 && Math.abs(m.P[i * 3 + 2]) < .47), kaz = (m, f) => { for (let k = 0; k < m.I.length; k += 3) { const t = [m.I[k], m.I[k + 1], m.I[k + 2]]; if (pas(m, t)) f(t, t.map(i => m.P[i * 3 + 1]), t.map(i => m.P[i * 3 + 2])); } };
  kaz(m0, (t, y, q) => { if (Math.min(...q) < .03 && Math.max(...q) > -.03) { y0 = Math.min(y0, ...y); y1 = Math.max(y1, ...y); } }); if (y1 < 0 || y1 - y0 > .06) return false; /* wąska listwa przechodząca przez środek; znaczek na klapie jest za wąski */ const w = y => Math.min(...y) > y0 - .03 && Math.max(...y) < y1 + .03;
  kaz(m0, (t, y, q) => { if (w(y)) z = Math.max(z, ...q.map(Math.abs)); }); if (z < .09) return false; for (const m of L) { const zm = new Set(); kaz(m, (t, y) => { if (w(y)) t.forEach(i => zm.add(i)); }); for (const i of zm) m.A[i] = 7; } return true; }
function trzecie(m) { /* promienie z tyłu na różnych wysokościach: pierwszy trafiony trójkąt mówi, gdzie zaczyna się szyba, a panorama w dachu nie myli */
  const P = m.P, z0 = .06, T = []; let g = 0; for (let k = 0; k < m.I.length; k += 3) { const t = [m.I[k] * 3, m.I[k + 1] * 3, m.I[k + 2] * 3], zz = t.map(i => P[i + 2]), xx = t.map(i => P[i]); if (Math.min(...zz) > z0 || Math.max(...zz) < z0 || Math.min(...xx) > .2) continue; const [a, b, c] = t, d = (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]); if (Math.abs(d) < 1e-7) continue; const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2]], l = Math.hypot(n[0], n[1], u[0] * v[1] - u[1] * v[0]) || 1; T.push([a, b, c, d, Math.abs(n[0]) / l, m.A[a / 3], Math.sign(n[0]) * n[1] / l]); g = Math.max(g, ...t.map(i => P[i + 1])); }
  const traf = y => { let w = null; for (const [a, b, c, d, nx, p, ny] of T) { const s = ((y - P[a + 1]) * (P[c + 2] - P[a + 2]) - (z0 - P[a + 2]) * (P[c + 1] - P[a + 1])) / d, t = ((P[b + 1] - P[a + 1]) * (z0 - P[a + 2]) - (P[b + 2] - P[a + 2]) * (y - P[a + 1])) / d; if (s < 0 || t < 0 || s + t > 1) continue; const x = P[a] + (P[b] - P[a]) * s + (P[c] - P[a]) * t; if (!w || x < w[0]) w = [x, nx, p, ny]; } return w; };
  let sz = null, in_ = null; for (let y = g - .02; y > g * .55; y -= .01) { const w = traf(y); if (!w || w[0] > -.35) continue; if (w[2] === 1 && w[1] > .2) { const q = traf(y - .05); if (q && q[2] === 1) { sz = [q[0], y - .05, q[3]]; break; } } if (!in_ && w[1] > .3) { const q = traf(y - .06); if (q && q[1] > .3) in_ = [q[0], y - .06, q[3]]; } }
  const q = sz || in_; return q && [7, q[0] - .012, q[1], 0, .035, .028, .28];
}
function lampy(m, L) {
  const zb = (cz, w) => { let n = 0, y = 0, z = 0, x = 0; for (let k = 0; k < m.I.length; k += 3) { const [a, b, c] = [m.I[k], m.I[k + 1], m.I[k + 2]]; if (!cz.includes(m.A[a])) continue; const X = (m.P[a * 3] + m.P[b * 3] + m.P[c * 3]) / 3, Y = (m.P[a * 3 + 1] + m.P[b * 3 + 1] + m.P[c * 3 + 1]) / 3, Z = Math.abs(m.P[a * 3 + 2] + m.P[b * 3 + 2] + m.P[c * 3 + 2]) / 3; if (!w(X, Y, Z)) continue; const u = [0, 1, 2].map(i => m.P[b * 3 + i] - m.P[a * 3 + i]), v = [0, 1, 2].map(i => m.P[c * 3 + i] - m.P[a * 3 + i]), f = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); n += f; x += X * f; y += Y * f; z += Z * f; } return n > 1e-4 ? [x / n, y / n, z / n] : null; };
  const p = zb([5], (x, y, z) => x > .9 && y > .45 && y < 1.35 && z > .25), t = zb([6], (x, y, z) => x < -1.1 && y > .55 && z > .3 && y < 1.6), [a, b, c, d, e, f] = L;
  return [p ? p[0] + .05 : a, p ? p[1] : b, p ? p[2] : c, t ? t[0] - .03 : d, t ? t[1] : e, t ? t[2] : f ?? c * 1.05]; }
const chwila = () => new Promise(r => setTimeout(r, 0));
// Nad szybą pojedynczy wierzchołek ze szczeliny potrafi zaciemnić
// wielki trójkąt dachu. Korygujemy wyłącznie odsłonięty, górny lakier.
// Wykonuje się raz przy odczycie modelu, przed uproszczeniem siatek.
export function cienBlachy(z, y, ny, gora) {
  const dach = sstep(gora-.32, gora-.12, y) * sstep(.62, .91, ny);
  return z - dach * Math.max(0, z-.12);
}

/* jedno auto; wolno: przerwa po każdym kroku, żeby wczytywanie w trakcie jazdy nie zabierało całej klatki */
export async function wczytajAuto(k, px = 2048, wolno = false) {
  const A = {}; { const { buf, at, head } = await loadBin(PRYW.has(k) ? await adresPliku(`auta/${k}.bin.gz`) : `data/auta/${k}.bin.gz`), dv = new DataView(buf), lin = [...Array(256)].map((_, i) => new T.Color().setRGB(i / 255, 0, 0, T.SRGBColorSpace).r);
    const siatka = h => { const n = h.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n), C = new Float32Array(n * 4), U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const o = at + h.v + i * 20; for (let j = 0; j < 3; j++) { P[i * 3 + j] = dv.getInt16(o + j * 2, true) / 5000; N[i * 3 + j] = dv.getInt8(o + 8 + j) / 127; C[i * 4 + j] = lin[dv.getUint8(o + 12 + j)]; } const p = dv.getUint8(o + 6); A[i] = p === 14 ? 5 : p; { let z = dv.getUint8(o + 11) / 255;
      if (p === 0 && z > .12) z = cienBlachy(z, P[i*3+1], N[i*3+1], head.top);
      C[i * 4 + 3] = dv.getUint8(o + 7) ? 1 + z * .9 : z * .45; } U[i * 2] = dv.getUint16(o + 16, true) / 65535; U[i * 2 + 1] = dv.getUint16(o + 18, true) / 65535; } return { P, N, A, C, U, I: new (h.w === 2 ? Uint16Array : Uint32Array)(buf, at + h.i, h.c) }; };
    const lods = []; for (const h of head.lods.slice(px < 1024 && head.lods.length > 3 ? 1 : 0)) { if (wolno) await chwila(); lods.push(siatka(h)); }
    let pbr;
    if((k==='mondeo5'||k==='wrxsti')&&px>=1024){
      try{pbr=await atlasy(k,lods[0]);}
      catch(e){console.warn('Używam bazowego materiału '+k,e);}
    }
    if(k==='mondeo5'||k==='wrxsti'){
      for(const lod of lods)oczysc(lod,k==='wrxsti',head.wheels,px>=1024&&lod===lods[0]);
      if(px>=1024)lods[0]=detale(lods[0],k==='wrxsti');
    }
    if (wolno) await chwila(); A[k] = { ...head, pbr, lods, kolo: head.kolo.map(siatka), wn: null, tex: head.tex ? await wczytajObraz(`assets/auta/${k}.webp`, px) : null }; if (wolno) await chwila(); if (rokAuta(k) >= 1996 && !BEZ3.has(k) && !ma3(A[k].lods[0]) && !wlasne3(A[k].lods)) { const q = trzecie(A[k].lods[0]); if (q) A[k].lods = A[k].lods.map((g, i) => i < 3 ? { ...g, ...doloz(g, [], [q]) } : g); } A[k].lamps = lampy(A[k].lods[0], LAMPY_TEX[k] || A[k].lamps); for (const w of ['w', 'wheels']) if (A[k][w]) A[k][w] = osadz(A[k].kolo[0], A[k][w]); if (!A[k].wl || k==='wrxsti') A[k].kolo = [0, 1].map(i => zbudujKolo(DOBOR[k], i)); if (k === 'liftback') for (const g of A[k].lods) for (let i = 0; i < g.I.length; i += 3) { /* czarna klapa bagażnika w barwie nadwozia */ const t = [g.I[i], g.I[i + 1], g.I[i + 2]]; const sr = j => (g.P[t[0] * 3 + j] + g.P[t[1] * 3 + j] + g.P[t[2] * 3 + j]) / 3; if (t.every(q => g.A[q] === 3 || g.A[q] === 0) && sr(0) < -1.8 && sr(1) > .62 && sr(1) < 1.07) for (const q of t) g.A[q] = 0; }
    if (k === 'suv') { /* opony wtopione w nadwozie znikają, zostają obracające się koła */ const w = A[k].wheels; for (const g of A[k].lods) { const I = []; for (let i = 0; i < g.I.length; i += 3) { const t = [g.I[i], g.I[i + 1], g.I[i + 2]], ko = [w[0], w[1]].some(x => t.every(q => Math.hypot(g.P[q * 3] - x, g.P[q * 3 + 1] - .355) < .362 && Math.abs(g.P[q * 3 + 2]) > .58)); if (!ko) I.push(...t); } g.I = new g.I.constructor(I); } w[2] = .345; }
    if (k === 'maluch') A[k].lods = A[k].lods.map(q => doloz(q, [], [[3, 1.0, .575, 0, .70, .07, 1.16], [3, -1.02, .43, 0, .56, .34, .86], [3, .1, .235, 0, 2.3, .05, 1.02], [3, .98, .46, 0, .5, .34, .84]])); /* komora silnika, podłoga i bagażnik: bez nich nadwozie było na wylot */ }
  return A[k];
}
/* dokłada do siatki tablice (część 24) i bryły wariantu */
export function doloz(g, tab, bry = [], grill = false) {
  const P = [...g.P], N = [...g.N], A = [...g.A], C = [...g.C], U = [...g.U], I = [...g.I], quad = (v, n, p, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const b = A.length; v.forEach((q, i) => { P.push(...q); N.push(...n); A.push(p); C.push(...KOL[p] || [0, 0, 0], 0); U.push(...uv[i]); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const KOL = { 2: [.02, .02, .024], 3: [.01, .01, .012], 4: [.15,.16,.17] };
  // Przekrój dolnego wlotu Grandtoura. Listwy z fazą, połączone
  // z buforem zderzaka, więc gną się i rzucają cień wraz z autem.
  if (grill) for (const [x,y,w] of [[2.378,.354,.267],[2.382,.391,.277],[2.391,.428,.288],[2.381,.598,.306],[2.365,.638,.318]]) {
    const pkt = (z,dx,dy) => [x+dx-.105*z*z,y+dy,z];
    for (let j=-3;j<3;j++) {
      const a=w*j/3,b=w*(j+1)/3;
      quad([pkt(b,0,-.006),pkt(a,0,-.006),pkt(a,0,.002),pkt(b,0,.002)],[1,0,.105*(a+b)],2);
      quad([pkt(b,0,.002),pkt(a,0,.002),pkt(a,-.009,.006),pkt(b,-.009,.006)],[.406,.914,0],4);
    }
  }
  tab.forEach(([x, y, z], i) => { const s = i ? -1 : 1, { w, h } = WYM; quad([[x, y - h, z + s * w], [x, y - h, z - s * w], [x, y + h, z - s * w], [x, y + h, z + s * w]], [s, 0, 0], 24); });
  for (const [p, x, y, z, a, b, c] of bry) { const g = new T.BoxGeometry(a, b, c), q = g.attributes.position.array, n = g.attributes.normal.array, o = A.length; for (let i = 0; i < 24; i++) { P.push(q[i * 3] + x, q[i * 3 + 1] + y, q[i * 3 + 2] + z); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); A.push(p); C.push(...KOL[p] || [0, 0, 0], 0); U.push(0, 0); } for (const i of g.index.array) I.push(i + o); }
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), C: new Float32Array(C), U: new Float32Array(U), I: A.length > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
const naTekst = (c, mip = 1) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = false; t.flipY = true; if (!mip) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } return t; };
/* 32 polskie tablice: głównie powiat piotrkowski i sąsiedzi */
export function tablice() {
  const c = canvas(3072, 1536), x = c.getContext('2d'), L = 'ACEFGHJKLMNPRSTUWXY', PR = ['EP', 'EP', 'EP', 'EP', 'EPI', 'EPI', 'EPI', 'ERA', 'EBE', 'EOP', 'ETM', 'EL', 'EL', 'WX', 'SC', 'EPJ'], r = (i, n) => Math.floor(Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 * n);
  for (let i = 0; i < 32; i++) { const X = i % 4 * 768, Y = (i >> 2) * 192, p = PR[r(i, PR.length)], s = p.length === 2 ? `${1 + r(i + 40, 9)}${r(i + 80, 10)}${r(i + 120, 10)}${r(i + 160, 10)}${r(i + 200, 2) ? L[r(i + 240, L.length)] : r(i + 280, 10)}` : `${r(i + 40, 10)}${r(i + 80, 10)}${L[r(i + 120, L.length)]}${L[r(i + 160, L.length)]}${r(i + 200, 10)}`;
    rysujTablice(x, X, Y, 768, 192, p + ' ' + s); }
  return naTekst(c);
}
/* malowanie: górna ćwiartka to prawy bok, druga lewy bok (oba czytane od lewej), trzecia tył; półprzezroczyste pola to szyby */
export function malowanie(rodzaj, hl, top, hw) {
  const px = ['policja', 'policjaN', 'policjaS', 'taxi', 'karetka', 'kurier', 'minibus'].includes(rodzaj) ? 2048 : 1024, c = canvas(px, px), x = c.getContext('2d'); x.scale(px / 2048, px / 2048); /* rzadkie auta: mniejsza tekstura, ta sama siatka współrzędnych */ const H = 682, kx = 2048 / (2 * hl), ky = H / top;
  const bok = i => { const X = v => i ? (hl - v) * kx : (v + hl) * kx, Y = y => i * H + H - y * ky; return {
    pas(kol, a, b, y0, y1) { x.fillStyle = kol; x.fillRect(Math.min(X(a), X(b)), Y(y1), Math.abs(X(a) - X(b)), (y1 - y0) * ky); }, tekst(t, kol, px, y, h, w, st = '700') { x.save(); x.translate(X(px), Y(y)); x.scale(kx / ky, 1); x.fillStyle = kol; x.font = `${st} ${h * ky * 1.35}px Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0, w * ky); x.restore(); }, X, Y }; };
  const tyl = { pas(kol, a, b, y0, y1) { x.fillStyle = kol; x.fillRect((a / hw * .5 + .5) * 2048, 3 * H - y1 * ky, (b - a) / hw * 1024, (y1 - y0) * ky); }, tekst(t, kol, z, y, h, w) { x.save(); x.translate((z / hw * .5 + .5) * 2048, 3 * H - y * ky); x.scale(1024 / hw / ky, 1); x.fillStyle = kol; x.font = `700 ${h * ky * 1.35}px Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0, w * ky); x.restore(); } };
  for (const i of [0, 1]) { const b = bok(i);
    if (rodzaj === 'strazm') { b.pas('#0f3f7c', -hl, hl, .62, .90); b.pas('#e8c21a', -hl, hl, .90, .935); b.pas('#e8c21a', -hl, hl, .585, .62); b.tekst('STRAŻ MIEJSKA', '#f4f5f4', -.05, .765, .17, 1.75); b.tekst('986', '#f4f5f4', -1.55, .765, .15, .4); }
    if (rodzaj === 'elka') { b.tekst('NAUKA JAZDY', '#173f86', -.1, .70, .13, 1.4); b.pas('#173f86', -hl, hl, .50, .53); }
    if (rodzaj === 'pomoc') { for (let k = 0; k < 30; k++) if (k % 2) b.pas('#17181b', -hl + k * hl / 15, -hl + (k + 1) * hl / 15, .62, .70); b.tekst('POMOC DROGOWA 24H', '#17181b', .15, .93, .15, 1.9); }
    if (rodzaj === 'ochrona') { b.pas('#17181b', -hl, hl, .28, .66); b.pas('#c8161d', -hl, hl, .66, .69); b.tekst('OCHRONA', '#17181b', -.05, .80, .15, 1.1); b.tekst('PATROL INTERWENCYJNY', '#e9ecee', -.05, .55, .07, 1.4); }
    if (rodzaj === 'poczta') { b.pas('#f2c21a', -hl, hl, .55, .64); b.tekst('POCZTA', '#f7f3e4', -1.15, 1.02, .22, 1.3); b.tekst('PRZESYŁKI I LISTY', '#f7f3e4', -1.15, .80, .08, 1.3); }
    if (rodzaj === 'kurierE') { b.pas('#2f8f4a', -hl, .9, .55, .95); b.pas('#7cc142', -hl, .9, .95, 1.02); b.tekst('DOSTAWA BEZ SPALIN', '#1f6a38', -.85, 1.75, .22, 2.7); b.tekst('100% PRĄD', '#f4f5f4', -.45, .75, .16, 1.1); }
    if (rodzaj === 'policjaN') { /* wzór od 2022 r.: srebrne auto, niebieski pas z odblaskową obwódką z kresek, żółto-zielone pola na progach, przy dachu i ukośne na rogach */
      const Z = '#d4ee1c', N = '#1450b8', d = top > 1.8 ? 1.22 : 1; b.pas(N, -hl, hl, .60 * d, .86 * d); for (const y of [.585 * d, .862 * d]) for (let q = -hl; q < hl; q += .085) b.pas('#f1f4f6', q, q + .05, y, y + .016);
      b.tekst('POLICJA', '#f4f6f7', .42, .728 * d, .165 * d, 1.0); b.tekst('112', '#f4f6f7', -hl + .42, .728 * d, .10 * d, .4);
      const sk = (a, e, y0, y1) => { x.beginPath(); const p = (e - a) * .45; x.moveTo(b.X(a), b.Y(y0)); x.lineTo(b.X(e), b.Y(y0)); x.lineTo(b.X(e + p), b.Y(y1)); x.lineTo(b.X(a + p), b.Y(y1)); x.fill(); }; b.pas(Z, -.12, .98, .30, .47 * d); x.fillStyle = Z; for (let k = 0; k < 4; k++) sk(-.30 - k * .17, -.20 - k * .17, .30, .47 * d); for (let k = 0; k < 4; k++) sk(-hl + .02 + k * .13, -hl + .09 + k * .13, .32, .56 * d); b.pas(Z, hl - .42, hl, .34, .56 * d); b.pas(Z, -hl, hl, top * .945, top);
      x.save(); x.translate(b.X(-.62), b.Y(.728 * d)); x.scale(kx / ky, 1); x.strokeStyle = '#f4f6f7'; x.lineWidth = .008 * ky; x.beginPath(); for (let k = 0; k <= 16; k++) { const a = k * Math.PI / 8, q = (k % 2 ? .035 : .082) * ky * d; x.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } x.stroke(); x.beginPath(); x.arc(0, 0, .024 * ky, 0, 6.3); x.stroke(); x.restore(); }
    if (rodzaj === 'policjaS') { b.pas('#1b3f9e', -hl, hl, .52, .82); b.pas('#e9ecee', -hl, hl, .82, .84); b.pas('#e9ecee', -hl, hl, .50, .52); b.tekst('POLICJA', '#f2f4f5', .30, .67, .19, 1.15); b.tekst('RUCH DROGOWY', '#f2f4f5', -.98, .67, .085, .85); }
    if (rodzaj === 'policja') { b.pas('#1b3f9e', -hl, hl, .5, .82); b.pas('#e9ecee', -hl, hl, .82, .845); b.pas('#e9ecee', -hl, hl, .475, .5); b.tekst('POLICJA', '#f2f4f5', -.05, .655, .2, 1.35); b.tekst('997 · 112', '#f2f4f5', -1.62, .72, .07, .5); }
    if (rodzaj === 'taxi') { for (let k = 0; k < 44; k++) for (const j of [0, 1]) if ((k + j) % 2) b.pas('#17181b', -hl + k * hl / 22, -hl + (k + 1) * hl / 22, .56 + j * .05, .61 + j * .05); b.tekst('TAXI', '#17181b', .45, .76, .13, .6); b.tekst('PIOTRKÓW TRYB.', '#17181b', -.55, .75, .06, .7); }
    if (rodzaj === 'karetka') { b.pas('#c8161d', -hl, hl, .95, 1.2); b.pas('#1f4fa3', -hl, hl, 1.24, 1.31); b.tekst('AMBULANS', '#c8161d', -.95, 1.58, .22, 1.7); b.tekst('P', '#fff', 1.05, 1.075, .16, .3); b.tekst('RATOWNICTWO MEDYCZNE', '#fff', -1, 1.075, .11, 2.2); x.save(); x.translate(b.X(-2.2), b.Y(1.85)); x.scale(kx / ky, 1); x.fillStyle = '#1f4fa3'; for (const q of [0, 1, 2]) { x.rotate(Math.PI / 3); x.fillRect(-.24 * ky, -.07 * ky, .48 * ky, .14 * ky); } x.restore(); }
    if (rodzaj === 'kurier') { const g = x.createLinearGradient(b.X(-hl), 0, b.X(.6), 0); g.addColorStop(0, '#d9541e'); g.addColorStop(1, '#f08a24'); x.fillStyle = g; x.beginPath(); x.moveTo(b.X(-hl), b.Y(.5)); x.lineTo(b.X(-.2), b.Y(.5)); x.lineTo(b.X(.55), b.Y(2.4)); x.lineTo(b.X(-hl), b.Y(2.4)); x.fill(); b.tekst('TRYB KURIER', '#fff', -1.3, 1.62, .27, 2.1, 'italic 900'); b.tekst('paczka jeszcze dziś', '#fff', -1.3, 1.28, .12, 1.8); }
    if (rodzaj === 'minibus') { x.fillStyle = 'rgba(20,28,34,.5)'; for (let k = 0; k < 3; k++) { const a = b.X(.62 - k * 1.02), e = b.X(-.32 - k * 1.02); x.beginPath(); x.roundRect(Math.min(a, e), b.Y(2.08), Math.abs(a - e), .72 * ky, 26); x.fill(); } b.pas('#1f6fa8', -hl, hl, .98, 1.16); b.pas('#e8b62c', -hl, hl, .92, .96); b.tekst('BUS PODMIEJSKI', '#fff', -1, 1.07, .12, 1.8); } }
  if (rodzaj === 'policjaN') { const w = top > 1.8 ? 1.22 : 1; tyl.pas('#1450b8', -hw, hw, .60 * w, .80 * w); tyl.tekst('POLICJA', '#f4f6f7', -hw * .62, .70 * w, .085 * w, .52); tyl.tekst('112', '#f4f6f7', hw * .66, .70 * w, .10 * w, .4); for (let k = -5; k < 5; k++) { x.fillStyle = '#d4ee1c'; const X = v => (v / hw * .5 + .5) * 2048, Y = y => 3 * H - y * ky, a = k * .19 + (k < 0 ? .02 : .07), p = k < 0 ? .10 : -.10; x.beginPath(); x.moveTo(X(a), Y(.36)); x.lineTo(X(a + .10), Y(.36)); x.lineTo(X(a + .10 + p), Y(.56)); x.lineTo(X(a + p), Y(.56)); x.fill(); } }
  if (rodzaj === 'policjaS') { tyl.pas('#1b3f9e', -hw, hw, .62, .80); tyl.tekst('POLICJA', '#f2f4f5', 0, .71, .12, .95); }
  if (rodzaj === 'policja') { tyl.pas('#1b3f9e', -hw, hw, .5, .7); tyl.tekst('POLICJA', '#f2f4f5', 0, .61, .13, 1); }
  if (rodzaj === 'strazm') { tyl.pas('#0f3f7c', -hw, hw, .74, .92); tyl.tekst('STRAŻ MIEJSKA', '#f4f5f4', 0, .83, .11, 1.1); } if (rodzaj === 'elka') tyl.tekst('NAUKA JAZDY', '#173f86', 0, .60, .10, .9); if (rodzaj === 'pomoc') tyl.tekst('24H', '#17181b', 0, .92, .15, .5); if (rodzaj === 'ochrona') tyl.tekst('OCHRONA', '#17181b', 0, .60, .10, .9);
  if (rodzaj === 'poczta') tyl.tekst('POCZTA', '#f7f3e4', 0, .90, .15, .9); if (rodzaj === 'kurierE') { tyl.pas('#2f8f4a', -hw, hw, .9, 1.2); tyl.tekst('BEZ SPALIN', '#1f6a38', 0, 1.75, .2, 1.4); }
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
  miejskiE: [L.biel, L.szary, '#2a6f8f', L.czern, '#3f6b52'], hatchE: [L.biel, L.grafit, L.szary, '#1f5a86', '#8c1216'], suvE: [L.grafit, L.biel, L.szary, '#26374a', '#33443f'], kombiE: [L.szary, L.biel, L.czern, '#1a2f45'], kurierE: [L.biel], taxiE: [L.biel, L.bielP, L.czern], strazm: ['#dfe1de'], elka: [L.biel, L.biel, L.srebro], pomoc: ['#d9a312'], ochrona: ['#dfe1de', L.srebro], poczta: ['#a8141b'],
  taxi: [L.biel, L.bielP, L.srebro, L.czern], radiowoz: ['#a9adb0'], radiowozN: ['#b4b8bb'], radiowozC: ['#b4b8bb'], radiowozT: ['#b4b8bb'], radiowozB: ['#b4b8bb'], radiowozV: ['#b4b8bb'], karetka: ['#dfe0dc'], kurier: [L.biel], minibus: [L.biel, L.srebro, L.bielP],
};
/* nowe auta: barwy ze współczesnych cenników, każde zaczyna od innej; sportowe odważniejsze, dostawcze białe */
const DZIS = ['#e9e9e6', '#8e9398', '#1b1c1f', '#5a6067', '#7c1a1c', '#1f3f6e', '#2f5a86', '#b9bcbf', '#3b4a40', '#c9beab', '#a33a22', '#26303a'], OSTRE = ['#b3261e', '#d9a514', '#1f56a8', '#e9e9e6', '#1b1c1f', '#4c8a3f', '#c4501c', '#6d7278'], BIALE = ['#ecece9', '#ecece9', '#d8d9d8', '#8e9398', '#24497a', '#7c1a1c'];
const WZOR = { m3e46: ['#1b3f93', '#6d7278', '#e9e9e6', '#1b1c1f', '#a5161b', '#c9a51c', '#8e9398'], supra80: ['#a5161b', '#e9e9e6', '#1b1c1f', '#8e9398', '#1c3f78', '#d07a16'], gc8: ['#1a48a4', '#e9e9e6', '#1b1c1f', '#7c1a1c'], wrxsti: ['#0f3aa6', '#e9e9e6', '#1b1c1f', '#6d7278'], evox: ['#97101a', '#e9e9e6', '#1b1c1f', '#6d7278', '#1f56a8'], mondeo5: ['#ecece9', '#7c1a1c', '#1b1c1f', '#8e9398', '#5a6067', '#1f3f6e'] };
for (const k in GOT) WZOR[k] = GOT[k][9];
Object.keys(NOWE).forEach((k, i) => { const l = NOWE[k][1] === 'V' || NOWE[k][1] === 'G' ? BIALE : 'RX'.includes(NOWE[k][1]) ? OSTRE : DZIS, j = i * 5 % l.length; PAL[k] = WZOR[k] || [...l.slice(j), ...l.slice(0, j)]; });
PAL.lagunac = ['#6d7278', '#e9e9e6', '#1b1c1f', '#152a4d', '#8e9398', '#7c1a1c']; PAL.grandtour = PAL.laguna = ['#0c0d15', L.srebro, L.szary, L.biel, '#152a4d', '#4d1016'];
export const LAKIERY = Object.fromEntries(Object.entries(PAL).map(([k, l]) => [k, l.map(c => new T.Color(c))]));
