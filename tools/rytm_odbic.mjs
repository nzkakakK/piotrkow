import assert from 'node:assert/strict';
import { RytmOdbic } from '../src/odbicia.js';
for (const fps of [38, 45, 60]) {
  const rytm = new RytmOdbic();
  let poprzednia = 0, nr = 0;
  for (const [kmh, oczekiwane] of [[5,18],[50,18],[100,12],[50,12],[20,18]]) {
    rytm.zacznij(kmh / 3.6);
    let klatki = 0, sciany = 0;
    while (sciany < 6 && klatki < 30) {
      const w = nr + rytm.waga;
      assert.ok(w >= poprzednia && w - poprzednia < .101);
      poprzednia = w;
      if (rytm.krok(false)) sciany++;
      klatki++;
    }
    assert.equal(klatki, oczekiwane);
    nr++;
    if (kmh === 100) console.log(fps, 'FPS, odstęp przy 100 km/h w metrach', (kmh / 3.6 * klatki / fps).toFixed(2));
  }
}
const r = new RytmOdbic();
assert.deepEqual([false,false,true,false].map(cien => r.krok(cien)), [false,false,false,true]);
for (let i=0; i<60; i++) assert.equal(r.krok(true),false);
assert.equal(r.waga,1);
assert.equal(r.krok(false),true);
console.log('OK, przyspieszanie, hamowanie i odroczenie przy dalekim cieniu');
