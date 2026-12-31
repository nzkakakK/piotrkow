// Jedna ściana na przebieg. Faza narasta przyrostowo, więc ruszenie
// po postoju nie przestawia nagle wagi trwającego przejścia.
export class RytmOdbic {
  odstep = 3;
  klatka = 0;
  odMalowania = 0;
  faza = 0;
  postoj = false;

  zacznij(predkosc) {
    // Histereza 43–54 km/h zapobiega ciągłym zmianom w ruchu miejskim.
    if (predkosc >= 15) this.odstep = 2;
    else if (predkosc <= 12) this.odstep = 3;
    this.postoj = Math.abs(predkosc) < .25;
    this.klatka = this.odMalowania = this.faza = 0;
  }

  krok(dalekiCien, predkosc = 0, dt = 1/60) {
    this.klatka++;
    // Limit jednej ściany na klatkę. Nie nadrabiaj długiej pauzy serią odświeżeń.
    const krok=Math.max(0,Math.min(1.5,dt*60));
    this.odMalowania+=krok;
    if (this.postoj && Math.abs(predkosc) > .6) this.postoj = false;
    this.faza = Math.min(1, this.faza + krok / (6 * this.odstep));
    // Na postoju poprzednia mapa może się wygasić wcześniej. Zostają
    // zmiany świateł i pogody, więc nadal odświeżamy wszystkie ściany.
    const okres = this.postoj ? 6 : this.odstep;
    if (dalekiCien || this.odMalowania+1e-6 < okres) return false;
    this.odMalowania = Math.max(0, Math.min(krok, this.odMalowania-okres));
    return true;
  }

  get waga() {
    const t = Math.min(1, this.faza + .5 / (6 * this.odstep));
    const a = .16;
    if (t < a) return t * t / (2 * a * (1 - a));
    if (t > 1 - a) return 1 - (1 - t) ** 2 / (2 * a * (1 - a));
    return (t - a / 2) / (1 - a);
  }
}
