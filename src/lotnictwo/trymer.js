// Trymer nastawia się na prędkość: przy jakiej szybowiec leci sam, gdy puścisz drążek. Tablica pochodzi z lotów ustalonych w silniku (wiersz: środek ciężkości w % cięciwy, kolumna: km/h).
import { clamp } from './wek.js';
const V = [70, 75, 80, 90, 100, 115, 130, 150], C = [30.4, 35.7, 40.8, 46.7], T = [[-.735, -.561, -.428, -.243, -.124, -.011, .105, .212], [-.457, -.329, -.232, -.097, -.011, .125, .218, .297], [-.169, -.090, -.031, .090, .184, .276, .334, .383], [.014, .105, .175, .270, .330, .386, .420, .448]];
const odc = (A, v) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return [i, clamp((v - A[i]) / (A[i + 1] - A[i]), 0, 1)]; };
/* poza ten zakres trymer nie wychodzi. Dawniej 3 s trzymania klawisza dawały pełne wychylenie: szybowiec robił pętle do dołu i nabierał ponad 300 km/h, a drążek nie miał już siły go wyprowadzić */
export const ZAKR = [75, 140], SRODEK = 92;
export function trymNa(kmh, proc = 35.7) { const [i, a] = odc(V, kmh), [j, b] = odc(C, proc), w = k => T[k][i] + (T[k][i + 1] - T[k][i]) * a; return w(j) + (w(j + 1) - w(j)) * b; }
export function trymV(trym, proc = 35.7) { let a = V[0], b = V[V.length - 1]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (trymNa(m, proc) < trym) a = m; else b = m; } return (a + b) / 2; }
