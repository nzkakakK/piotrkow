// Programy ośrodka: gotowe zestawy ćwiczeń i zestawy testów zderzeniowych. Ćwiczenie: [nazwa, poziom, ustawienia auta na czas próby]
const bezA = { bezAbs: true, d: 'bez ABS' }, zAbs = { bezAbs: false, d: 'z ABS' }, bezE = { bezEsp: true, d: 'bez ESP' }, zEsp = { bezEsp: false, d: 'z ESP' };
export const PROGRAMY = {
  wstep: { n: 'Pierwszy dzień', o: 'Podstawy: hamowanie, płynna kierownica i pierwsze spotkanie ze śliskim.', l: [['ham', 0], ['slalom', 0], ['mata', 0], ['krag', 0], ['omij', 0]] },
  zima: { n: 'Zima i gołoledź', o: 'Śliskie płyty jedna po drugiej, coraz szybciej.', l: [['mata', 0], ['krag', 1], ['dwie', 0], ['szarpak', 0], ['dwie', 1], ['mata', 2]] },
  deszcz: { n: 'Ulewa', o: 'Woda na jezdni, różna przyczepność pod kołami i przeszkoda za zakrętem.', l: [['basen', 0], ['dwie', 0], ['basen', 1], ['omij', 1], ['basen', 2]] },
  refleks: { n: 'Refleks', o: 'Tu liczy się czas reakcji. Sygnał i strona przeszkody są za każdym razem inne.', l: [['ham', 1], ['omij', 0], ['szarpak', 0], ['los', 0], ['ham', 2], ['omij', 1]] },
  elektro: { n: 'ABS i ESP: z nimi i bez nich', o: 'To samo ćwiczenie dwa razy. Poczujesz, co robi za Ciebie elektronika.', por: 1, l: [['ham', 1, bezA], ['ham', 1, zAbs], ['mata', 1, bezA], ['mata', 1, zAbs], ['szarpak', 0, bezE], ['szarpak', 0, zEsp]] },
  opony: { n: 'Porównanie opon', o: 'To samo hamowanie na oponach sportowych, całorocznych i zużytych, najpierw na sucho, potem na śliskim.', por: 1, l: [['ham', 1, { opony: 'sport' }], ['ham', 1, { opony: 'cal' }], ['ham', 1, { opony: 'stare' }], ['mata', 0, { opony: 'sport' }], ['mata', 0, { opony: 'cal' }], ['mata', 0, { opony: 'stare' }]] },
  awaria: { n: 'Awaryjnie', o: 'Hamulce przestają działać, łoś wybiega, auto z przodu staje. Zostaje kierownica i zimna głowa.', l: [['zwir', 0], ['omij', 0], ['los', 0], ['zwir', 1], ['ham', 2], ['omij', 2]] },
  sport: { n: 'Sportowy', o: 'Szybki slalom, krąg na granicy przyczepności i okrążenia na czas.', l: [['slalom', 1], ['los', 1], ['krag', 2], ['tor', 1], ['slalom', 2], ['tor', 2]] },
  teren: { n: 'Terenowy', o: 'Trasa po nierównościach dwa razy, na koniec rampa do dachowania.', l: [['teren', 0], ['teren', 1], ['dach', 0]] },
  calosc: { n: 'Cały ośrodek', o: 'Wszystkie ćwiczenia po kolei, poziom średni. Zajmuje dłuższą chwilę.', l: [['ham', 1], ['mata', 1], ['dwie', 1], ['omij', 1], ['szarpak', 1], ['krag', 1], ['los', 1], ['slalom', 1], ['basen', 1], ['zwir', 1], ['tor', 1], ['teren', 1], ['dach', 1]] },
};
/* testy zderzeniowe: [test, km/h, drugie auto] */
export const PAKIETY = {
  czolowe: { n: 'Zderzenia czołowe', o: 'cała szerokość, połowa, 40% i sam narożnik', l: [['pelne', 56], ['ruchoma', 50], ['offset', 64], ['naroznik', 64]] },
  boczne: { n: 'Z boku i z tyłu', o: 'wózek w drzwi, słup i najechanie na tył', l: [['bok', 60], ['slup', 32], ['slup', 50], ['tyl', 24], ['tyl', 56]] },
  predkosc: { n: 'Prędkość zabija', o: 'to samo zderzenie przy 40, 64, 80 i 100 km/h', l: [['offset', 40], ['offset', 64], ['offset', 80], ['offset', 100]] },
  masa: { n: 'Lekkie auto i ciężkie auto', o: 'czołowo z autami o różnej masie, po 50 km/h', l: [['auto', 50, 'maluch'], ['auto', 50, 'hatch5'], ['auto', 50, 'dostawczy']] },
  wszystko: { n: 'Wszystkie testy', o: 'osiem testów po kolei', l: [['pelne', 56], ['ruchoma', 50], ['offset', 64], ['naroznik', 64], ['bok', 60], ['slup', 32], ['tyl', 40], ['auto', 50, 'suv']] },
};
