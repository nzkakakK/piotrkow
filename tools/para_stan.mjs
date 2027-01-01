import assert from 'node:assert/strict';
import {czytnik} from '../src/prezentacja/stan.js';
import {createFunkcje,funkcjeAuta} from '../src/funkcje.js';
import {Damage,DMG} from '../src/szkody.js';
import {SPECS} from '../src/physics.js';
for(const k of ['mondeo5','wrxsti']){
 const sp=SPECS[k];
 for(const hz of [30,60,144]){
  const d=new Damage(sp.hl,sp.hw,sp),c={dmg:d,sp,gear:2,brk:.4,rpm:2200,thr:.7,speed:14,fn:{v:{lustra:.5},c:{wycieraczki:1}}};
  const scan=czytnik(),step=()=>scan(k,c,2,{},0,1/hz);
  d.a[0]=.4;d.b[3]=.16;d.dach=.11;
  const przed=JSON.stringify(c);
  let s;
  for(let i=0;i<hz;i++)s=step();
  assert.equal(przed,JSON.stringify(c));
  assert(Math.abs(s.wycieranie-(.5-.5*Math.cos(.78*2*Math.PI)))<.0001);
  assert(s.strefy[0]>.39&&s.strefy[5]>.15&&s.strefy[6]>.10&&s.strefy[4]===0);
  assert.equal(s.lustra,.5);
  c.fn.c.wycieraczki=0;c.gear=3;c.brzuch=.35;
  s=step();assert(s.zmiana&&s.stuk&&s.rysa>0);
  for(let i=0;i<hz*2;i++)s=step();
  assert(!s.zmiana&&!s.stuk&&s.wycieranie===0);
  DMG.mode=0;assert.equal(step().szklo,0);DMG.mode=2;
  assert.equal(scan('laguna',c,2,{},0,.01),null);
  assert.equal(funkcjeAuta(k,false)[5][0],'wycieraczki');
  assert.equal(funkcjeAuta(k,false)[6][0],'lustra');
  console.log(k,hz,'Hz OK');
 }
}
const fn=createFunkcje(null,{}, {toast:()=>{}});
for(const k of ['mondeo5','wrxsti']){
 const c={speed:11};
 assert.equal(funkcjeAuta(k,false)[7][0],'wlew');
 assert.equal(funkcjeAuta(k,false)[8][0],'optyka');
 fn.uzyj(k,c,'wlew');assert(!c.fn.c.wlew);
 c.speed=0;fn.uzyj(k,c,'wlew');fn.update(k,c,.25);
 assert(c.fn.v.wlew>0&&c.fn.v.wlew<1);
 fn.update(k,c,.7);assert.equal(c.fn.v.wlew,1);
 fn.update(k,c,.7,7);assert.equal(c.fn.v.wlew,0);
 for(let i=1;i<=4;i++){fn.uzyj(k,c,'optyka');assert.equal(c.fn.optyka,i%4);}
 console.log(k,'klapka i zmiana lamp OK');
}
