# Piotrków: jazda po mieście

Symulator całego Piotrkowa Trybunalskiego: samochody, autobusy MZK, pociągi, samolot i śmigłowiec oraz spacer pieszo. Działa w przeglądarce na komputerze i na iPhonie. Po dodaniu do ekranu początkowego odwiedzone już części miasta działają także bez internetu.

- **Punkt startu**: gotowe miejsca w menu albo dowolny punkt na mapie miasta (wyszukiwarka ulic, pinezka, „Start tutaj”)
- **Dworzec i wieża ciśnień**: można wejść do hali, na perony i na szczyt wieży (zwiedzanie 17:00–21:00). W hali: kasy z czekaniem na pociąg, kiosk, automat, skrytki, zapowiedzi, a przed dworcem postój taksówek
- **Focus Mall**: dwa piętra sklepów z zakupami, ruchome schody, winda, strefa restauracji, sala kinowa i czteropoziomowy parking z rampami, myjnią i lakiernią
- **McDonald's**: sala z kasami i kioskami oraz przejazd McDrive (tablica z menu, okienko odbioru)
- **MZK**: trasy i przystanki linii 0–10; można prowadzić autobus albo wsiąść jako pasażer
- **Kolej i lotnisko**: pociągi, przejazdy z rogatkami, lekki samolot i śmigłowiec

- `src/`: kod gry, `tools/publikuj.sh` buduje `app.js` i wersję w `sw.js` (wymaga `npm install` w `tools/`)
- `data/c/`: kafle miasta 400 × 400 m, doczytywane w czasie jazdy
- `src/drogi.js`: organizacja ruchu (skrzyżowania, fazy świateł, pierwszeństwo, linie zatrzymania), `src/traffic.js`: auta, `src/peds.js`: piesi, `sh tools/ruch.sh [miejsce] [1]`: test ruchu bez grafiki (czerwone światła, styki, zatory)
- `src/galeria.js`: galeria handlowa z parkingiem, `src/mcd.js`: McDonald's, `src/miejsca.js`: okno zakupów i skutki (ubrania, jedzenie, taksówka, pociągi). Rozmieszczenie sklepów jest przybliżone
- `src/szkody.js`: zniszczenia aut (strefy wgnieceń, silnik, zawieszenie, opony, gięcie blach w shaderze, odpryski), `sh tools/szkody.sh`: pomiar wpływu uszkodzeń i zderzeń
- `tools/world.py`: buduje miasto z danych mapy, `tools/daleki.py`: dalekie tło i mapa, `tools/fizyka.sh`: pomiary modelu jazdy
- `tools/obiekty.py`: osobne modele charakterystycznych budynków (urząd, straż, policja, sąd, szkoły, kościoły, Mediateka, pływalnia i inne), `tools/miejsca.py`: Bugaj, parki, pomniki, stadion, place po wyburzeniach, `tools/bryly.py`: wspólne klocki geometrii
- `tools/centrum.txt`: ręczny przegląd centrum (typ, liczba pięter i dach 1870 budynków oraz lista nieistniejących), czytany przez `world.py`
- `tools/miasto.txt`: to samo dla reszty miasta (ok. 15 tys. budynków; mniejsze z automatycznego odczytu koloru dachu, większe przejrzane pojedynczo), `tools/szyldy.txt`: nazwy na budynkach, `tools/drzewa.py`: położenie i wysokość drzew, `tools/adresy.py`: spis adresów do wyszukiwarki, `tools/granice.json`: zasięg mapy
- Tryb roboczy (DEV): w menu przycisk teleportu; na mapie można wyszukać adres albo wskazać punkt i przenieść się tam od razu
- `tools/pietra.txt`, `tools/dodane.json`: liczba kondygnacji z ewidencji budynków i obrysy budynków, których brakowało na mapie
- Dane mapy: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, GUGiK (EGiB, BDOT10k: liczba kondygnacji, przez budynki.openstreetmap.org.pl). Drzewa: mapa wysokości koron, © Meta i World Resources Institute (CC BY 4.0), przetworzona. Adresy: GUGiK, przez Overture Maps. Postacie: Microsoft Rocketbox (MIT). three.js (MIT). Czcionki Saira i Rowdies (OFL).

Grafika jest celowo prosta: kanciaste bryły, małe pikselowe tekstury, malowane niebo i warstwowa mgła, żeby gra działała płynnie na telefonie. `tools/vehicles.mjs` buduje 21 typów pojazdów, `tools/people.cjs` składa 32 postacie ze wspólnym zapisem ruchu, a `tools/ludzie.py` ich atlas ubrań. Szyldy, markizy, włazy i małą architekturę układa w trakcie gry `src/detale.js`, psy i gołębie `src/zwierzeta.js`, kabiny aut `src/kabina.js`.

Obrysy budynków i układ ulic pochodzą z mapy. Elewacje, ogrodzenia i zieleń są odtworzone w przybliżeniu. Rozkład pociągów jest umowny, a układ klatki schodowej wieży odtworzony z opisów, bez planów. Trasy MZK opracowano na podstawie rozkładu z rozklad.mzk.piotrkow.pl.
