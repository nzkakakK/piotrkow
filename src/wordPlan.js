// WORD przy Glinianej 17: układ placu manewrowego odrysowany ze zdjęcia satelitarnego. Same liczby, bez grafiki
import { clamp, sstep } from './core.js';
/* układ lokalny placu: u na wschód wzdłuż ogrodzenia, v na południe; oba w metrach */
export const OX = 800, OZ = 3500, KAT = .24, CS = Math.cos(KAT), SN = Math.sin(KAT);
export const doW = (u, v) => [OX + u * CS - v * SN, OZ + u * SN + v * CS], doL = (x, z) => [(x - OX) * CS + (z - OZ) * SN, -(x - OX) * SN + (z - OZ) * CS];
/* kurs auta jadącego w kierunku (du, dv) */
export const kurs = (du, dv) => Math.atan2(-(du * SN + dv * CS), du * CS - dv * SN);
export const ASFALT = [[88.5, -58], [70, -62.5], [66.6, -66.4], [21.8, -73.9], [14, -70], [6, -62], [-17, -64], [-22, -66], [-37, -66.5], [-38, -78], [-48, -83], [-55, -81], [-59, -62], [-70, -10], [-78, 35], [84, 35.5], [88.5, 13]];
const wWiel = (x, y, P) => { let w = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) w = !w; } return w; };
/* odległość od brzegu wielokąta, w środku ujemna */
export const odBrzegu = (x, y, P) => { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], [c, e] = P[i], X = c - a, Y = e - b, t = clamp(((x - a) * X + (y - b) * Y) / (X * X + Y * Y), 0, 1); d = Math.min(d, Math.hypot(x - a - X * t, y - b - Y * t)); } return wWiel(x, y, P) ? -d : d; };
export const naPlacu = (x, z, m = 0) => { if (x < 700 || x > 910 || z < 3395 || z > 3575) return false; const [u, v] = doL(x, z); return odBrzegu(u, v, ASFALT) < m; };

/* ---------- pasy do jazdy przodem i tyłem: prosta, łuk, prosta ---------- */
function pas(a, s, R, k, b, w, o) { // a: początek, s: środek łuku, k: kąty łuku, b: koniec
  const P = [], ln = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / .5)); for (let i = P.length ? 1 : 0; i <= n; i++) P.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); }, pk = t => [s[0] + Math.cos(t) * R, s[1] + Math.sin(t) * R];
  ln(a, pk(k[0])); const n = Math.round(Math.abs(k[1] - k[0]) * R / .5); for (let i = 1; i <= n; i++) P.push(pk(k[0] + (k[1] - k[0]) * i / n)); ln(pk(k[1]), b); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, L: S.at(-1), w, k: 5.2, ...o };
}
const H = Math.PI / 2;
export const PASY = {
  /* wschodnia część: dwie pary pasów dla aut osobowych */
  a: pas([79, -30], [51, -41], 11, [H, 2 * H], [40, -49.5], 3), b: pas([79, -33.4], [51, -41], 7.6, [H, 2 * H], [43.4, -49.5], 3),
  c: pas([79, -2.5], [51, -13.5], 11, [H, 2 * H], [40, -22], 3), d: pas([79, -5.9], [51, -13.5], 7.6, [H, 2 * H], [43.4, -22], 3),
  /* środkowa pętla: ciężarówki, autobusy, przyczepy */
  e: pas([-1.5, -2], [13.5, -33], 15, [2 * H, 3 * H], [29, -48], 5.2, { k: 14 }), f: pas([35.2, -46], [17.2, -2], 18, [0, H], [-22, 16], 6, { k: 19 }),
};
/* wzniesienie: podjazd, płaski szczyt i zjazd, jedzie się na północ */
export const GORKA = { u: 83.6, w: 2.7, v0: -.5, v1: -11.5, v2: -16.5, v3: -27.5, h: 1.05 };
export const gorka = (u, v) => { const G = GORKA; if (Math.abs(u - G.u) > G.w || v > G.v0 || v < G.v3) return 0; return G.h * (v > G.v1 ? (G.v0 - v) / (G.v0 - G.v1) : v < G.v2 ? (v - G.v3) / (G.v2 - G.v3) : 1); };
/* wysokość z rampą; brzegi wzniesienia mają krótkie skarpy, żeby koło nie spadało ze ściany */
export const wysPlac = (x, z) => { const [u, v] = doL(x, z); return gorka(u, v); };
/* ---------- stanowiska parkingowe: środek, kierunek wjazdu, długość, szerokość ---------- */
export const MIEJSCA = [
  ...Array.from({ length: 8 }, (_, i) => ({ t: 'prost', u: 57.4 + i * 2.7, v: -43.6, k: [0, 1], l: 5.2, w: 2.7 })),
  ...Array.from({ length: 7 }, (_, i) => ({ t: 'skos', u: 47 + i * 3.7, v: 9, k: [Math.SQRT1_2, Math.SQRT1_2], l: 5.2, w: 2.6 })),
  ...Array.from({ length: 3 }, (_, i) => ({ t: 'rown', u: 46 + i * 6.8, v: 33.6, k: [1, 0], l: 6.8, w: 2.5 })),
  { t: 'duze', u: -55, v: 5.5, k: [-1, 0], l: 15, w: 4.2 }, { t: 'duze', u: -55, v: 10.4, k: [-1, 0], l: 15, w: 4.2 }, { t: 'zestaw', u: -54, v: -1, k: [-1, 0], l: 20, w: 4.8 },
];
/* najbliższy punkt osi pasa: [odcinek drogi, odchylenie w bok (dodatnie w prawo od kierunku jazdy), kierunek] */
export function naPasie(p, u, v) { let b = 1e9, r = null; const P = p.P; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], X = c[0] - a[0], Y = c[1] - a[1], l = Math.hypot(X, Y), t = ((u - a[0]) * X + (v - a[1]) * Y) / (l * l), q = clamp(t, i === 1 ? -9 : 0, i === P.length - 1 ? 9 : 1), d = Math.hypot(u - a[0] - X * q, v - a[1] - Y * q); if (d < b) { b = d; r = [p.S[i - 1] + q * l, ((v - a[1]) * X - (u - a[0]) * Y) / l, X / l, Y / l]; } } return r; }
export const wPasie = (p, s) => { const S = p.S; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const a = p.P[i - 1], b = p.P[i], l = S[i] - S[i - 1], t = (s - S[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/* słupki na końcach pasów; przy łuku ich nie ma, bo długie auta wychodzą tam zwisem poza linię */
export const SLUPKI = Object.values(PASY).flatMap(p => { const o = []; for (const s of [0, p.L]) { const [u, v, a, b] = wPasie(p, s); for (const k of [-1, 1]) o.push([u - b * k * (p.w / 2 + .12), v + a * k * (p.w / 2 + .12)]); } return o; });
/* wyjazd z ośrodka i brama; współrzędne mapy */
export const WYJAZD = { x: 928, z: 3472.5, yaw: -.24 }, WEJSCIE = { x: 936.2, z: 3502.6 };
void sstep;
