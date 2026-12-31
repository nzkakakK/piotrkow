import assert from 'node:assert/strict';
import { pobierzWarstwe } from '../src/materialy.js';

const proby = [];
globalThis.fetch = async url => {
  proby.push(url);
  return { ok: !url.includes('2048'), status: 404, blob: async () => url };
};
globalThis.createImageBitmap = async (url, opcje) => {
  assert.equal(opcje.colorSpaceConversion, 'none');
  if (url.includes('1024')) throw Error('Błąd dekodowania');
  return { width: opcje.resizeWidth || 512, height: opcje.resizeHeight || 512 };
};
async function test() {
  const im = await pobierzWarstwe(2048, '2n');
  assert.deepEqual(proby,[2048,1024,512].map(bok => 'assets/mat/'+bok+'/2n.webp'));
  assert.deepEqual(im,{width:2048,height:2048});
  globalThis.fetch=async () => ({ok:false,status:404});
  await assert.rejects(pobierzWarstwe(512,'2n'),/2n.webp 404/);
  console.log('OK, zastępcza warstwa po HTTP 404 i błędzie dekodowania');
}
test();
