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
let spis; const gotowyAdres = async (i, j) => { spis ??= fetch('data/w/gotowe.json').then(r => r.ok ? r.json() : null).catch(() => null); const s = await spis, a = Math.floor((i * 400 + 60000) / 3200), b = Math.floor((j * 400 + 28000) / 3200), k = s?.k[a + '_' + b]; return k === undefined ? null : new URL(`${s.baza[k]}${a}_${b}/${i}_${j}.bin`, document.baseURI).href; };
/* adres: kafel podany z góry, np. poprawiony ze zdjęć z prywatnego repozytorium */ export async function loadSwiat(i, j, n, adres) {
  const baza = new URL('data/', document.baseURI).href, gotowe = adres || await gotowyAdres(i, j); if (w === undefined) w = uruchom(); if (!w) return daneSwiata(i, j, n, baza, gotowe);
  return new Promise((ok, zle) => { const k = ++nr; zadania.set(k, { ok, rezerwa: b => b && b !== 'wątek' ? zle(new Error(b)) : daneSwiata(i, j, n, baza, gotowe).then(ok, zle) }); try { w.postMessage({ i: k, swiat: { i, j, n, baza, gotowe } }); } catch { awaria(); } });
}

// Tylko dane w RAM. Przewidywanie kierunku jazdy nie zajmuje miejsca
// w atlasie GPU ani nie dodaje znaków i kolizji przed wejściem kafla.
export function wyprzedzenie(wczytaj){
  const bufor=new Map();
  return {
    zamow(k,i,j){
      if(bufor.has(k)||bufor.size>=2||!w)return;
      const wpis={czas:performance.now()};
      bufor.set(k,wpis);
      wpis.dane=wczytaj(i,j).catch(()=>{
        if(bufor.get(k)===wpis)bufor.delete(k);
        return null;
      });
    },
    async wez(k,i,j){
      const wpis=bufor.get(k);
      bufor.delete(k);
      return (wpis && await wpis.dane) || wczytaj(i,j);
    },
    usunStare(){
      const teraz=performance.now();
      for(const [k,p] of bufor)if(teraz-p.czas>8500)bufor.delete(k);
    }
  };
}
