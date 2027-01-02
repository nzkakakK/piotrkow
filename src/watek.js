import { zagesc } from './zageszczanie.js';
import { daneKafla } from './kafelDane.js'; import { daneSwiata } from './swiatKafel.js';

onmessage = async ({data:{i,q,kafel,swiat}}) => {
  if (swiat) {
    try { const d = await daneSwiata(swiat.i, swiat.j, swiat.n, swiat.baza, swiat.gotowe); postMessage({i,kafel:d}, [...new Set([d.bin.buf,d.ids.buffer,d.light.buffer,d.brzeg.buffer,...(d.lak?[d.lak.buffer]:[]),...d.grunt.flatMap(g=>[g.a.buffer,g.n.buffer,g.la.buffer,g.ix.buffer]),...(d.sat?[d.sat.buffer]:[]),...(d.bud?[d.bud.a.buffer,d.bud.n.buffer]:[])])]); } catch (e) { postMessage({i,kafel:null,blad:String(e?.message||e)}); }
    return;
  }
  if (!kafel) {
    const r = zagesc(q);
    postMessage({i,r}, [r.P.buffer,r.N.buffer,r.A.buffer,r.H.buffer,r.C.buffer,r.W.buffer,r.S.buffer,r.I.buffer]);
    return;
  }
  try {
    const d = await daneKafla(kafel.url,kafel.n,kafel.bok);
    // Indeksy i warstwy są widokami bin.buf. Każdy bufor przenosimy tylko raz.
    const bufory = [d.bin.buf,d.ids.buffer,d.light.buffer,d.brzeg.buffer];
    if(d.bud)bufory.push(d.bud.a.buffer,d.bud.n.buffer);
    if (d.lak) bufory.push(d.lak.buffer);
    for (const g of d.grunt) bufory.push(g.a.buffer,g.n.buffer);
    postMessage({i,kafel:d},bufory);
  } catch { postMessage({i,kafel:null}); }
};
