# Piotrków: jazda po mieście

Symulator całego Piotrkowa Trybunalskiego: samochody, autobusy MZK, pociągi, samolot i śmigłowiec oraz spacer pieszo. Działa w przeglądarce na komputerze i na iPhonie. Po dodaniu do ekranu początkowego odwiedzone już części miasta działają także bez internetu.

- **Punkt startu**: gotowe miejsca w menu albo dowolny punkt na mapie miasta (wyszukiwarka ulic, pinezka, „Start tutaj”)
- **Dworzec i wieża ciśnień**: można wejść do hali, na perony i na szczyt wieży (zwiedzanie 17:00–21:00)
- **MZK**: trasy i przystanki linii 0–10; można prowadzić autobus albo wsiąść jako pasażer
- **Kolej i lotnisko**: pociągi, przejazdy z rogatkami, lekki samolot i śmigłowiec

- `src/`: kod gry, `tools/publikuj.sh` buduje `app.js` i wersję w `sw.js` (wymaga `npm install` w `tools/`)
- `data/c/`: kafle miasta 400 × 400 m, doczytywane w czasie jazdy
- `tools/world.py`: buduje miasto z danych mapy, `tools/daleki.py`: dalekie tło i mapa, `tools/fizyka.sh`: pomiary modelu jazdy
- Dane mapy: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, GUGiK. Postacie: Microsoft Rocketbox (MIT). Drzewa: ez-tree (MIT). Asfalt: Poly Haven (CC0). three.js (MIT). Czcionka Saira (OFL).

Obrysy budynków i układ ulic pochodzą z mapy. Elewacje, ogrodzenia i zieleń są odtworzone w przybliżeniu. Rozkład pociągów jest umowny, a układ klatki schodowej wieży odtworzony z opisów, bez planów. Trasy MZK opracowano na podstawie rozkładu z rozklad.mzk.piotrkow.pl.
