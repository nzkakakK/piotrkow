// Materiały ze zdjęć (Poly Haven, CC0): kolor, pochylenie i szorstkość w dwóch tablicach tekstur
import { T, U, arrayTex, canvas } from './core.js';
export const MAT = { asfalt: 0, plyty: 1, kostka: 2, bruk: 3, trawa: 4, laka: 5, piasek: 6, sciolka: 7, tynk: 8, beton: 9, cegla: 10, dachowka: 11, lupek: 12, kora: 13, blacha: 14, pekniecia: 15, plaza: 16, muszle: 17, snieg: 18, udeptany: 19, przeswity: 20 };
export function createMaterialy(d, n, an) {
  const cut = im => Array.from({ length: im.height / im.width }, (_, i) => { const s = im.width, c = canvas(s), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, i * s, s, s, 0, 0, s, s); return c; });
  for (const [k, im, l] of [['uMd', d, false], ['uMn', n, true]]) { const t = arrayTex(cut(im), l, an); t.magFilter = T.LinearFilter; t.needsUpdate = true; U[k].value = t; }
}
