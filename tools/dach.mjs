// sh tools/stery.sh dach.mjs — pomiar wprost z danych wszystkich wersji nadwozia.
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cienBlachy } from '../src/auta.js';
const katalog='../data/auta/';
let modele=0, poziomy=0, wrx=0;
for(const plik of readdirSync(katalog).filter(n=>n.endsWith('.bin.gz'))){
  const b=gunzipSync(readFileSync(katalog+plik));
  const o=4+b.readUInt32LE(0), h=JSON.parse(b.toString('utf8',4,o));
  assert.ok(Number.isFinite(h.top),plik);
  modele++;
  for(const g of h.lods){
    poziomy++;
    for(let i=0;i<g.n;i++){
      const n=o+g.v+i*20;
      if(b[n+6]!==0)continue;
      const z=b[n+11]/255, y=b.readInt16LE(n+2)/5000, ny=b.readInt8(n+9)/127;
      const po=cienBlachy(z,y,ny,h.top);
      assert.ok(po>=0 && po<=z);
      if(ny<=.62 || y<=h.top-.32)assert.equal(po,z);
      if(ny>.91 && y>h.top-.12){
        assert.ok(po<=.120001);
        if(plik==='wrxsti.bin.gz' && g===h.lods[0] && z>.9)wrx++;
      }
    }
  }
}
assert.ok(wrx>0);
console.log('OK', {modele,poziomy,wrx});
