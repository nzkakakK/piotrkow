// sh tools/stery.sh mapaLotu.mjs
import assert from 'node:assert/strict';
import {T} from '../src/core.js';
import {createMapaLotu} from '../src/mapaLotu.js';
let przeslane=0, zamkniete=0;
const mapa=createMapaLotu({initTexture(){przeslane++;}},{cellR:270,an:4},0,0);
const pobrane=[];
globalThis.fetch=async url=>{pobrane.push(url);return {ok:true,blob:async()=>({})}};
globalThis.createImageBitmap=async()=>({close(){zamkniete++}});
const cam=new T.PerspectiveCamera();
cam.position.set(1200,100,400);
cam.lookAt(2000,100,400);
for(let i=0;i<3;i++) mapa.pole(i,0,new T.MeshBasicMaterial());
async function test(){
  function krok(){
    const n=przeslane;
    mapa.krok(.05,cam);
    assert.ok(przeslane-n<=1);
  }
  krok(); krok(); krok();
  assert.deepEqual(pobrane,['data/l/1_0.webp','data/l/2_0.webp']);
  await new Promise(r=>setTimeout(r,0));
  krok(); assert.equal(przeslane,1);
  krok(); assert.equal(przeslane,2);
  await new Promise(r=>setTimeout(r,0));
  cam.position.y=53;
  for(let i=0;i<60;i++)krok();
  assert.ok(mapa.P.every(p=>p.u.uOs.value>.99));
  cam.position.y=30;
  for(let i=0;i<60;i++)krok();
  assert.equal(zamkniete,3);
  assert.ok(mapa.P.every(p=>!p.st&&!p.u.uOs.value));
  console.log('OK – kierunek, limit transferu, przejście, zwolnienie tekstur');
}
test();
