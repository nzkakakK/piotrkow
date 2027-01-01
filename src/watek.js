import { zagesc } from './zageszczanie.js';
import { daneKafla } from './kafelDane.js';

onmessage = async ({data:{i,q,kafel}}) => {
  if (!kafel) {
    const r = zagesc(q);
    postMessage({i,r}, [r.P.buffer,r.N.buffer,r.A.buffer,r.H.buffer,r.C.buffer,r.W.buffer,r.S.buffer,r.I.buffer]);
    return;
  }
  try {
    const d = await daneKafla(kafel.url,kafel.n,kafel.bok);
    // Indeksy i warstwy są widokami bin.buf. Każdy bufor przenosimy tylko raz.
    const bufory = [d.bin.buf,d.ids.buffer,d.light.buffer,d.brzeg.buffer];
    if (d.lak) bufory.push(d.lak.buffer);
    for (const g of d.grunt) bufory.push(g.a.buffer,g.n.buffer);
    postMessage({i,kafel:d},bufory);
  } catch { postMessage({i,kafel:null}); }
};
