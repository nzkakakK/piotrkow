// sh tools/stery.sh bufory.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { U } from '../src/core.js';
import { setRelief, D, relH } from '../src/teren.js';
import { zagesc } from '../src/zageszczanie.js';

const b=gunzipSync(readFileSync('../data/teren.bin.gz'));
const at=4+b.readUInt32LE(0),head=JSON.parse(b.subarray(4,at));
setRelief({head,at,buf:b.buffer.slice(b.byteOffset,b.byteOffset+b.length)});
const t=U.uRel.value.image.data, {nx,nz,x,z,g}=D;
const h=(i,j)=>D.h[Math.min(nz-1,Math.max(0,j))*nx+Math.min(nx-1,Math.max(0,i))];
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const k=4*(j*nx+i), l=k+4*nx*nz;
  assert.equal(t[l+1],Math.fround((h(i+1,j)-h(i-1,j))/(2*g)));
  assert.equal(t[l+2],Math.fround((h(i,j+1)-h(i,j-1))/(2*g)));
  if(i===nx-1 || j===nz-1)continue; // ostatni wiersz i kolumna to granica siatki
  for(const u of [.25,.5,.75]){
    const v=.5;
    const a=t[k],r=t[k+1],s=t[k+2],w=t[k+3];
    const y=u>=v?a+u*(r-a)+v*(w-r):a+v*(s-a)+u*(w-s);
    assert.ok(Math.abs(y-relH(x+(i+u)*g,z+(j+v)*g))<1e-6);
  }
}
const q={P:[0,0,0,1,0,0,0,1,0],N:[0,0,1,0,0,1,0,0,1],A:[1,1,1],S:[1,2,3,4],C:Array(12).fill(1),W:Array(6).fill(0),I:[0,1,2],m:.2};
const pelne=zagesc({...q,H:[2,1,2,1,2,1]}), male=zagesc({...q,H:[2,1]});
for(const k of ['P','N','A','C','W','I','g'])assert.deepEqual(male[k],pelne[k]);
for(const k of ['H','S'])for(let i=0;i<pelne[k].length;i++)assert.equal(pelne[k][i],male[k][i%male[k].length]);
console.log('OK',(nx-1)*(nz-1)*3,'wysokości',nx*nz,'gradientów',male.A.length,'wierzchołków po podziale');
