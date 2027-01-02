// Spis szybowców. D to jeden żywy obiekt z danymi wybranego typu: wszystkie moduły trzymają do niego odwołanie, a zmiana typu podmienia zawartość.
import { PUCHACZ } from './puchacz.js'; import { SZD55 } from './szd55.js'; import { ustawTrymer } from './trymer.js'; import { ustawBiegun } from './przyrzady.js';
export const TYPY = { puchacz: { ...PUCHACZ, znaki: 'SP-3050', miejsc: 2, przec: { v: 17.5, m: 528 }, obwod: { nos: 2.3, ogon: 5.3, skrz: 8.35, hl: 3.2 } }, szd55: SZD55 };
export const D = { ...TYPY.puchacz };
export function wybierzTyp(id) { const q = TYPY[id] || TYPY.puchacz; for (const k in D) delete D[k]; Object.assign(D, q); ustawTrymer(q.trymer || null); ustawBiegun(q.biegun || null); return D; }
/* karta do menu: cechy, przeznaczenie i liczby. Liczby: instrukcja Puchacza, strona producenta i karta typu SZD-55-1 */
export const KARTY = {
  puchacz: { kr: 'Dwumiejscowy, szkolny', cechy: ['Dwa miejsca: instruktor siedzi z tyłu', 'Wybacza błędy, ostrzega drżeniem przed przeciągnięciem', 'Stałe podwozie, nie ma o czym zapomnieć', 'Lepszy w słabych, ciasnych kominach na małej prędkości'], do: 'Nauka od zera, korkociąg, loty z instruktorem, cała droga do licencji, krótkie przeloty.',
    l: { os: 2, b: 16.67, S: 18.16, dl: 8.38, pusty: 368, max: 570, obc: '25 do 31', dosk: 30, vd: 85, op: .7, vo: 75, przec: 57, ne: 215, podw: 'stałe, 3 koła', woda: 'nie ma', ham: 'nad i pod skrzydłem' } },
  szd55: { kr: 'Jednomiejscowy, wyczynowy', cechy: ['Z tej samej wysokości leci prawie o połowę dalej', 'Chowane koło: trzeba pamiętać o wypuszczeniu', 'Woda w skrzydłach: szybciej między kominami, gorzej w krążeniu', 'Szybciej się rozpędza, ląduje się trochę szybciej', 'Nie ma miejsca dla instruktora'], do: 'Długie i szybkie przeloty, dolot z daleka, loty z wodą. Najlepiej po pierwszych lotach samodzielnych.',
    l: { os: 1, b: 15, S: 9.6, dl: 6.85, pusty: 215, max: 500, obc: '31 do 52', dosk: 44, vd: 119, op: .68, vo: 100, przec: 63, ne: 255, podw: 'chowane, koło i ogon', woda: 'do 150 l', ham: 'nad skrzydłem' } } };
