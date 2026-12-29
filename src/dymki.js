// Dymki z wypowiedziami nad głowami przechodniów. Kwestie zależą od miejsca, pory, pogody i tego, czym jedzie gracz; pary prowadzą krótkie dialogi, a nic nie wraca, dopóki nie padną pozostałe zdania
import { T } from './core.js';
/* rodzaj: z = złość, k = krzyk, r = zwykła rozmowa */
const RODZ = { wpad: 'z', blisko: 'z', klakson: 'z', wypadek: 'k', wstal: 'z', rower: 'k' };
export const KW = {
  wpad: ['Halo, patrz, jak idziesz!', 'Ej, chodnik jest dla wszystkich.', 'No przepraszam bardzo!', 'Trochę kultury!', 'Uważaj, mam jajka w siatce!', 'Nie pchaj się, zdążysz.', 'Ślepy czy co?', 'Człowieku, gdzie tak lecisz?'],
  blisko: ['Zwolnij, wariacie!', 'Tu ludzie chodzą!', 'Prawo jazdy w chipsach znalazł!', 'Tu jest pięćdziesiąt, nie sto pięćdziesiąt!', 'Numery już mam!', 'O mało mnie nie zabił!', 'Dzieci tu chodzą, baranie!', 'Na tor jedź się ścigać!'],
  klakson: ['Czego trąbisz?!', 'No już, już!', 'Trąb sobie, trąb.', 'Od trąbienia szybciej nie będzie.', 'Weź się uspokój.', 'Ludzie śpią!'],
  wypadek: ['O matko!', 'Dzwońcie na 112!', 'Widzieliście to?!', 'Nie ruszajcie go!', 'Zapamiętałam numery!', 'Karetka! Szybko!', 'Żyje? Rusza się!', 'Stój, nie uciekaj!'],
  wstal: ['Moje plecy…', 'Zapłacisz mi za to!', 'Nic mi nie jest… chyba.', 'Spodnie nowe były!', 'Ręka mnie boli.', 'Do sądu cię podam!'],
  dzien: ['Dzień dobry.', 'Dobry.', 'Cześć.', 'Dzień dobry, sąsiedzie.', 'O, cześć!', 'Miłego dnia.'], wieczor: ['Dobry wieczór.', 'Późno już.', 'Spokojnej nocy.', 'Dobranoc.', 'Ciemno się zrobiło.'],
  deszcz: ['Znowu leje.', 'A miało nie padać.', 'Buty mam całe mokre.', 'Parasol oczywiście w domu.', 'Byle do domu.', 'Ogródek się ucieszy.'], snieg: ['Ślisko jak nie wiem.', 'Znowu nieodśnieżone.', 'Ale zimno.', 'Dzieciaki się ucieszą.', 'Uważaj, tu jest lód.'], rower: ['Z drogi!', 'Dzyń, dzyń!', 'Uwaga, lewa!', 'Przepraszam, jadę!'],
  /* uwagi o aucie, które stoi albo toczy się obok */
  autobus: ['To mój autobus?', 'Znowu spóźniony.', 'Jedzie pan na dworzec?', 'Kurs przez Słowackiego?'], radiowoz: ['Coś się stało?', 'Policja. Znowu coś.', 'Wreszcie ktoś pilnuje.'], sport: ['Ale maszyna.', 'Ile to pali?', 'Słyszałeś ten silnik?', 'Tym to po dziurach szkoda jeździć.'], stary: ['Taki miał mój ojciec!', 'To jeszcze jeździ?', 'Klasyk, szanuję.', 'Oj, wspomnienia.'], prad: ['Nic nie słychać, jak jedzie.', 'I gdzie to ładujesz?', 'To na prąd?'], rozbite: ['Coś ci od auta odpada.', 'Tym byś lepiej nie jeździł.', 'Kto cię tak urządził?', 'Warsztat jest na Kostromskiej.'],
};
/* dialogi: zdania mówione na zmianę; klucz mówi, gdzie albo kiedy pasują */
const DIAL = {
  '': [['Co na obiad?', 'Pomidorowa z wczoraj.', 'To wczoraj był rosół?'], ['Młody zdał prawo jazdy!', 'Za którym razem?', 'Nie pytaj.'], ['Ile dałaś za te pomidory?', 'Dwanaście za kilo.', 'Matko jedyna.'], ['Znowu rozkopali ulicę.', 'Trzeci raz w tym roku.'], ['Do lekarza się dostałaś?', 'Tak, na marzec.', 'Którego roku?'], ['Czynsz znowu w górę.', 'A winda dalej stoi.'], ['Pożyczysz mi wiertarkę?', 'Ostatnia jeszcze nie wróciła.'], ['Wczoraj mecz widziałeś?', 'Zasnąłem w pierwszej połowie.', 'I dobrze zrobiłeś.'], ['Paliwo znowu podrożało.', 'To chodź pieszo, zdrowiej.'], ['Sąsiad znowu wiercił o siódmej.', 'W sobotę?!', 'W sobotę.'], ['Jedziemy w weekend na działkę?', 'Jak nie będzie padać.'], ['Schudłaś?', 'Nie, to nowa kurtka.', 'Ładna!'], ['Gdzie zaparkowałeś?', 'Lepiej nie pytaj.'], ['Kupiłeś chleb?', 'Miałem kupić?']],
  rynek: [['Siadamy w ogródku?', 'Tylko w cieniu.'], ['Tu kiedyś obradował Trybunał.', 'A teraz sprzedają lody.', 'Postęp.'], ['Ładnie odnowili te kamienice.', 'Od podwórka lepiej nie patrz.'], ['Umówiliśmy się pod ratuszem.', 'Ratusza nie ma od stu lat.', 'No, w tym miejscu.']],
  dworzec: [['O której masz pociąg?', 'Dziesięć minut temu.'], ['Do Łodzi z którego peronu?', 'Pan zapyta w kasie.', 'Kasa zamknięta.'], ['Wieża ciśnień dziś otwarta?', 'Do wieczora można wejść na górę.', 'Ile schodów?', 'Dużo.'], ['Bilet masz?', 'W aplikacji.', 'A bateria?']],
  focus: [['Jest promocja, dwa w cenie jednego.', 'A potrzebujemy dwóch?', 'Nie o to chodzi.'], ['Tylko wejdę po jedną rzecz.', 'To za trzy godziny przy wyjściu.'], ['Kino czy frytki?', 'Najpierw frytki.']],
  bugaj: [['Woda ciepła?', 'Kwestia nastawienia.'], ['Biorą dzisiaj?', 'Tylko komary.'], ['Kajak czy rower wodny?', 'Leżak.']],
  noc: [['Ostatni autobus już pojechał?', 'Przed chwilą.', 'No to spacer.'], ['Kebab?', 'O tej porze?', 'Zwłaszcza o tej porze.'], ['Cicho, ludzie śpią.', 'To ty krzyczysz.']],
  rano: [['Znowu nie spałam.', 'Kawa?', 'Wiadro.'], ['Spóźnię się do pracy.', 'Codziennie to mówisz.', 'I codziennie się spóźniam.']],
  deszcz: [['Mówiłem, weź parasol.', 'Nie mówiłeś.', 'To mówię teraz.'], ['Przeczekamy pod daszkiem?', 'Do czwartku?']], snieg: [['Odśnieżyłeś auto?', 'Które to moje?'], ['W tym roku zima zaskoczyła drogowców.', 'Jak co roku.']],
};
export function createDymki(cam) {
  const N = 6, box = document.createElement('div'); box.id = 'dymki'; document.querySelector('#hud').append(box); const L = Array.from({ length: N }, () => { const e = document.createElement('div'); box.append(e); return { e, p: null, t: 0, w: 0, h: 0 }; }), v = new T.Vector3(), talia = {}, kolej = [];
  /* losowanie bez zwracania: talia tasuje się od nowa dopiero, gdy się skończy */
  const los = (k, l) => { const t = talia[k] ||= []; if (!t.length) { for (let i = 0; i < l.length; i++) t.push(i); for (let i = t.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [t[i], t[j]] = [t[j], t[i]]; } } return l[t.pop() % l.length]; };
  const pokaz = (p, txt, s, r = 'r') => { if (Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 26 || L.some(d => d.p === p)) return false; const d = L.find(d => !d.p); if (!d) return false; d.p = p; d.r = r; d.t = Math.max(s, 1.1 + txt.length * .055); d.e.textContent = txt; d.e.className = 'k-' + r; d.w = d.e.offsetWidth; d.h = d.e.offsetHeight; return true; };
  const S = { okol: () => ({}), los: k => los(k, KW[k]),
    /* t: rodzaj kwestii albo gotowe zdanie; q: rozmówca */
    mow(p, t, s = 2.4, q) {
      if (!KW[t] && t !== 'gada') return pokaz(p, t, s); const o = S.okol();
      if (t === 'gada') { const k = ['']; if (DIAL[o.miejsce]) k.push(o.miejsce, o.miejsce); if (o.snieg) k.push('snieg'); else if (o.deszcz) k.push('deszcz', 'deszcz'); if (o.h > 21 || o.h < 5) k.push('noc', 'noc'); else if (o.h < 9) k.push('rano'); const g = k[Math.random() * k.length | 0], d = los('d' + g, DIAL[g]); if (!pokaz(p, d[0], s)) return false; let c = Math.max(s, 1.1 + d[0].length * .055) * .8; for (let i = 1; i < d.length; i++) { kolej.push({ p: i % 2 && q ? q : p, txt: d[i], t: c }); c += 1.3 + d[i].length * .055; } return true; }
      let k = t; if ((t === 'dzien' || t === 'wieczor') && o.auto && KW[o.auto] && Math.random() < .6) k = o.auto; else if (t === 'deszcz' && o.snieg) k = 'snieg'; return pokaz(p, los(k, KW[k]), s, RODZ[t]);
    },
    czysc() { kolej.length = 0; for (const d of L) { d.p = null; d.e.className = ''; } },
    update(dt, widac) {
      for (let i = kolej.length; i--;) { const k = kolej[i]; if ((k.t -= dt) < 0) { kolej.splice(i, 1); if (!k.p.gone && !(k.p.down > 0) && !(k.p.panic > 0)) pokaz(k.p, k.txt, 1.6); } }
      const w = innerWidth, h = innerHeight, zaj = []; for (const d of L) { if (!d.p) continue; d.t -= dt; const p = d.p; if (d.t <= 0 || p.gone || !widac) { d.p = null; d.e.className = 'k-' + d.r; continue; }
        v.set(p.x, (p.y || 0) + (p.sit || p.down > 0 ? 1.3 : 2.06) * (p.sc || 1), p.z); const od = v.distanceTo(cam.position); v.project(cam); const ok = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.05, sk = Math.max(.72, Math.min(1, 1.12 - od * .018)); d.e.className = 'k-' + d.r + (ok ? ' on' : ''); if (!ok) continue;
        let X = (v.x * .5 + .5) * w, Y = (.5 - v.y * .5) * h; const W = d.w * sk / 2 + 5, H = d.h * sk + 10; for (let k = 0; k < 4; k++) { const z = zaj.find(z => Math.abs(z[0] - X) < z[2] + W && Y > z[1] - z[3] && Y - H < z[1]); if (!z) break; Y = z[1] - z[3]; } /* dymki nie zachodzą na siebie */ zaj.push([X, Y, W, H]);
        d.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%) scale(${sk.toFixed(2)})`; } } };
  return S;
}
