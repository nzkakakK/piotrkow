// sh tools/stery.sh korony.mjs
import assert from 'node:assert/strict';
import { drzewa } from '../src/rosliny.js';

let pary = 0, blad = 0;
for (const treeD of [[28, 90], [45, 130], [78, 215]]) {
  const { LIS } = drzewa({}, { an: 1, treeD });
  LIS.forEach((poziomy, k) => {
    for (let l = 0; l < 2; l++) {
      const a = poziomy[l].attributes, b = poziomy[l + 1].attributes;
      const prog = treeD[l] * ([4, 5, 6, 10].includes(k) ? .55 : 1);
      const koniec = (i, j) => a.position.array[3*i+j] + a.aKorona.array[4*i+j];
      let v = 0;
      for (let i = 0; i < a.position.count; i += 4) {
        assert.ok(Math.abs(a.aKorona.getW(i) - prog) < 1e-4);
        const znika = [0,1,2].every(j => Math.abs(koniec(i,j) - koniec(i+2,j)) < 1e-5);
        for (let r = i; r < i+4; r++) {
          for (let j = 0; j < 3; j++) {
            const cel = znika ? koniec(i,j) : b.position.array[3*v+j];
            blad = Math.max(blad, Math.abs(koniec(r,j) - cel));
          }
          if (znika) continue;
          for (const nazwa of ['uv', 'normal', 'aCol']) {
            const n = a[nazwa].itemSize;
            for (let j = 0; j < n; j++) assert.equal(a[nazwa].array[n*r+j], b[nazwa].array[n*v+j]);
          }
          v++;
        }
      }
      assert.equal(v, b.position.count);
      pary++;
    }
  });
}
assert.ok(pary > 0 && blad < 1e-5);
console.log('OK, przejść', pary, 'maksymalny błąd w metrach', blad);
