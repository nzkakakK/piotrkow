// Osobny wątek do ciężkich obliczeń (budowany do watek.js)
import { zagesc } from './zageszczanie.js';
onmessage = e => { const r = zagesc(e.data.q); postMessage({ i: e.data.i, r }, [r.P.buffer, r.N.buffer, r.A.buffer, r.H.buffer, r.C.buffer, r.W.buffer, r.S.buffer, r.I.buffer]); };
