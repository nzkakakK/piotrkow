# Piotrków: jazda po mieście

Symulator całego Piotrkowa Trybunalskiego: samochody, autobusy MZK, pociągi, samolot i śmigłowiec oraz spacer pieszo. Działa w przeglądarce na komputerze, na klawiaturze z myszą albo na padzie. Odwiedzone już części miasta działają także bez internetu.

- **Punkt startu**: gotowe miejsca w menu albo dowolny punkt na mapie miasta (wyszukiwarka ulic, pinezka, „Start tutaj”)
- **Dworzec i wieża ciśnień**: można wejść do hali, na perony i na szczyt wieży (zwiedzanie 17:00–21:00). W hali: kasy z czekaniem na pociąg, kiosk, automat, skrytki, zapowiedzi, a przed dworcem postój taksówek
- **Focus Mall**: dwa piętra sklepów z zakupami, ruchome schody, winda, strefa restauracji, sala kinowa i czteropoziomowy parking z rampami, myjnią i lakiernią
- **McDonald's**: sala z kasami i kioskami oraz przejazd McDrive (tablica z menu, okienko odbioru)
- **MZK**: trasy i kolejność przystanków linii 0–10 z rozkładu ważnego od 29.12.2026 (jeden wariant na kierunek), autobusy w barwach miasta z wyświetlaczem linii, wiaty i słupki z nazwą i numerami linii; można prowadzić autobus albo wsiąść jako pasażer
- **Woda**: 27 zbiorników z dnem, roślinami i rybami. Da się pływać, nurkować (Q albo „Nurkuj”), wypłynąć kajakiem lub rowerem wodnym i odszukać przedmioty leżące na dnie
- **Teren**: miasto ma prawdziwe wzniesienia i spadki
- **Zniszczenia**: płoty, znaki, latarnie, sygnalizatory, hydranty, wiaty, murki i cieńsze drzewa łamią się zależnie od masy i prędkości auta; budynki i grube drzewa zostają
- **Komenda policji (Szkolna 30/38)**: wejście przez niski budynek z dyżurką i salą odpraw, dalej wewnętrzne przejście do jedenastokondygnacyjnego biurowca ze schodami, windą i biurami. Układ pomieszczeń i wydziały na piętrach są umowne
- **Kolej i lotnisko**: pociągi, przejazdy z rogatkami, lekki samolot i śmigłowiec

