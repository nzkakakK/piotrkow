import { daneKafla } from './kafelDane.js'; import { daneSwiata } from './swiatKafel.js';

// Oddzielna kolejka od zagęszczania blach. Uszkodzone auta nie czekają na kafle.
let w, nr = 0;
const zadania = new Map();
function awaria() {
  w?.terminate();
  w = null;
  for (const z of zadania.values()) z.rezerwa('wątek');
  zadania.clear();
}
function uruchom() {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
  try {
    const t = new Worker('watek.js', { name:'Kafle miasta' });
    t.onerror = t.onmessageerror = awaria;
    t.onmessage = ({data}) => {
      const z = zadania.get(data.i);
      if (!z) return;
      zadania.delete(data.i);
      if (data.kafel) z.ok(data.kafel);
      else z.rezerwa(data.blad);
    };
    return t;
  } catch { return null; }
}
export function loadTile(url,n,bok=400) {
  if (w === undefined) w = uruchom();
  if (!w) return daneKafla(url,n,bok);
  return new Promise(ok => {
    const i = ++nr;
    zadania.set(i,{ok,rezerwa:()=>ok(daneKafla(url,n,bok))});
    try { w.postMessage({i,kafel:{url:new URL(url,document.baseURI).href,n,bok}}); }
    catch { awaria(); }
  });
}
/* kafel za miastem: budowany w wątku z danych wektorowych (swiatKafel.js) */
export function loadSwiat(i, j, n) {
  const baza = new URL('data/', document.baseURI).href; if (w === undefined) w = uruchom(); if (!w) return daneSwiata(i, j, n, baza);
  return new Promise((ok, zle) => { const k = ++nr; zadania.set(k, { ok, rezerwa: b => b && b !== 'wątek' ? zle(new Error(b)) : daneSwiata(i, j, n, baza).then(ok, zle) }); try { w.postMessage({ i: k, swiat: { i, j, n, baza } }); } catch { awaria(); } });
}
