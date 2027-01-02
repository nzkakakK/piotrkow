// sh tools/stery.sh widokKol.mjs
import assert from 'node:assert/strict';
import { Damage } from '../src/szkody.js';
import { wysokoscPiasty } from '../src/widokKol.js';

for (const hz of [30,40,60,120]) {
  const d = new Damage(2.3,.9);
  d.rysuj(0);
  d.hit(1.31,-.9,0,1,18);
  d.flat[0]=1;
  d.dachuj(.2);
  assert.ok(d.bend[0]>.2 && d.b[0]>.1);
  for(let i=1;i<=hz/10;i++){
    d.rysuj(i*1000/hz);
    assert.ok(d.widokBend[0]>0 && d.widokBend[0]<d.bend[0]);
    assert.equal(d.widokBend[1],0);
  }
  assert.ok(Math.abs(d.widokBend[0]/d.bend[0]-(1-Math.exp(-2.6)))<1e-6);
  assert.ok(Math.abs(d.widokFlat[0]-(1-Math.exp(-1.3)))<1e-6);
  assert.ok(Math.abs(d.wb0/d.b[0]-(1-Math.exp(-2.6)))<1e-6);
  assert.equal(Math.floor(d.wb[0]),7);
  d.reset();
  assert.equal(d.wb[0]+d.wa[0]+d.widokBend[0]+d.widokFlat[0],0);
}
for (const a of [-.16,0,.16]) {
  const h=(x,w,f=0)=>wysokoscPiasty(.33,x,a,w,f);
  assert.ok(Math.abs(h(1.4)-h(-1.4)-2.8*Math.sin(a))<1e-6);
  assert.equal(h(1.4,.02,1),.33+.02);
  assert.ok(Math.abs(h(1.4)-h(1.4,undefined,1)-.055)<1e-6);
}
console.log('OK koła na pochyłości, uderzenie z boku, dach, naprawa, 30/40/60/120 Hz');
