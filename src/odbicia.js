// Jedna ściana na przebieg. Odstęp zmieniamy tylko przy wymianie całej mapy,
// aby przy przyspieszaniu nie urwać trwającego przejścia.
export class RytmOdbic {
  odstep = 3;
  klatka = 0;
  odMalowania = 0;

  zacznij(predkosc) {
    // Histereza 43–54 km/h zapobiega ciągłym zmianom w ruchu miejskim.
    if (predkosc >= 15) this.odstep = 2;
    else if (predkosc <= 12) this.odstep = 3;
    this.klatka = this.odMalowania = 0;
  }

  krok(dalekiCien) {
    this.klatka++;
    this.odMalowania++;
    if (dalekiCien || this.odMalowania < this.odstep) return false;
    this.odMalowania = 0;
    return true;
  }

  get waga() {
    // Pół klatki po obu stronach wymiany. Łagodne końce i stałe tempo w środku.
    const t = Math.min(1, (this.klatka + .5) / (6 * this.odstep));
    const a = .16;
    if (t < a) return t * t / (2 * a * (1 - a));
    if (t > 1 - a) return 1 - (1 - t) ** 2 / (2 * a * (1 - a));
    return (t - a / 2) / (1 - a);
  }
}
