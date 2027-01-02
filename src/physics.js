import { fabryczne, bezFabr, Z_DANYMI } from './fabryczne.js';
import { przeniesienie, sprezyny } from './zawieszenie.js';
// Model jazdy na czterech kołach: opony z opony.js, silnik, skrzynia, mechanizmy różnicowe, przenoszenie masy, a ABS, kontrola trakcji i ESP hamują konkretne koła. Poślizg bierze się wyłącznie z sił na oponach. Zawieszenie, zderzenia
import { clamp, lerp, sstep, damp, wrap } from './core.js';
import { Damage, BR } from './szkody.js';
import { sprawdz as sprawdzPrzewrot, krok as krokPrzewrotu } from './dachowanie.js';
import { NOWE, KLASA, WYMIARY } from './nowe.js';
import { zbuduj, zbudujWersje } from './budowa.js';
import { przeswit } from './poligon.js';
import { podzial, srodek, rodzajNapedu } from './naped.js';
import { JAZDA, TRYBY, NAW, OPONY, krzywa, przyczepnosc, grzej, tarcza } from './opony.js';
export { JAZDA, OPONY };
const G = 9.81;
// moment [Nm] w funkcji obrotów
const curve = pts => r => { if (r <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (r < pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (r - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return 0; };
const DCI = curve([[700, 130], [1200, 210], [1700, 325], [2000, 340], [2750, 335], [3500, 295], [4000, 262], [4500, 200], [4900, 0]]), DCI110 = curve([[700, 95], [1300, 170], [1750, 240], [2500, 238], [3500, 205], [4000, 190], [4600, 120], [4900, 0]]), TCE = curve([[800, 110], [1500, 180], [2000, 205], [4000, 200], [5200, 165], [6000, 130], [6500, 0]]), TSI = curve([[800, 120], [1400, 240], [1750, 250], [3500, 250], [5000, 212], [6000, 172], [6600, 0]]), WOL = curve([[800, 95], [2000, 128], [3000, 142], [4200, 152], [5200, 146], [6100, 122], [6700, 0]]), TD = curve([[700, 85], [1400, 150], [2000, 202], [2800, 190], [3600, 165], [4200, 135], [4800, 0]]), BUS = curve([[500, 700], [900, 1050], [1200, 1200], [1700, 1150], [2200, 900], [2500, 0]]);
export const SPECS = {
  laguna: { n: 'Laguna Grandtour', d: '2.0 dCi, 150 KM', type: 'laguna', m: 1513, wb: 2.756, cg: .57, tr: 1.56, h: .55, iz: 2750, r: .331, T: DCI, gears: [3.73, 1.96, 1.23, .87, .65, .54], fd: 4.19, idle: 800, red: 4700, drive: 'f', cda: .69, brake: 5200, lock: .61, hl: 2.4, hw: .905, mu: 1, eye: [-.28, 1.2, -.37], roll: 1 },
  kompakt: { n: 'Kompakt', d: '1.9 TDI, 130 KM', type: 'kompakt', m: 1240, wb: 2.5, cg: .59, tr: 1.51, h: .52, iz: 1950, r: .31, T: TCE, gears: [3.72, 2.1, 1.39, 1.03, .82, .68], fd: 4.35, idle: 850, red: 6300, drive: 'f', cda: .66, brake: 4600, lock: .63, hl: 2.08, hw: .87, mu: 1, eye: [-.25, 1.18, -.36], roll: .95 },
  liftback: { n: 'Liftback', d: '1.5 TSI, 150 KM', type: 'liftback', m: 1395, wb: 2.67, cg: .58, tr: 1.52, h: .53, iz: 2450, r: .332, T: DCI110, gears: [3.73, 1.95, 1.23, .84, .65, .54], fd: 4.3, idle: 800, red: 4700, drive: 'f', cda: .62, brake: 4900, lock: .61, hl: 2.35, hw: .92, mu: 1, eye: [-.05, 1.17, -.38], roll: 1 },
  suv: { n: 'SUV', d: '2.0 dCi, 150 KM', type: 'suv', m: 1690, wb: 2.66, cg: .56, tr: 1.52, h: .68, iz: 2950, r: .33, T: DCI, gears: [4.2, 2.2, 1.36, .97, .74, .62], fd: 4.4, idle: 800, red: 4700, drive: 'a', cda: .85, brake: 5600, lock: .58, hl: 2.17, hw: .9, mu: 1, eye: [-.05, 1.42, -.38], roll: 1.4 },
  dostawczy: { n: 'Dostawczy', d: '2.3 dCi, 135 KM', type: 'dostawczy', m: 2350, wb: 3.25, cg: .52, tr: 1.8, h: .82, iz: 5600, r: .36, T: DCI, gears: [4.2, 2.24, 1.41, 1, .78, .65], fd: 4.5, idle: 800, red: 4500, drive: 'f', cda: 1.5, brake: 7200, lock: .62, hl: 2.71, hw: 1.03, mu: .94, eye: [.85, 1.75, -.45], roll: 1.5 },
  autobus: { n: 'Autobus miejski', d: '12 m, 280 KM', type: 'autobus', m: 11800, wb: 6.1, cg: .42, tr: 2.1, h: 1.15, iz: 125000, r: .48, T: BUS, gears: [3.43, 2.01, 1.42, 1, .83, .7], fd: 5.74, idle: 600, red: 2300, drive: 'r', cda: 5, brake: 42000, lock: .82, hl: 6.05, hw: 1.27, mu: .86, eye: [5.1, 1.95, -.75], roll: 1.6 },
};
/* pozostałe modele: na bazie powyższych, z własną masą, silnikiem i wymiarami; hid: tylko do przejęcia na ulicy */
const ELE = curve([[0, 420], [5000, 420], [7000, 300], [10000, 200], [14000, 130], [16000, 0]]), MAL = curve([[800, 28], [2000, 40], [3000, 42], [4500, 37], [5400, 24], [6000, 0]]), FSO = curve([[800, 80], [2000, 112], [3200, 116], [4500, 104], [5400, 78], [6000, 0]]), V6 = curve([[800, 180], [2000, 270], [3400, 320], [5000, 312], [6200, 262], [6600, 230], [6900, 0]]), R3 = curve([[800, 85], [1500, 170], [2000, 200], [3500, 200], [4800, 172], [5600, 140], [6000, 0]]), CIAG = curve([[600, 200], [1200, 260], [1600, 270], [2200, 230], [2500, 0]]), TIR = curve([[500, 600], [1000, 900], [1300, 1000], [1800, 930], [2300, 700], [2600, 0]]);
const kin = (k, base, o) => { SPECS[k] = { ...SPECS[base], type: k, ...o }; };
kin('maluch', 'kompakt', { n: 'Maluch', d: '650 cm³, 24 KM', m: 610, wb: 1.86, cg: .45, tr: 1.14, h: .5, iz: 620, r: .253, T: MAL, gears: [3.25, 2.07, 1.3, .87], fd: 4.9, idle: 850, red: 5600, drive: 'r', cda: .72, brake: 2200, lock: .62, hl: 1.53, hw: .68, mu: .93, eye: [-.2, 1.04, -.28], roll: 1.3, boost: 2.1, petrol: 1 });
kin('klasyk', 'kompakt', { n: 'Stary sedan', d: '1.6, 75 KM, lata 90.', m: 1060, wb: 2.69, cg: .56, tr: 1.43, h: .55, iz: 1800, r: .313, T: FSO, gears: [3.75, 2.3, 1.49, 1], fd: 4.1, red: 5700, cda: .8, brake: 3900, hl: 2.24, hw: .86, mu: .93, eye: [-.12, 1.14, -.36], roll: 1.4, boost: 1.75, petrol: 1 });
kin('sedan', 'liftback', { n: 'Sedan', d: '1.9 TDI, 130 KM', m: 1420, wb: 2.62, hl: 2.24, hw: .87, r: .325, eye: [-.12, 1.13, -.36] });
kin('limuzyna', 'liftback', { n: 'Limuzyna', d: '2.0 TDI, 150 KM', m: 1510, wb: 2.79, T: DCI, hl: 2.39, hw: .92, r: .34, iz: 2750, eye: [.05, 1.14, -.38] });
kin('sedan2', 'kompakt', { n: 'Kompaktowy sedan', d: '1.6, 132 KM', m: 1290, wb: 2.71, hl: 2.31, hw: .89, r: .33, iz: 2250, eye: [.1, 1.2, -.38], petrol: 1 });
kin('elektryk', 'liftback', { n: 'Elektryk', d: '283 KM, tylny napęd', m: 1760, wb: 2.94, cg: .5, h: .44, iz: 2900, r: .345, T: ELE, gears: [1], fd: 9, idle: 350, red: 16000, drive: 'r', cda: .52, brake: 6200, hl: 2.35, hw: .93, eye: [.1, 1.16, -.38], roll: .7, boost: 1.25, elek: 1 });
kin('miejski', 'kompakt', { n: 'Miejski', d: '1.2, 85 KM', m: 1130, wb: 2.5, hl: 2, hw: .87, r: .323, eye: [0, 1.24, -.36], petrol: 1 });
kin('mini', 'kompakt', { n: 'Maleństwo', d: '0.8, 52 KM', m: 830, wb: 2.3, tr: 1.27, iz: 1050, r: .268, hl: 1.8, hw: .74, T: FSO, fd: 4.4, red: 5900, brake: 3000, cda: .7, eye: [.1, 1.2, -.3], roll: 1.25, mu: .95, boost: 1.3, petrol: 1 });
kin('hatch5', 'kompakt', { n: 'Hatchback', d: '1.4 TSI, 122 KM', m: 1220, wb: 2.55, hl: 2.1, hw: .86, r: .318, eye: [-.08, 1.2, -.36], petrol: 1 });
kin('hatch3', 'kompakt', { n: 'Trzydrzwiowy', d: '1.4, 60 KM, rocznik 97', m: 990, wb: 2.48, tr: 1.42, hl: 1.93, hw: .82, r: .28, T: FSO, brake: 3700, eye: [-.08, 1.08, -.34], roll: 1.2, mu: .95, boost: 1.5, petrol: 1 });
kin('coupe', 'kompakt', { n: 'Kompaktowe coupé', d: '1.6 Turbo, 200 KM', m: 1430, wb: 2.69, hl: 2.24, hw: .92, r: .348, h: .5, iz: 2400, brake: 5600, mu: 1.04, eye: [-.12, 1.2, -.38], roll: .8, boost: 2.2, petrol: 1 });
kin('kombi', 'liftback', { n: 'Kombi', d: '1.9 TDI, 110 KM', m: 1450, wb: 2.66, hl: 2.28, hw: .87, r: .322, eye: [-.3, 1.17, -.37] });
kin('kombi2', 'liftback', { n: 'Nowsze kombi', d: '2.0 D, 163 KM', m: 1620, wb: 2.76, T: DCI, hl: 2.32, hw: .93, r: .325, iz: 2900, eye: [-.08, 1.17, -.38] });
kin('kombi3', 'liftback', { n: 'Stare kombi', d: '1.9 TD, 90 KM', m: 1340, wb: 2.76, hl: 2.3, hw: .89, r: .32, mu: .96, roll: 1.2, eye: [-.12, 1.18, -.37] });
kin('van', 'suv', { n: 'Rodzinny van', d: '2.0 dCi, 150 KM', m: 1720, wb: 2.93, r: .328, drive: 'f', hl: 2.38, hw: .87, h: .66, eye: [.4, 1.46, -.38], roll: 1.3 });
kin('pikap', 'suv', { n: 'Pikap 4×4', d: '2.3 dCi, 160 KM', m: 1950, wb: 3.21, r: .377, hl: 2.6, hw: .9, iz: 3900, eye: [.2, 1.4, -.38], roll: 1.5 });
kin('taxi', 'sedan2', { n: 'Taksówka', d: 'Sedan z kogutem' });
kin('karetka', 'dostawczy', { n: 'Karetka', d: '2.3 dCi, 165 KM', m: 2900, boost: 2 });
kin('kurier', 'dostawczy', { n: 'Kurierka', d: 'Blaszak z paczkami', m: 2600 });
kin('burtowy', 'dostawczy', { n: 'Skrzyniowy', d: 'Paka z drewnem', m: 2500, wb: 3.75, r: .36, hl: 3.17, hw: 1.06, eye: [1.25, 1.75, -.45] });
kin('minibus', 'dostawczy', { n: 'Bus podmiejski', d: '9 miejsc', m: 2700 });
/* pojemność baterii auta na prąd: z opisu, a gdy jej nie ma, z masy */ export const bateria = S => S.bat ||= +(/(\d+) kWh/.exec(S.d || '') || [])[1] || Math.round(Math.min(90, Math.max(24, 22 + S.m * .024)));
const HV = { T: TIR, gears: [6.5, 3.9, 2.4, 1.5, 1, .78], fd: 4.1, idle: 600, red: 2350, drive: 'r', cda: 8, brake: 30000, lock: .72, mu: .86, roll: 1.35, big: 1 };
kin('ciezarowka', 'autobus', { ...HV, n: 'Ciężarówka', d: 'Solówka 12 t, 250 KM', m: 8200, wb: 5.1, cg: .48, tr: 2.04, iz: 46000, r: .5, hl: 4.05, hw: 1.25, eye: [3.1, 2.3, -.6] });
kin('smieciarka', 'autobus', { ...HV, n: 'Śmieciarka', d: '14 t, 280 KM', m: 9600, wb: 5.1, cg: .46, tr: 2.04, iz: 54000, r: .5, hl: 4.31, hw: 1.25, eye: [3.4, 2.3, -.6] });
kin('traktor', 'dostawczy', { n: 'Traktor', d: '60 KM, najwyżej 40 km/h', m: 2700, wb: 2.4, cg: .4, tr: 1.5, h: .8, iz: 2900, r: .68, T: CIAG, gears: [9, 5.6, 3.6, 2.6], fd: 5.6, idle: 650, red: 2300, drive: 'r', cda: 1.6, brake: 6500, lock: .8, hl: 2, hw: .98, eye: [-.35, 1.95, 0], roll: .7, big: 1, light: 1, boost: 1.2, mu: .6 });
kin('radiowoz', 'kompakt', { n: 'Radiowóz', d: '1.6, 135 KM', m: 1420, wb: 2.64, hl: 2.14, hw: .89, r: .31, boost: 2.1, eye: [-.25, 1.2, -.37], petrol: 1, hid: 1 });
/* elektryki i auta służb na bazie istniejących nadwozi */
const EL = { T: ELE, gears: [1], fd: 9, idle: 350, red: 16000, elek: 1, h: .45, iz: 2700, aut: 1, tryby: 1 };
kin('miejskiE', 'miejski', { ...EL, n: 'Miejski elektryk', d: '136 KM, 50 kWh', m: 1455 }); kin('hatchE', 'hatch5', { ...EL, n: 'Kompakt na prąd', d: '204 KM, 58 kWh', m: 1730, drive: 'r' }); kin('suvE', 'suv', { ...EL, n: 'SUV na prąd', d: '299 KM, napęd na cztery', m: 2120, drive: 'a', h: .56 }); kin('kombiE', 'kombi2', { ...EL, n: 'Kombi na prąd', d: '286 KM, 77 kWh', m: 2080, drive: 'r' });
kin('kurierE', 'dostawczy', { ...EL, n: 'Elektryczna dostawa', d: '122 KM, bez spalin', m: 2500, h: .74, iz: 5600, tryby: 0 }); kin('taxiE', 'elektryk', { n: 'Taksówka na prąd', d: '283 KM, cicha' });
kin('strazm', 'suv', { n: 'Straż Miejska', d: '1.5 dCi, 115 KM' }); kin('elka', 'miejski', { n: 'Nauka jazdy', d: '1.2, 85 KM, z drugim hamulcem' }); kin('pomoc', 'pikap', { n: 'Pomoc drogowa', d: '2.8 TD, 130 KM', m: 2280 }); kin('ochrona', 'hatch5', { n: 'Patrol ochrony', d: '1.4 TSI, 122 KM' }); kin('poczta', 'van', { n: 'Furgonetka pocztowa', d: '2.0 dCi, 115 KM' });
/* druga partia aut z tabeli nowe.js: wymiary z siatki, reszta z klasy i własnych zmian */
const KRZ = { W: WOL, T: TSI, R: R3, D: DCI, d: DCI110, N: TD, V: V6, E: ELE, H: TIR }, KATN = {}, WERN = {};
for (const k in NOWE) { const [n, kl, m, drive, , , , W, o = {}] = NOWE[k], [xf, xr, r, tz, hl, hw, , sx, sy, sz] = WYMIARY[k], K = KLASA[kl], w = W[0], elek = w[1] === 'E', wb = xf - xr, duzy = kl === 'G'; const sp = { n, d: w[0], m, wb, cg: clamp(-xr / wb, .4, .6), tr: 2 * tz, h: o.h || K[7], iz: m * (hl * hl * 1.05 + hw * hw) / 3 * 1.05, r, cda: (o.cda || K[8]), lock: K[9], drive, hl, hw, mu: 1, eye: [sx - .04, sy, -sz], roll: K[2], snd: w[4], petrol: 'WTRV'.includes(w[1]) && !/d$|diesel/.test(w[4]) ? 1 : 0, aut: m > 1700 || w[5] > 200 || /hybryda/.test(w[0]) ? 1 : 0, tryby: w[5] > 140 && kl !== 'V' ? 1 : 0, ...(elek ? EL : {}), ...(elek ? { h: o.h || .5 } : {}) };
  kin(k, duzy ? o.kor : m > 1650 ? 'liftback' : 'kompakt', duzy ? { ...sp, T: KRZ.H, h: 1.1, petrol: 0, tryby: 0, aut: 1, elek: 0, eye: [hl - 1.0, 2.15, -.62] } : { ...sp, iz: sp.iz }); if (duzy) continue;
  const kat = i => [KRZ[W[i][1]], W[i][2], W[i][3], o.dh || K[0], o.mu || K[1], o.roll || K[2], o.zk || K[3], o.zc || K[4], o.zw || K[5], o.ks || K[6]]; KATN[k] = kat(0); if (W.length > 1) WERN[k] = W.slice(1).map(([d, c, t, v, s, km, z]) => [d, KRZ[c], t, v, s, km, z?.elek ? { ...EL, h: .5, ...z } : z]); }
/* skrzynie: automat albo manual (sterowanie to samo, biegi zmieniają się same); tryby: auta z przełącznikiem trybu jazdy; bez ESP: stare konstrukcje i maszyny */
for (const k of ['suv', 'autobus', 'limuzyna', 'elektryk', 'coupe', 'taxi', 'ciezarowka', 'smieciarka', 'radiowoz']) if (SPECS[k]) SPECS[k].aut = 1;
for (const k of ['limuzyna', 'elektryk', 'coupe', 'suv', 'kombi2', 'liftback']) if (SPECS[k]) SPECS[k].tryby = 1;
for (const k of ['maluch', 'klasyk', 'kombi3', 'hatch3', 'mini', 'traktor', 'ciezarowka', 'smieciarka', 'autobus', 'p911', 'mx5', 'broadway', 'r5alpine', 'polonez']) if (SPECS[k]) SPECS[k].bezEsp = 1;
const WODA = .85; // film wody w mm na jezdni przy pełnym deszczu
for (const k in SPECS) { const S = SPECS[k] = { ...SPECS[k] }, b = k === 'autobus' || S.big && !S.light; S.big = b ? 1 : 0; S.pw = S.boost || (b ? 1.45 : S.m > 2300 ? 1.75 : 1.72); S.cda *= b ? 1 : 1.45; S.brake *= b ? 1.35 : 1.75; S.mu *= b ? 1.0 : 1.42; S.h *= .8; S.help = b ? .5 : 1; } // zręcznościowe wzmocnienie danych katalogowych
/* charakter i osiągi każdego modelu. Kolumny: krzywa momentu, 0-100 km/h w s i prędkość maksymalna z katalogu, droga hamowania ze 100 km/h, przyczepność, przechyły, sprężystość i tłumienie zawieszenia, zwinność, szybkość kierownicy.
   Tempo w grze jest szybsze od katalogu (współczynnik TEMPO), ale różnice między autami zostają prawdziwe */
export const TEMPO = .86, HAM = 1.14, KAT = {
  laguna: [DCI, 9.7, 208, 31, 1, 1, 72, 7.4, 1, 1], kompakt: [DCI, 9.3, 205, 31, 1, .95, 78, 8, 1.1, 1.05], liftback: [TSI, 8.2, 219, 30, 1.01, .95, 76, 8, 1.05, 1.05], suv: [DCI, 9.9, 190, 33, .95, 1.45, 56, 6, .85, .9],
  dostawczy: [DCI, 14.5, 160, 39, .88, 1.6, 48, 5, .72, .78], sedan: [DCI110, 9.9, 208, 31, .99, 1, 72, 7.4, 1, 1], limuzyna: [DCI, 8.9, 220, 30, 1.02, 1, 62, 8.4, .95, 1], sedan2: [WOL, 10, 200, 31, 1, 1, 72, 7.4, 1, 1], elektryk: [ELE, 6.1, 225, 30, 1.04, .62, 100, 10.5, 1.1, 1.1],
  miejski: [WOL, 11.5, 178, 32, .98, 1.1, 70, 7, 1.12, 1.1], mini: [FSO, 17, 145, 36, .92, 1.35, 58, 5, 1.15, 1.1], hatch5: [TSI, 9.5, 200, 31, 1, .95, 80, 8, 1.12, 1.08], hatch3: [FSO, 14.7, 160, 38, .92, 1.25, 56, 4.8, 1.08, .95], coupe: [TSI, 7.6, 232, 28, 1.09, .68, 118, 12.5, 1.3, 1.25],
  kombi: [DCI110, 11.3, 192, 32, .98, 1.08, 66, 6.8, .95, .97], kombi2: [DCI, 8.9, 216, 30, 1.03, .95, 78, 8.4, 1, 1.03], kombi3: [TD, 13.8, 180, 37, .92, 1.35, 46, 4.4, .88, .85], van: [DCI, 10.7, 195, 33, .95, 1.35, 56, 6, .85, .88], pikap: [TD, 11.8, 180, 37, .9, 1.55, 44, 4.4, .74, .8], taxi: [WOL, 10.4, 195, 32, .99, 1.05, 68, 7, .98, 1],
  karetka: [DCI, 13, 165, 38, .9, 1.45, 54, 6, .78, .85], kurier: [DCI, 15.5, 155, 41, .86, 1.7, 46, 4.8, .7, .78], burtowy: [DCI, 16, 150, 41, .86, 1.5, 50, 5, .66, .75], minibus: [DCI, 15, 155, 40, .87, 1.6, 48, 5, .7, .78], radiowoz: [WOL, 9, 200, 30, 1.03, .85, 88, 9, 1.15, 1.1],
  miejskiE: [ELE, 8.7, 150, 33, .98, .95, 82, 8.6, 1.08, 1.08], hatchE: [ELE, 7.3, 160, 31, 1.01, .8, 92, 9.6, 1.05, 1.06], suvE: [ELE, 5.2, 200, 32, 1, 1.05, 78, 8.4, .9, .95], kombiE: [ELE, 6.9, 200, 31, 1.06, .85, 88, 9.2, 1, 1.02], kurierE: [ELE, 13.5, 130, 39, .88, 1.5, 52, 5.4, .72, .8], taxiE: [ELE, 6.1, 225, 30, 1.04, .62, 100, 10.5, 1.1, 1.1],
  strazm: [DCI110, 11.8, 175, 34, .94, 1.45, 56, 6, .85, .9], elka: [WOL, 12.6, 172, 32, .98, 1.1, 70, 7, 1.12, 1.1], pomoc: [TD, 14.5, 165, 39, .88, 1.6, 42, 4.2, .7, .78], ochrona: [TSI, 9.5, 200, 31, 1, .95, 80, 8, 1.12, 1.08], poczta: [DCI110, 13.2, 175, 35, .93, 1.35, 54, 5.8, .82, .87],
  maluch: [MAL, 34, 112, 45, .86, 1.45, 52, 3.8, 1.12, 1], klasyk: [FSO, 16.5, 155, 42, .87, 1.7, 40, 3.4, .84, .8],
};
Object.assign(KAT, KATN);
/* wyliczone przez tools/kalibruj.mjs: mnożnik momentu, opór powietrza, przełożenie główne, hamulce */
import KALN from './strojenie.json';
const KAL = {}; /* całe strojenie jest w strojenie.json (tools/kalibruj.mjs) */
/* wersje silnikowe: [opis, krzywa momentu, 0-100 km/h, prędkość maksymalna, rodzina dźwięku, moc w KM, zmiany]. Wersja 0 to auto z tabeli KAT */
export const WER = {
  laguna: [['1.5 dCi, 110 KM', DCI110, 12.1, 187, 'diesel', 110], ['2.0 dCi, 130 KM', DCI, 10.8, 200, 'diesel', 130], ['2.0 dCi, 175 KM', DCI, 9.3, 212, 'diesel', 175], ['2.0 dCi GT, 180 KM', DCI, 8.7, 220, 'diesel', 180, { mk: 1.06 }], ['3.0 V6 dCi, 235 KM', DCI, 7.5, 235, 'v6d', 235, { mk: 1.08 }], ['1.6 16V, 110 KM', WOL, 11.8, 194, 'benzyna', 110], ['2.0 16V, 140 KM', WOL, 9.3, 203, 'benzyna', 140], ['2.0 Turbo, 170 KM', TSI, 9.4, 212, 'turbo', 170], ['2.0 Turbo GT, 205 KM', TSI, 7.9, 225, 'turbo', 205, { mk: 1.06 }], ['3.5 V6, 238 KM', V6, 7.9, 235, 'v6', 238, { mk: 1.08 }]],
  kompakt: [['1.4, 75 KM', WOL, 15.3, 171, 'benzyna', 75], ['1.8 T, 180 KM', TSI, 7.9, 222, 'turbo', 180], ['3.2 V6, 241 KM, 4×4', V6, 6.5, 247, 'v6', 241, { drive: 'a' }]],
  liftback: [['1.0 TSI, 110 KM', R3, 10.6, 203, 'r3', 110], ['2.0 TDI, 150 KM', DCI, 8.7, 216, 'diesel', 150], ['2.0 Turbo, 245 KM', TSI, 7.2, 250, 'turbo', 245, { mk: 1.13 }]],
  sedan: [['1.6, 101 KM', WOL, 11.9, 191, 'benzyna', 101], ['1.8 T, 150 KM', TSI, 8.3, 222, 'turbo', 150], ['2.8 V6, 193 KM', V6, 7.8, 238, 'v6', 193]],
  limuzyna: [['1.8 TSI, 160 KM', TSI, 8.5, 222, 'benzyna', 160], ['3.6 V6, 260 KM, 4×4', V6, 6.5, 250, 'v6', 260, { drive: 'a' }]],
  sedan2: [['1.4 D, 90 KM', DCI110, 12.5, 180, 'diesel', 90], ['1.8 hybryda, 122 KM', WOL, 10.9, 180, 'benzyna', 122]],
  miejski: [['1.0, 60 KM', R3, 18.2, 155, 'r3', 60], ['1.3 CDTI, 75 KM', DCI110, 14.5, 163, 'diesel', 75], ['1.6 Turbo, 192 KM', TSI, 7.8, 225, 'turbo', 192, { mk: 1.12 }]],
  hatch5: [['1.6 TDI, 105 KM', DCI110, 11.3, 189, 'diesel', 105], ['2.0 Turbo, 211 KM', TSI, 7.4, 240, 'turbo', 211, { mk: 1.13 }]],
  hatch3: [['1.9 TDI, 90 KM', DCI110, 12.2, 180, 'diesel', 90], ['1.8 16V, 130 KM', WOL, 9.7, 206, 'benzyna', 130]],
  coupe: [['1.4 Turbo, 140 KM', TSI, 9.9, 200, 'benzyna', 140], ['2.0 Turbo, 280 KM', TSI, 6.7, 250, 'turbo', 280, { mk: 1.12 }]],
  kombi: [['1.8, 125 KM', WOL, 10.9, 205, 'benzyna', 125], ['2.5 TDI V6, 180 KM, 4×4', DCI, 8.8, 220, 'v6d', 180, { drive: 'a' }]],
  kombi2: [['1.6 D, 115 KM', DCI110, 11.3, 190, 'diesel', 115], ['3.0 V6 Turbo, 350 KM, 4×4', V6, 4.9, 250, 'v6', 350, { drive: 'a' }]],
  kombi3: [['1.6 z gazem, 75 KM', FSO, 16, 165, 'klasyk', 75]],
  suv: [['1.6, 115 KM, napęd na przód', WOL, 11.5, 172, 'benzyna', 115, { drive: 'f' }], ['1.3 Turbo, 150 KM', TSI, 9.7, 200, 'benzyna', 150]],
  van: [['2.0, 140 KM', WOL, 12, 185, 'benzyna', 140], ['3.5 V6, 245 KM', V6, 8.3, 225, 'v6', 245, { mk: 1.12 }]], pikap: [['3.0 TDI V6, 224 KM', DCI, 8, 193, 'v6d', 224]],
  mini: [['1.0, 65 KM', R3, 14.2, 160, 'r3', 65]], klasyk: [['1.4 16V, 103 KM', WOL, 12.2, 175, 'benzyna', 103]], maluch: [['Po tuningu: 1.2, 73 KM', FSO, 11, 155, 'klasyk', 73]],
  elektryk: [['Większy zasięg, 351 KM, 4×4', ELE, 4.4, 233, 'prad', 351, { drive: 'a' }], ['Performance, 480 KM, 4×4', ELE, 3.4, 250, 'prad', 480, { drive: 'a' }]], suvE: [['Słabsza wersja, 170 KM', ELE, 8.5, 160, 'prad', 170, { drive: 'r' }]],
};
Object.assign(WER, WERN);
/* wyliczone przez tools/kalibruj.mjs dla wersji, klucz: typ#numer */
const KALW = { 'kompakt#1':[1.025,1.004,5.889,5196],'kompakt#2':[1.783,1.158,4.536,5094],'kompakt#3':[1.199,0.883,4.271,5196],'liftback#1':[1.599,1.004,6.265,5932],'liftback#2':[1.773,1.218,4.391,5894],'liftback#3':[2.224,1.004,5.432,5818],'sedan#1':[1.602,1.15,6.96,5818],'sedan#2':[2.024,1.313,5.988,5742],'sedan#3':[1.445,1.193,5.852,5780],'limuzyna#1':[1.673,1.064,6.265,6275],'limuzyna#2':[1.287,0.9,5.828,6376],'sedan2#1':[1.356,1.124,4.159,5234],'sedan2#2':[1.615,1.407,5.955,5221],'miejski#1':[0.697,0.952,6.339,4498],'miejski#2':[1.002,1.115,4.495,4472],'miejski#3':[1.517,0.935,4.663,4358],'hatch5#1':[1.462,1.046,3.817,5018],'hatch5#2':[1.82,0.926,4.304,4917],'hatch3#1':[1.17,0.969,3.529,3139],'hatch3#2':[1.757,1.029,4.415,3139],'coupe#1':[1.269,1.098,5.652,6567],'coupe#2':[2.312,1.046,4.522,6478],'kombi#1':[1.841,1.072,6.425,5666],'kombi#2':[1.411,0.9,4.181,5691],'kombi2#1':[1.904,1.347,4.887,6833],'kombi2#2':[2.282,1.657,5.571,6821],'kombi3#1':[1.694,0.986,7.303,4244],'suv#1':[1.915,1.906,6.835,6542],'suv#2':[1.403,1.218,5.878,6605],'van#1':[1.953,1.554,6.316,6478],'van#2':[1.691,1.657,5.441,6300],'pikap#1':[2.203,2.146,4.86,6072],'mini#1':[0.722,0.926,5.095,2949],'klasyk#1':[1.289,1.218,3.951,2911],'maluch#1':[1.182,0.832,3.815,1578],'elektryk#1':[1.951,0.754,8.485,5958],'elektryk#2':[2.828,0.892,7.908,6034],'suvE#1':[0.985,1.064,11.819,8408] };
export const zastroj = (S, q) => { S.pw = q[0]; S.cda = q[1]; S.fd = q[2]; S.brake = q[3]; };
for (const k in KAT) { const S = SPECS[k], [T, , , , mu, roll, zk, zc, zw, ks] = KAT[k]; Object.assign(S, { T, roll, zk, zc, zw, ks, mu: mu * 1.42 }); S.red = T === ELE ? 16000 : T === V6 ? 6600 : T === R3 ? 5900 : T === TSI || T === WOL ? 6300 : T === FSO ? 5800 : T === MAL ? 5600 : 4650; S.petrol = NOWE[k] ? S.petrol : T === TSI || T === WOL || T === FSO || T === MAL ? 1 : 0; if (S.petrol === 0 && T === V6) S.red = 4700; if (KAL[k]) zastroj(S, KAL[k]); else if (KALN[k]) zastroj(S, KALN[k]); }
/* współczesne radiowozy na nadwoziach z gry */
for (const [k, b, n] of [['radiowozN', 'niro', 'Radiowóz hybryda'], ['radiowozC', 'cx5', 'Radiowóz terenowy'], ['radiowozT', 'sedan2', 'Radiowóz sedan'], ['radiowozB', 'm3g80', 'Radiowóz grupy Speed'], ['radiowozV', 't6', 'Furgon policyjny']]) SPECS[k] = { ...SPECS[b], n, type: k, hid: 1 };
/* Tryby jazdy tylko tam, gdzie auto ma je w rzeczywistości: 0 eko, 1 normalny, 2 sport; liczba po dwukropku to wersja silnikowa (0 podstawowa) */
const TRY = { A: [0, 1, 2], E: [0, 1], S: [1, 2], H: [0, 2] }, TRYB = 'liftback:A suv:E coupe:S kombi2:E elektryk:E elektryk:2:A miejskiE:A hatchE:A suvE:A kombiE:A kurierE:E taxiE:E sedan2:2:A tucson:1:A tucson:2:A q7:A countryman:A chr:A civic22:A niro:0:H niro:1:A cx5:0:S cx5:1:S ioniq5:A p208:3:A kamiq:1:A kona:1:A kona:2:A daily:E glc:A model3:E model3:2:A m3g80:A a6av:A kadjar:E ttcab:A prius:A velar:A mazda3:0:S mazda3:1:S gl350:S urus:A x6:A a3l:A m5f90:A modelsp:A w212:S gklasa:A gensuv:A amggt:A cybert:A passat:A up:1:E focusc:A mustangl:A wrxsti:0:A wrxsti:1:A';
const TRYM = new Map(TRYB.split(' ').map(q => { const l = q.split(':'); return [l.length > 2 ? l[0] + '#' + l[1] : l[0], TRY[l.at(-1)]]; })), maTryby = (k, i) => TRYM.get(k + '#' + i) || TRYM.get(k) || 0;
/* hybrydy: kw = moc motoru elektrycznego, v = do ilu m/s jedzie na samym prądzie, kWh = pojemność baterii, bez = przekładnia bez stopni */
const HYB = (k, d) => !/hybryda|Plug-in/.test(d || '') ? 0 : /Plug-in/.test(d) ? { v: 28, kwh: 8.8, bez: 1, kw: 60, ice: 72 } : k === 'niro' || k === 'radiowozN' ? { v: 22, kwh: 1.6, bez: 0, kw: 32, ice: 77 } : k === 'civic22' ? { v: 26, kwh: 1.05, bez: 1, kw: 100, ice: 105 } : { v: 20, kwh: 1.3, bez: 1, kw: 53, ice: 72 };
for (const k in SPECS) { SPECS[k].tryby = maTryby(k, 0); SPECS[k].hyb = HYB(k, SPECS[k].d); }
/* w tych wersjach w rzeczywistości był manual */ for (const k of ['gc8', 'wrxsti', 'evox', 'focusc', 'hilux', 'm3e46', 'supra80']) SPECS[k].aut = 0;
for (const k in SPECS) { const S = SPECS[k]; S.zk ||= S.big ? 46 : 60; S.zc ||= S.big ? 5.4 : 6; S.zw ||= S.big ? .8 : .8; S.ks ||= .85; S.turbo = S.elek || [MAL, FSO, WOL].includes(S.T) ? 0 : 1; S.bezAbs = S.bezEsp && !S.big ? 1 : 0; S.wolny = S.aut ? .05 : S.bezAbs || S.big ? .3 : .19; /* przyczepność opon bez dawnego zawyżenia */ S.gr = S.big ? S.mu : S.mu / 1.42; }
/* szpera na osi napędzanej; reszta ma zwykły mechanizm różnicowy */ for (const k of ['wrxsti', 'gc8', 'evox', 'focusc', 'm3g80', 'm5f90', 'amggt', 'mustangl', 'e90', 'urus', 'gensuv', 'hilux', 'gklasa', 'm3e46', 'supra80', 'm3e30', 'p911', 'rx7', 'r8v10', 'a45amg', 'mx5']) if (SPECS[k]) SPECS[k].szp = 1;
/* dawne najprostsze modele: fizyka zostaje dla ciągników z naczepą, w menu i na ulicach ich nie ma */ for (const k of ['burtowy', 'ciezarowka', 'smieciarka']) SPECS[k].hid = SPECS[k].usun = 1;
for (const k in SPECS) rodzajNapedu(SPECS[k]);
zbuduj(SPECS);
/* gotowa specyfikacja wybranej wersji silnika */
const CZER = T => T === ELE ? 16000 : T === V6 ? 6600 : T === R3 ? 5900 : T === TSI || T === WOL ? 6300 : T === FSO ? 5800 : 4650, WG = new Map();
/* wyposażenie do wyboru w menu: [klucz, nazwa, opis, dla których silników (numer, KM), zmiana w fizyce, seryjne].
   Skrętna tylna oś tylko w autach, które mają ją naprawdę; os4: [kąt przeciwny, kąt zgodny w stopniach, próg km/h] */
export const DODATKI = {}; { const o4 = (n, op, ile, os4, ser) => [['os4', n, op, ile, { os4 }, ser]], gt = l => (i, km) => l.includes(km);
  DODATKI.laguna = DODATKI.laguna3 = o4('4Control', 'skrętna tylna oś, tylko wersje GT', gt([180, 205]), [3.5, 2, 60]); DODATKI.lagunac = o4('4Control', 'skrętna tylna oś, wersje GT', gt([180, 205, 235, 238]), [3.5, 2, 60]);
  DODATKI.q7 = o4('Cztery koła skrętne', 'skrętna tylna oś', () => 1, [5, 2, 60]); DODATKI.a6av = o4('Cztery koła skrętne', 'skrętna tylna oś, tylko V6 4×4', gt([286, 340]), [5, 2, 60]); DODATKI.x6 = o4('Aktywny układ kierowniczy', 'skrętna tylna oś, bez wersji M', gt([286]), [3, 2, 60]);
  DODATKI.urus = o4('Skrętna tylna oś', 'w standardzie', () => 1, [3, 3, 80], 1); DODATKI.cybert = o4('Skrętna tylna oś', 'w standardzie', () => 1, [3, 2, 60], 1); DODATKI.amggt = o4('Skrętna tylna oś', 'w standardzie wersji R', gt([585]), [1.5, 1.5, 100], 1); }
const KMB = typ => +(/(\d+) KM/.exec(SPECS[typ]?.d) || [])[1] || 0;
export const dodatki = (typ, i = 0) => (DODATKI[typ] || []).filter(q => q[3](i, WER[typ]?.[i - 1]?.[5] || KMB(typ)));
export function zDodatkami(typ, i, wyb) { let S = wersja(typ, i); for (const q of dodatki(typ, i)) if (q[5] || wyb?.[q[0]]) S = { ...S, ...q[4] }; return S; }
const tylnaOs = ([a, b, v], st, u) => { a /= 57.3; b /= 57.3; return lerp(-clamp(st * a * 2.6, -a, a), clamp(st * b * 7.4, -b, b), sstep(v / 3.6 - 1.3, v / 3.6 + 1.3, u)); };
export function wersja(typ, i = 0) {
  const w = WER[typ]?.[i - 1]; if (!w) return SPECS[typ]; const k = typ + '#' + i; let S = WG.get(k); if (S) return S; const [d, T, , , snd, km, zm] = w; S = { ...bezFabr(SPECS[typ]), d, T, snd, km, wer: i, red: CZER(T), petrol: [TSI, WOL, FSO, V6, R3].includes(T) ? 1 : 0, turbo: [ELE, WOL, FSO].includes(T) || snd === 'v6' && km < 300 ? 0 : 1, ...zm }; S.mu *= S.mk || 1; S.gr *= S.mk || 1; S.tryby = maTryby(typ, i); S.hyb = HYB(typ, d); if (S.hyb) S.aut = 1; if (/^(v6d|diesel)$/.test(snd)) { S.petrol = 0; S.red = Math.min(S.red, 4700); } if (KALW[k] || KALN[k]) zastroj(S, KALW[k] || KALN[k]); zbudujWersje(S, SPECS[typ]); rodzajNapedu(S); fabryczne(S, typ, i); WG.set(k, S); return S;
}
/* każde auto w mieście ma swój silnik: najczęściej podstawowy, mocne odmiany rzadko */
for (const k of Z_DANYMI) if (SPECS[k]) fabryczne(SPECS[k], k, 0);
export const losWersja = (typ, r) => { const l = WER[typ]; if (!l) return 0; const W = [1.6, ...l.map(q => q[5] > 230 ? .12 : q[5] > 170 ? .3 : .8)]; let s = W.reduce((a, b) => a + b, 0) * r; for (let i = 0; i < W.length; i++) if ((s -= W[i]) < 0) return i; return 0; };

export class Car {
  constructor(spec, world) {
    this.world = world; this.sp = spec; this.dmg = new Damage(spec.hl, spec.hw, spec); this.t = 0; this.x = this.z = this.yaw = 0; this.u = this.v = this.w = 0; this.gear = 1; this.rpm = spec.idle; this.steer = 0; this.shift = 0; this.ax = this.ay = 0; this.on = true; this.tryb = !spec.tryby || spec.tryby.includes(1) ? 1 : spec.tryby[0]; this.bezEsp = !!spec.bezEsp; this.bezAbs = !!spec.bezAbs; this.opony = 'cal'; this.tc = 1; this.zga = false; this.roz = 0; this.moc = 0; this.dol = 0;
    const a = spec.wb * (1 - spec.cg), b = spec.wb * spec.cg; this.off = 0; // przesunięcie środka masy względem środka modelu
    this.wh = [[a, -1], [a, 1], [-b, -1], [-b, 1]].map(([x, s], i) => ({ x, y: s * spec.tr / 2, front: i < 2, om: 0, rot: 0, slip: 0, fz: spec.m * G / 4, h: 0, mu: 1, k: 0, T: 42, Tb: 60, al: 0, pb: 1, sl: .78, kp: .1, ap: .14, lu: 0, mm: 0, esp: 0 }));
    this.cgx = 0; this.pitch = this.roll = this.heave = 0; this.vp = this.vr = this.vh = 0; this.revT = 0; this.skid = 0; this.hit = 0; this.esp = false; this.odo = 0;
  }
  place(x, z, yaw, y0) { this.x = x; this.z = z; this.yaw = yaw; this.u = this.v = this.w = 0; this.gear = 1; const y = y0 ?? this.world.height(x, z); for (const w of this.wh) { w.om = 0; w.h = y; } this.gy = this.heave = y; this.vh = this.slope = 0; this.lot = this.luz = this.vz = 0; this.zg = undefined; for (const w of this.wh) { w.hp = undefined; w.dh = 0; w.al = 0; w.pb = 1; } this.tc = 1; this.ax = this.ay = 0; this.prz = null; this.lezy = 0; this.tip = this.stV = 0; this.stP = undefined; this.roll = this.pitch = this.vr = this.vp = 0; this.zgn = null; }
  get speed() { return Math.hypot(this.u, this.v); }
  get kmh() { return Math.abs(this.u) * 3.6; }
  /* in: thr 0..1, brk 0..1, st -1..1 (prawo +), hb */
  update(dt, inp, wet, snow) { this.sniegT = snow; this.dtk = dt; this.zegK = (this.zegK || 0) + dt;
    const S = this.sp; /* kroki dzielą klatkę dokładnie. Stały krok 1/240 s z resztą przechodzącą na następną klatkę dawał przy 60 Hz raz 3, raz 5 kroków: auto, a za nim kamera i cały obraz, drgały przy każdej prędkości */ const ile = Math.max(1, Math.ceil(Math.min(dt, .1) * 400 - .25)), h = Math.min(dt, .1) / ile; let thr = inp.thr, brk = inp.brk;
    /* hamulec na postoju = wsteczny */
    if (Math.abs(this.u) < .6) { if (this.gear > 0 && brk > .3 && thr < .1) { if ((this.revT += dt) > .22) { this.gear = -1; this.revT = 0; } } else if (this.gear < 0 && thr > .1 && brk < .1) { if ((this.revT += dt) > .12) { this.gear = 1; this.revT = 0; } } else this.revT = 0; }
    /* pchnięte do przodu na wstecznym: skrzynia wraca na jedynkę, inaczej pedały działałyby odwrotnie */ if (this.gear < 0 && this.u > 1) { this.gear = 1; this.revT = 0; }
    if (this.gear < 0) [thr, brk] = [brk, thr];
    if (inp.idle) { thr = 0; brk = 1; }
    const hold = thr < .02 && Math.abs(this.u) < .45 && !this.bezHold; if (hold) brk = Math.max(brk, .6); // auto hold: bez gazu pojazd stoi, także na pochyłości
    /* kierownica: kąt ograniczony tak, by przednie opony pracowały blisko szczytu przyczepności */
    this.inSt = inp.st; const J = TRYBY[JAZDA.m], v = Math.max(1, Math.abs(this.u)), P0 = this.wh[0], P1 = this.wh[1], mu = (P0.mu + P1.mu) / 2, ap = (P0.ap + P1.ap) / 2, lim = Math.min(S.lock, Math.atan(S.wb * mu * G * .95 / (v * v)) + ap * J.zapas * (inp.analog ? 1.15 : 1)); let tgt = inp.st * lim; const beta = Math.atan2(this.v + this.w * P0.x, v);
    /* koła same ustawiają się w stronę ruchu, tak jak puszczona kierownica w prawdziwym aucie; trzymana mocno ustępuje mniej */ if (v > 3) tgt += clamp(beta, -.6, .6) * lerp(Math.max(J.kontra, .45), J.kontra, Math.min(1, Math.abs(inp.st) * 2)) * sstep(3, 8, v) * (1 - Math.abs(inp.st) * .35);
    const D = this.dmg, hurt = D.any && D.on; this.t += dt; this.zaplon(dt, thr); this.pw = this.zga ? 0 : D.power; if (hurt) { /* uszkodzone auto ściąga, bije w kierownicę, przerywa; płonący silnik w końcu gaśnie */ tgt += D.pull * sstep(1.5, 9, v) + Math.sin(this.t * 26) * Math.max(0, D.bend[0] + D.bend[1] - .3) * .004 * sstep(6, 20, v); if (D.eng < .45 && this.pw && Math.sin(this.t * 7.3) + Math.sin(this.t * 17.9) > .55 + D.eng * 3) this.pw *= .15; if (D.eng > 0 && D.eng < .14) D.eng = Math.max(0, D.eng - dt * .008); }
    const rate = S.ks * (this.zga ? .55 : 1) * (Math.abs(tgt) < Math.abs(this.steer) || tgt * this.steer < 0 ? 6 : 3.6) * lerp(1, .5, sstep(8, 36, v)) * (inp.analog ? 2 : 1) * (S.tryby ? [.88, 1, 1.2][this.tryb] : 1); this.steer += clamp(tgt - this.steer, -rate * dt, rate * dt); this.steer = clamp(this.steer, -S.lock, S.lock);
    for (const w of this.wh) { const p = this.wpos(w.x, w.y), gy = this.gy || 0, id = this.world.surface(p[0], p[1], gy); w.id = id; { const n = this.world.nawierzchnia?.(p[0], p[1]); przyczepnosc(w, n ? n[0] : id, Math.max(n ? n[1] : 0, wet * WODA), this.speed, snow, OPONY[this.opony] || OPONY.cal, p[0], p[1], S.gr * TRYBY[JAZDA.m].mu); w.naw = n ? n[0] : id; const r = this.world.ruchGruntu?.(p[0], p[1]); if (r) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); w.pu = c * r[0] - s * r[1]; w.pv = s * r[0] + c * r[1]; } else w.pu = w.pv = 0; } const wi = this.wh.indexOf(w); w.fl = hurt ? D.flat[wi] : 0; w.bd = hurt ? D.bend[wi] : 0; w.mu *= (this.lot > .03 ? .02 : 1) * (1 - .97 * (this.afl || 0)) * (1 - .16 * w.bd) * (w.fl ? .74 : 1); const hg = this.world.height(p[0], p[1], gy) - (D.flat[wi] ? .055 : 0) + (id === 7 || id > 8 && id < 15 ? .042 * Math.sin(p[0] * 2.3) * Math.sin(p[1] * 1.9) + .018 * Math.sin(p[0] * 5.1 + p[1] * 3.7) : id > 2 && id < 7 ? .011 * Math.sin(p[0] * 7.1) * Math.sin(p[1] * 6.3) : .0045 * Math.sin(p[0] * 1.7 + p[1] * .6) * Math.sin(p[1] * 1.3 - p[0] * .4)); { /* miękki grunt: koła grzęzną, buksujące zakopują się głębiej, ale mocny gaz zawsze wyciąga */ const sf = Math.max(w.gr ? .3 + w.gr * 2 : 0, id === 9 ? this.world.miekko?.(p[0], p[1]) ?? .2 : id === 14 ? .5 : 0, id > 6 && id !== 8 && id !== 10 && id !== 15 ? .35 * snow : 0), u = Math.abs(this.u); w.sf = sf; w.dig = clamp((w.dig || 0) + dt * (w.k > .25 && u < 3.5 ? sf * .8 : u > 1.5 ? -1.4 : -.05), 0, sf); } w.hg = hg; w.h += (this.vdr || 0) * dt; const zawis = this.lot > .03 ? Math.min(.07, this.lot) : 0; w.h = damp(w.h, hg + (this.lot || 0) - zawis - w.sf * .035 - w.dig * .09, this.lot ? 60 : 28, dt); }
    if (this.prz) { const W = this.wh; this.gy = (W[0].h + W[1].h + W[2].h + W[3].h) / 4; krokPrzewrotu(this, dt); this.hit = Math.max(0, this.hit - dt * 3); this.thr = 0; this.brk = 0; this.rpm = this.zga ? Math.max(0, this.rpm - 1800 * dt) : damp(this.rpm, S.idle, 3, dt); this.collide(); this.odo += this.speed * dt; return; }
    this.krawezniki(dt); this.skok(dt); if (this.world.wTerenie?.(this.x, this.z)) this.podwozie(dt); else this.brzuch = 0;
    { const W = this.wh; this.gy = (W[0].h + W[1].h + W[2].h + W[3].h) / 4; const gr = this.world.grade?.(this.x, this.z, Math.cos(this.yaw), -Math.sin(this.yaw), S.wb) || 0, dg = clamp(gr - (this.gr ?? gr), -.03, .03); this.gr = gr; this.slope = this.lot > .03 ? 0 : clamp(((W[0].h + W[1].h) - (W[2].h + W[3].h)) / 2 / S.wb + gr, -.6, .6); { const p = (W[0].h + W[2].h - W[1].h - W[3].h) / 2 / S.tr; this.bok = this.lot > .03 || Math.abs(p) < .09 ? 0 : clamp(p, -.7, .7); } this.pitch -= dg * .8; this.vh -= dg * this.u * .8; }
    /* prędkość pionowa samej jezdni na rampie: zawieszenie tłumi ruch względem niej, więc auto nie wisi na zjeździe i nie tonie na podjeździe */ { const W = this.wh, n = this.lot > .03 ? 0 : clamp((W[0].hg + W[1].hg - W[2].hg - W[3].hg) / 2 / S.wb, -.5, .5); const p = this.nd || 0; this.nd = damp(p, n, 22, dt); this.vdr = this.u * this.nd; this.dnd = clamp((this.nd - p) / Math.max(dt, .004), -.4, .4); }
    for (let n = 0; n < ile; n++) this.step(h, thr, brk, inp.hb); /* wysokość pod kołami pochodzi z początku ostatniego podkroku, więc między odczytami mija tyle czasu, a nie dokładnie jedna klatka */ this.okr = Math.max(1e-3, (this.hos ?? h) + dt - h); this.hos = h;
    /* nadwozie na sprężynach */
    const W = this.wh, hf = (W[0].h + W[1].h) / 2, hr = (W[2].h + W[3].h) / 2, hl = (W[0].h + W[2].h) / 2, hd = (W[1].h + W[3].h) / 2, k = S.zk, c = Math.max(S.zc, 1.55 * Math.sqrt(S.zk)) /* prawie krytyczne tłumienie: jedno ugięcie, bez kołysania */, miek = (1 + (S.roll - 1) * .4) * (S.tryby ? [1.12, 1, .68][this.tryb] : 1), idle = this.speed < 6 && this.pw ? 1 - this.speed / 6 : 0, drgania = idle * (Math.sin(this.t * 71) * .0011 + (this.rpm - (this.orpm ?? this.rpm)) * .00006); this.orpm = damp(this.orpm ?? this.rpm, this.rpm, 5, dt); if (this.shift > .06 && !this.shk && thr > .3) { this.vp -= .07 * thr; this.shk = 1; } else if (this.shift <= 0) this.shk = 0;
    przeniesienie(this, S.m*G, miek);
    const tp = (hf-hr)/S.wb + (this.pn || 0) + this.nurkowanie;
    const tr = (hl-hd)/S.tr + (this.rn || 0) + this.przechyl + drgania;
    const th = hr + (hf-hr)*(-W[2].x/S.wb) + (this.vdr || 0)*dt*.5 - (this.sink || 0) - this.docisk;
    sprezyny(this, dt, tp, tr, th, k, c);
    this.skid = damp(this.skid, Math.max(...W.map(w => w.slip)), 14, dt); this.hit = Math.max(0, this.hit - dt * 3); this.thr = thr; this.brk = hold && inp.brk < .02 ? 0 : brk; this.collide(); sprawdzPrzewrot(this, dt); this.zgniatanie(dt); this.odo += this.speed * dt;
  }
  /* próg pod kołem: krawężnik, garb, krawędź chodnika. Koło podbija swój róg auta, zabiera trochę prędkości i szarpie kierownicą; ostry najazd niszczy felgę */
  krawezniki(dt) {
    const v = this.speed, W = this.wh, S = this.sp, big = S.big ? .45 : 1; this.kraw = Math.max(0, (this.kraw || 0) - dt * 5);
    /* klatki trwają różnie, więc poprzedni przyrost przelicza się na długość tej klatki, inaczej dłuższa klatka na rampie udaje próg */ const kd = (this.okr || dt) / (this.dtp || this.okr || dt); this.dtp = this.okr || dt; for (let i = 0; i < 4; i++) { const w = W[i], d = w.hg - (w.hp ?? w.hg), dp = (w.dh || 0) * kd; w.hp = w.hg; w.dh = d; /* próg to jednorazowy skok wysokości, rampa rośnie klatka po klatce */ w.prog = Math.abs(d) > .045 && Math.abs(d - dp) > .6 * Math.abs(d); if (!w.prog || Math.abs(d) > .5 || v < 1.2 || this.lot > .03) continue;
      const s = Math.min(1.7, Math.abs(d) / .1), q = Math.min(v, 16), up = d > 0 ? 1 : -.55, side = w.y < 0 ? 1 : -1;
      this.vp += (w.front ? 1 : -1) * up * s * q * .030 * big; this.vr += side * up * s * q * .032 * big; this.vh += up * s * q * .022 * big;
      if (d > 0) { const br = s * .022 * Math.min(1, v / 9) * big; this.u *= 1 - br; if (w.front) this.w -= side * s * Math.min(v, 14) * .006 * big; }
      const sila = s * (d > 0 ? 1 : .5) * Math.min(1.4, v / 14); this.kraw = Math.max(this.kraw, sila); this.onKraw?.(sila, i);
      if (d > .08 && v > 31 && this.dmg.on && !(this.t - (w.tk ?? -9) < 2)) { w.tk = this.t; this.dmg.kolo(i, Math.min(.05, (v - 31) * .005 * s), .2); } /* krawężnik najwyżej lekko rozreguluje zbieżność, i to dopiero powyżej 110 km/h; opony nie przebija */ } }
  /* odrywanie od ziemi: nadwozie ma własną prędkość pionową; gdy droga ucieka w dół szybciej, niż auto spada, koła tracą kontakt */
  skok(dtk) {
    const dt = Math.max(1e-3, this.okr || dtk); /* cały skok liczy się w czasie, w którym mierzone są wysokości pod kołami, więc liczba klatek nic nie zmienia */
    const W = this.wh, S = this.sp, z0 = this.world.relief?.(this.x, this.z) || 0, h = Math.max(dt, 1e-3); let dg = z0 - (this.zg ?? z0); this.zg = z0; for (const w of W) if (this.lot || !w.prog || w.dh < -.3) dg += (w.dh || 0) / 4; if (Math.abs(dg) > 1.2) { this.lot = 0; this.vz = 0; return; }
    this.lot ||= 0; this.vz ??= 0; const vg = dg / h; /* obrót auta z samej rampy, zanim przednie koła zjadą z krawędzi */ if (!W.some(w => w.dh < -.3)) this.vps = this.vp;
    if (!this.lot) { const vn = this.vz - G * dt, luz = (vn - vg) * dt; /* w stronę ziemi trzyma skok zawieszenia, dlatego drobne nierówności nie odrywają auta */
      this.luz = Math.max(0, (this.luz || 0) + luz); if (this.luz > .035 && this.speed > 7) { this.lot = this.luz; this.vz = vn; this.tlot = 0; this.wolny = 0; /* przód traci oparcie wcześniej niż tył, więc auto dostaje obrót nosem w dół, tym mniejszy, im szybciej minie krawędź */ this.vp = clamp(this.vps ?? this.vp, -.8, .8) - Math.min(.8, 2.4 * S.wb / Math.max(this.speed, 5)); } else if (luz <= 0) { this.luz = 0; this.vz = damp(this.vz, clamp(vg, -9, 5), 30, dt); } else this.vz = vn; if (this.speed < 5) { this.vz = 0; this.luz = 0; } return; }
    this.vz -= G * dt; this.lot += this.vz * dt - dg; this.tlot += dt; if (this.lot > 0) { /* w locie koła trzymają się nadwozia, a nie terenu pod spodem; które dotknie pierwsze, to podbija swój koniec auta */ if (this.lot > .06) { const a = (W[0].hg + W[1].hg + W[2].hg + W[3].hg) / 4 + this.lot, tp = Math.tan(clamp(this.pitch, -1, 1)), tr = Math.tan(clamp(this.roll, -1, 1)), z = Math.min(.07, this.lot); let styka = 0; for (const w of W) { const y = a + w.x * tp - w.y * tr - z, p = w.hg - y; if (p > 0) styka++; /* tył, który jeszcze zjeżdża z rampy, jest już policzony w obrocie przy wybiciu */ if (p > 0 && this.wolny) { this.vp += (w.front ? 1 : -1) * Math.min(p, .15) * 60 * h; this.vr += (w.y < 0 ? 1 : -1) * Math.min(p, .15) * 60 * h; } w.h = Math.max(w.hg, y); } if (!styka) this.wolny = 1; } return; }
    const ud = vg - this.vz; this.lot = 0; this.luz = 0; this.vz = clamp(vg, -9, 5); const s = Math.min(1.8, Math.max(0, ud) / 3); this.vh -= Math.min(2.4, ud * .55); this.vp -= s * .22; this.kraw = Math.max(this.kraw || 0, s); if (ud > .8) this.onKraw?.(s, -1, this.tlot); if (ud > 9 && this.dmg.on) for (let i = 0; i < 4; i++) this.dmg.kolo(i, (ud - 9) * .04, .6, ud > 13 ? .15 : 0); }
  /* silnik gaśnie i odpala: ręcznie (E), sam po wejściu do auta albo po wciśnięciu gazu; uszkodzony kręci dłużej, zalany nie odpali */
  odpal() { if (!this.zga || this.roz > 0) return; this.roz = this.sp.elek ? .15 : this.dmg.on && this.dmg.eng < .45 ? 1.9 : .85; }
  zgas() { this.zga = true; this.roz = 0; this.zgt = .7; }
  zaplon(dt, thr) { this.zgt = Math.max(0, (this.zgt || 0) - dt); if (!this.zga) return; if (this.roz > 0) { if ((this.roz -= dt) <= 0) { this.roz = 0; if (this.dmg.power > 0) this.zga = false; else this.zgt = 1.5; } } else if (thr > .25 && !this.zgt && this.dmg.power > 0) this.odpal(); }
  wpos(x, y) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.x + c * x + s * y, this.z - s * x + c * y]; }
  /* Hybryda: rusza i jedzie spokojnie na samym prądzie, silnik spalinowy włącza się przy mocniejszym gazie, większej prędkości albo słabej baterii. Hamowanie i zdjęcie nogi z gazu ładują baterię */
  hybryda(h, thr, brk) {
    const S = this.sp, H = S.hyb, q = this.hy ||= { soc: H.kwh > 5 ? .92 : .6, ev: true, t: 9, brak: false, ice: 0 }, v = Math.abs(this.u); q.t += h; q.nad = Math.max(0, (q.nad || 0) - h * 2); if (q.soc < .24) q.brak = true; else if (q.soc > .42) q.brak = false;
    /* liczy się moc potrzebna w tej chwili do jazdy (przyspieszenie, powietrze, toczenie), a nie samo wciśnięcie gazu: dzięki temu na klawiaturze auto też rusza i toczy się po mieście na prądzie */
    const moc = Math.max(0, (S.m * Math.max(0, this.ax) + .61 * S.cda * v * v + S.m * .11) * v / 1000); q.dem = damp(q.dem || 0, thr > .03 ? moc : 0, moc > (q.dem || 0) ? 3.2 : 1.6, h);
    /* przy odpuszczonym gazie i hamowaniu silnik stoi, chyba że trzeba doładować baterię */
    const gr = H.kw * (S.tryby ? [1.3, 1.12, .5][this.tryb] : 1.12), sp = q.brak || thr > .03 && (v > H.v || q.dem > (q.ev ? gr : gr * .5) || q.nad > (S.tryby ? [2.8, 2, .25][this.tryb] : 2)); if (sp === q.ev && q.t > (sp ? .25 : 1.4)) { q.ev = !sp; q.t = 0; }
  }
  /* ile kW przyjmie bateria: mała hybrydowa krótko i mocno, duża zależnie od pojemności; im pełniejsza, tym mniej */
  get kwMax() { const S = this.sp; if (!S.kwM) { let m = 0; for (let r = 500; r <= S.red; r += 250) m = Math.max(m, S.T(r) * S.pw * r / 9549); S.kwM = m; } return S.kwM; }
  przyjmie() { const H = this.sp.hyb, soc = H ? this.hy.soc : this.soc ?? .6, kwh = H ? H.kwh : bateria(this.sp); return H ? Math.min(H.kw, kwh * (kwh > 5 ? 6 : 28)) * clamp(((kwh > 5 ? .98 : .82) - soc) / .12, 0, 1) : kwh * 2.4 * clamp((1 - soc) / .1, .03, 1); }
  /* bilans energii: ekw > 0 pobór z baterii, < 0 ładowanie. ham i tocz to moc (kW) odebrana kołom napędzanym przez hamulec i przez hamowanie silnikiem; reszta idzie w tarcze */
  energia(h, thr, ham, tocz) {
    const S = this.sp, H = S.hyb, q = this.hy, v = Math.abs(this.u), n = (this.nkw || 0) / .92, od = Math.min(ham * sstep(1.2, 4, v) + tocz, H ? H.kw : this.kwMax, this.przyjmie()) * .87; let e;
    if (!H) e = this.zga ? 0 : n / .95 + .45 - od;
    else if (q.ev) { q.ice = damp(q.ice, 0, 9, h); e = n / .95 + .3 - od; }
    else { /* silnik daje moc na koła, brakującą część dokłada bateria, a nadwyżkę zamienia na prąd */ const wsp = Math.max(0, n - H.ice), gen = wsp ? 0 : Math.min(H.ice - n, H.kw * .5, this.przyjmie()) * clamp(((H.kwh > 5 ? .3 : .62) - q.soc) * 7, 0, 1); q.ice = damp(q.ice, Math.min(n, H.ice) + gen, 5, h); e = wsp / .95 + .3 - gen * .9 - od; }
    this.ekw = this.zga && !(od > .1) ? 0 : e; if (H) q.soc = clamp(q.soc - this.ekw * h / (H.kwh * 3600), .03, 1);
  }
  /* dobór biegu jak u spokojnego kierowcy: liczy się wygładzony gaz, po zmianie jest chwila namysłu, a bieg, z którego trzeba było od razu wrócić, przez jakiś czas jest pomijany */
  bieg(h, wr, thr, brk, buks) {
    const S = this.sp, B = S.gears, g = this.gear, tj = S.tryby ? this.tryb : 1, b = this.bg ||= { gaz: 0, t: 9, kier: 0, przy: 0, nie: 0, ile: 0 };
    b.gaz = damp(b.gaz, thr, thr > b.gaz ? 6 : .9, h); b.t += h; if (b.ile > 0) b.ile -= h;
    const q = b.gaz, up = Math.min(S.zmB || 1e9, lerp(S.red * [.38, .46, .62][tj], S.red * [.84, .93, .97][tj], q ** 1.3)), dn = lerp(S.idle * (tj === 2 ? 2.1 : 1.45), S.red * (tj === 2 ? .58 : S.zmB ? .42 : .5), q ** 2), kres = S.zmB && wr > S.zmB || wr > S.red * Math.max(.95, [.84, .93, .97][tj]);
    if (g < B.length && !(buks > .2) && wr > up && (kres || b.t > (b.kier < 0 ? 1.6 : .35) && wr * B[g] / B[g - 1] > dn * 1.12 && !(b.ile > 0 && g + 1 >= b.nie))) { this.gear++; this.shift = S.wolny; b.kier = 1; b.t = 0; b.przy = q; }
    else if (g > 1 && wr < dn && wr * B[g - 2] / B[g - 1] < up * .92) {
      const dlawi = wr < S.idle * 1.1, wdepniety = q - b.przy > .3; if (!(b.t > (b.kier > 0 ? 1.8 : .3) || dlawi || brk > .3 || wdepniety && b.t > .7)) return;
      if (b.kier > 0 && b.t < 6 && brk < .1) { b.nie = g; b.ile = 8; } this.gear--; this.shift = S.wolny * .75; b.kier = -1; b.t = 0; b.przy = q; }
  }
  step(h, thr, brk, hb) {
    const S = this.sp, W = this.wh, drv = S.drive === 'f' ? [0, 1] : S.drive === 'r' ? [2, 3] : [0, 1, 2, 3], nD = drv.length;
    /* napęd */
    let om = 0; for (const i of drv) om += W[i].om; om /= nD; const ratio = (this.gear < 0 ? -3.55 : S.gears[this.gear - 1]) * S.fd, wr = Math.abs(om * ratio) * 9.549; let Te = 0;
    if (S.hyb) { if (S.hyb.bez) this.shift = 0; this.hybryda(h, thr, brk); }
    if (this.shift > 0) { this.shift -= h; this.rpm = lerp(this.rpm, Math.max(S.idle, wr), .02); }
    else {
      const slipR = S.idle + (S.red * (S.start || .42) - S.idle) * thr, kg = Math.sign(this.gear), opp = (this.slope || 0) * kg;
      /* ruszanie pod górę: kierowca przeciąga sprzęgło, więc silnik wchodzi na obroty, mimo że koła jeszcze stoją */
      this.slz = thr > .03 && opp > .02 && kg * this.u < 3 && this.gear ? Math.min(1, (this.slz || 0) + h * 1.8) : Math.max(0, (this.slz || 0) - h * 2); const er = Math.max(wr, Math.min(slipR, Math.max(S.idle, wr + (S.start ? S.start * 5000 : 900) * thr, S.idle + (slipR - S.idle) * this.slz))); if (this.pw === 0) this.rpm = Math.max(0, this.rpm - (this.rpm * 2.6 + 260) * h); else { /* przekładnia bez stopni trzyma obroty według gazu, a na prądzie silnik stoi */ const cel = !S.hyb ? er : this.hy.ev ? 0 : S.hyb.bez ? S.idle * 1.25 + (S.red * .88 - S.idle * 1.25) * clamp(this.hy.ice / S.hyb.ice, 0, 1) ** .85 : er; this.rpm += (cel - this.rpm) * (S.hyb ? this.hy.ev ? .03 : .022 : this.rpm < S.idle * .8 ? .02 : .06); } this.dol = damp(this.dol, thr * sstep(S.red * .14, S.red * .36, er), thr > this.dol ? (S.reak || 3.4) * (S.tryby && this.tryb === 2 ? 1.5 : 1) : 9, h); Te = thr > .02 ? (S.turbo ? .62 + .38 * this.dol : 1) * S.T(Math.max(er, S.idle)) * (S.tryby ? thr ** [1.7, 1, .66][this.tryb] * (this.tryb === 0 && thr < .98 ? .72 : this.tryb === 2 ? 1.04 : 1) : thr) * S.pw * (this.pw ?? 1) : 0; this.moc = Te > 0 ? Te / (S.T(Math.max(er, S.idle)) * S.pw || 1) : 0; if (wr > S.red) Te = 0; /* hamowanie silnikiem: na trójce ok. 0,5–1 m/s² zależnie od obrotów, na wyższych biegach słabiej; ciężkie auta mają zwalniacz, elektryki odzysk */ if (thr < .05 && wr > S.idle * 1.15 && this.pw !== 0) Te = S.elek ? -S.m * S.r / S.fd * (S.big ? 1.1 : 1.35) * (S.tryby ? [1.3, 1, .8][this.tryb] : 1) * sstep(300, 1600, wr) * clamp(this.przyjmie() / (S.m * .001 * Math.max(4, Math.abs(this.u))), .3, 1) : -S.m * S.r / (S.gears[Math.min(2, S.gears.length - 1)] * S.fd) * (S.big ? 1 : S.petrol ? 1.1 : 1.2) * (.55 + .95 * wr / S.red);
      if (thr < .03 && brk < .03 && !hb && wr < S.idle && this.gear !== 0 && this.pw !== 0) Te = S.T(S.idle) * .16; // pełzanie jak w automacie
      if (this.gear > 0) this.bieg(h, wr, thr, brk, W[drv[0]].k);
    }
    if (S.hyb && Te > 0) { /* na prądzie tyle, ile da silnik elektryczny, a z pustą baterią tylko moc spalinowego */ const q = this.hy, p = Te * wr / 9549, mx = q.ev ? S.hyb.kw * 1.25 : S.hyb.ice + S.hyb.kw * sstep(.06, .16, q.soc); if (p > mx) Te *= mx / p; if (q.ev && p > mx) q.nad = (q.nad || 0) + h * 3; }
    /* asystent ruszania: hamulce trzymają na pochyłości, dopóki silnik nie uciągnie auta. Bez niego lekko wciśnięty gaz oznaczał staczanie się na biegu */
    { const kg = Math.sign(this.gear), opp = (this.slope || 0) * kg, uk = this.u * kg, F = Math.max(0, Te) * Math.abs(ratio) * .92 / S.r, tr = S.m * G * (Math.sin(Math.atan(opp)) + .02); this.trzyma = !this.bezHold && thr > .02 && opp > .02 && uk < .25 && uk > -1.6 && this.pw !== 0 && !(this.lot > .03) && F < tr * (this.trzyma ? 1.12 : 1); }
    this.nkw = Math.max(0, Te) * wr / 9549; let hamP = 0; const Tw = (Te >= 0 ? Te * ratio : -Math.abs(Te * ratio) * Math.sign(om)) * .92 / nD; /* hamowanie silnikiem zawsze przeciw obrotom kół */
    /* obciążenie kół: hamowanie, gaz i zakręt przenoszą masę; sztywniejsza oś bierze większą część przechyłu */
    const base = S.m * G, R = S.r, lt = S.m * this.ax * S.h / S.wb, down = this.u * this.u * S.doc; W[0].fz = W[1].fz = base * S.cg / 2 - lt / 2 + down; W[2].fz = W[3].fz = base * (1 - S.cg) / 2 + lt / 2 + down; const la = S.m * this.ay * S.h / S.tr, pf = S.pf || (S.drive === 'f' ? .6 : .56); for (const w of W) { w.fz += (w.front ? pf : 1 - pf) * -Math.sign(w.y) * la; if (w.fz < 0) w.fz = 0; }
    const v = Math.abs(this.u), J = TRYBY[JAZDA.m], muS = (W[0].mu + W[1].mu + W[2].mu + W[3].mu) / 4, sport = S.tryby && this.tryb === 2;
    let Fx = 0, Fy = 0, Mz = 0; /* 4Control: tylna oś skręca przeciwnie przy małej prędkości, a szybciej zgodnie z przednią */ const s4 = this.steer2 = S.os4 ? tylnaOs(S.os4, this.steer, v) : 0, cs2 = Math.cos(s4), sn2 = Math.sin(s4), cs = Math.cos(this.steer), sn = Math.sin(this.steer);
    /* ESP: porównuje obrót auta z tym, czego chce kierowca (ale nie więcej, niż pozwala droga), i przyhamowuje jedno koło: przy zarzucaniu przednie zewnętrzne, przy wyjeżdżaniu przodem tylne wewnętrzne. Działa tyle, ile koło ma przyczepności */
    const top = .92 * muS * G / Math.max(v, 4), ref = clamp(this.u * (Math.tan(this.steer) - Math.tan(s4)) / (S.wb * (1 + v * v / 1100)), -top, top), e = this.w - ref, bt = Math.atan2(this.v, Math.max(v, 1)); this.eE = e; this.esp = false; for (const w of W) w.esp = 0; let gaz = 1;
    if (v > 5 && !hb && !this.bezEsp && !(this.szok > 0)) { const pr = (sport ? .2 : .075) + .25 / Math.max(v, 5), n = Math.abs(e) - pr, zb = Math.abs(bt) - (sport ? .2 : .1), sila = clamp(Math.max(n * 3.4, zb * 3.2), 0, 1) * sstep(5, 9, v); if (sila > .02) { const zarz = Math.abs(this.w) > Math.abs(ref) || zb > 0, zn = zb > n && zb > 0 ? -Math.sign(bt) : Math.sign(e), bok = -zn; /* strona, którą trzeba przyhamować */ for (const w of W) if (Math.sign(w.y) === bok) w.esp = sila * (w.front === zarz ? 1 : .3); gaz = 1 - .8 * sila; this.esp = sila > .08; } }
    /* kontrola trakcji: zmniejsza moment silnika, gdy koła napędzane uciekają */
    { let mx = 0; for (const i of drv) mx = Math.max(mx, (Math.abs(W[i].om) * R - Math.hypot(this.u - this.w * W[i].y, this.v + this.w * W[i].x)) / Math.max(v, 2.5) / W[i].kp); const cel = sport ? 1.9 : 1.15; if (this.bezEsp || thr < .03) this.tc = Math.min(1, this.tc + h * 5); else this.tc = clamp(this.tc + (mx > cel ? -(mx - cel) * 7 : (cel - mx) * 2.4) * h, .06, 1); }
    /* napęd: zwykły mechanizm daje obu kołom tyle samo, więc koło na lodzie zabiera siłę drugiemu; szpera i sprzęgło napędu 4×4 przekazują część tam, gdzie jest oparcie */
    const Tc = Tw * (Te > 0 ? this.tc * gaz : 1), IeW = this.shift > 0 || this.gear === 0 || hb ? 0 : (S.elek ? .035 : S.big ? 1.1 : .1) * ratio * ratio / nD * (1 - .75 * Math.min(1, brk)), sr = om, wsp = (S.szp ? 90 : 9) * (S.big ? 6 : 1), gr = (S.szp ? .42 : .05) * Math.abs(Tc * nD) + (S.szp ? 60 : 12), sF = nD === 4 ? podzial(this, h, thr, this.sniegT || 0) : .5, srM = nD === 4 ? srodek(this, Tc * nD) : 0;
    const szok = this.szok = Math.max(0, (this.szok || 0) - h), Hm = S.m * G * (S.big ? .95 : S.bezAbs ? 1.12 : 1.38), tl = this.tlo ?? 18, absOn = !this.bezAbs && !hb; let tylMin = 1; if (absOn) { tylMin = Math.min(W[2].pb, W[3].pb); }
    for (let i = 0; i < 4; i++) {
      const w = W[i], nap = drv.includes(i), ui = this.u - this.w * w.y - (w.pu || 0), vi = this.v + this.w * w.x - (w.pv || 0) /* prędkość samego podłoża, gdy pod kołem jedzie płyta szarpaka */, c = w.front ? cs : cs2, s = w.front ? sn : sn2, uw = ui * c + vi * s, vw = -ui * s + vi * c, au = Math.abs(uw), ref = Math.max(au, 1.6);
      /* opona potrzebuje kawałka drogi, żeby się odkształcić i oddać siłę boczną */
      w.al += (clamp(vw / ref, -4, 4) - w.al) * (1 - Math.exp(-(au + 60 / (1 + au)) / .3 * h)); const k = (w.om * R - uw) / Math.max(ref, Math.abs(w.om * R) * .7), a = k / w.kp, b = w.al / w.ap, sg = Math.hypot(a, b), obc = w.fz / (base / 4), [f, df] = krzywa(sg, w.sl), Fm = w.mu * w.fz * clamp(1.08 - .08 * obc, .7, 1.1), fx = sg > 1e-6 ? Fm * f * a / sg : 0, fy = sg > 1e-6 ? -Fm * f * b / sg : 0;
      /* hamulce: rozdział zależy od nacisku, starsze auta mają stały i tył potrafi się zablokować pierwszy */
      const cz = S.bezAbs ? (w.front ? .33 : .17) : lerp(w.front ? .34 : .16, w.fz / base, .55), sk = -k * Math.sign(uw); let Tb = brk ** 1.25 * Hm * cz * R * (1 - .25 * (w.bd || 0));
      if (absOn && brk > .04 && au > 1.6) { w.pb = clamp(w.pb + (sk > 0 && sg > 1.05 ? -(sg - 1.05) * 17 : 5.5 * (1.05 - Math.min(1, sg)) + .4) * h, .04, 1); if (!w.front) w.pb = Math.min(w.pb, tylMin + .12); Tb *= w.pb; } else w.pb = Math.min(1, w.pb + h * 8); w.abs = absOn && w.pb < .93 && brk > .05 && au > 1.6;
      if (w.esp) Tb = Math.max(Tb, Tb * .5 + w.esp * Math.min(w.mu * w.fz * R * .95, base * .3 * R)); if (hb && !w.front) Tb = Math.max(Tb, base * .33 * R); if (this.trzyma) Tb = Math.max(Tb, w.fz * R);
      /* hamulec dociska buksujące koło i przez mechanizm różnicowy oddaje siłę drugiemu */ if (nap && !this.bezEsp && thr > .03 && a > 1.6 && v < 16) Tb += Math.min(1, (a - 1.6) * .35) * Math.abs(Tc) * .75;
      if (Tb > 0) Tb *= tarcza(w, Tb * Math.abs(w.om), au, S.m * 3.6, h); else tarcza(w, 0, au, S.m * 3.6, h);
      let Td = 0; if (nap) { const p = W[i ^ 1]; Td = Tc * (nD === 4 ? 2 * (w.front ? sF : 1 - sF) : 1) + clamp((p.om - w.om) * wsp, -gr, gr) + (w.front ? srM : -srM); }
      const roll = (lerp(.011, .055, w.lu) + (w.fl ? .035 : 0) + (w.bd || 0) * .02 + (w.sf || 0) * .045 + (w.dig || 0) * .04 + Math.min(.03, (w.mm || 0) * .0009 * au * .2)) * w.fz * R, Iw = 1.1 * S.m / 1500 + (nap ? IeW : 0), K = Math.max(df, .04) * Fm * R * R / (w.kp * ref), on0 = w.om + h / Iw * (Td - fx * R) / (1 + h * K / Iw), br = (Tb + roll) * h / Iw / (1 + h * K / Iw), on = Math.abs(on0) <= br ? 0 : on0 - Math.sign(on0) * br;
      w.om = on; if (nap && !w.abs && !hb) hamP += Tb * Math.abs(on); w.rot += on * h; w.k = Math.abs(k); w.sg = sg; grzej(w, Math.abs(fx * (on * R - uw)) + Math.abs(fy * vw), au, tl, h);
      w.slip = this.speed > 1.2 || Math.abs(on) > 6 ? clamp((sg - 1.3) * .42, 0, 1) * Math.min(1, obc * 2.5) * lerp(1, .35, w.lu) * (1 - .75 * Math.min(1, (w.mm || 0) * 1.4)) * (this.lot > .03 ? 0 : 1) * (hb || Math.abs(a) > Math.abs(b) ? 1 : sstep(6, 15, v + Math.abs(this.v) * 2)) : 0; /* ciasny skręt przy małej prędkości nie piszczy, a na wodzie opona szumi zamiast piszczeć */
      let X = fx * c - fy * s, Y = fx * s + fy * c; if (w.gr && this.lot < .03) { /* głęboki żwir i błoto: koło pcha przed sobą wał gruntu, bokiem jeszcze większy; buksujące zakopuje się i opór rośnie */ const q = Math.hypot(ui, vi), o = w.fz * (w.gr * (1 + 2.2 * (w.dig || 0)) + w.le * q) * Math.min(1, q / .5) / Math.max(q, .01); X -= ui * o; Y -= vi * o * 1.35; } Fx += X; Fy += Y; Mz += w.x * Y - w.y * X;
    }
    if (S.elek || S.hyb) this.energia(h, thr, hamP / 1000, Te < 0 ? -Te * wr / 9549 * .92 : 0);
    this.asr = damp(this.asr || 0, this.tc < .9 && thr > .03 ? .2 : 0, 30, h);
    /* łagodne uspokajanie obrotu w trybie wspomaganym, w wyważonym ledwie wyczuwalne, w symulacji żadne; słabnie razem z przyczepnością */
    if (J.stab && v > 3 && !szok) Mz -= clamp(e, -.8, .8) * S.iz * 5 * J.stab * Math.min(1, muS) * sstep(3, 9, v) * (hb ? .15 : 1) * (this.bezEsp ? .5 : 1);
    Fx -= .5 * 1.22 * S.cda * this.u * Math.abs(this.u); const ax = Fx / S.m, ay = Fy / S.m; this.u += (ax + this.v * this.w - (Math.abs(this.slope) > .012 && !(Math.abs(this.u) < .15 && (brk > .02 || hb)) ? this.slope * G : 0)) * h; this.v += (ay - this.u * this.w + (this.bok ? this.bok * G * (Math.abs(this.v) < .1 && Math.abs(this.bok) < muS * .8 ? 0 : 1) : 0)) * h; this.w += Mz / S.iz * h; this.ax = damp(this.ax, ax, 12, h); this.ay = damp(this.ay, ay, 12, h);
    if (Math.abs(this.u) < .12 && Math.abs(this.v) < .15 && thr < .02 && (brk > .02 || hb)) { this.u *= .8; this.v *= .8; this.w *= .8; }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.x += (c * this.u + s * this.v) * h; this.z += (-s * this.u + c * this.v) * h; this.yaw -= this.w * h;
  }
  /* podwozie szoruje o grunt, gdy pod środkiem auta teren jest wyżej, niż pozwala prześwit */
  podwozie(dt) { let m = 0; const W = this.wh, c = Math.cos(this.yaw), s = Math.sin(this.yaw), S = this.sp, hf = (W[0].h + W[1].h) / 2, hr = (W[2].h + W[3].h) / 2, wb = S.wb; for (const t of [.25, .5, .75]) { const x = W[2].x + wb * t; m = Math.max(m, this.world.height(this.x + c * x, this.z - s * x, this.gy) - (hr + (hf - hr) * t)); } m -= przeswit(S); this.brzuch = m > 0 && this.lot < .03 ? Math.min(1, m * 8) : 0; if (this.brzuch) { const d = Math.min(Math.abs(this.u), this.brzuch * 5.5 * dt); this.u -= Math.sign(this.u) * d; this.w *= 1 - Math.min(1, this.brzuch * 3 * dt); if (Math.abs(this.u) > 6 && this.dmg.on) this.dmg.ciek = Math.min(1, (this.dmg.ciek || 0) + this.brzuch * dt * .02); } }
  /* przy ciężkim uderzeniu auto przez ok. 0,1 s jeszcze jedzie, a skraca się jego przód albo tył: dzięki temu zgnieciony zderzak dotyka przeszkody, a nie wisi przed nią */
  zgniatanie(dt) { const q = this.zgn; if (!q) return; const p = q.t; q.t = Math.min(1, q.t + dt / .11); const e = 1 - (1 - q.t) ** 3, e0 = 1 - (1 - p) ** 3; this.x += q.x * (e - e0); this.z += q.z * (e - e0); if (q.t >= 1) this.zgn = null; }
  /* impuls w punkcie (układ świata) o normalnej n skierowanej do auta */
  impulse(px, pz, nx, nz, depth, ov = [0, 0], om = Infinity, e) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), S = this.sp; this.x += nx * depth; this.z += nz * depth; let vx = c * this.u + s * this.v, vz = -s * this.u + c * this.v; const rx = px - this.x, rz = pz - this.z, W = -this.w; // W: dodatnie = w lewo (oś y)
    const cvx = vx + W * rz - ov[0], cvz = vz - W * rx - ov[1], vn = cvx * nx + cvz * nz; const mk = this.mk; this.mk = null; if (vn >= 0) return 0; /* im szybciej, tym mniej odbicia (blacha się gniecie), a więcej tarcia i obrotu */ const mocne = sstep(6, 20, -vn), tar = lerp(.13, .42, mocne) * (mk?.tar ?? 1); e ??= mk?.e ?? lerp(.12, .03, mocne); const rn = rz * nx - rx * nz, im = 1 / S.m + rn * rn / S.iz + 1 / om, J = -(1 + e) * vn / im, tx = -nz, tz = nx, vt = cvx * tx + cvz * tz, rt = rz * tx - rx * tz, Jt = clamp(-vt / (1 / S.m + rt * rt / S.iz + 1 / om), -J * tar, J * tar);
    const ix = nx * J + tx * Jt, iz = nz * J + tz * Jt; vx += ix / S.m; vz += iz / S.m; this.w -= (rn * J + rt * Jt) / S.iz * lerp(.55, .92, mocne); this.u = c * vx - s * vz; this.v = s * vx + c * vz; this.hit = Math.max(this.hit, Math.min(1, -vn / 9)); this.hitV = -vn; const dv = J / S.m; if (dv > 3) this.wstrzas(dv, c * nx - s * nz, s * nx + c * nz); if (dv > .02) { const sk = this.dmg.skrot, k = this.dmg.hitAt(this, px, pz, nx, nz, dv * (mk?.dm ?? 1)); if (!k && this.speed > 4) { const s2 = s * nx + c * nz; if (Math.abs(s2) > .6) { this.dmg.scrape(c * (px - this.x) - s * (pz - this.z), s2); this.scr = 1; } } this.onHit?.(px, pz, nx, nz, dv); if (dv > 7 && Math.abs(c * nx - s * nz) > .7) { const s2 = this.dmg.skrot, p = c * nx - s * nz < 0 ? 0 : 1, d = s2[p] - sk[p], r = this.zgn, R = r ? 1 - r.t : 0; if (d > .01) this.zgn = { t: 0, x: -nx * d + (r ? r.x * R ** 3 : 0), z: -nz * d + (r ? r.z * R ** 3 : 0) }; } if (mk && dv > .9) this.world.ugnij?.(mk.o, px, pz, nx, nz, dv, S.hw); } return J;
  }
  /* ciężkie uderzenie: na chwilę znika pomoc układów stabilizacji, nadwozie szarpie w kierunku siły, a silnik może zgasnąć; lx, ly: skąd przyszło uderzenie w układzie auta */
  wstrzas(dv, lx, ly) { const k = clamp((dv - 3) / 14, 0, 1.4), big = this.sp.big ? .4 : 1; this.szok = Math.max(this.szok || 0, .35 + k * 1.5); this.vp += lx * k * 1.5 * big; this.vr += -ly * k * 2.1 * big; this.vh += k * 1.1 * big; if (dv > 13 && this.dmg.on && !this.zga && !this.sp.elek && Math.random() < (dv - 11) * .07) this.zgas(); }
  /* przeszkoda, którą da się złamać: auto traci tylko energię potrzebną do jej zniszczenia */
  smash(o, px, pz, nx, nz) {
    const K = BR[o.br]; if (!K) return false; const S = this.sp, c = Math.cos(this.yaw), s = Math.sin(this.yaw), vx = c * this.u + s * this.v, vz = -s * this.u + c * this.v, rx = px - this.x, rz = pz - this.z, vn = -((vx - this.w * rz) * nx + (vz + this.w * rx) * nz); if (vn < 1.2 || .5 * S.m * vn * vn < K.E * (o.k || 1)) { /* powolne dopychanie: gdy silnik pcha mocniej, niż rzecz trzyma się ziemi, w końcu ustępuje */ const Fp = K.pch ? this.pchnij(nx, nz) : 0; if (Fp > K.pch * (o.k || 1)) { o.nap = (o.nap || 0) + (this.dtk || 1 / 60) * Math.min(3, Fp / (K.pch * (o.k || 1))); if (o.nap > .3) { o.off = true; this.world.smash?.(o, px, pz, vx - nx * .6, vz - nz * .6, Math.max(1, vn), S.hw); return true; } } /* nie złamała się: odkształca się, kruszy i słabnie */ if (vn > 1.2 && K.mec) { const cz = .5 * S.m * vn * vn / (K.E * (o.k || 1)); if (cz > .06) o.k = (o.k || 1) * (1 - K.mec * Math.min(1, cz)); } this.mk = { ...K, o }; return false; }
    const v2 = Math.sqrt(vn * vn - 2 * K.E * (o.k || 1) / S.m), dv = vn - v2, /* zniszczenia liczone z energii złamania, a prędkość zabiera jeszcze gięcie i rozpędzenie rozbitego przedmiotu */ v3 = Math.sqrt(Math.max(vn * vn * .06, vn * vn - 3.2 * K.E * (o.k || 1) / S.m)) * S.m / (S.m + .75 * Math.min(K.kg, 600)), dz = vn - v3, rn = rz * nx - rx * nz; this.u += (c * nx - s * nz) * dz; this.v += (s * nx + c * nz) * dz; this.w -= clamp(rn * dv * S.m / S.iz * .3, -.9, .9); const d = Math.min(9, dv + Math.min(2.2, Math.sqrt(K.kg) * vn * .012)); this.hit = Math.max(this.hit, Math.min(1, d / 6)); this.hitV = Math.max(this.hitV || 0, d); if (d > .4) { this.dmg.hitAt(this, px, pz, nx, nz, d); this.onHit?.(px, pz, nx, nz, d); }
    o.off = true; this.world.smash?.(o, px, pz, vx, vz, vn, S.hw); return true;
  }
  /* siła, z jaką auto pcha przeszkodę bez rozpędu: moment na pierwszym biegu, najwyżej tyle, ile utrzymają opony */
  pchnij(nx, nz) {
    const S = this.sp, f = (Math.cos(this.yaw) * nx - Math.sin(this.yaw) * nz) * (this.gear < 0 ? 1 : -1); if (f < .3 || !(this.thr > .05) || !this.gear || this.pw === 0) return 0;
    const M = S.T(S.red * .45) * S.pw * (S.gears[0] || 1) * S.fd * .9 / S.r, W = this.wh, os = S.drive === 'f' ? W[0].fz + W[1].fz : S.drive === 'r' ? W[2].fz + W[3].fz : S.m * G; return Math.min(M * this.thr, os * (W[0].mu + W[3].mu) * .46) * f;
  }
  /* Krzaki i żywopłoty nie są ścianą. Łodygi gną się z określoną siłą, kładą się pod autem i dalej prawie nie trzymają. Im szybciej, tym mocniej biją w karoserię, ale zabierają tylko pracę potrzebną do położenia rośliny */
  brnij(o, K, px, pz) {
    const v = Math.hypot(this.u, this.v), dt = this.dtk || 1 / 60, S = this.sp; let P = o, k = 'pol'; if (!o.t) { /* długi żywopłot kładzie się tylko tam, gdzie wjechało auto */ const L = Math.hypot(o.x1 - o.x0, o.z1 - o.z0) || 1; P = o.pola ||= {}; k = Math.round(((px - o.x0) * (o.x1 - o.x0) + (pz - o.z0) * (o.z1 - o.z0)) / L / 1.2); }
    const p = P[k] || 0, F = K.gest * (o.k || 1) * (S.hw / .9) * (1 - .8 * p) * (1 + v * v / 260); this.zar = (this.zar || 0) + F;
    if (v > .05 && p < 1) { const n = P[k] = Math.min(1, p + v * dt / K.dlu); if (n - (o.wid?.[k] || 0) > .07 || n === 1) { (o.wid ||= {})[k] = n; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); const dx = (c * this.u + s * this.v) / v, dz = (-s * this.u + c * this.v) / v; let hx = px, hz = pz; if (!o.t) { /* środek wyłomu: tam, gdzie oś auta przecina żywopłot */ const nx = o.z1 - o.z0, nz = o.x0 - o.x1, vn = dx * nx + dz * nz; if (Math.abs(vn) > .35 * Math.hypot(nx, nz)) { const d = ((o.x0 - this.x) * nx + (o.z0 - this.z) * nz) / vn; if (Math.abs(d) < S.hl + 2) { hx = this.x + dx * d; hz = this.z + dz * d; } } } this.world.poloz?.(o, hx, hz, dx, dz, n, S.hw); } if (!p && v > 13) this.dmg.hitAt(this, px, pz, -Math.cos(this.yaw) * Math.sign(this.u), Math.sin(this.yaw) * Math.sign(this.u), Math.min(2.6, 1.6 + (v - 13) * .05)); }
    if (v > .8 && !(o.szel > (this.zegK || 0))) { o.szel = (this.zegK || 0) + .28; this.world.szelest?.(o, px, pz, v * (1 - .5 * p)); } return true;
  }
  /* wspólny opór wszystkich roślin naraz: przód auta ma jedną szerokość, więc gęstwina nie trzyma mocniej niż kilka krzaków */
  zarosla(dt) { const v = Math.hypot(this.u, this.v), F = Math.min(this.zar || 0, (2600 + v * v * 9) * this.sp.hw / .9); this.zar = 0; if (F <= 0 || v < 1e-3) return; const k = Math.min(1, F / this.sp.m * dt / v); this.u *= 1 - k; this.v *= 1 - k; this.w *= 1 - k * .6; }
  collide() { this.zderzaj(); if (this.zar) this.zarosla(this.dtk || 1 / 60); }
  zderzaj() {
    const S = this.sp, sk = this.dmg.on ? this.dmg.skrot : [0, 0], L = S.hl - (sk[0] + sk[1]) / 2, B = S.hw, cx = (sk[1] - sk[0]) / 2, list = this.world.query(this.x, this.z, L + 1.5, this._q ||= [], this.gy);
    for (const o of list) {
      if (o.off) continue; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), loc = (x, z) => { x -= this.x; z -= this.z; return [c * x - s * z - cx, s * x + c * z]; }, wrl = (x, y) => { x += cx; return [this.x + c * x + s * y, this.z - s * x + c * y]; };
      if (o.t) { if (this.thin && o.r < .35) continue; const [x, y] = loc(o.x, o.z), qx = clamp(x, -L, L), qy = clamp(y, -B, B), dx = qx - x, dy = qy - y, d = Math.hypot(dx, dy); if (d >= o.r) continue; if (d > 1e-4) { const n = [dx / d, dy / d], p = wrl(qx, qy); if (BR[o.br]?.gest && this.brnij(o, BR[o.br], p[0], p[1])) continue; if (o.br && this.smash(o, p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1])) continue; this.impulse(p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1], o.r - d); } else { const ex = L - Math.abs(x), ey = B - Math.abs(y), n = ex < ey ? [-Math.sign(x), 0] : [0, -Math.sign(y)], p = wrl(x, y); if (BR[o.br]?.gest && this.brnij(o, BR[o.br], p[0], p[1])) continue; if (o.br && this.smash(o, p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1])) continue; this.impulse(p[0], p[1], c * n[0] + s * n[1], -s * n[0] + c * n[1], Math.min(ex, ey) + o.r); } continue; }
      let [ax, ay] = loc(o.x0, o.z0), [bx, by] = loc(o.x1, o.z1), t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay; let ok = true;
      for (const [p, q] of [[-dx, ax + L], [dx, L - ax], [-dy, ay + B], [dy, B - ay]]) { if (Math.abs(p) < 1e-9) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } } if (!ok || t0 >= t1) continue;
      const len = Math.hypot(dx, dy) || 1; let nx = -dy / len, ny = dx / len, dist = -(ax * nx + ay * ny); if (dist < 0) { nx = -nx; ny = -ny; dist = -dist; } const ext = L * Math.abs(nx) + B * Math.abs(ny); let depth = ext - dist; const mx = ax + dx * (t0 + t1) / 2, my = ay + dy * (t0 + t1) / 2;
      /* najkrótsza droga wyjścia: prostopadle do ściany albo wzdłuż osi auta (koniec ściany) */
      const x1 = Math.max(ax, bx) + L, x2 = L - Math.min(ax, bx), y1 = Math.max(ay, by) + B, y2 = B - Math.min(ay, by), ex = Math.min(x1, x2), ey = Math.min(y1, y2);
      if (Math.min(ex, ey) < depth) { if (ex < ey) { depth = ex; nx = x1 < x2 ? 1 : -1; ny = 0; } else { depth = ey; nx = 0; ny = y1 < y2 ? 1 : -1; } } if (depth <= 0) continue; const p = wrl(mx, my); if (BR[o.br]?.gest && this.brnij(o, BR[o.br], p[0], p[1])) continue; if (o.off || o.br && this.smash(o, p[0], p[1], c * nx + s * ny, -s * nx + c * ny)) continue; this.impulse(p[0], p[1], c * nx + s * ny, -s * nx + c * ny, Math.min(depth, .5));
    }
  }
}
/* prostokąt–prostokąt: zwraca [głębokość, nx, nz (od B do A), px, pz] albo null */
export function obb(a, b) {
  const ca = Math.cos(a.yaw), sa = Math.sin(a.yaw), cb = Math.cos(b.yaw), sb = Math.sin(b.yaw);
  const dx = a.x - b.x, dz = a.z - b.z;
  let best = 1e9, nx = 0, nz = 0;
  // Cztery osie bez tymczasowych tablic wektorów na każdą parę aut.
  for (let i = 0; i < 4; i++) {
    const c = i < 2 ? ca : cb, s = i < 2 ? sa : sb;
    const x = i & 1 ? s : c, z = i & 1 ? c : -s;
    const ra = a.hl * Math.abs(ca * x - sa * z) + a.hw * Math.abs(sa * x + ca * z);
    const rb = b.hl * Math.abs(cb * x - sb * z) + b.hw * Math.abs(sb * x + cb * z);
    const d = dx * x + dz * z, o = ra + rb - Math.abs(d);
    if (o <= 0) return null;
    if (o < best) {
      best = o;
      const znak = d < 0 ? -1 : 1;
      nx = x * znak;
      nz = z * znak;
    }
  }
  let px = 0, pz = 0, n = 0;
  for (let i = 0; i < 2; i++) {
    const p = i ? b : a, q = i ? a : b;
    const c = i ? cb : ca, s = i ? sb : sa, c2 = i ? ca : cb, s2 = i ? sa : sb;
    for (let j = 0; j < 4; j++) {
      const u = j < 2 ? 1 : -1, v = j & 1 ? -1 : 1;
      const x = p.x + c * p.hl * u + s * p.hw * v, z = p.z - s * p.hl * u + c * p.hw * v;
      const X = x - q.x, Z = z - q.z;
      if (Math.abs(c2 * X - s2 * Z) < q.hl + .05 && Math.abs(s2 * X + c2 * Z) < q.hw + .05) {
        px += x; pz += z; n++;
      }
    }
  }
  return [best, nx, nz, n ? px / n : (a.x + b.x) / 2, n ? pz / n : (a.z + b.z) / 2];
}
