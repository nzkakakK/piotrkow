// sh tools/stery.sh zawieszenie.mjs
import assert from 'node:assert/strict';
import {Car,SPECS} from '../src/physics.js';
import {przeniesienie,sprezyny} from '../src/zawieszenie.js';
for(const sp of Object.values(SPECS)){
  const a=new Car(sp,{height:()=>0,surface:()=>0}), g=sp.m*9.81;
  for(const w of a.wh) w.fz=g*(w.front?sp.cg:1-sp.cg)/2;
  przeniesienie(a,g,1);
  assert.ok(Math.abs(a.nurkowanie)<1e-8 && Math.abs(a.przechyl)<1e-8 && a.docisk===0,sp.n);
  for(const w of a.wh) w.fz+=g*((w.front?.03:-.03)+Math.sign(w.y)*.04);
  przeniesienie(a,g,1);
  assert.ok(a.nurkowanie<0 && a.przechyl>0);
}
const probka=hz=>{
  const a={pitch:0,roll:0,heave:0,vp:0,vr:0,vh:0};
  for(let i=0;i<hz/2;i++) sprezyny(a,1/hz,-.04,.05,-.012,60,12);
  return [a.pitch,a.roll,a.heave];
};
const wzor=probka(120);
for(const hz of [30,40,60,120]) probka(hz).forEach((v,i)=>assert.ok(Math.abs(v-wzor[i])<1e-8));
console.log('OK',Object.keys(SPECS).length,'pojazdów, obciążenie i odpowiedź 30/40/60/120 Hz');
