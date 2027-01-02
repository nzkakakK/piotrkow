// node tools/indeksDrzew.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { indeksDrzew } from '../src/indeksDrzew.js';
const plik=gunzipSync(readFileSync(new URL('../data/daleki.bin.gz', import.meta.url)));
const at=4+plik.readUInt32LE(0), h=JSON.parse(plik.subarray(4,at));
const p=new Int16Array(plik.buffer,plik.byteOffset+at+h.b*12,h.f*2);
const okolica=indeksDrzew(p);
let razem=0, kandydaci=0;
for(const [x,z,r] of [[1592,768,2700],[0,0,2700],[2323,1009,2700],[-512,-768,2700],[1050,980,4320],[1592,768,567]]) {
  const przed=[],po=[];
  const test=i=>Math.hypot(p[i]/3-x,p[i+1]/3-z)<=r;
  for(let i=0;i<p.length;i+=2)if(test(i))przed.push(i);
  okolica(-50,0,800).next();
  let n=0;
  for(const i of okolica(x,z,r)){n++;if(test(i))po.push(i);}
  assert.deepEqual(po,przed);
  console.log(x,z,r,h.f,n,po.length);
  razem+=h.f;kandydaci+=n;
}
console.log('sprawdzenia',razem,kandydaci);

// Koszt samego wyszukania, bez przygotowania macierzy i renderowania.
function szukaj(indeks,x,z,r) {
  let n=0;
  if (indeks) {
    for(const i of okolica(x,z,r)) if(Math.hypot(p[i]/3-x,p[i+1]/3-z)<=r)n++;
  } else {
    for(let i=0;i<p.length;i+=2) if(Math.hypot(p[i]/3-x,p[i+1]/3-z)<=r)n++;
  }
  return n;
}
const ms=[[],[]];
for(let i=0;i<60;i++){
  const wyniki=[];
  for(const nowy of [i%2,1-i%2]){
    const t=performance.now();
    wyniki[nowy]=szukaj(nowy,1592+5*i,768,2700);
    if(i>=10)ms[nowy].push(performance.now()-t);
  }
  assert.equal(wyniki[0],wyniki[1]);
}
console.log('Mediana ms przed i po',ms.map(a=>a.sort((x,y)=>x-y)[25].toFixed(3)));
