// SZD-50-3 Puchacz: dane do silnika lotu. Oznaczenia pochodzenia: [D] dokument lub publikowane dane, [W] wyliczone z danych [D], [S] szacunek (patrz LOTNICTWO.md).
// Położenia wzdłuż kadłuba podane są w metrach ZA punktem bazowym (krawędź natarcia skrzydła przy kadłubie), tak jak w instrukcji.
const st = Math.PI / 180;
export const PUCHACZ = {
  id: 'puchacz', n: 'SZD-50-3 Puchacz',
  masa: { pusty: 368 /* [D] */, xs: .62 /* [D] 610–635 mm */, max: 570 /* [D] */, zal: [{ n: 'Przód', x: -1.339, y: -.12, max: 110 }, { n: 'Tył', x: -.247, y: -.05, max: 110 }] /* ramiona [D] z instrukcji użytkowania */, ciezarki: { m: 12.6, x: -1.746, do: 70 } /* [D] dwa po 6,3 kg w nosie, obowiązkowe, gdy załoga waży do 70 kg */, sc: [.092, .333] /* [D] 23,5–44% MAC */ },
  /* momenty bezwładności pustego szybowca względem własnego środka masy: przechylanie, odchylanie, pochylanie [S] */
  I: [2750, 3500, 860],
  plat: { b: 16.67 /* [D] */, S: 18.16 /* [D] */, mac: 1.178 /* [D] */, cieciwy: [[0, 1.55], [.5, 1.1535], [1, .5]] /* [W] z rozpiętości, powierzchni i średniej cięciwy */, skos: -.0507 /* [W] krawędź natarcia biegnie lekko do przodu: 0% MAC leży 185 mm przed punktem bazowym */, wznios: 2.6 * st /* [S] */, klin: 3.0 * st /* [S] zaklinowanie u nasady */, skret: -1.6 * st /* [S] zwichrzenie końcówki */, y: .28 /* [S] wysokość nad osią kadłuba */,
    /* profil Wortmann [D]; współczynniki [S] dopasowane do prędkości przeciągnięcia i krzywej opadania */
    prof: { a: 6.05, a0: -4.3 * st, max: 1.69, min: -.95, cd: .0073, k: .0050, clo: .55, cm: -.095, mie: 2.2 * st },
    lotka: { od: .56, do: .97, tau: .47, gora: 30 * st, dol: 15 * st /* [S] */ },
    hamulec: { od: .30, do: .50, cda: 1.75, dcl: .6, zab: .85 } /* [S] płyty nad i pod skrzydłem */ },
  ugiecie: { k: 2650, m: 9.5, tl: .03, cz: .72 } /* [S] końcówka unosi się ok. 25 cm w locie prostym, własne drgania 2,7 Hz */,
  poziomy: { b: 4.2 /* [D] */, S: 2.0 /* [S] skuteczna */, x: 5.42, y: .42 /* [S] usterzenie krzyżowe [D] */, klin: .9 * st, a: 4.7, obr: [.5, 1.2] /* [S] prędkość wirowania, od której liczy się korkociąg, rad/s */, oslona: .5 /* [S] jaką część ciśnienia zabierają usterzeniu oderwane strugi skrzydła w korkociągu */, wyj: .52 /* [S] kąt, powyżej którego ogon znów wychodzi ze strug: nie pozwala na płaski korkociąg */, kork: .3 /* [S] większa skuteczność ściągniętego steru, gdy skrzydło jest oderwane; dobrane do opisu korkociągu w instrukcji */, odd: 6 /* [S] skuteczność oddanego steru przy oderwanym opływie ogona */, odst: 1 /* [S] skuteczność steru wysokości po oderwaniu na usterzeniu */, strugi: 1.5 /* odchylenie strug za skrzydłem względem prędkości indukowanej na skrzydle */, max: 1.2, cd: .009, tau: .74, gora: 35 * st, dol: 20 * st },
  pionowy: { h: 1.5, S: 1.4 /* [S] pole i skuteczność steru dobrane do ślizgu: lotki bez nogi odchylają nos o kilkanaście stopni */, x: 5.55, y: .48, a: 2.9, max: 1.1, cd: .010, tau: .62, wych: 30 * st },
  kadlub: { cda: .060 /* [S] opór kadłuba i połączeń, dopasowany do krzywej opadania */, obj: 1.4, sl: 55 /* [S] przyrost oporu z kwadratem ślizgu: strugi odrywają się na boku kadłuba i przy skrzydle */, bok: [[-1.55, .9, .8], [.1, 1.45, 1], [2.6, .95, .62], [4.4, .7, .45]] /* [położenie, pole boczne, pole od dołu] [S] */, dl: 8.38 /* [D] */, nos: -2.32 },
  podwozie: { /* [S] położenia, sztywności i tłumienia */
    kola: [{ n: 'główne', x: .47, y: -.74, z: 0, k: 62000, c: 5200, mu: .028, bok: .75, ham: .5 }, { n: 'przednie', x: -1.42, y: -.67, z: 0, k: 42000, c: 3400, mu: .032, bok: .55 }, { n: 'ogon', x: 5.45, y: -.06, z: 0, k: 26000, c: 1500, mu: .22, bok: .4 }],
    plozy: [{ n: 'lewe skrzydło', x: .2, y: .60, z: -8.2, k: 5200, c: 520, mu: .32, bok: .32 }, { n: 'prawe skrzydło', x: .2, y: .60, z: 8.2, k: 5200, c: 520, mu: .32, bok: .32 }, { n: 'nos', x: -2.1, y: -.24, z: 0, k: 50000, c: 5000, mu: .5, bok: .5, kraksa: 1 }, { n: 'grzbiet', x: .3, y: .75, z: 0, k: 50000, c: 5000, mu: .5, bok: .5, kraksa: 1 }, { n: 'statecznik', x: 5.6, y: 1.28, z: 0, k: 20000, c: 2000, mu: .5, bok: .5, kraksa: 1 }],
    oko: [-1.27, .465, 0] },
  /* prędkości w km/h przyrządowej: nie przekraczać, rozrzut (burzliwe powietrze), manewrowa, wyciągarka [D] */
  podejscie: { v: 95 /* km/h na prostej, bez wiatru */, op: 2.2 /* m/s na półotwartych hamulcach */, dol: 92, opDol: .95 /* dolot, z małym zapasem */ },
  V: { ne: 215, ra: 160, a: 150, w: 110, dosk: 85, opad: 75 }, n_: [5.3, -2.65] /* [D] */,
  drazek: { sila: 230, k: 1 } /* [S] największa siła pilota na drążku */,
};
/* punkty odniesienia do testów. Krzywa opadania: Cumulus Soaring (format WinPilot, 499 kg, źródło oznaczone jako niezweryfikowane) oraz dane publikowane dla typu */
export const WZORZEC = { masa: 499, opadanie: [[75, .70], [85, .79], [143, 2.09], [200, 4.93]], doskonalosc: [30, 32], przeciagniecie: { solo: 57.4, dwoch: 65 } };
