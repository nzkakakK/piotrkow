// Uruchom przez node tools/przyciecia.mjs
import assert from 'node:assert/strict';
import { createPlynnosc } from '../src/plynnosc.js';
import { createPrzyciecia, CZAS } from '../src/przyciecia.js';

let gotowe = false, niewazne = false, wynik = 18;
const gl = {
  getExtension: () => ({}), createQuery: () => ({}),
  beginQuery() {}, endQuery() {}, deleteQuery() {},
  QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
  getQueryParameter: (_, k) => k === 1 ? gotowe : wynik * 1e6,
  getParameter: () => niewazne
};
const p = createPlynnosc(gl), dziennik = createPrzyciecia(gl, () => ({}));
for (let i = 0; i < 30; i++) dziennik.klatka(.08, 5, null);
dziennik.czysc();
function klatka(dt = .016) {
  p.start();
  p.stop();
  dziennik.klatka(dt, 5, p.pomiar);
}
klatka();
klatka(.06);
const wpis = dziennik.lista[0];
assert.doesNotMatch(wpis.c, /GPU/);
gotowe = true;
klatka(.05);
assert.match(wpis.c, /GPU poprzedniej klatki 18.0 ms/);
assert.doesNotMatch(dziennik.lista[1].c, /GPU/);
wynik = 12;
for (let i = 0; i < 160; i++) klatka();
assert.match(wpis.c, /18.0 ms/);
assert.match(dziennik.tekst(), /Karta: zwykle 12.0/);
niewazne = true;
for (let i = 0; i < 3; i++) klatka();
klatka(.06);
assert.doesNotMatch(dziennik.lista.at(-1).c, /GPU/);
console.log('OK – opóźnienie, ponowne użycie zapytania, równe czasy i nieważny pomiar');

CZAS.kadr = 123;
dziennik.cisza(1.5);
assert.equal(CZAS.kadr, 0);
dziennik.czysc();
assert.deepEqual(dziennik.rozklad(), []);
for (let i = 0; i < 100; i++) {
  CZAS.ruch = i === 99 ? 7 : 2;
  CZAS.kadr = 3;
  klatka();
}
assert.match(dziennik.tekst(), /Ruch i piesi .*zwykle 2.0.*co 100. 7.0/);
assert.match(dziennik.tekst(), /Przygotowanie kadru .*zwykle 3.0/);

dziennik.czysc();
for (let i = 0; i < 100; i++) {
  CZAS.kafel = 1.5;
  klatka(i < 3 ? .05 : .033333);
}
assert.match(dziennik.tekst(), /Powyżej 34 ms: 3 z 100/);
assert.match(dziennik.tekst(), /Doczytywanie miasta .*zwykle 1.5/);

dziennik.czysc();
for (let i=0;i<60;i++) dziennik.klatka(.03333,8,null,14);
dziennik.klatka(.05,8,null,31);
assert.match(dziennik.tekst(), /Przerwa poza pętlą gry: zwykle 14.0.*co 100. 31.0/);
assert.match(dziennik.lista.at(-1).c, /oczekiwanie na przeglądarkę 31 ms/);
