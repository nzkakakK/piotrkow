// SZD-55-1: dane do silnika lotu. Drugi punkt odniesienia obok Puchacza: jednomiejscowy, wyczynowy, z chowanym kołem, wodą w skrzydłach i usterzeniem w kształcie T.
// [D] dokument lub dane publikowane: strona producenta (Allstar PZL Glider), brazylijskie świadectwo typu EP-2020T03, wyciąg z instrukcji użytkowania w aktach NTSB, karta typu BGA, krzywa opadania Cumulus Soaring.
// [W] wyliczone z danych [D], [S] szacunek. Położenia w metrach za krawędzią natarcia skrzydła przy kadłubie.
const st = Math.PI / 180;
export const SZD55 = {
  id: 'szd55', n: 'SZD-55-1', znaki: 'SP-3655' /* umowne */, miejsc: 1,
  masa: { pusty: 215 /* [D] */, xs: .694 /* [W] z granic środka ciężkości */, max: 500 /* [D] */, suchy: 350 /* [D] bez wody */, zal: [{ n: 'Pilot', x: -.50, y: -.10, max: 110 /* [D] */ }, { n: 'Tył', x: 0, y: 0, max: 0 }], ciezarki: { m: 6, x: -1.25, do: 62 } /* [S] */, sc: [.283, .441] /* [D] */,
    woda: { max: 150 /* [D] litrów; starsze źródła podają do 200 */, x: .33, y: .18, z: 2.3 /* [S] środek zbiornika w skrzydle */, wyplyw: .75 /* [S] kg/s, całość ok. 3,5 minuty */ } },
  I: [1180, 1540, 380] /* [S] przechylanie, odchylanie, pochylanie pustego szybowca */,
  plat: { b: 15 /* [D] */, S: 9.60 /* [D] */, mac: .663 /* [W] */, mac0: .11 /* [S] początek średniej cięciwy za krawędzią przy kadłubie */, cieciwy: [[0, .80], [.45, .715], [.8, .515], [1, .25]] /* [W] z rozpiętości i pola, obrys wielotrapezowy [S] */, skos: .034 /* [S] krawędź natarcia cofa się ku końcówce */, wznios: 3.0 * st /* [S] */, klin: 2.2 * st, skret: -1.0 * st /* [S] */, y: .20,
    /* zmodyfikowany NN-27 [D]; współczynniki [S] dopasowane do zmierzonej krzywej opadania i prędkości przeciągnięcia z instrukcji */
    prof: { a: 6.1, a0: -3.6 * st, max: 1.66, min: -.95, cd: .00503, k: .00914, clo: .527, cm: -.085, mie: 2.0 * st },
    lotka: { od: .55, do: .97, tau: .58, gora: 26 * st, dol: 13 * st /* [S] */ },
    hamulec: { od: .32, do: .50, cda: .95, dcl: .6, zab: .85 } /* [S] płyty tylko nad skrzydłem */ },
  ugiecie: { k: 900, m: 4, tl: .03, cz: .72 } /* [S] cienkie skrzydło: końcówka unosi się ok. 35 cm */,
  poziomy: { b: 2.5, S: .86 /* [S] */, x: 4.15, y: 1.02 /* [S] na szczycie statecznika */, klin: .4 * st, a: 4.8, obr: [.5, 1.2], oslona: .24, cien: .07 /* [S] usterzenie T leży nad strugami skrzydła */, wyj: .52, kork: .3, odd: 2.6, odst: 1, strugi: 1.1, max: 1.2, cd: .0075, tau: .72, gora: 31 * st, dol: 20 * st },
  pionowy: { h: 1.2, S: .86 /* [S] */, x: 4.35, y: .55, a: 2.9, max: 1.1, cd: .0085, tau: .60, wych: 30 * st },
  kadlub: { cda: .0269, obj: .62, sl: 60, bok: [[-1.1, .50, .45], [.1, .80, .55], [2.0, .45, .30], [3.6, .32, .20]], dl: 6.85 /* [D] */, nos: -1.72 } /* [S] */,
  podwozie: { chow: { t: 2.2 /* s */, cda: .018 /* [S] opór wypuszczonego koła */, v: 255 /* [D] km/h */ },
    kola: [{ n: 'główne', x: .16, y: -.66, z: 0, k: 42000, c: 3600, mu: .024, bok: .75, ham: .33, chow: .42 }, { n: 'ogon', x: 4.45, y: -.24, z: 0, k: 15000, c: 1000, mu: .10, bok: .5 }],
    plozy: [{ n: 'lewe skrzydło', x: .25, y: .55, z: -7.35, k: 3600, c: 380, mu: .32, bok: .32 }, { n: 'prawe skrzydło', x: .25, y: .55, z: 7.35, k: 3600, c: 380, mu: .32, bok: .32 }, { n: 'brzuch', x: .15, y: -.34, z: 0, k: 46000, c: 4200, mu: .38, bok: .5 }, { n: 'brzuch z przodu', x: -1.0, y: -.30, z: 0, k: 30000, c: 2800, mu: .38, bok: .5 }, { n: 'nos', x: -1.62, y: -.10, z: 0, k: 40000, c: 3600, mu: .5, bok: .5, kraksa: 1 }, { n: 'grzbiet', x: .2, y: .52, z: 0, k: 40000, c: 3600, mu: .5, bok: .5, kraksa: 1 }, { n: 'statecznik', x: 4.4, y: 1.08, z: 0, k: 15000, c: 1400, mu: .5, bok: .5, kraksa: 1 }],
    oko: [-.70, .36, 0] },
  zaczep: { dolny: [.02, -.50, 0] /* [D] przy podwoziu */, przedni: [-1.55, -.16, 0] /* [S] */ }, bezp: 6475 /* [D] 660 kG */, wyc: { v: 30, m: 295 } /* [S] prędkość na linie, m/s */,
  podejscie: { v: 95 /* [D] 90 lekko, 105 z wodą */, op: 2.5, dol: 108, opDol: .80 },
  V: { ne: 255, ra: 195, a: 195, w: 145, t: 155, dosk: 111, opad: 95, zie: 80 } /* [D], zie: początek zielonego pola [S] */, n_: [5.3, -2.65] /* [D] */,
  przec: { v: 17.6, m: 295 } /* [D] 63 km/h, lekki pilot bez wody */, biegun: { m: 336, v0: 88, w0: .60, b: .000219, c: .06, r: 13 } /* przybliżenie lotu w silniku */,
  drazek: { sila: 190, k: 1 },
  /* lot ustalony w silniku: klapka, przy której szybowiec leci sam. Prędkości dla 295 kg, przy innej masie rosną z jej pierwiastkiem */
  trymer: { tyl: -.95, sr: -.10, przod: .42, start: [0, 0], m: 295, V: [65, 75, 85, 95, 105, 120, 140, 165, 200, 255], C: [27.1,30.9,34.9,39.2,43.9,47.3], T: [[-2.292,-1.022,-0.612,-0.379,-0.23,-0.088,0.038,0.166,0.268,0.349],[-2.13,-0.875,-0.51,-0.303,-0.17,-0.043,0.088,0.202,0.293,0.365],[-1.7,-0.725,-0.405,-0.223,-0.107,0.005,0.142,0.242,0.32,0.381],[-1.376,-0.572,-0.296,-0.14,-0.041,0.083,0.2,0.284,0.348,0.399],[-1.083,-0.415,-0.183,-0.053,0.046,0.167,0.262,0.329,0.379,0.418],[-0.885,-0.302,-0.1,0.018,0.127,0.231,0.309,0.363,0.403,0.432]] },
  obwod: { nos: 1.55, ogon: 4.5, skrz: 7.5, hl: 2.5 } /* do holowania po ziemi i kamer */,
};
/* zmierzona krzywa opadania: Cumulus Soaring, 336 kg */
export const WZORZEC55 = { masa: 336, opadanie: [[98.3, .665], [176.76, 2.267], [216.04, 4.31]], doskonalosc: 44, przeciagniecie: 63 };
