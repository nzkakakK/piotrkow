// Zestaw aut w pamięci: rdzeń wczytany na start, reszta dochodzi w trakcie gry i co jakiś czas wymienia się z nieużywanymi, żeby na ulicach była różnorodność, a karta 4 GB nadążała
import { zdarz } from './przyciecia.js';
import { wczytajAuto, TYPY, WARIANTY } from './auta.js';
import { GOTOWE } from './nowe.js';
const ULICA = TYPY.filter(k => !GOTOWE.has(k)); // gotowe modele wczytują się tylko na życzenie
export const baza = k => k === 'laguna' ? 'grandtour' : WARIANTY[k]?.b || k; // Laguna z zewnątrz to nadwozie „grandtour”, w środku ma własną kabinę
const RDZEN = ['grandtour', 'hatch5', 'dostawczy', 'radiowoz', 'miejski', 'kompakt', 'liftback', 'suv', 'kombi', 'hilux' /* auta aeroklubu */], STALE = new Set(['grandtour', 'hatch5', 'dostawczy', 'radiowoz', 'hilux']);
export function createFlota(px, limit) { // limit: ile nadwozi naraz
  let fleet = null, uzyte = () => new Set(), t = 3, zajete = false, t2 = 4; const chce = new Map();
  const losuj = l => l[Math.random() * l.length | 0], jest = b => !!fleet?.AU[b];
  async function start(typy) { const l = [...new Set([...RDZEN.filter(k => TYPY.includes(k)), ...typy.map(baza).filter(k => TYPY.includes(k))])], A = {}; await Promise.all(l.map(async k => { A[k] = await wczytajAuto(k, px(k)); })); return A; }
  function wez(b) { if (!b || !TYPY.includes(b) || jest(b)) return Promise.resolve(); let p = chce.get(b); if (!p) { p = wczytajAuto(b, px(b), true).then(d => { zdarz('nowe auto'); return fleet.dodaj(b, d); }).catch(e => console.warn('auto', b, e.message)).finally(() => chce.delete(b)); chce.set(b, p); } return p; }
  return { start, podlacz(f, u) { fleet = f; uzyte = u; }, wez: k => wez(baza(k)), gotowe: k => !!fleet?.ma(k), get ile() { return Object.keys(fleet?.AU || {}).length; },
    /* cały zestaw przed jazdą: dogrywanie modelu w trakcie zatrzymywało kartę na 200–300 ms; postep(ile, z ilu) */
    async pelna(postep) { const brak = ULICA.filter(k => !jest(k)).sort(() => Math.random() - .5).slice(0, Math.max(0, limit - Object.keys(fleet.AU).length)), n = brak.length; let i = 0; await Promise.all([0, 1, 2].map(async () => { while (brak.length) { await wez(brak.pop()); postep(++i, n); } })); },
    /* wymiana modeli dla różnorodności: tylko w menu, nigdy w czasie jazdy */
    update(dt) { if (!fleet || zajete) return; const ma = Object.keys(fleet.AU); if (ma.length < limit) { if ((t -= dt) > 0) return; t = 1.4; const b = losuj(ULICA.filter(k => !jest(k))); if (!b) { t = 1e9; return; } zajete = true; wez(b).finally(() => { zajete = false; }); return; }
      if (ULICA.length <= limit || (t2 -= dt) > 0) return; t2 = 8; const u = uzyte(), wolne = ma.filter(b => !STALE.has(b) && !u.has(b)); if (!wolne.length) return; fleet.usun(losuj(wolne)); t = .5; } };
}
