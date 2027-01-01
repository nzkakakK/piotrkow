// Lotnisko: oznakowanie pasa i spis maszyn latających. Na razie jest tylko szybowiec Puchacz (src/lotnictwo). Kolejne maszyny powstaną od podstaw na tym samym silniku lotu.
import { T } from './core.js';
import { drape } from './teren.js';
import { modele } from './samoloty.js';
export const AIR = { szybowiec: { n: 'SZD-50-3 Puchacz', d: 'Dwumiejscowy szybowiec szkolny, doskonałość 30', air: 1 } };
export function createAir(world, scene) {
  const rw = Math.atan2(4273 - 3460, 2050 - 1549); /* pas od progu południowego ku miastu */ { // oznakowanie pasa: progi, numery kierunków i linia środkowa
    const g = [], dx = Math.cos(rw), dz = -Math.sin(rw), L = Math.hypot(501, 813), bar = (s, o, l, w) => { const q = new T.PlaneGeometry(l, w); q.rotateX(-Math.PI / 2); q.rotateY(rw); q.translate(1549 + dx * s - dz * o, .03, 4273 + dz * s + dx * o); g.push(q); };
    for (const e of [0, 1]) for (let k = -3; k <= 3; k++) if (k) bar(e ? L - 14 : 14, k * 1.7, 18, .9); for (let s = 60; s < L - 50; s += 40) bar(s, 0, 22, .4);
    const P = [], I = []; for (const q of g) { const b = P.length / 3; P.push(...q.attributes.position.array); I.push(...Array.from(q.index.array, i => i + b)); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); const m = new T.Mesh(drape(G), new T.MeshStandardMaterial({ color: '#d5d5cf', roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); m.receiveShadow = true; scene.add(m);
  }
  /* wzor: model holownika, żeby jego materiały były gotowe przed pierwszym startem na holu */
  return { list: [], near: () => null, get: () => null, home() {}, show() {}, fly() {}, idle() {}, wzor: () => modele().plane() };
}
