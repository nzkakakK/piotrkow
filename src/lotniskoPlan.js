// Lotnisko Piotrków: plan budynków i terenu. Obrysy z mapy, wysokości i wygląd ze zdjęć właściciela (Google, 2023-2024). Jednostki: metry świata, x na wschód, z na południe
/* układ budynku: początek w północno-zachodnim narożniku, u wzdłuż ściany północnej, v na południe */
export const BUD = {
  h1: { o: [1516, 3473.8], a: .0536, L: 52.3, W: 16.8 }, h2: { o: [1574.9, 3477.2], a: .0384, L: 31.2, W: 22.3 }, h3: { o: [1614, 3478.7], a: .0555, L: 72.1, W: 16.3 }, h4: { o: [1694.8, 3483.8], a: .055, L: 40, W: 15.5 }, h5: { o: [1742.4, 3485.8], a: .0548, L: 32.9, W: 16.4 },
  stary: { o: [1435.5, 3530.9], a: .0394, L: 22.8, W: 40.5 }, aneks: { o: [1434.3, 3575.4], a: .03, L: 19.8, W: 14 }, luk: { o: [1460.4, 3499.4], a: .067, L: 13.4, W: 10.7 }, czerw: { o: [1439.5, 3676.2], a: .0335, L: 14.9, W: 25.3 },
  sfn: { o: [1430, 3739.4], a: .0168, L: 29.7, W: 36.3 }, sfs: { o: [1424.7, 3795.6], a: .2566, L: 35.46, W: 35.4 }, aero: { o: [1444.6, 3611.7], a: .0337, L: 11.7, W: 44.6 }, akad: { o: [2208.9, 3402.3], a: .0979, L: 21.9, W: 48.2 } };
export const naSwiat = (b, u, v) => [b.o[0] + u * Math.cos(b.a) - v * Math.sin(b.a), b.o[1] + u * Math.sin(b.a) + v * Math.cos(b.a)], doBud = (b, x, z) => { const X = x - b.o[0], Z = z - b.o[1], c = Math.cos(b.a), s = Math.sin(b.a); return [X * c + Z * s, -X * s + Z * c]; };
const pr = (b, d = .6) => [[-d, -d], [b.L + d, -d], [b.L + d, b.W + d], [-d, b.W + d]].map(q => naSwiat(b, ...q));
/* zaokrąglony przód akademii */
export const PRZOD = [[2204.2, 3450.3], [2202.4, 3450.2], [2202.5, 3454.3], [2204.3, 3458.1], [2207.8, 3460.9], [2212, 3462], [2215.5, 3462.4], [2219.9, 3462.1], [2223.5, 3460], [2226, 3456.7], [2227.1, 3452.5], [2226, 3452.4]];
export const AERO2 = [[-4.9, 25.5], [0, 25.5], [0, 45], [-4.9, 45]].map(q => naSwiat(BUD.aero, ...q));
/* te obrysy zastępują budynki z kafli i z dalekiego planu */
export const OBRYSY = [...Object.values(BUD).map(b => pr(b)), PRZOD, AERO2];
/* teren lotniska w granicach ogrodzenia: trawa koszona, bez upraw */
export const POLE = [[1508, 3478], [1823, 3492], [1861, 3377], [1935, 3290], [2038, 3223], [2177, 3223], [2199, 3330], [2194, 3477], [2007, 3731], [1946, 4023], [1930, 4200], [1650, 4335], [1400, 4335], [1338, 4200], [1361, 3992], [1420, 3850], [1420, 3470]];
export const wPoly = (x, z, p) => { let w = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) w = !w; } return w; };
/* pas: s od progu południowego ku miastu, o w prawo od osi (na wschód) */
const LP = Math.hypot(501, 813), UX = 501 / LP, UZ = -813 / LP; export const naPasie = (s, o) => [1549 + UX * s - UZ * o, 4273 + UZ * s + UX * o];
/* zdjęcie z góry: piksele kadru -> świat */
export const Z1 = (x, y) => [1515.5 + (x - 632) / 5.22, 3474 + (y - 135) / 5.22];
const P = (...l) => l.map(q => Z1(...q));
/* nawierzchnie nakładane na podłoże: [obrys, barwa, rodzaj] .1 asfalt, .2 beton w płytach, .3 stary asfalt z łatami */
export const KOLO = [1560, 3536.5, 21];
export const PLYTY = [
  [P([345, 432], [420, 397], [585, 397], [600, 335], [742, 462], [762, 500], [592, 500], [582, 655], [345, 655]), '#8f8790', .3],
  [P([925, 262], [1110, 278], [1128, 345], [1165, 405], [1238, 452], [1238, 508], [760, 508], [745, 462], [862, 312]), '#a3a5aa', .1],
  [P([1143, 264], [1420, 276], [1412, 322], [1340, 360], [1270, 368], [1275, 420], [1312, 462], [1238, 462], [1236, 400], [1205, 360], [1160, 335], [1143, 292]), '#c9c5ba', .2],
  [P([1422, 276], [1780, 290], [1780, 400], [1410, 450]), '#d5cfbf', .2], [P([1810, 292], [1992, 300], [1990, 374], [1810, 398]), '#cfcabc', .2],
  [[[1466, 3735], [1489.5, 3737], [1488.5, 3782], [1470, 3842], [1455, 3838], [1464, 3806], [1420, 3794], [1424, 3779], [1462, 3778]], '#cdc8be', .2] ];
export const HELI = [1634.8, 3561];
/* ślady kół w trawie: [punkty, szerokość, siła] */
export const SLADY = [[[naPasie(4, -14), naPasie(8, -58), naPasie(26, -63), naPasie(350, -59), naPasie(700, -58), naPasie(868, -52)], 2.6, .9], [[naPasie(350, -59), naPasie(362, -12)], 2.4, .6], [[naPasie(40, 30), naPasie(300, 46), naPasie(620, 48), naPasie(900, 42)], 7, .5], [[naPasie(60, 74), naPasie(486, 88), naPasie(760, 84), naPasie(930, 60)], 2.4, .8],
  [P([1085, 525], [950, 690], [800, 850], [745, 1010]).concat([[1526, 3700], [1500, 3790], [1459, 3880], [1373, 4140], [1335, 4190]]), 2.6, .8], [P([1900, 455], [1700, 545], [1480, 612], [1000, 668]), 2.6, .7], [[[1373, 4140], [1420, 4180], [1500, 4215], naPasie(20, -14)], 2.4, .6]];
export const LAMPY = [[1612, 3502], [1690, 3503], [1738.5, 3505], [1571, 3497], [1476, 3571], [1462, 3737], [1464, 3800], [1462, 3664]];
