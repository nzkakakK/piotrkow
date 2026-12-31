import assert from 'node:assert/strict';
import { RytmOdbic } from '../src/odbicia.js';
for (const fps of [38, 45, 60, 90]) {
  const rytm = new RytmOdbic();
  let poprzednia = 0, nr = 0;
  for (const [kmh, oczekiwane] of [[5,18],[50,18],[100,12],[50,12],[20,18]]) {
    rytm.zacznij(kmh / 3.6);
    let klatki = 0, sciany = 0;
    while (sciany < 6 && klatki < 30) {
      const w = nr + rytm.waga;
      assert.ok(w >= poprzednia && w - poprzednia < .101*Math.min(1.5,60/fps));
      poprzednia = w;
      if (rytm.krok(false,kmh/3.6,1/fps)) sciany++;
      klatki++;
    }
    assert.equal(klatki, Math.ceil(oczekiwane/Math.min(1.5,60/fps)-1e-6));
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
const postoj = new RytmOdbic();
postoj.zacznij(0);
let liczba=0;
for(let i=0;i<36;i++) if(postoj.krok(false,0)) liczba++;
assert.equal(liczba,6);
assert.equal(postoj.waga,1);
postoj.zacznij(0);
for(let i=0;i<12;i++){
  const w=postoj.waga;
  postoj.krok(false,i<6 ? 0 : 6);
  assert.ok(postoj.waga>=w && postoj.waga-w<.08);
}
console.log('OK, postój i ruszanie');
