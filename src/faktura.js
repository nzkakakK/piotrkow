// Drobna faktura powierzchni na PC: kruszywo asfaltu i ziarno tynku jako wysokość i pochylenie, liczone raz przy starcie
import { T, U, rng } from './core.js';
export function createFaktura(an) {
  const n = 512, r = rng(41), mk = () => new Float32Array(n * n), wrap = v => (v + n) % n;
  /* szum kratkowy zawijany na brzegach */
  const oct = (o, m, a) => { const g = new Float32Array(m * m).map(() => r()), k = n / m; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = i / k, y = j / k; const X = x | 0, Y = y | 0; x -= X; y -= Y; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); const X1 = (X + 1) % m, Y1 = (Y + 1) % m; o[j * n + i] += a * ((g[Y * m + X] * (1 - x) + g[Y * m + X1] * x) * (1 - y) + (g[Y1 * m + X] * (1 - x) + g[Y1 * m + X1] * x) * y); } };
  /* asfalt: ziarna kruszywa różnej wielkości w ciemnym lepiszczu; ton każdego ziarna inny */
  const A = mk(), Ton = mk().fill(.32); for (let s = 0; s < 15000; s++) { const R = 1.5 + r() * r() * 4.2, x = r() * n, y = r() * n, h = .45 + r() * .55, t = .22 + r() * r() * .78, e = .7 + r() * .6, c = Math.cos(r() * 3.14), q = Math.sqrt(1 - c * c); for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const X = Math.floor(x) + i, Y = Math.floor(y) + j, dx = X - x, dy = Y - y, d = Math.hypot((dx * c + dy * q) * e, (dy * c - dx * q) / e) / R; if (d >= 1) continue; const v = h * Math.sqrt(1 - d * d * .9), k = wrap(Y) * n + wrap(X); if (v > A[k]) { A[k] = v; Ton[k] = t; } } }
  const P = mk(); oct(P, 256, .34); oct(P, 128, .28); oct(P, 64, .2); oct(P, 16, .18);
  const S = mk(); oct(S, 8, .45); oct(S, 32, .3); oct(S, 128, .25);
  const hd = new Uint8Array(n * n * 4), nd = new Uint8Array(n * n * 4), sl = (H, i, j, k) => [(H[j * n + wrap(i - 1)] - H[j * n + wrap(i + 1)]) * k, (H[wrap(j - 1) * n + i] - H[wrap(j + 1) * n + i]) * k], b = v => Math.max(0, Math.min(255, 127.5 + v * 127.5));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, a = sl(A, i, j, .8), p = sl(P, i, j, 2.4); hd.set([Ton[k] * 255, P[k] * 255, S[k] * 255, A[k] * 255], k * 4); nd.set([b(a[0]), b(a[1]), b(p[0]), b(p[1])], k * 4); }
  const tx = d => { const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
  U.uFh.value = tx(hd); U.uFn.value = tx(nd);
}
