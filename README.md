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
- `tools/auta.py` (z `tools/glb.py`): zamienia modele GLB aut na `data/auta/*.bin.gz` (3 poziomy szczegółu, koła, wnętrze) i `assets/auta/*.webp` (tekstura, maska lakieru w kanale przezroczystości); `src/auta.js`: wczytanie, tablice, malowania służb, warianty i palety lakierów
- `src/rosliny.js`: zieleń miasta: łąki, pola, trawniki, drzewa, krzewy i pobocza dróg za miastem. Rośliny w `assets/rosliny.webp` upieczone z modeli Poly Haven (licencja CC0) skryptami z `tools/rosliny`
- `src/slady.js`: mapa odkształceń gruntu (koleiny, odciski butów, mokre ślady) i symulacja fal na wodzie
- `src/materialy.js`: materiały ze zdjęć (Poly Haven, licencja CC0) w `assets/mat/1024` (Wysoka) i `assets/mat/2048` (Ultra): asfalt, kostka, bruk, trawa, tynk, cegła, dachówka, kora, piasek plaży i śnieg; składa je `tools/materialy/zloz.py`
- `src/laguna.js`, `src/zegary.js`, `src/panel.js`: Laguna z pełnym modelem (`data/laguna_pc.bin.gz`), zegary i ekran skrzyni dla każdego typu auta, panel auta (klawisz K)
- `src/warsztat.js`: warsztat przy Kostromskiej 41: bramy, podnośniki, mechanicy, naprawy
- Silnik: odpala sam po wejściu do auta i po wciśnięciu gazu, gaśnie po wyjściu; klawisz E (albo panel auta) gasi i odpala go ręcznie
- `src/lot.js`: fizyka samolotu i śmigłowca, sprawdzian `sh tools/lot.sh`; `sh tools/stery.sh`: osiągi i prowadzenie wszystkich pojazdów; `sh tools/stery.sh kalibruj.mjs`: dobór silników i wersji (tabele KAT i WER w `src/physics.js`)
- `src/smigla.js`: dźwięk wirnika śmigłowca
- `src/tlo.js`, `assets/tlo`: dźwięki miasta (ptaki, świerszcze, tłum, dworzec, dzwony, psy) mieszane według miejsca, pory i pogody; `tools/dzwieki/tlo.py`
- `src/radio.js`, `src/radio.json`, `assets/radio`: stacje w aucie, utwory CC0 z Freesound (autorzy w `radio.json`), własny adres strumienia w ustawieniach; `tools/dzwieki/radio.py`
- `src/zapis.js`: zapisy gry (automatyczny, trzy miejsca, plik); `src/gospodarka.js`: pieniądze, paliwo, taryfikator mandatów, punkty karne, rozmowy; `src/wnetrza.js`: wnętrza lokali urządzane przy wejściu (pod miastem, y = -12)
- `src/natezenie.js`: ilu ludzi i ile aut według miejsca, godziny i pogody; `src/dymki.js`: wypowiedzi przechodniów
- `src/silniki.js`: dźwięk aut z nagrań (pętle przy stałych obrotach mieszane na bieżąco, turbo, elektryk, przejeżdżający ruch), `tools/dzwieki/petle.py` i `efekty.py`: wycinanie pętli z nagrań do `assets/dzwieki`. Nagrania: Freesound, licencja CC0, autorzy: escortmarius, goose278, keweldog, OBXJohn, producerdan, sound_catcher99, jackthemurray, YellowJacketStudios, Julien_Matthey, Breviceps, jessestephens, Dr. Macak, editboy23, chlund, rabbydaw, lucasfuchs, SamuelGremaud, rockittt, johnnydekk, TBolt930, Dmitry_mansurev64, Oscar_Patrick
- `src/physics.js`, tabela `KAT`: osiągi, hamowanie, przyczepność, przechyły i zwrotność każdego auta; po jej zmianie `tools/kalibruj.mjs` przelicza tabelę `KAL`
- `assets/menu`: zdjęcia miejsc i aut do menu i ekranu wczytywania, zrobione w samej grze
- Ludzie na PC: `data/people_pc.bin.gz` (`node tools/people.cjs <katalog> pc`) i `assets/ludzie` (`python3 tools/ludzie_pc.py <katalog>`), 55 osób z Microsoft Rocketbox (MIT)
- `src/neon.js`: kolorowe światło szyldów, witryn i świateł aut padające na ulicę i ściany
- `src/mysz.js`: sterowanie myszą z przechwyconym kursorem
- `src/drobiazgi.js`: opadłe liście, pyłki, świetliki; `src/pad.js`: wibracje i menu na padzie
- `src/komenda.js`: komenda z wnętrzem; `src/szlabany.js`, `tools/szlabany.py`: szlabany z mapy i wspólne łamane ramię rogatek
- `tools/osiedle.py`: szeregówki na ul. Liściastej
- `tools/pietra.txt`, `tools/dodane.json`: liczba kondygnacji z ewidencji budynków i obrysy budynków, których brakowało na mapie
- Modele aut: Sketchfab, CC BY 4.0, zmienione (uproszczone siatki, usunięte znaki marek, własne lakiery i tablice): [Opel Corsa](https://sketchfab.com/3d-models/opel-corsa-097c96ea47014f4bbcd56c8935a6f6a1), Polywolf; [Golf R32](https://sketchfab.com/3d-models/golf-r32-8171332b39be45e896a7fdf3c3e66354), Nick Broad; [low-poly Škoda Octavia RS 2020](https://sketchfab.com/3d-models/low-poly-skoda-octavia-rs-2020-d567807ce57e415ba9a1ffdf07e0cf5b), D_U; [Audi A4 (B5)](https://sketchfab.com/3d-models/audi-a4-b5-b5861ddefcb8478b858b3150aa44cd7f), MMC Works; [Audi A4 B5.5 Avant](https://sketchfab.com/3d-models/audi-a4-b55-avant-2f6aea1435bd4ad093146c019c8e0fb6), Tomaso; [Generic Sedan Car](https://sketchfab.com/3d-models/generic-sedan-car-58c33766470d46e7b2aed542650494e5), MMC Works; [Volvo V60 Polestar (2013)](https://sketchfab.com/3d-models/volvo-v60-polestar-2013-504ce39150fe49c7979f702d5f0f8580), Myedsu; [Dacia Duster Low Poly](https://sketchfab.com/3d-models/dacia-duster-low-poly-ea275644cd634593b6a97eacf0ede405), solid3DDD; [1996 Seat Ibiza](https://sketchfab.com/3d-models/1996-seat-ibiza-free-download-aca74285d9874785bff308c7c288f445), Ricy; [OPEL Astra GTC 2012](https://sketchfab.com/3d-models/opel-astra-gtc-2012-d76ad5a0495443eda24a9052565ef9a8), Comrade1280; [2014 Toyota Corolla E180 EU](https://sketchfab.com/3d-models/2014-toyota-corolla-e180-eu-with-interior-36f95efb0585464cae43a25a3b3392e8), Armored Wave; [VEHICLE - TESLA MODEL 3](https://sketchfab.com/3d-models/vehicle-tesla-model-3-43512c27667f412297bced6b9857a735), Thcyrax; [Polski Fiat (Fiat 126p)](https://sketchfab.com/3d-models/polski-fiat-fiat-126p-edc1b9d866484e048b4c54d917cca900), Martin Trafas; [2014 Fiat Ducato](https://sketchfab.com/3d-models/2014-fiat-ducato-8a651ad182414bb0a8b6c6d8d5bd7c01), razor24; [2011 Hyundai i30 FD](https://sketchfab.com/3d-models/2011-hyundai-i30-fd-036a13aefc3f48c5ba996aa2361b429e), D3NK; [Generic passenger car pack](https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5), Comrade1280
- Dane mapy: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, Mapillary (położenie znaków i barwy elewacji odczytane ze zdjęć, CC BY-SA 4.0; same zdjęcia nie są w repozytorium), GUGiK (EGiB, BDOT10k: liczba kondygnacji, przez budynki.openstreetmap.org.pl). Drzewa: mapa wysokości koron, © Meta i World Resources Institute (CC BY 4.0), przetworzona. Adresy: GUGiK, przez Overture Maps. Wysokości terenu: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved; dane przetworzone. Postacie: Microsoft Rocketbox (MIT). three.js (MIT). Czcionki Saira i Rowdies (OFL).

Gra jest robiona pod komputer z kartą 4 GB, klawiaturę z myszą i pada. Na jakości wysokiej i ultra: realistyczne materiały, mocne światło świtu i zachodu, warstwowa mgła i kolorowa noc. Niska i średnia zostają dla słabszych komputerów. `tools/vehicles.mjs` buduje 21 typów pojazdów, `tools/people.cjs` składa 32 postacie ze wspólnym zapisem ruchu, a `tools/ludzie.py` ich atlas ubrań. Szyldy, markizy, włazy i małą architekturę układa w trakcie gry `src/detale.js`, psy i gołębie `src/zwierzeta.js`, kabiny aut `src/kabina.js`.

Obrysy budynków i układ ulic pochodzą z mapy. Elewacje, ogrodzenia i zieleń są odtworzone w przybliżeniu. Rozkład pociągów jest umowny, a układ klatki schodowej wieży odtworzony z opisów, bez planów. Trasy MZK opracowano na podstawie rozkładu z rozklad.mzk.piotrkow.pl.

## Płynność

- `src/plynnosc.js` mierzy osobno czas karty graficznej i procesora. Gdy nie nadąża karta, spada rozdzielczość obrazu (do 60%) i sama wraca, gdy jest zapas. Gdy nie nadąża procesor, rzednie ruch na ulicach. Parametr `?fix` wyłącza regulację. F3 pokazuje oba czasy.
- Kafle miasta (`pump` w `src/world.js`), drzewa i modele przechodniów powstają porcjami po kilka milisekund na klatkę. Nowy obiekt wchodzi do sceny dopiero z gotową teksturą i shaderem.
- `rozgrzej()` w `src/main.js` przygotowuje shadery i tekstury najbliższej okolicy za ekranem wczytywania.

## Zdjęcia satelitarne i uliczne w budowaniu miasta

- `tools/zdjecia.py <katalog>/kom` pobiera po jednym zdjęciu na kafel. `tools/kafel.py` sprawdza na nich zieleń, place utwardzone i rzędy miejsc postojowych wzdłuż dróg osiedlowych. Zdjęcia służą tylko do obliczeń i nie trafiają do gry.
- Wysepki przy prawoskrętach powstają z łącznic w danych mapy, żaden płot nie przecina jezdni (`tools/czysc_jezdnie.py` pokazuje, co jeszcze na niej stoi).
- Modele samolotu i śmigłowca: `src/samoloty.js`.
- `tools/znaki.txt`: prawdziwe znaki pionowe (typ, miejsce, kierunek jazdy). `src/znaki.js` przypina je do ulic i ustala skutki: ograniczenia prędkości do najbliższego skrzyżowania, zakaz wyprzedzania, zakaz ciężarówek. Kierowcy w ruchu mają różny charakter (`charakter` w `src/traffic.js`), więc nie wszyscy się stosują.
- `tools/elewacje.txt`: barwa ściany i liczba pięter budynków widocznych na zdjęciach ulicznych.

## Nazwy i znaki firm

Położenie lokali i sklepów: Overture Maps (places). Nazwy i znaki towarowe widoczne w grze należą do ich właścicieli i służą wyłącznie wiernemu odwzorowaniu miasta; projekt nie jest z nimi powiązany ani przez nie wspierany.
