// sh tools/stery.sh limitKlatek.mjs
import assert from 'node:assert/strict';
import { limitKlatek } from '../src/limitKlatek.js';
for (const hz of [50, 59.94, 60, 75, 90, 100, 120, 144, 165, 240]) {
  const rysuj = limitKlatek();
  let n = 0, stary = 0, ostatni = -100, poprzedni = -1;
  for (let i = 0; i < hz * 60; i++) {
    const t = i * 1000 / hz + Math.sin(i) * .2;
    if (t - ostatni >= 1000 / 30 - 5) { ostatni = t; stary++; }
    if (rysuj(t, 30)) {
      if (poprzedni >= 0 && hz === 60) assert.equal(i - poprzedni, 2);
      poprzedni = i;
      n++;
    }
  }
  console.log(hz, 'Hz', (stary / 60).toFixed(2), '→', (n / 60).toFixed(2));
  assert.ok(Math.abs(n - 1800) <= 2);
}
const rysuj = limitKlatek();
assert.deepEqual([0, 50, 66.67, 83.33, 300, 316.67, 333.33].map(t => rysuj(t, 30)),
  [true, true, false, true, true, false, true]);
assert.ok(rysuj(340, 0) && rysuj(345, 0) && rysuj(350, 30));
assert.ok(!rysuj(365, 30));
