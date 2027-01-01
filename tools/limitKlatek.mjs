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
import { budzetKlatki } from '../src/budzetKlatki.js';
for(const hz of [60,75,90,120,144,165,240]){
  const klatka=limitKlatek();
  let n=0;
  for(let i=0;i<60*hz;i++) if(klatka(i*1000/hz,40))n++;
  console.log(hz,'Hz, limit 40',n/60);
  assert.ok(Math.abs(n-2400)<=2);
}
const b=budzetKlatki();
b.zacznij(100,30,.033);
assert.equal(b.ile(101),3.5);
assert.equal(b.ile(124),.35);
b.zacznij(200,40,.050);
assert.equal(b.ile(201),.7);
for(let i=0;i<5;i++)b.po(10);
assert.equal(b.ile(201),3.5);

// Tylko realny zapas czasu. Spóźniona przeglądarka nie dostaje dodatkowej pracy.
for (const fps of [30,40]) {
  const r = limitKlatek();
  assert.equal(r(100, fps), true);
  assert.equal(r(110, fps), false);
  assert.equal(r.okno(110), 3.5);
  assert.equal(r.okno(100+1000/fps-8), 0);
  assert.equal(r.okno(150), 0);
  r(155,0);
  assert.equal(r.okno(156), 0);
}
import { przegladSceny } from '../src/przegladSceny.js';
const scena = {children:[]};
function dodaj(parent) {
  const o = {parent,children:[]};
  parent.children.push(o);
  return o;
}
for(let i=0;i<100;i++){
  const grupa=dodaj(scena);
  for(let j=0;j<100;j++)dodaj(grupa);
}
const widziane=new Set();
let n=0;
const skan=przegladSceny(o=>{n++;widziane.add(o)});
for(let i=0;i<30;i++){
  const przed=n;
  skan(scena,1/30);
  assert.ok(n-przed<=512);
}
assert.equal(n,10101);
assert.equal(widziane.size,n);
skan(scena,3,2);
const grupa=scena.children.shift();
grupa.parent=null;
widziane.clear();
skan(scena,.01);
assert.ok(!widziane.has(grupa.children[0]));
console.log('OK – przegląd sceny, 10 101 obiektów, maksymalnie 512 na krok');
