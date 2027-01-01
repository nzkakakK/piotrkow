// Zagęszczanie siatki auta, żeby blacha mogła się giąć. Liczy się w osobnym wątku, zanim dojdzie do zderzenia, więc uderzenie nie zatrzymuje obrazu.
/* liczy ją watek.js. Dzieli krawędzie dłuższe niż m, zgodnie po obu stronach krawędzi, i układa trójkąty w dwie części materiału */
export function zagesc(q) {
  const { m } = q, P = [...q.P], N = [...q.N], A = [...q.A], H = [...q.H], C = [...q.C], W = [...q.W], mid = new Map();
  const half = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let r = mid.get(k); if (r === undefined) { r = A.length; mid.set(k, r); for (let i = 0; i < 3; i++) { P.push((P[a * 3 + i] + P[b * 3 + i]) / 2); N.push((N[a * 3 + i] + N[b * 3 + i]) / 2); } A.push(A[a]); if (q.H.length > 2) H.push(H[a * 2], H[a * 2 + 1]); C.push(C[a * 4], C[a * 4 + 1], C[a * 4 + 2], C[a * 4 + 3]); W.push((W[a * 2] + W[b * 2]) / 2, (W[a * 2 + 1] + W[b * 2 + 1]) / 2); } return r; };
  const d = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]), out = [[], []], st = [];
  for (let i = 0; i < q.I.length; i += 3) st.push([q.I[i], q.I[i + 1], q.I[i + 2]]);
  while (st.length) { const [a, b, c] = st.pop(), x = d(a, b), y = d(b, c), z = d(c, a), w = Math.max(x, y, z), p = A[a]; if (w < (p === 24 ? .075 : m)) { out[p === 1 || p > 4 && p < 10 || p === 14 ? 1 : 0].push(a, b, c); continue; } if (w === x) { const o = half(a, b); st.push([a, o, c], [o, b, c]); } else if (w === y) { const o = half(b, c); st.push([b, o, a], [o, c, a]); } else { const o = half(c, a); st.push([c, o, b], [o, a, b]); } }
  // Starsza wersja aplikacji przy aktualizacji pamięci podręcznej
  // może nadal oczekiwać rekordu na każdy wierzchołek.
  const n = A.length, S = new Float32Array(q.H.length === 2 ? 4 : n * 4);
  for (let i = 0; i < S.length; i+=4) S.set(q.S, i); const I = out[0].concat(out[1]);
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), H: new Float32Array(H), C: new Float32Array(C), W: new Float32Array(W), S, I: n > 65535 ? new Uint32Array(I) : new Uint16Array(I), g: [out[0].length, out[1].length] };
}
let w = null, nr = 0; const cz = new Map();
/* zwraca obietnicę; gdy wątku nie da się uruchomić, liczy na miejscu */
export function zagescWTle(q) {
  if (w === null) try { w = new Worker('watek.js'); w.onmessage = e => { cz.get(e.data.i)?.[0](e.data.r); cz.delete(e.data.i); }; w.onerror = () => { w = false; for (const [, [ok, q]] of cz) ok(zagesc(q)); cz.clear(); }; } catch { w = false; }
  return w ? new Promise(ok => { cz.set(++nr, [ok, q]); w.postMessage({ i: nr, q }); }) : Promise.resolve(zagesc(q));
}