- `src/`: kod gry, `tools/publikuj.sh` buduje `app.js` i wersję w `sw.js` (wymaga `npm install` w `tools/`)
- `data/c/`: kafle miasta 400 × 400 m, doczytywane w czasie jazdy
- `src/drogi.js`: organizacja ruchu (skrzyżowania, fazy świateł, pierwszeństwo, linie zatrzymania), `src/traffic.js`: auta, `src/peds.js`: piesi, `sh tools/ruch.sh [miejsce] [1]`: test ruchu bez grafiki (czerwone światła, styki, zatory)
- `src/mzk.js`: autobusy, `src/przystanki.js`: tabliczki i wyświetlacze, `sh tools/linie.sh`: przejazd wszystkich tras bez grafiki (obsłużone przystanki, przerwy w trasie)
- Licznik FPS: klawisz F3 albo menu; tam też skala obrazu
- `src/galeria.js`: galeria handlowa z parkingiem, `src/mcd.js`: McDonald's, `src/miejsca.js`: okno zakupów i skutki (ubrania, jedzenie, taksówka, pociągi). Rozmieszczenie sklepów jest przybliżone
- `src/szkody.js`: zniszczenia aut (strefy wgnieceń, silnik, zawieszenie, opony, gięcie blach w shaderze, odpryski), `sh tools/szkody.sh`: pomiar wpływu uszkodzeń i zderzeń
- `tools/world.py`: buduje miasto z danych mapy, `tools/daleki.py`: dalekie tło i mapa, `tools/fizyka.sh`: pomiary modelu jazdy
- `tools/obiekty.py`: osobne modele charakterystycznych budynków (urząd, straż, policja, sąd, szkoły, kościoły, Mediateka, pływalnia i inne), `tools/miejsca.py`: Bugaj, parki, pomniki, stadion, place po wyburzeniach, `tools/bryly.py`: wspólne klocki geometrii
- `tools/centrum.txt`: ręczny przegląd centrum (typ, liczba pięter i dach 1870 budynków oraz lista nieistniejących), czytany przez `world.py`
- `tools/miasto.txt`: to samo dla reszty miasta (ok. 15 tys. budynków; mniejsze z automatycznego odczytu koloru dachu, większe przejrzane pojedynczo), `tools/szyldy.txt`: nazwy na budynkach, `tools/drzewa.py`: położenie i wysokość drzew, `tools/adresy.py`: spis adresów do wyszukiwarki, `tools/granice.json`: zasięg mapy
- Tryb roboczy (DEV): w menu przycisk teleportu; na mapie można wyszukać adres albo wskazać punkt i przenieść się tam od razu. Tryb ducha (klawisz G albo przycisk „Duch”): swobodny lot przez ściany i pod wodą, Shift przyspiesza, kółko myszy zmienia prędkość
- `src/woda.js`: tafla, dno, rośliny, ryby i znaleziska, `tools/dno.py`: głębokość zbiorników (oszacowana z odległości od brzegu, nie z pomiarów), `src/gracz.js`: skok, pływanie, nurkowanie, łódki, `src/ruchy.js`: ruchy postaci liczone w kodzie
- `src/teren.js`, `tools/relief.py`: ukształtowanie terenu
- `src/niszcz.js`: łamanie otoczenia; tabela `BR` w `src/szkody.js` określa wytrzymałość, masę i odpryski każdego rodzaju obiektu
- `src/obraz.js`: potok obrazu na PC (jakość wysoka i ultra): cieniowanie zakamarków, blask, smugi słońca, odbicia na mokrej jezdni i barwy jak z aparatu
- `src/faktura.js`: drobna faktura asfaltu, tynku i betonu (wysokość i pochylenie) na PC
- `src/materialy.js`: materiały ze zdjęć (Poly Haven, licencja CC0) w `assets/mat_d.webp` i `assets/mat_n.webp`: asfalt, kostka, bruk, trawa, tynk, cegła, dachówka, kora
- `src/neon.js`: kolorowe światło szyldów, witryn i świateł aut padające na ulicę i ściany
- `src/mysz.js`: sterowanie myszą z przechwyconym kursorem
- `src/drobiazgi.js`: opadłe liście, pyłki, świetliki; `src/pad.js`: wibracje i menu na padzie
- `src/komenda.js`: komenda z wnętrzem; `src/szlabany.js`, `tools/szlabany.py`: szlabany z mapy i wspólne łamane ramię rogatek
- `tools/osiedle.py`: szeregówki na ul. Liściastej
- `tools/pietra.txt`, `tools/dodane.json`: liczba kondygnacji z ewidencji budynków i obrysy budynków, których brakowało na mapie
- Dane mapy: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, GUGiK (EGiB, BDOT10k: liczba kondygnacji, przez budynki.openstreetmap.org.pl). Drzewa: mapa wysokości koron, © Meta i World Resources Institute (CC BY 4.0), przetworzona. Adresy: GUGiK, przez Overture Maps. Wysokości terenu: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved; dane przetworzone. Postacie: Microsoft Rocketbox (MIT). three.js (MIT). Czcionki Saira i Rowdies (OFL).

Gra jest robiona pod komputer z kartą 4 GB, klawiaturę z myszą i pada. Na jakości wysokiej i ultra: realistyczne materiały, mocne światło świtu i zachodu, warstwowa mgła i kolorowa noc. Niska i średnia zostają dla słabszych komputerów. `tools/vehicles.mjs` buduje 21 typów pojazdów, `tools/people.cjs` składa 32 postacie ze wspólnym zapisem ruchu, a `tools/ludzie.py` ich atlas ubrań. Szyldy, markizy, włazy i małą architekturę układa w trakcie gry `src/detale.js`, psy i gołębie `src/zwierzeta.js`, kabiny aut `src/kabina.js`.

Obrysy budynków i układ ulic pochodzą z mapy. Elewacje, ogrodzenia i zieleń są odtworzone w przybliżeniu. Rozkład pociągów jest umowny, a układ klatki schodowej wieży odtworzony z opisów, bez planów. Trasy MZK opracowano na podstawie rozkładu z rozklad.mzk.piotrkow.pl.
