// Ciągły szum jednowymiarowy dla kamery i drobnych ruchów modelu
/* gładki szum bez powtórzeń: każda oś ma własny przebieg, a ziarno losuje się przy każdym locie. Zastępuje sumy sinusów, które po chwili wyglądały jak ta sama animacja */
const los = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
export const szum1 = (t, k) => { const i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return los(i, k) * (1 - u) + los(i + 1, k) * u; };
