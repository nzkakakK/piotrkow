// Trymer Puchacza: zielony suwak po lewej stronie kabiny, połączony z klapką na sterze wysokości. Nie ma na nim prędkości: pilot ustawia nos drążkiem, a potem przesuwa suwak, aż z drążka zejdzie siła.
// Prędkość, którą szybowiec wtedy trzyma, zależy od masy i wyważenia. Zakres [D] z instrukcji: lekki pilot solo 59-150 km/h, ciężka załoga 78-215 km/h.
import { clamp } from './wek.js';
/* skrajne położenia i środek klapki (w jednostkach steru): dobrane tak, że z tablicy niżej wychodzą zakresy z instrukcji */
let TYL = -.62, SR = -.12, PRZOD = .39, START = [.5, 0], KM = 1, M0 = 0; /* KM: o ile razy szybciej leci cięższy szybowiec przy tej samej klapce */
/* suwak -1 (na ogon, wolniej) .. 0 (neutralnie) .. 1 (na nos, szybciej) <-> wychylenie klapki */
export const klapka = s => s < 0 ? SR + s * (SR - TYL) : SR + s * (PRZOD - SR);
export const suwak = k => clamp(k < SR ? (k - SR) / (SR - TYL) : (k - SR) / (PRZOD - SR), -1, 1);
/* położenie do startu [D]: solo „na nos”, dwie osoby „neutralnie” */
export const naStart = zal => (zal[0] > 0) + (zal[1] > 0) < 2 ? START[0] : START[1];
/* lot ustalony w silniku: klapka, przy której szybowiec leci sam (wiersz: środek ciężkości w % cięciwy, kolumna: km/h) */
let V = [60, 70, 80, 90, 100, 115, 130, 150, 180, 215], C = [24.4, 27.5, 30.1, 32.0, 34.8, 36.9, 38.7, 41.6], T = [[-1.9, -1.063, -.616, -.376, -.226, -.085, .004, .136, .255, .334], [-1.6, -.876, -.499, -.292, -.162, -.039, .066, .182, .287, .357], [-1.108, -.546, -.295, -.148, -.053, .066, .169, .259, .340, .394], [-1.2, -.606, -.326, -.167, -.066, .053, .160, .253, .336, .392], [-1.05, -.529, -.270, -.124, -.032, .098, .196, .281, .356, .405], [-.630, -.280, -.111, -.011, .095, .208, .280, .342, .398, .434], [-.546, -.227, -.073, .032, .137, .240, .306, .362, .411, .443], [-.388, -.131, -.004, .124, .212, .296, .349, .394, .433, .459]];
const odc = (A, v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return [i, clamp((v - A[i]) / (A[i + 1] - A[i]), 0, 1)]; };
export function trymNa(kmh, proc = 32) { const [i, a] = odc(V, kmh / KM), [j, b] = odc(C, proc), w = k => T[k][i] + (T[k][i + 1] - T[k][i]) * a; return w(j) + (w(j + 1) - w(j)) * b; }
/* wysunięte hamulce obniżają prędkość, którą trzyma trymer (pomiar: przyrzady.mjs) */ export const zHamulcem = (v, ham) => v - ham * Math.max(0, v - 70) * .38;
export function trymV(trym, proc = 32) { let a = V[0], b = V[V.length - 1]; proc ??= 32; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (trymNa(m * KM, proc) < trym) a = m; else b = m; } return (a + b) / 2 * KM; }

/* inny typ szybowca: własna tabela i skrajne położenia; null wraca do Puchacza */
const PUCH = { tyl: TYL, sr: SR, przod: PRZOD, start: START, V, C, T };
export function ustawTrymer(q) { q ||= PUCH; TYL = q.tyl; SR = q.sr; PRZOD = q.przod; START = q.start; V = q.V; C = q.C; T = q.T; M0 = q.m || 0; KM = 1; }
/* masa w locie, np. po zrzuceniu wody. Tabela Puchacza ma masę wliczoną w wyważenie */ export function masaTrymera(m) { KM = M0 ? Math.sqrt(m / M0) : 1; }
