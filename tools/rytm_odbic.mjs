// Po usunięciu kamery odbić żaden parametr czasu ani położenie gracza
// nie może przełączać jasności otoczenia w powłoce auta.
import assert from 'node:assert/strict';
import { OTOCZENIE_AUT } from '../src/odbicia.js';
import { readFileSync } from 'node:fs';
assert.doesNotMatch(OTOCZENIE_AUT,/\b(uTime|uAuto|uGr|vW|uEnv\w*)\b/);
assert.match(OTOCZENIE_AUT,/uHor/);
for (const plik of ['main','vehicles','core']) {
  assert.doesNotMatch(readFileSync(`../src/${plik}.js`,'utf8'), /\b(CubeCamera|WebGLCubeRenderTarget|uEnv\w*)\b/);
}
console.log('OK, oświetlenie auta niezależne od cyklu odświeżania mapy');
