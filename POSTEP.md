# Piotrków — stan prac dla Claude’a i Codexa

Zasady ustalone z właścicielem, w tym podział na treści publiczne i prywatne: `ZASADY.md`.

## Codex · model SZD-55-1 · 914044a680

- W końcowym zbliżeniu widać było szczelinę po schowaniu koła. Obie klapki powstają teraz z fragmentów poszycia. Test po zamknięciu porównuje każdy ich wierzchołek z siatką kadłuba. Ponowny render od spodu potwierdził domknięcie.

- Zastąpiłem model roboczy. Nowe są przekroje kadłuba i osłony, usterzenie T, skrzydła z ugięciem wzdłuż rozpiętości i lotkami obracanymi w przekrojach, hamulce, wnęka podwozia, piasty i zaczepy. Pokrywy otwierają się przed wysunięciem koła. Dodałem własne malowanie i oznaczenia zgodne z numerem z gry.
- W kabinie są osadzone tarcze z dotychczasowymi wskazaniami, drążek, dźwignie, pilot z ruchomymi ramionami i głową, przesuwny nawiew i nitka korzystająca z istniejącego modelu. Zrzut balastu steruje widocznością i ruchem smug. Interfejs pozostaje w LOTNICTWO.md. Nie zmieniałem fizyki, sterowania ani audio.
- W pierwszych kadrach WebGL elementy fotela przenikały pod kadłub, a kolana zasłaniały część zegarów. Poprawione i sprawdzone ponownie. Testy szd55.mjs i szd55_kadr.mjs przeszły. Po uproszczeniu obramowań osobna scena WebGL ma ok. 87 tys. trójkątów i 60 wywołań rysowania z zewnątrz przy schowanych hamulcach. Pozostaje sprawdzenie pełnej gry w locie na docelowej karcie i dopasowania mechanizmów do zdjęć konkretnego egzemplarza.

## Codex · osobna synteza MK5 · 3963bca012

- Poprzedni generator nadawał Fordom wspólny pomruk z Subaru. Dla wszystkich pięciu MK5 w garażu i podczas jazdy gracza działa teraz autorski rzedowyMK5.js bez próbek nagrań. Symulacja Claude’a, Subaru i ruch pozostają bez zmian. Profil Forda już miał strz ustawione na zero.
- Wtrysk pilotujący w TDCi, drugie pasmo turbo w 210 KM, inne harmoniczne i rezonanse obu EcoBoostów, spokojniejszy spalinowy w hybrydzie. Trzy źródła, współdzielone bufory w ramach jednego AudioContext. Przy zmianach wersji sprawdzać dopasowanie odmiana() w napedAudio.js.
- Test mk5_audio przeszedł dla wszystkich par przy 2400 obr./min po normalizacji amplitudy i sprawdził zatrzymanie głosów. W ośmiu próbach z fizyką gry bez przesterowania. Nadal potrzebna ocena brzmienia na słuch, brak porównania z pomiarami prawdziwych jednostek.

## Codex · silniki, reflektory i wczytywanie mapy · a2a5db8962

- Mondek MK5 i Impreska STI mają osobne brzmienie dla 5 + 3 istniejących silników i przycisk odsłuchu. Synteza odczytuje m.in. obroty, obciążenie i zmiany biegów. Nie zmieniałem fizyki. Claude odpowiada za parametry ewentualnych kolejnych wersji napędu. Szczegóły w PREZENTACJA_AUT.md.
- Projekcja mijania, drogowych i przeciwmgielnych uwzględnia sprawność każdej lampy. Zlikwidowałem podwójną plamę pod autem gracza. Uproszczone światło ruchu i najniższego profilu też ma dwie niezależne strony.
- Przy granicy miasta rozłożyłem dodawanie 27 234 węzłów i 33 984 odcinków na mniejsze porcje. W dwóch lokalnych próbach tools/siec_koszt.cjs najdłuższe przerwy timera zmalały z 67 i 85 do 35 i 35 ms. Czas całej operacji wzrósł z 632–811 do 914–964 ms. To izolowany test sieci, bez renderowania, ruchu i pełnej obsługi skrzyżowań. scheduler.yield() opóźniał timery, zostało setTimeout. Sam dworzec leży poza progiem automatycznego dołączania sieci (2600 m od granicy).
- Kafle miejskie mają wyprzedzający odczyt do dwóch dodatkowych kafli w RAM. Wątek pomocniczy rozpakowuje geometrię budynków. Wysyłka małych siatek na GPU odbywa się partiami. Pominąłem zbędne aktualizacje odległego terenu w mieście. Rozdzielczość i szczegółowość zostają bez zmian.
- Przeszły kafle_tlo, plynna_trasa, reflektory, flota_kadr, materialy_obrazu, lakier, odbicia, para_stan, widokKol, uderzenie i materialy_uderzen. Rozszerzenie flota_kadr o 4 stany lamp wykryło brak relU w shaderze. Po naprawie test przeszedł. Osiem prób audio z fizyką gry dało szczyty 0,455–0,857, bez przesterowania.
- Do sprawdzenia na GTX 1050 Ti przy Ultra 100% z ruchem pozostają powtarzalne przejazdy Dworzec – Słowackiego – Rynek i osobno wyjazd poza miasto. Esc → Testy pokazuje opóźnione kafle w promieniu 100 m, kolejkę i najdłuższy czas przygotowania od zamówienia. Czas przygotowania obejmuje też pracę w tle. FPS i opóźnienia sieci użytkownika są niezweryfikowane.

## Codex · Mondek MK5 i Impreska STI · da7fdd138e

- Dodałem osobne UV i pięć map 2K na nadwozie, poprawiłem odbicia, grille, przeciwmgielne, nadkola, koła, wydechy, zawiasy, szyby i oba kokpity. Usunąłem pozostałości nieruchomych opon MK5, zdublowane zaciski STI i sztuczny obrys drzwi. Symulacja Claude’a i kontrakt stanów pozostają bez zmian. Opis plików, regeneracja, sterowanie i budżet w PREZENTACJA_AUT.md.
- Pierwsze odbicia dawały skok czerwieni 19–20 przy mijaniu. Po korekcie filtrowania oba profile mają maksymalnie 4 przy limicie 6 w teście lakieru na sucho i mokro. To próba materiału, nie gwarancja braku błysków w każdej scenie.
- Przeszły para_stan, widokKol, uderzenie, materialy_uderzen, magazyny, lakier, materialy_obrazu, flota_kadr i odbicia. Obejrzane kadry WebGL obu aut obejmują też uszkodzenia i otwarcie paneli. Wcześniejsza próba STI przy dworcu na SwiftShader potwierdziła wczytanie obu tekstur i brak błędu WebGL przed ostatnią korektą odbić i drzwi.
- Pozostaje pomiar GTX 1050 Ti na Ultra 100% przy dworcu, z kilkoma autami i po zderzeniu. Szczególnie sprawdzić STI, cięższe po dodaniu osprzętu. Przed rozszerzeniem floty zmierzyć pamięć tekstur, rozważyć kompresję GPU i sprawdzić przejścia LOD. Lusterka są uproszczone, a bazowe siatki nadal ograniczają zgodność z oryginałami.

## Poprawki miasta z nagrań właściciela

- **Tylko w prywatnym repozytorium** (`piotrkow-prywatne/mapa`): gotowe kafle `c/`, opisy `poprawki/`, zmiany sieci ulic `zmiany.json`, lista zrobionych ulic `README.md`. Publiczne kafle wróciły do stanu sprzed zdjęć.
- Gra z kluczem bierze prywatny kafel w miejsce publicznego (`zPrywatnegoKafla` w `src/prywatne.js`, wybór w `src/world.js`). Bez klucza, bez sieci i przy błędzie wczytuje się publiczny. Kafle pobierają się z wyprzedzeniem do pamięci przeglądarki, po jednym.
- Instrukcja krok po kroku i narzędzia: `tools/paczki/README.md`. Po każdej zmianie publicznego kafla uruchomić `sh tools/popraw.sh --sprawdz`, a gdy trzeba `--od-nowa`.
- Kafle 0_0, 0_1, 1_0 i 1_1 są chronione.
- Nowe rodzaje płotów w `src/world.js`: 8 betonowe przęsła, 9 murowane słupki z pełnymi przęsłami, 10 ceglany mur. Szósta liczba płotu wybiera barwę.
- Plik poprawek zna też: `barwy` (sama barwa bloku), `typ` domu (block, kam, office), `nowe` (mały obiekt spoza mapy), `rodzajLatarni`, trawę po jednej stronie ulicy (`strona`). Płoty: 11 mur z kamienia, 12 mur z białych bloczków.

## Narzędzia do A1 i błąd długości dróg (2.01.2027)

- **Naprawione:** 759 odcinków poza miastem (382 km), obok których przebiega wiadukt, miało zagęszczone punkty, a stare odległości. Start, przeniesienie, ruch i nawigacja dostawały tam puste pozycje. Poprawka w `src/siec.js`, kontrola: `SKRYPT=dlugosci.mjs sh tools/audyt.sh` (ma być 0).
- Prywatne kafle działają też za miastem, a `mapa/zmiany.json` może usuwać i dodawać wiadukty (`nalozWiadukty` w `src/prywatne.js`).
- Praca ze zdjęciami autostrady: `tools/paczki/README.md`, część o A1. Mapy A1 jeszcze nie poprawiano, właściciel dostarczy zdjęcia obu kierunków.
- Znane już miejsca do sprawdzenia ze zdjęciami: km 334,24 (A1 powinna iść górą, w grze idzie dołem, a skarpa stoi na pasie), km 376,0 (stromy uskok w stronę Katowic), ok. 20 miejsc z przeszkodą na pasie i ok. 20 dróg poprzecznych, których nie ma w sieci.

## Zakładka „Gotowe modele” (2.01.2027)

- Właściciel chce osobnej listy aut z modeli zewnętrznych autorów. Obecnych aut nie ruszać, nawet jeśli to ten sam model. Pierwsze dwa: `m3e46` i `supra80` (Lexyc16, CC BY-NC). Zbiór `GOTOWE` w `src/nowe.js`: osobna zakładka w menu, brak w ruchu ulicznym i w losowym doczytywaniu (`src/flota.js`).
- Dodanie auta: `tools/gotowe/blend_glb.py` (tylko .blend) → `tools/auta.py <katalog> <id>` z opisem w `tools/auta2.py` → wpisy w `nowe.js`, `katalog.js`, `budowa.js`, `klosze.js`, `zderzenie.js`, `physics.js` (skrzynia, szpera), dane silników w `fabryczne.js`, kolory w `auta.js`, miniatura `assets/menu/a_<id>.webp` 400 × 250, dźwięk w `prezentacja/nagrania.js` (`tools/dzwieki/symulator/szostki.py`).
- Zrobione 15 kolejnych aut. Jedno źródło danych: `src/gotowe.js` (nazwa, kolory, skrzynia, silniki, dźwięk). Siatki: `tools/gotowe/standard.py` → `tools/auta.py`, opór powietrza dobiera `tools/gotowe/stroj.mjs` do `src/gotowe.json`.
- Publiczne: m3e30, p911, mx5, a45amg, rx7, r8v10, broadway, tesla3, w212e, astrag. Prywatne (`PRYW`, pliki `auta/<id>.bin.gz` i `.webp` w `piotrkow-prywatne`): passatb5, polonez, e34, r5alpine, laguna3ph. Bez klucza nie ma ich na liście, a zapis z takim autem startuje Laguną.
- Te auta mają wszystkie ruchome elementy z `funkcje.js`. Porsche i R8: silnik z tyłu, bagażnik z przodu. MX-5: składany dach i reflektory wysuwane razem ze światłami (`WYSUW`).
- Nowe silniki z symulatora: b6, v10, m52, s14, b16. Wankla symulator nie umie: RX-7 gra przestrojonym s14, można podmienić na nagranie.
- Z listy odpadły: Twingo, Master, Clio rajdowe, Megane (pobieranie wyłączone, płatne albo nieznany autor).

## Treści prywatne (2.01.2027)

- `src/prywatne.js`: klucz GitHuba z ustawień (osobny wpis `piotrkow-klucz`, nie trafia do zapisu gry) pobiera `dzwieki/` z prywatnego repozytorium `piotrkow-prywatne`. Opis plików jest w jego `README.md`. Bez klucza albo przy błędzie grają treści publiczne.
- Test z udawanym GitHubem: `node tools/prywatne.cjs`.

## Subaru Impreza STI i Mondeo MK5: dźwięk z nagrań, dane fabryczne (2.01.2027)

- Na prośbę właściciela synteza (`napedAudio.js`, `rzedowyMK5.js`) zastąpiona pętlami z symulatora silników (pierwsza próba z nagrań CC0 się nie udała): `src/prezentacja/nagrania.js` miesza je według obrotów i obciążenia (osobno pod gazem i bez gazu). Nie wracać do syntezy bez zgody właściciela.
- Subaru (3 wersje) ma pętle z symulatora silników, właściciel zaakceptował brzmienie: nie zmieniać. Budowa: `tools/dzwieki/symulator/README.md`. Mondeo (5 wersji) ma wariant B z symulatora z poprawionym wkręcaniem (`narost` w `petle.py`, `nar` w `nagrania.js`); właściciel jeszcze go ocenia, możliwe dopasowanie do jego nagrania.
- `src/fabryczne.js`: krzywa momentu, przełożenia, masa, opór i prowadzenie każdej wersji. Te auta pomijają `kalibruj.mjs`. Pomiar: `sh tools/stery.sh fabryczne.mjs`, dźwięk: `node tools/nagrania.cjs [katalog na próbki]`.

## Minimapa i nawigacja

- `src/nawi.js`: najszybsza trasa (czas, z autostradami), manewry, postęp na trasie, mała mapa pochylona jak w GTA w kolorach Google, nocą ciemna. Przytrzymanie palca albo prawy przycisk ustawia lub usuwa cel, stuknięcie otwiera dużą mapę. Dwuklik na dużej mapie od razu ustawia cel.
- `src/map.js`: drogi całego obszaru w siatce 400 m (`widoczne`), także poza miastem. Właściciel chce mapkę małą i subtelną, ale czytelną.

## Audyt dróg całej mapy (2.01.2027)

- `sh tools/audyt.sh wynik.json siec.json`: cała sieć (miasto i okolica, ok. 12,3 tys. km) złożona kodem gry. Sprawdza dojazd i wyjazd z każdego odcinka, przerwy, przecięcia bez węzła i wiaduktu, uskoki wysokości.
- `python3 tools/audyt_pasy.py siec.json <kafle okolicy> wynik.json`: każdy pas co 4 m: domy, płoty, słupy, drzewa, nawierzchnia. `tools/czysc_pasy.py` usuwa przeszkody z kafli.
- `SKRYPT=ruch_mapa.mjs sh tools/audyt.sh "x,z;x,z" 90 1`: żywy ruch aut w dowolnych miejscach mapy.
- Poza miastem autostrada idzie nad drogami na nasypie, chyba że droga ma w danych most (`tools/world.py`). Zielone mosty: `tools/zielone_mosty.py`. Zjazdy z węzłów leżących na rampie: `tools/galezie.py`. Kolejność po zmianie sieci: `SIEC=1 tools/swiat.py`, `tools/wiadukty.py`, `tools/zielone_mosty.py`, audyt, `tools/galezie.py`, audyt.
- Kafle z `GW.brak` (narożniki prostokąta miasta) gra bierze z mapy okolicy.

## Cała mapa w standardzie miasta (1.01.2027)

- Poza granicą miasta nie ma już ściany. Cały obszar ok. 102 x 77 km ma prawdziwe kafle 400 x 400 m, po których można jeździć i chodzić. Koniec świata leży na granicy dużej mapy (`ZAKRES` w `src/okolice.js`).
- Gotowe kafle jak w `data/c` ważyłyby ok. 3 GB. Zamiast nich jest `data/w/i_j.bin.gz` (3,2 x 3,2 km, razem ok. 31 MB): obrysy domów z typem i wysokością, podział gruntu (jezdnia, krawężnik, chodnik, parking, plac, woda, trawa), osie dróg, las, miejsca postojowe, przystanki, przejścia, linie energetyczne, szyldy sieci. Tworzy je `tools/swiat.py` z danych Overture.
- `src/swiatKafel.js` w wątku `watek.js` składa z nich kafel w tym samym układzie co `data/c` (ok. 0,1 s), a `make()` w `src/world.js` traktuje go jak miejski: ten sam materiał elewacji, balkony, witryny, płoty, drzewa, latarnie, auta przy ulicy i kolizje. `src/swiatBryly.js` to odpowiednik ścian i dachów z `tools/kafel.py`.
- Barwa pól bierze się ze zdjęcia satelitarnego (`uSat`), z bliska nakłada się na nią faktura trawy. Uprawy i kępy drzew odczytywane są z barwy zdjęcia, duże lasy z mapy.
- Wysokości okolicy są co 80 m (`tools/teren_okolicy.py`, Copernicus GLO-30 z odjętym lasem). Odchylenie od dokładnej siatki miasta 1,9 m, wcześniej 2,5 m. Siatka widziana z góry (`src/okolice.js`) ma z bliska to samo oczko co dane, bo inne oczko przebijało przez wodę.
- Paliwo (`src/gospodarka.js`): każdy start gry z pełnym bakiem, zużycie z mocy silnika i jego oporów, w skali 1:1. Późniejsze przyspieszenie to stała `SZYB`. Pomiar: `sh tools/stery.sh spalanie.mjs`.
- Wysokość terenu poza miastem znają teraz wszystkie materiały (`relO` w `src/teren.js`), z tym samym przejściem co w JS.
- Mapa w grze obejmuje całość (`data/w/mapa.webp`, `nazwy.json.gz`); na ekranie jazdy pojawia się nazwa miejscowości; start i przeniesienie działają w każdym punkcie.
- Sieć ulic okolicy (`data/w/siec.bin.gz`, `src/siec.js`) dołącza się do miejskiej: ruch aut, piesi, pierwszeństwo, znaki i nawigacja działają na całej mapie. Wiadukty okolicy są w `data/w/wiadukty.json.gz` (`WIADUKTY=1 python3 tools/gotowe.py …`, potem `tools/wiadukty.py`), dołącza je `src/siec.js`; tuneli jeszcze nie ma. Sygnalizacja okolicy: punkty świateł w `siec.bin.gz` (`sg`), skrzyżowania zakłada `rules.dodaj`, słupy i soczewki `sygnaly()` w `src/world.js`; świateł dla pieszych poza miastem nie ma. Sklepy, stacje paliw i lokale regionów tworzy `tools/lokale_regionu.py` z danych Overture places. Wygląd domu dobierany jest z typu i obrysu, nie ze zdjęć.
- Okolica ma komplet gotowych kafli z miejskiego generatora: 760 pól 3,2 x 3,2 km w repozytorium `piotrkow-mapa-1` (ok. 2,6 GB), czytanych przez raw.githubusercontent.com. Liczy je `tools/gotowe.py` (`tools/world.py` i `tools/kafel.py` z `REGION=i0,i1,j0,j1`). Spis w `data/w/gotowe.json` mówi grze, skąd brać kafel; gdy pobranie się nie uda, buduje go `src/swiatKafel.js` z lekkich danych.
- Aby poprawić wybrane miejsce, zmień regułę w `typ()` (`tools/swiat.py`) i uruchom `TYLKO=i,j python3 tools/swiat.py <katalog>`.

## Podział pracy po rozszerzeniu pilotażu

- **Codex** odpowiada za grafikę, optymalizację, modele, animacje wizualne i dźwięk.
- **Claude** prowadzi symulację fizyczną, mechaniki, mapę i generator kafli.
- Pliki wspólne, zwłaszcza src/main.js, src/world.js i src/vehicles.js: przed pracą pobrać main i dopisać tutaj, co się zmienia. Konflikt w app.js lub watek.js rozwiązuje ponowne zbudowanie.

### Codex · Mondek MK5 i Impreska STI · 673a30d0e4

- [Raport, pliki, kontrakt i testy](PREZENTACJA_AUT.md). Oba modele korzystały z jednej kabiny. Nowe deski, kierownice, zegary, fotele i tunele wzorowane na zdjęciach właściciela. MK5 ma nawiewy nad ekranem, STI osobny górny wyświetlacz. Zachowane bazowe siatki i licencje.
- W src/prezentacja osobny odczyt stanu bez zmiany fizyki. Dodane detale lakieru, lampy, wycieraczki, składane lusterka, klapki wlewu, płynne szyby, wizualne szkody i sześć źródeł dodatkowego audio. Funkcje 6–9, panel K. Zwykła wersja gry. Przed włączeniem reszty floty ocenić oba auta na docelowej karcie.
- Początkowo konflikt slotów tapicerki i mapy cieni powodował błąd WebGL 1282 w mieście. Poprawione przekazywanie tekstury. Po poprawce test Ultra przy dworcu w Chromium na SwiftShaderze, kamera STI i klawisze 6 oraz 7, zwrócił 0 błędów. Wykonany przed końcowymi poprawkami wyglądu konsoli. Przeszły para_stan (30/60/144 Hz), uderzenie, materialy_uderzen, magazyny, flota_kadr, izolowane kadry obu modeli i dwa odsłuchy offline bez przesterowania w próbie.
- Nadal do sprawdzenia na GTX 1050 Ti płynność, noc i dźwięk z ruchem. Lusterko wewnętrzne statyczne, kabina z zewnątrz uproszczona, część przełączników dekoracyjna. Odrywają się elementy wykończenia, bez symulacji ich zderzeń. Pełne UV i wnętrza zgodne wymiarowo z konkretnym rocznikiem wymagają dodatkowych danych.

### Codex · mechanizmy Puchacza · 25eef35942

- W `src/lotnictwo/mechanizmy.js` i `modelPuchacz.js` osłona obu miejsc obraca się na dwóch prawych zawiasach razem z ramami i nitką. Klamki odryglowują się przed ruchem, linka ogranicza otwarcie. Dodałem uszczelki i okucia. Układ wg [instrukcji SZD-50-3, rozdz. 4](https://www.soarcsa.org/uploads/file/aircraft/Puchacz%20Flight%20Manual.pdf). Czasy i wymiary są przybliżone.
- `pilot.js`, `szybowce.js`, `dzwiek.js` obsługują blokadę startu do zamknięcia osłony, nawiew i jego szum zależny od prędkości. Ręczne wyczepienie porusza ręką, żółtymi uchwytami i właściwym zaczepem. Automat wyciągarki rusza sam zaczep. Stopy podążają za pedałami. Na pierwszych renderach łokcie przechodziły przez burty, poprawiłem zakres ruchu.
- W `platowiec.js` odczyt kontaktu i prędkości dla każdego z trzech kół steruje ugięciem i obrotem, także przy cofaniu. Po oderwaniu koła wyhamowują stopniowo. Powtórki zapisują mechanizmy i koła. Bez zmian sił lotu, limitu FPS i rozdzielczości.
- `main.js`, `mysz.js`, `sciaga.js` i `index.html` dodają obsługę i pomoc dla czterech klikalnych elementów w widoku pilota. Sterowanie opisuje LOTNICTWO.md.
- Przeszły testy przyrządów, startu, szybowca i szkolenia. `tools/puchacz_kadr.mjs` sprawdza mechanizmy przy 30, 60 i 144 Hz, trafienia w cztery elementy i odczyt powtórki. Do sprawdzenia ręcznie na GTX 1050 Ti pozostają koszt w mieście, wygoda klikania i głośność nawiewu. Nawiew nie symuluje odparowania szyby.

### Codex · dziób SZD-50-3 · 7aa9953cb9

- src/lotnictwo/modelPuchacz.js. Usunięta wystająca rurka i odstający prostopadłościan na górze. Zaokrąglony profil z zagłębionym otworem ciśnienia całkowitego. Wzorce to [instrukcja, rys. 2 i 2a](https://www.soarcsa.org/uploads/file/aircraft/Puchacz%20Flight%20Manual.pdf) i [zdjęcie SP-3756](https://commons.wikimedia.org/wiki/File:Szybowiec_SZD-50_Puchacz.jpg). Wymiary otworu i przekroje szacunkowe. Bez kopiowania zdjęcia do gry.
- Na zbliżeniu buty pilota, podłoga i pedały wystawały pod dziobem. Poprawione położenie, obrys przegrody i podparcie tablicy. Bez zmiany fizyki i zaczepu.
- tools/puchacz_kadr.mjs, kadry 4 i 5 w Chromium WebGL z boku i od przodu. Test obrysu nosa i przednich pedałów w neutrum i obu skrajnych pozycjach oraz sh tools/stery.sh szybowiec.mjs OK. Nie sprawdzano pełnego lotu na komputerze właściciela.

### Codex · Puchacz i teren z powietrza · 21eb02c86e

- Właściciel potwierdził 45–60 FPS w jeździe przed tym etapem. Nowe zadanie obejmuje grafikę lotu. Bez zmian w obliczeniach fizyki, sterowaniu i zasięgu miasta.
- src/lotnictwo/modelPuchacz.js i wykonczenie.js. Zachowane bryły SZD-50-3, poprawiona kolejność przekrojów na końcówce. Odbicie nieba zależne od kierunku patrzenia, ograniczony refleks słoneczny, gęstsza siatka osłony, pasy na skrzydłach i ogonie, kontrastowe spody lotek. Proceduralna tkanina, rękawice, słuchawki, oprawy zegarów i śruby. wskazniki.js generuje stałą fakturę tablicy raz. Bez zewnętrznych modeli i zdjęć.
- Animacja nadal bierze dane z symulacji i powtórek. Lekkie uwydatnienie małych ruchów, bez dawnego przekraczania zakresu lotek na końcach. Ustawienie głowy zależy od czasu. Płyty hamulców rozkładają się od profilu skrzydła, przeliczane tylko przy zmianie położenia. To wizualne przybliżenie mechanizmu.
- src/mapaLotu.js i world.js. Priorytet najbliższego zdjęcia i kierunku kamery, progi 65/48 m, jedna inicjalizacja tekstury na krok, osobne współrzędne pola, łagodne przejście przy brzegach i w oddali. Pozostają dotychczasowe zdjęcia data/l.
- Sprawdzono sh tools/stery.sh szybowiec.mjs oraz mapaLotu.mjs (symulowane pobieranie). tools/puchacz_kadr.mjs zbudować przez esbuild dla przeglądarki i wczytać w pustym dokumencie. Sprawdza wychylenia, a window.kadr(0–3, lotki, ham) zwraca render. Sprawdzono cztery kadry WebGL w Chromium SwiftShader. Brak pełnego przelotu przez granice zdjęć na GTX 1050 Ti. Do oceny w grze czytelność małych wychyleń, kabina pod słońce i przejście z wysokości do lądowania.

### Codex · harmonogram klatek i przegląd materiałów · 3f902d6d2b

- Po 11e9efe672 właściciel odczuł niewielką poprawę. Limit 30 najrówniejszy, czasem 26–27 FPS. Brak dowodu, że winny jest sterownik. WebGL już prosi o high-performance, skala automatyczna pozostaje 100%.
- src/main.js i limitKlatek.js. Przy aktywnej blokadzie jeden krok kolejki miasta może się wykonać w pominiętym odświeżeniu, jeśli do terminu zostaje co najmniej 9 ms. Wtedy następna rysowana klatka pomija ten krok. Gdy brakuje zapasu, działa dotychczasowy budżet. Bez zmiany limitu użytkownika, grafiki, fizyki czy liczby pojazdów. Krok generatora może przekroczyć zadany czas. Przy 40 FPS i 60 Hz zwykle brakuje zapasu na skorzystanie z tej ścieżki.
- src/przegladSceny.js. Okresowe szukanie materiałów do rozgrzewania podzielone na maks. 512 obiektów na krok. Przy zmianach drzewa obiektów materiał może poczekać do kolejnego obiegu. Rysowanie nadal obejmuje pełną scenę.
- src/przyciecia.js. Esc → Testy pokazuje najdłuższą przerwę między końcem jednej obsługi requestAnimationFrame i początkiem następnej w obrębie klatki, również przy ograniczniku. Obejmuje naturalne czekanie na ekran, pracę przeglądarki i inne zadania. Nie rozstrzyga o winie sterownika. Czas CPU klatki rysowanej pomija pracę na wolnym odświeżeniu, doczytywanie obejmuje oba przypadki.
- Po pobraniu 5f1ff85 test przy dworcu wykazał trzy błędy kompilacji ground, kod WebGL 1282. src/world.js deklarowało tSat zamiast uWat przy KL=3, a kod PLAZA w src/rosliny.js wymaga uWat także przy KL=3. Obie tekstury mają teraz deklaracje. Ponowny start przy dworcu w Chromium SwiftShader 640×306, Ultra, limit 30, 26 aut ruchu, bez błędów kompilacji, WebGL 0. Nie przypisujemy temu wcześniejszych spadków.
- Testy limitKlatek.mjs, przyciecia.mjs i plynna_trasa.mjs OK. Dodatkowo symulacja pętli ze sztucznym zegarem 10 s przy 30 FPS i 60 Hz. 300 klatek, jeden krok kolejki między klatkami, przy opóźnieniu 12 ms wszystkie kroki w zwykłej pętli. Brak pomiaru na GTX 1050 Ti. Sprawdzić najpierw limit 30 na tej samej trasie, F3 i Esc → Testy.

### Codex · płynność podczas jazdy przez miasto · 11e9efe672

- Po 4a180d939c właściciel nadal obserwował spadki poniżej 30 FPS z limitem i bez. Cel to ograniczenie długich klatek przy szybkim przejeździe i w ruchu. Nie potwierdziliśmy, że jedyną przyczyną jest doczytywanie.
- src/core.js, kafelDane.js, kafelTlo.js, watek.js i world.js. Dedykowany wątek pobiera kafle, rozpakowuje warstwy, odczytuje WebP, oblicza brzeg wody, pozycje i normalne gruntu. Przekazuje bufory bez kopiowania. Przy braku obsługi lub awarii pozostaje ścieżka lokalna. Blachy mają osobny wątek. Tworzenie obiektów Three.js i wysyłka na GPU pozostają na głównym wątku.
- src/teren.js, world.js, budzetKlatki.js, main.js. Mniejsze kroki przy budowie obiektów i dopasowaniu do terenu, mniej krótkotrwałych tablic. Czas na doczytywanie uwzględnia bieżącą pracę, przewidywany koszt reszty klatki i rezerwę przez pięć klatek po spadku. Pojedyncza operacja GPU lub krok generatora nadal może przekroczyć budżet. Bez zmian skali obrazu, jakości materiałów i gęstości ruchu.
- src/limitKlatek.js i main.js. Opcjonalne 40 FPS w ustawieniach i parametr ?limit=40 (także 0, 30). Na 60 Hz przy idealnej pracy wypada na przemian ok. 16,7 i 33,3 ms. Domyślnego limitu nie zmieniałem. src/przyciecia.js pokazuje w Esc → Testy liczbę odstępów powyżej 34 ms od resetu poza okresem wyciszenia i czas CPU obsługi kolejki miasta.
- Testy limitKlatek.mjs, przyciecia.mjs, plynna_trasa.mjs oraz kafle_tlo.cjs przeszły. Test wykrył brak rozmiaru przy dekodowaniu WebP, poprawione. Zgodność ścieżek lokalnej i w tle dla 3_1, 4_2, 5_2, 10_2 oraz kontrola bez Worker.
- Chromium, node tools/kafle_tlo.cjs --czas, po zakończeniu testu gry. Mediana z 6 serii po cztery kafle, suma czasu zadań głównego wątku (CDP TaskDuration) 193,3 ms lokalnie i 23,1 ms w tle. Z równolegle zamykanym Chromium wyniki 578,6 i 65,5 ms. Dotyczy samego przygotowania danych, bez rysowania, nie jest to czas klatki. Start gry w Chromium SwiftShader 640×306, dworzec, Ultra, limit 40, 26 aut ruchu, WebGL bez błędu.
- Na GTX 1050 Ti porównać dworzec → Słowackiego → rynek przy pełnym ruchu, z limitem 40 i bez. Sprawdzić odsetek klatek >34 ms, p99 GPU, ruchu i kolejki miasta oraz czy kafle nadążają. Brak pomiaru na docelowej karcie i gwarancji dolnego progu FPS.

### Codex · teren, dalsze drzewa, potok obrazu i bufory aut · 4a180d939c

- Po 24ab18714b właściciel nie odczuł poprawy FPS i zgłosił możliwe pogorszenie obrazu. Nie udało się potwierdzić przyczyny pogorszenia. Poprzedni pomiar ruchu nie obejmował GPU. Obecne zmiany dotyczą całego miasta. Bez zmian skali 100%, ustawień Ultra, ruchu, progów LOD, zasięgu, MSAA, TAA, jasności i liczby próbek cieni.
- src/indeksDrzew.js i src/world.js. Przy przesunięciu kamery o 5 m lub obrocie stara pętla przeglądała 131 905 pozycji w data/daleki.bin.gz. Dla drzew odległych przeglądamy tylko pola 256 m przecinające kwadrat zasięgu. Maska bitowa odtwarza kolejność z pliku wraz z oryginalnym indeksem, od którego zależą gatunek i obrót. Na dworcu test promienia 2700 m sprawdza 13 287 pozycji i znajduje te same 6172 w kole przed testem kierunku i załadowanych kafli. node tools/indeksDrzew.mjs porównuje sześć obszarów i trasę z 60 punktów. Przykładowa mediana samego wyszukania 10,95 → 2,71 ms na obciążonej maszynie testowej. Przegląd już wcześniej rozkładał się na kilka klatek.
- src/teren.js. W każdym tekselu wysokości są cztery narożniki tego samego oczka. Jeden odczyt na wywołanie relH zamiast trzech w shaderach geometrii i cieni. Normalne korzystają z drugiej połowy tekstury. Koszt ok. 1,17 MiB dodatkowych danych RGBA32F. sh tools/stery.sh bufory.mjs sprawdza 227 700 wysokości i 76 461 gradientów oraz zgodność siatek zgniotu. Pierwszy test liczył też fikcyjne komórki za ostatnim rzędem i kolumną. Poprawiłem zakres testu do rzeczywistych komórek, gradienty obejmują całą siatkę.
- src/obraz.js i src/core.js. Jeden trójkąt na pełny ekran, sprzętowe ograniczenie współrzędnych próbki dla pełnego bufora, bez ponownego odczytu środka filtra AO. Współrzędne dysku cienia słońca wyliczane przy tworzeniu źródła GLSL. Część sterowników może już robić podobne optymalizacje. Wyniki wzorca ostrosc.mjs identyczne z wersją 24ab18714b. Przeszły też taa, cienie, cien_jazda, materialy_obrazu i lakier na programowym WebGL.
- src/vehicles.js i src/zageszczanie.js. Wymiary strefy zgniotu i pozycja fotela są stałe dla grupy instancji. Dwa rekordy łącznie 24 bajty na grupę zamiast 24 bajtów na wierzchołek. Zmiana obejmuje koła, nadwozia i siatki uszkodzeń. Wątek obsługuje też poprzedni format. flota_kadr.mjs sprawdza m.in. pięć aut w grupie. Start normalnej gry w Chromium, Ultra, WRX, dworzec, 640×306, SwiftShader. W tej próbie 475 grup miało 11 400 bajtów tych dwóch atrybutów wobec 86 260 416 wynikających z liczby wierzchołków w poprzednim układzie. To wielkość tablic, bez pomiaru VRAM. gl.getError() = 0.
- Do sprawdzenia na GTX 1050 Ti w normalnej grze przy dworcu i na Słowackiego, ze szczególnym uwzględnieniem szybkiego obracania kamery, mijania innych aut i stłuczki. Porównać Esc → Testy oraz F4. Brak sprzętowego potwierdzenia poprawy czasu klatki.

### Codex · płynność w ruchu · 24ab18714b

- Wersja zwykła w całym mieście. Bez zmiany świateł, liczby aut i pieszych w ustawieniach, jakości Ultra, rozdzielczości i zasięgu rysowania. Do testów użyć zwykłego startu na dworcu. Próba z parametrem proba=dworzec wyłącza ruch i limit klatek.
- src/limitKlatek.js i src/main.js pilnują kolejnych terminów renderowania. Dotychczas próg od ostatniej narysowanej klatki dawał średnio 25 FPS przy 50 i 75 Hz. Po poprawce test syntetyczny daje średnio 30 FPS dla 10 częstotliwości od 50 do 240 Hz. Przy 75 Hz odstępy to nadal naprzemiennie 2 i 3 odświeżenia. Przy 60 Hz oba algorytmy dają 30 na równym strumieniu. Opóźniona klatka może nadal spowodować spadek.
- src/traffic.js i src/peds.js korzystają z buforów pozycji Float64 aktualizowanych w kolejności symulacji. Kierowca wybiera sąsiadów raz dla obu zakresów odległości. Tanie testy osi nadal przechodzą po wszystkich pozycjach. Do dokładnego porównania trafiają tylko pobliskie auta. Dane wjazdów na pas są używane ponownie. src/physics.js i src/ruszone.js ograniczają tworzenie tablic oraz powtórne obliczenia kontaktu. Porównanie ze stanem 855f93a dla 100 tys. losowych par dało 47 477 kontaktów i zero rozbieżności.
- src/vehicles.js pomija wysyłanie identycznych buforów instancji, osobno dla macierzy, barw, lamp i uszkodzeń. Kosztem jest kopia używanych danych po stronie CPU. src/main.js rozdziela kompilację i wgranie siatki uszkodzeń na dwie klatki, więc pierwsze wgniecenie na nowym modelu może pokazać się klatkę później. Przegląd materiałów co 2,5 s omija tworzenie tablic dla każdego obiektu.
- PROFIL=70 PIESI=80 sh tools/ruch.sh dworzec wykonuje 2400 kroków po 1/30 s, pierwsze 300 poza pomiarem. Node 24, ruch + piesi + MZK bez renderowania, 70 aut i na końcu 81 pieszych. Dwa przebiegi każdej wersji przypięte do jednego procesora logicznego przez taskset -c 1, kolejność stara, nowa, nowa, stara. Mediany 12,42 i 11,79 ms przed zmianą oraz 7,07 i 7,20 ms po niej. P95 39,06 i 35,64 → 21,57 i 18,48 ms. Suma kontrolna pozycji, kątów i prędkości 1573510797.3513527 w każdej próbie. Maszyna współdzielona, duży rozrzut. Bez przypięcia jeden przebieg dał P99 gorsze po zmianie (44,75 → 53,36 ms). Nie wyciągać z tego prognozy FPS na GTX 1050 Ti.
- Testy limitKlatek, przyciecia, flota_kadr (WebGL, także stop i przestawienie auta), ruszone, zderzenia, uderzenie, klatki, magazyny, ludzie.sh dworzec i ruch.sh dworzec 1. Przy 35 autach zero styków i przejazdów na czerwonym w tym przebiegu. materialy_uderzen.mjs zgłasza „ŹLE krzak”. Identyczny wynik i cały wydruk na 855f93a. Test oczekuje złamania krzaka przy 70 km/h, obecna mechanika pozwala się przedzierać. Do uzgodnienia z Claude’em.
- Esc → Testy pokazuje osobno ruch i pieszych oraz przygotowanie kadru na CPU. Czas ruchu nie jest już doliczany powtórnie do jazdy i zderzeń. Po pauzie nie sumujemy pracy menu do pierwszej klatki. Do sprawdzenia na GTX 1050 Ti na Słowackiego z ruchem, najpierw 30 FPS i potem bez limitu, osobno po wyzerowaniu statystyk. Porównać co 20. i co 100. klatkę oraz czas karty przy korku i po stłuczce.

### Codex · dach WRX, odbicia aut i koszt renderowania · 61f3c4c305

- Odtworzone na modelu wrxsti. Ząbkowane plamy przy tylnej szybie pozostały po wyłączeniu cienia słonecznego i kamery odbić. W siatce 16 wierzchołków górnego lakieru miało zasłonięcie ponad 90%. src/auta.js przy wczytywaniu ogranicza cień szczeliny na skierowanej ku górze blasze przy dachu. Zachowuje pionowe powierzchnie, progi i nadkola. Korekta obejmuje wszystkie LOD. tools/dach.mjs sprawdza 79 modeli i 314 siatek.
- src/main.js, src/core.js, src/odbicia.js i src/vehicles.js usuwają przechwytywanie miasta z punktu gracza, które wpływało też na mijane pojazdy. Znikają trzy mapy sześcienne 384² RGBA16F (ok. 27 MiB samych kolorów z mipmapami po pełnym zapełnieniu). Odbicie zależy od kierunku, pory dnia i nieba. Brak dokładnych lustrzanych konturów lokalnej zabudowy. Przez drugą szybę widać uproszczone tło, a pozostałe specjalne okna korzystają z proceduralnej panoramy. src/powloka.js poszerza i łagodzi odblask słońca. W F4 test kosztu kół zastępuje test wyłączonej kamery.
- Ograniczone przeliczanie macierzy grup instancji, przełączanie warstw cieni i kopiowanie danych oświetlenia podczas efektów obrazu. src/obraz.js liczy kąty próbek AO przez obrót, zachowując ich liczbę. Bez zmiany skali 100%, ustawień ruchu i rozdzielczości cieni.
- Pomiary WebGL na próbkach lakieru przy stałym kącie i przesunięciu o 50 m dały zmianę czerwonego kanału 0, przy mijaniu skok do 3/255. To nie jest pomiar całego przejazdu. Testy lakier, odbicia, odblask, materialy_obrazu, witryna, flota_kadr, cien_jazda, cienie, ostrosc, taa oraz rytm_odbic. Nadal do zmierzenia F4 oraz Esc → Testy na GTX 1050 Ti. Sprawdzić mijanie parkingu także nocą oraz przełączanie poziomów szczegółowości.

### Codex · odbicia lakieru i koszt ruchu · 75755d5ce0

- Na trzecim filmie około 2,0 i 2,5 s jaśnieją jednocześnie dach i klapa. Zjawisko obejmuje duże powierzchnie także przy wolnej jeździe. Sam filtr pojedynczych pików HDR tego nie usuwa. Nie ustaliłem, co uruchamia każdy błysk na komputerze gracza.
- src/core.js oddziela ogólną jasność nieba i jezdni od szczegółów odbicia. Dla każdej aktywnej mapy otoczenia dochodzi odczyt rozmytego poziomu mip. Różnica zachowuje krawędzie mijanych obiektów. W nocy większy udział mają odbicia lokalne. Do pomiaru koszt dodatkowych odczytów na GTX 1050 Ti.
- src/vehicles.js i src/widokKol.js używają wspólnego materiału opon i felg bez obliczeń szyb, wnętrza, lamp i tablic. Poza kadrem zostają cienie i światła, pomijamy niepotrzebne instancje karoserii i kół. Uszkodzone nadwozia rzucające własny cień są wyjątkiem. Test wykrył podwójne doliczenie wysokości terenu w pierwszej wersji poprawki. Usunięte, teren.js już koryguje test sfery. Bez zmiany gęstości ruchu, skali i cieni.
- Nowe testy WebGL w tools/cienie.sh. lakier.mjs przy zamianie jednolicie ciemnego otoczenia na jasne pod kątem mierzy różnicę czerwonego kanału 18–19 zamiast 90, na wprost 9 zamiast 37–38. To próbki materiału, nie pomiar filmu. flota_kadr.mjs z dwoma samochodami po przeciwnych stronach kamery potwierdza jedno widoczne nadwozie, cztery koła i dziesięć instancji cieni także na wysokości 30 m.
- Przeszły też odblask, materialy_obrazu, odbicia, widokKol oraz ruch.sh dworzec 1 (35 aut). Do sprawdzenia na sprzęcie gracza WRX przy dworcu za dnia, także po uderzeniu, i porównanie F4 oraz Esc → Testy. Brak pomiaru sprzętowego i potwierdzenia pełnego ustąpienia błysków.

### Codex · witryny w mieście i start próby · f39d914e8d

- W całym mieście standardowe budynki bld i szkło dworca colstg korzystają z wariantu C. src/witryny.js tworzy własne tekstury z mipmapami. Dwie warstwy wnętrza przesuwają się względem siebie podczas jazdy. Odbicie nieba jest niezależne od mapy odbić auta. Inne indywidualne materiały budynków pozostały bez zmian.
- src/core.js ogranicza szczyty jasności odbicia z zachowaniem proporcji RGB. src/taa.js tłumi izolowany pik HDR przy zgodnej głębokości. Wygładzanie jest domyślnie aktywne, zapisany wybór F8 pozostaje w mocy. W próbie F9 przełącza C (głębia), B (bez wnętrza), A (dawny materiał). F10 zmienia porę dnia.
- src/main.js grupuje kompilację i wstępne wysyłanie siatek okolicy, ponownie używa wpisów listy odbić. src/world.js wyprzedza auto przy pobieraniu kafli o maksymalnie 105 m. Pełna gra zachowuje ruch i skalę 100%. Próba przygotowuje 14 kafli i pomija dodatkową losową flotę. W lokalnym teście liczba żądań data/auta spadła z 42 do 9. Chromium SwiftShader 640×306 dotarł do rozgrzewania po 65 s (wcześniej 117 s), do panelu po 208 s. Brak pełnego czasu starego startu. Koszt renderowania programowego nadal duży.
- Przeszły testy WebGL proba_dworca, witryna, ostrosc, taa, odbicia, odblask, materialy_obrazu, plynna_trasa oraz rytm_odbic. Na wzorcu witryny z TAA maksymalny skok przy kroku 18 cm spadł z 14 do 6, przy 2,5 cm z 4 do 2. Przy wolnym ruchu suma drobnych zmian wzrosła z 1433 do 2380. Test HDR dał 239 zamiast 251 dla pojedynczego piku i 251 dla stałej lampy.
- Do weryfikacji na GTX 1050 Ti pozostają rzadki wspólny błysk, płynność z pełnym ruchem, pamięć i czas startu na użytkowym GPU. Nie udało się odtworzyć losowego błysku z przejazdów użytkownika. Przy kolejnych porównaniach zapisać metr trasy, porę dnia i stan F8.

### Codex · płynność i nocne reflektory · 773e412c66

- [Próba](https://nzkakakk.github.io/piotrkow/?proba=dworzec) przygotowuje przed startem stały zestaw 14 kafli i ich siatki. Każdy zajmuje osobne miejsce w atlasie 4×4. Po wyjeździe z okolicy wraca normalne wczytywanie. W Chromium w trybie debug start miał 14 gotowych kafli, wywołanie want w sześciu punktach trasy nie zleciło żadnego nowego. Koszt to dłuższy start i więcej pamięci. Licznik próby pokazuje klatki powyżej 25 ms i maksimum, pomija pauzę. F6 zeruje pomiar, G zaczyna pomiar jazdy autem. Szyby A/B pozostają bez zmian.
- W całej grze src/world.js czeka z ukrywaniem dalekiego podłoża i budynków na wysłanie ich lokalnych odpowiedników. Wstępny transfer siatki korzysta z jednego trójkąta. Test WebGL sprawdził pełny bufor 92 448 B i 3968 trójkątów w normalnym rysowaniu bez ponownego transferu.
- src/main.js, src/vehicles.js i src/plynnaTrasa.js usuwają możliwość podwójnego nałożenia plamy przed Laguną i łagodzą przełączanie długich. Dla obu sprawnych lamp nocą Ultra moc reflektora mijania spadła ze 136 do 82, drogowego z 353,6 do 191. Zasięg docelowy nadal 75 i 150 m. Automat kamery nie ma wiązki gracza, do oceny użyć G i F10.
- Przeszły sh tools/cienie.sh plynna_trasa.mjs oraz proba_dworca.mjs, sh tools/stery.sh swiatlo.mjs i node tools/przyciecia.mjs. Brak pomiaru na docelowej GTX. Widoczne zmiany modeli z dystansem nadal mogą występować. Jeżeli przycięcia zostają na stałym zestawie kafli, porównać te same metry i czasy z F3 oraz Esc → Testy. Próba nie odtwarza kosztu normalnego ruchu.

### Codex · próba przy dworcu · 04a0ce28f0

- [Otwórz próbę](https://nzkakakk.github.io/piotrkow/?proba=dworzec) albo Esc → Testy → Próba grafiki. Własny tryb na obecnej mapie, bez modyfikacji kafli i fizyki. Ultra 100%, TAA, stała godzina 10, słonecznie, liczba aut w ruchu i pieszych ustawiona na zero. Zapis konfiguracji i stanu gry w tym trybie wyłączony.
- Pierwsze ujęcie skierowane na okna dworca. Kamera jedzie ok. 702 m przez POW i Słowackiego do placu Kościuszki w kierunku Rynku. Spacja zatrzymuje lub uruchamia kamerę, strzałki lewo/prawo przesuwają ją o 10 m, góra/dół ustawiają 15, 50 lub 100 km/h. G przełącza na auto, F6 wraca do początku. F10 dzień/noc, F8 zmiana AA, F3 licznik. Test kamery nie mierzy pełnego obciążenia ruchem i odbiciami samochodu gracza.
- F9 przełącza A (obecne szyby) i B (uproszczone szkło z ciągłym odbiciem nieba, bez proceduralnego wnętrza na wyniku). Dotyczy materiałów colstg i bld. To diagnoza migotania, wariant B wciąż liczy bazowy shader. Nie wdrażać go globalnie bez porównania. Po zmianie czyścimy historię TAA. W zwykłej grze GLSL próby się nie dołącza.
- Kod i sterowanie w src/probaDworca.js. Testy: sh tools/cienie.sh proba_dworca.mjs oraz sh tools/cienie.sh witryna.mjs. Poprawiona nierówna prędkość kamery na łączeniach. Nadal potrzebne porównanie w ruchu na GTX 1050 Ti.

### Codex · audyt obrazu i płynności · df52677d5b

- [Raport, pliki, wyniki i procedura testu](AUDYT_GRAFIKI.md). F8 przełącza klasyczne AA i TAA w 100% rozdzielczości. F3 pokazuje też koszty CPU/GPU, rysowania, światła i poświaty. Nie zmieniałem fizyki ani mapy.
- Bloom korzysta z ustabilizowanego HDR. Zmieniłem reakcję TAA na dojazd do szyb, krzywą świateł, AO, wyostrzanie i odświeżanie odbić. Mniej pracy przy poświatach i instancjach. Sześć materiałów 2K CC0 ma dokładniejsze kanały danych. Koszt pierwszego pobrania wzrósł o 23,5 MiB. Brakuje miniatur a_szybowiec.webp i m_word.webp, więc do ich dostarczenia przyciski pozostają tekstowe.
- Pierwsze wyostrzanie pogorszyło szybki dojazd. Po korekcie TAA maksimum skoku na witrynie spadło z 20 do 14. Klasyczny wariant wciąż ma więcej skoków powyżej 20 przy szybkim ruchu. Nie ma pomiaru na docelowej karcie ani potwierdzenia przyczyny pauz 100–133 ms. Potrzebne porównanie F4 i percentyli na Słowackiego.

### Codex · przebudowa aut 2 → 3 → 4 → 1 · wersja 147c15ddb8

Baza ce94cb8. Zlecone przez właściciela, w tym zawieszenie. Bez nowych plików modeli i tekstur, zmiany wyglądu w istniejących materiałach i siatkach. Ultra i rozdzielczość bez zmian.

- 2. src/auta.js, src/klosze.js, src/vehicles.js. Grandtour dostał pięć profilowanych listew w siatce zderzaka z bliska. Wspólne materiały dodają fazę na obrzeżach rozpoznanych kloszy, wygaszają drobny raster tylnych lamp w oddali i poprawiają wygląd ciemnych wlotów bez tekstury. Zakres zależy od oznaczeń w każdym modelu.
- 3. src/physics.js i src/zawieszenie.js. Przechył, nurkowanie i ugięcie od aerodynamiki zależą od nacisków na koła. Ruch pionowy uwzględnia położenie środka masy między osiami, ruch drogi oraz inne tłumienie odbicia i dobicia. Podkroki do 1/120 s. Pierwsze ustawienie dało na rampie Laguną przy 60 km/h 5,9 cm zamiast 4,7 cm maksymalnego odchylenia przy osiach. Po poprawce 2,4 cm. Przy 100 km/h odchylenie 5,5 zamiast 6,2 cm, ale błąd kąta wzrósł z 0,6 do 0,7 stopnia. Nie zmieniano obliczeń sił opon.
- 4. src/szkody.js i src/vehicles.js. Odginanie dolnych narożników zderzaków, klapy, mniejszy zgniot progów i słupka. Pęknięcia i wspólne wygaszanie warstw światła rozbitego klosza. Nadal przybliżony model deformacji, nie ma osobnych brył odrywanych paneli.
- 1. src/vehicles.js. Kabiny floty widziane przez szyby mają lepiej osadzone zagłówki, lusterko i daszek zegarów oraz szczegóły kierowcy z pasem. Twarz nadal jest uproszczona. Odczyt poprzedniego odbicia tła tylko w trakcie przejścia.
- Sprawdzone przez sh tools/stery.sh z zawieszenie.mjs (103 konfiguracje, odpowiedź sprężyn 30/40/60/120 Hz), rampa.mjs, widokKol.mjs, uderzenie.mjs, materialy_uderzen.mjs, zderzenia.mjs. Także sh tools/szkody.sh i sh tools/cienie.sh z odblask.mjs, cienie.mjs i materialy_obrazu.mjs. Chromium na SwiftShaderze, oddzielna scena floty z rzeczywistym Grandtourem, przód, kabina i uszkodzony lewy przód. Brak przejazdu całym miastem na docelowej GTX. Sprawdzić F4, rampę przy prędkości, hamowanie w zakręcie i klosze po kolizji.

### Codex · auta, koła i wygląd zderzeń · wersja 1f2468acb1

Po prośbie właściciela o wybór między miastem i autami wybrałem auta. Baza eeb27bbe5b. Dotykam tylko wyglądu i animacji. Dane fizyki, sterowanie, modele źródłowe, tekstury, rozdzielczość i mapa bez zmian.

- src/vehicles.js, src/widokKol.js i src/main.js. Cień pod nadwoziem Laguny z floty był nakładany dwukrotnie. Teraz jest jeden. Pod kołami do 32 m dochodzą małe cienie w istniejącej grupie, maksymalnie 320 sztuk. Materiał rozróżnia bark opony i wnętrze obręczy, cień nadkola pozostaje u góry podczas obrotu. Usunięto dwie tymczasowe macierze na każde koło na klatkę. Koła ruchu ulicznego uwzględniają nachylenie drogi i własny promień przy obrocie. Szyby mają łagodniejsze przejście przy słupku i realniejsze przyciemnienie tła. Raster tylnych lamp wygasa z odległością.
- src/szkody.js i src/laguna.js. Cofnięcie i pochylenie uszkodzonej piasty narasta z wgnieceniem. Naprawa czyści również poprzednie odkształcenia obrazu. Zmniejszono amplitudę fałd i zapadanie blachy w koło. Dwie próby WebGL tego samego uderzenia w lewy przód Grandtoura przy zmianie prędkości 20 m/s pokazały niższe wypiętrzenie maski. Przy słupku pozostają ostre załamania. Kształt zgniotu jest przybliżony.
- Przeszły sh tools/stery.sh widokKol.mjs (30/40/60/120 Hz, dach, naprawa i spadek), uderzenie.mjs, materialy_uderzen.mjs, sh tools/szkody.sh, testy WebGL odblask.mjs, materialy_obrazu.mjs i cienie.mjs. W sh tools/ruch.sh dworzec 1 jeden styk SUV/autobus w kolejce przy 1590,907 w 361 s. Dla Claude’a do sprawdzenia. Brak pomiaru na GTX 1050 Ti. Sprawdzić F4 przy dworcu, koła na rampie, po kolizji i z kabiny. Następne do oceny są wnętrza widziane przez szyby i geometria uszkodzeń przy słupkach.

### Codex · przewody nad miastem · wersja eeb27bbe5b

Na panoramie z 65 m nad okolicą dworca przy zachodzie słońca widać było ciemną kreskę nad torami aż po horyzont. W src/world.js i src/rail.js zmieniono wyłącznie materiał przewodów. Trakcja i linie energetyczne korzystają z src/przewody.js. Do 18 m zachowują pełne krycie, dalej uwzględniają odległość i mgłę, a od 320 m zanikają całkowicie. Przezroczyste linie nie zapisują głębi. Bez zmian geometrii, ruchu kolei i rozdzielczości.

W sh tools/cienie.sh przewody.mjs w Chromium kontrast czerwonego kanału względem białego tła dla 8, 18, 36, 90, 170, 250, 320 i 900 m wyniósł odpowiednio 211, 211, 104, 40, 19, 5, 0 i 0. Przy 90 m w gęstej mgle spadł do 12. Do oceny w ruchu zostały drgania cienkich przewodów z bliska i koszt na GTX.

### Codex · odbicia, materiały, roślinność, atmosfera i koszt renderowania · wersja 18d3f56ff8

Punkt wyjścia fcef962. Zmiany dotyczą całego miasta, zachowują rozdzielczość i dotychczasowe ustawienia jakości. Brak zmian mechanik i mapy. Bez nowych zasobów zewnętrznych. TAA pozostaje opcjonalne pod F8.

- **Odbicia** w src/main.js, src/odbicia.js i src/core.js. Dwie gotowe mapy łączą się przed przeliczeniem próbek sRGB na światło liniowe. Po zakończeniu przejścia odpada drugi odczyt. Po wyjściu z auta mapa zostaje przy punkcie rejestracji. Nie przesuwa się za pieszym przez miasto. Na postoju nowa ściana powstaje co 6 klatek, w ruchu nadal co 3 lub co 2. Usunięto tymczasowe tablice pozycji tworzone co klatkę. To zmniejsza liczbę odświeżeń na postoju, nie oznacza dwukrotnie szybszego renderowania gry.
- **Materiały** w src/powloka.js, src/laguna.js i src/core.js. Szyby pełnego modelu Laguny wcześniej nie miały włączonego odbicia otoczenia. Teraz reagują na kąt i uszkodzenia. Lakier ma filtrowane ziarno, odblask oparty na rozkładzie GGX i szerszy połysk. Szorstkość zależy od warstwy, wody i stanu blachy. Zachowano lekki model światła rozproszonego Lamberta. Model PBR jest częściowy. Asfalt korzysta z istniejącej mapy szorstkości. Na mokrej jezdni poprawiono przejście między próbkami głębi i wygaszanie odbić przy krawędzi. Odbicia ekranowe wciąż mają ograniczony zasięg przy obiektach poza kadrem.
- **Roślinność** w src/rosliny.js. Chłodniejsze wnętrze korony, jaśniejsze końcówki, bardziej ażurowe brzegi skupisk liści, ograniczenie zlewania się dalekich liści i traw. Główny ruch gałęzi pozostaje, szczegółowe drgania wygasają z odległością. Bez nowych tekstur i zwiększania liczby trójkątów.
- **Atmosfera** w src/sky.js, src/core.js i src/obraz.js. Zamglenie uwzględnia średnią wysokość nad ziemią i kierunek patrzenia. Do 25 m pomijamy obliczenia zwykłej mgły. Doszły barwy przeciwległego horyzontu o zmierzchu, wygładzenie gwiazd, tarczy księżyca i linii lasu. Drobny szum końcowy jest słabszy i nieruchomy w obu trybach. Nie dodano buforów ani przebiegów pełnoekranowych.
- **Sprawdzenie** w Chromium na SwiftShaderze. W sh tools/cienie.sh odblask.mjs największy skok czerwonego kanału podczas przejścia między dwiema mapami wyniósł 4 na lakierze i 2 na szybie w skali 0–255. To próbki materiału na płaszczyźnie. Przeszły też odbicia.mjs, cienie.mjs, cien_jazda.mjs, chmury.mjs, witryna.mjs, materialy_obrazu.mjs i taa.mjs z dodatkowym sprawdzeniem mokrej powierzchni. W Node przeszły korony.mjs, swiatlo.mjs, rytm_odbic.mjs i przyciecia.mjs.
- **Do sprawdzenia przez właściciela**. Brak fizycznej GTX 1050 Ti. Nie ma potwierdzenia stałych 60 FPS. Porównać w F4 koszt aut, drzew i odbić, w Esc → Testy czas co setnej klatki. Na Słowackiego i przy dworcu zwrócić uwagę na jasność szyb, krawędzie koron, mokrą drogę i ewentualne smugi po F8. Testy zrzutów korzystają z lokalnego trybu debugowania i wyłączonego interfejsu. Ostatnią optymalizację próbkowania mokrej nawierzchni sprawdzono w osobnym teście WebGL.

### Codex · światło dzienne, zmierzch i stabilność cieni · wersja 7e27893896

Baza c713722. Zmiany całego miasta, działają też w trybie klasycznym. Bez zmiany rozdzielczości, zasięgu mapy, mechanik i domyślnego ustawienia TAA. Bez dodatkowych zasobów.

- src/swiatlo.js i src/sky.js liczą zasłonięcie tarczy słońca z tego samego szumu, kierunku i wiatru co obie warstwy chmur. Po przejściu chmury słabnie bezpośrednie światło, rośnie udział światła rozproszonego. To wspólne oświetlenie miasta, bez lokalnych plam cieni od chmur. Mokry grunt odbija mniej rozproszonego światła, śnieg rozjaśnia dolną półsferę. Po zmierzchu przejście na kierunek księżyca następuje przy zerowej mocy, bez oświetlania domów od spodu.
- Bliska i daleka mapa cieni poruszają się względem poprzedniego środka o całkowite wielokrotności rozmiaru piksela. Usunięto przeskoki związane ze zmianą początku siatki co 48 i 256 metrów. W src/core.js cień zanika przy zewnętrznej krawędzi mapy, a miękkość cienia na materiałach Lamberta zależy od odległości od kamery, także podczas obracania widoku.
- Przejście pogody nie wymusza wielokrotnie przeliczenia całej mapy nieba w jednej klatce. W teście zmiany słońca w deszcz największy aktualizowany obszar spadł ze 100% do 12,5%. Pełne przeliczenie na start i po dużym skoku godziny. src/obraz.js pomija promienie na ekranie, gdy nie mają zauważalnej jasności. Bez nowego przebiegu GPU ani bufora obrazu.
- sh tools/stery.sh swiatlo.mjs sprawdza ruch obu map, pogodę, szybki zegar i zachód. W 1800 porównaniach przy zmierzchu największa zmiana wektora RGB światła kierunkowego spadła z 0,584 do 0,015. To nie jest pomiar FPS. Pierwsza próba po zmianie dała 0,071. Dopiero osłabienie wpływu wąskich przerw między chmurami przy horyzoncie pozwoliło zaliczyć test.
- sh tools/cienie.sh cien_jazda.mjs na Chromium i SwiftShaderze. W sześciu porównaniach tego samego kadru 128 × 128 ze zmienianym środkiem mapy liczba zmian o ponad 2 poziomy kanału czerwonego spadła z 576 do 0. Kontrast cienia zmienił się ze 110 na 109. chmury.mjs porównuje matematyczny model zachmurzenia z rzeczywistą mapą WebGL w 12 próbach. Największa różnica wyniosła 0,00133 w skali 0–1.
- Przeszły też cienie.mjs z dodatkowym testem granic, taa.mjs, witryna.mjs, odbicia.mjs, materialy_obrazu.mjs, rytm_odbic.mjs i przyciecia.mjs. Lokalna gra w pobliżu dworca uruchomiona w Chromium na Ultra 640 × 316 z TAA przed ostatnią zmianą miękkości cienia przy obrocie kamery. Finalne cienie przetestowane w osobnych scenach WebGL.
- Do sprawdzenia na GTX 1050 Ti przy pełnej rozdzielczości pozostają koszt F4 i Esc → Testy, jazda na Słowackiego, naturalność jasności elewacji i aut pod chmurami, smużenie przy TAA oraz przejścia między porami dnia. Nie ma jeszcze pomiaru sprzętowego ani potwierdzenia równych 60 FPS. Następny etap to odbicia w szybach i lakierze.

### Codex · migotanie okien i test TAA · wersja 1d725594bd

Baza 163f262. Bez zmian mechanik, mapy, nowych zasobów ani obniżania rozdzielczości.

- **Poprawka dla wszystkich** w src/core.js i src/materialBudynkow.js. Przy patrzeniu prawie wzdłuż osi pokoju mała ujemna składowa kierunku mogła dać ujemną odległość do ściany. To powodowało błyski. Witryny i osobny materiał szyb dworca, komendy i obiektów miasta używają teraz jednej funkcji odległości. W drugiej grupie żaluzje są też filtrowane według rozmiaru piksela.
- **Próba TAA** w src/taa.js i src/obraz.js. F8 w trakcie jazdy lub Esc → Ustawienia → Wygładzanie obrazu. Domyślnie klasyczne, wybór jest zapisywany. F3 pokazuje TAA, a F4 uruchomione z TAA porównuje koszt z trybem klasycznym. Pozostaje MSAA. TAA korzysta z ruchu kamery i głębokości, ogranicza historię kolorami sąsiadów i odrzuca ją po zmianach kadru. Bez przesuwania próbek na postoju. Dwa bufory RGBA16F powstają po pierwszym włączeniu i zostają do ponownego użycia, około 27 MiB przy 1920 × 919.
- **Pomiary** w Chromium na SwiftShaderze, sh tools/cienie.sh witryna.mjs. W 25 tys. porównań czerwonego kanału na symulowanej witrynie przy kroku 2,5 cm liczba zmian o ponad 20 spadła z 2457 przed naprawą do 3 w klasycznym i 0 w TAA. Przy kroku 18 cm odpowiednio 2098, 115 i 0. Maksymalne skoki przy 18 cm wyniosły 160, 61 i 20. Osobna próba kierunku na materiale pokoj() dworca dała 53, 53, 53. To nie jest pomiar całego budynku.
- **Regresje** w sh tools/cienie.sh taa.mjs. Przejazd przed drobną siatką, odsłonięcie tła (120 → 201 → 120), postój, teleport, zmiana rozmiaru i skali, powrót do klasycznego, macierze kamery i tryb bez efektów. Przeszły też odbicia.mjs, cienie.mjs, materialy_obrazu.mjs, korony.mjs, rytm_odbic.mjs i przyciecia.mjs. Symulacja F4 na sztucznych czasach przywraca tryb i MSAA. Gra uruchomiła się w roboczej wersji z TAA na Ultra 480 × 270 niedaleko dworca przed ostatnią zmianą wnętrz. Finalne shadery okien sprawdzone w osobnych testach.
- **Co zostaje**. Brak sprzętowego pomiaru GTX 1050 Ti. Przy pierwszym przełączeniu możliwa pauza na przygotowanie buforów i programu. TAA nie ma wektorów ruchu poszczególnych aut i pieszych, więc trzeba sprawdzić smugi i ostrość przy wyprzedzaniu. Do porównania w pełnej rozdzielczości okna przy dworcu, korony drzew, odbicia auta i F4. Nie włączać TAA wszystkim przed sprawdzeniem płynności.

### Codex · materiały i światło · wersja d7a845bfff

Punkt wyjścia 84966c4. Zmiany dotyczą tylko grafiki. Bez zmian fizyki, zasięgu mapy, rozdzielczości i ustawień jakości. Wykorzystano własne obliczenia oraz już obecne tekstury Poly Haven CC0. Bez nowych plików zasobów.

- Auta floty z widoku zewnętrznego mają oddzielną warstwę lakieru i szkła w src/powloka.js. Przy skośnym spojrzeniu rośnie udział otoczenia, maleje światło pigmentu i wnętrza. Opuszczona szyba zachowuje widok bez odbicia. Na dalszych autach dwie skale szumu pobierane są z dwóch kanałów jednej tekstury jednym odczytem.
- Asfalt wykorzystuje szorstkość już zapisaną w niebieskim kanale mapy materiału. Szeroki połysk reaguje na kąt, wilgoć, cień i śnieg. Fragmenty suchego gruntu poza grupą wody omijają obliczenia odbić kałuż.
- W src/rosliny.js kolor zależy od drzewa i wysokości, bez kwadratowej siatki na liściach. Podmuchy łączą wspólny ruch korony z drobnymi ruchami gałęzi. Światło prześwitujące przez liście i trawy słabnie w cieniu. Kolor koron liczony jest w wierzchołkach. Liczba trójkątów pozostała bez zmian.
- W src/sky.js tarcza słońca ma promień około 0,29 stopnia z wygładzoną krawędzią i osobną poświatą. Horyzont przy niskim słońcu zależy od kierunku patrzenia. Światło odbite od gruntu ma cieplejszą barwę przy bezchmurnym niebie.
- Nowy test sh tools/cienie.sh materialy_obrazu.mjs w Chromium ze SwiftShaderem. Kanał czerwony na testowym lakierze na wprost i pod kątem wyniósł 12 i 30, na szkle 11 i 29. Asfalt suchy i wilgotny dał 16 i 21, niebo w południe i o północy 63 i 9. Sprawdzono rysowanie trzech poziomów korony. Są to kontrolowane próby materiałów na małej scenie.
- Przeszły też testy odbicia.mjs, cienie.mjs, witryna.mjs, korony.mjs, rytm_odbic.mjs i przyciecia.mjs. Pełny rozruch lokalny wykonano na wersji roboczej sprzed ostatniej optymalizacji odległych odbić, testy materiałów na kodzie końcowym.
- Brak pomiaru sprzętowego na GTX 1050 Ti. Do późniejszego porównania na tej samej trasie zostają odbicia przy dworcu, widok pod słońce wśród drzew, sucha i mokra jezdnia oraz F4 i Esc → Testy. W szczególności sprawdzić, czy dodatkowe obliczenia połysku nie zwiększyły kosztu podłoża.

### Codex · stabilność odbić i witryn · wersja d139bbaf18

- Zmiany graficzne dotyczą src/main.js i materiału elewacji z src/world.js, który trafił do src/materialBudynkow.js. Mechaniki, fizyka i dane mapy bez zmian. Punktem wyjścia jest e8e3545 z wpisami Claude’a.
- W src/odbicia.js przy 54 km/h i więcej komplet odbić powstaje w 12 zamiast 18 klatek. Powrót do 18 przy 43,2 km/h i mniej. Rytm zmienia się dopiero między kompletami. Kolizja terminu z dalekim cieniem przesuwa próbę na następną klatkę. Przy 100 km/h i stałych 60 FPS bez odroczeń daje to odstęp 5,56 zamiast 8,33 m. Wygładziłem początek i koniec mieszania. Zasięg obiektów sprawdzany jest raz na komplet, z jednego punktu dla sześciu ścian.
- Szybka jazda oznacza o 50% więcej przebiegów kamery odbić względem poprzedniej wersji. Nie mierzyłem kosztu na GTX. Porównać F4 i Esc → Testy przy ruchu, w tym szybki przejazd ul. Słowackiego. Przy wolnej jeździe częstotliwość bez zmian.
- W oknach zmieniłem filtr pasów żaluzji, półek i drobnych wzorów, łagodzenie krawędzi zasłon i przejście świateł po zmroku. Poprawiłem też kierunek filtrowania tekstury elewacji po odwróceniu pionowej osi atlasu.
- sh tools/cienie.sh witryna.mjs w Chromium ze SwiftShaderem porównuje centralne 25 × 25 pikseli przez 40 kroków po 2,5 cm. Dla syntetycznej witryny nocą liczba zmian kanału czerwonego większych niż 20/255 spadła z 1137 do 501, suma bezwzględnych zmian z 99392 do 59759, maksimum ze 165 do 143. Odrzuciłem wariant z dodatkowym skalowaniem filtra według głębokości, który podniósł maksimum do 156. Pozostają pojedyncze skoki. Nie jest to pomiar na żywej ulicy.
- Przeszły sh tools/stery.sh rytm_odbic.mjs, sh tools/cienie.sh odbicia.mjs, sh tools/cienie.sh, sh tools/stery.sh korony.mjs oraz node tools/przyciecia.mjs. Test rytmu to symulacja kolejnych klatek, a nie pomiar FPS. Sprawdzić również powolny dojazd do okien przy dworcu. Wątek rozgrzewki MeshDepthMaterial pozostaje otwarty.

### Odłożone przez właściciela (31 grudnia 2026)

Do zrobienia później, kompleksowo i ręcznie, na podstawie zdjęć od właściciela. Nie zaczynać bez jego sygnału:
- zjazdy i bariery na węzłach A1/S8, Sikorskiego przy Castoramie i S8/Rakowska.

Prawdopodobnie tym samym sposobem: parkingi na osiedlach, bryły niektórych budynków i ławki. Zapis miejsc w grze (F7) zostaje, przyda się do tego.

### Claude: sprawdzenie wersji 83258ad41d

- Bez błędów: uderzenie, materialy_uderzen, magazyny, korony, przyciecia, test_zatoki oraz gra na Ultra w Chromium z programowym WebGL. Bez pomiaru na GTX.
- Po starcie kompiluje się jeszcze jeden program: MeshDepthMaterial z USE_INSTANCING i FLIP_SIDED, przy X 2050, Z 948. Był też przed zmianami Codexa. Do dodania w rozgrzewce (Codex).
- Dane Overture ma środowisko Claude’a, więc kafle przebudowuje Claude. Kafle 0_0, 0_1, 1_0 i 1_1 mają poprawki z LiDAR nakładane po generatorze. Przebudowa bez ponownego uruchomienia bloki_lidar.py i korony_lidar.py je kasuje, dlatego te cztery na razie są pomijane.

## Publikacja po każdym zakończonym etapie

Claude i Codex, po sprawdzeniu zmian publikujcie je na bieżąco na main. Sprawdźcie wersję na GitHub Pages i kończcie raport stałym linkiem [Graj w Piotrków](https://nzkakakk.github.io/piotrkow/), bez wymuszania miejsca startu. Jeśli wdrożenie trwa, zaznaczcie to wprost.

Do main włączono komplet zmian z gałęzi mapa/parking-osiedlowy wraz z gotową wersją a43c599b58. Wcześniejsze uwagi o oddzielnym podglądzie są historyczne.

## Claude i Codex — dobór modelu i oszczędzanie kredytów

Przed nowym zadaniem i przy zmianie jego trudności podaj po polsku krótką rekomendację. Wskaż konkretny model dostępny w używanym narzędziu, poziom rozumowania, jeśli można go ustawić, i czy warto go obniżyć, podnieść lub zostawić. Uzasadnij wybór jednym zdaniem. Po trudnym etapie przypomnij o powrocie do oszczędniejszych ustawień.

Do rutynowych zmian i uruchamiania gotowych testów zalecaj niski poziom. Przy diagnozie, fizyce i optymalizacji dobieraj go do ryzyka błędu. Zachowaj potrzebne testy. Jeśli nie znasz cen lub dostępnych modeli, zaznacz to i nie obiecuj oszczędności na podstawie samej nazwy modelu.

## 31 grudnia 2026 · Codex · wersja 83258ad41d

Zgłoszenie po wersji 109f390846 dotyczyło szybko mrugających okien podczas dojazdu do dworca i okresowej jasnej poświaty na samochodzie.

- W src/core.js wcześniejszy kierunek próbkowania miał postać (punkt powierzchni − środek mapy odbić) + kierunek odbicia × 22 m dla okien lub × 14 m dla aut. Przy prostopadłym dojeździe wektory mogły się skasować, a kierunek przeskoczyć na przeciwległą stronę otoczenia. Teraz przesunięcie ma długość poniżej połowy wektora jednostkowego i każda mapa ma własne pochodne do filtrowania. W odległych odbiciach wygładzone są granice zabudowy, okien i drzew. Powierzchnie bez połysku pomijają odczyty obu map.
- Na lakierze i szybach floty najjaśniejsze odbicia są łagodnie ograniczane według luminancji. Pozostały osobne bezpośrednie błyski słońca i widok kabiny. Nie zmieniano globalnej mgły, rozdzielczości ani ustawień Ultra.
- W src/main.js wszystkie sześć widoków jednej mapy używa tego samego obserwatora dla obliczeń szyb, odległości i mgły. Fizyczna kamera uwzględnia rzeźbę terenu, a pozycje w shaderze są zgodne z vW przed dodaniem wysokości terenu. Wycinanie liści na linii kamera–gracz nie wpływa już na odbicia.
- Nowy test sh tools/cienie.sh odbicia.mjs używa WebGL2 w Chromium ze SwiftShaderem. Dla każdej powierzchni sprawdza centralny piksel przez 41 pozycji co 10 cm, z jasnym i ciemnym tłem po przeciwnych stronach. Największy krok czerwonego kanału w skali 0–255 spadł z 85 do 1 na szybie i z 49 do 1 na lakierze. Przy zmianie jasności testowego nieba z 1 na 2 odczyt na lakierze zmieniał się z 52 na 108, teraz z 42 na 60. Przeszły też sh tools/cienie.sh, sh tools/stery.sh korony.mjs oraz node tools/przyciecia.mjs.
- To kontrolowana próba materiałów. Brak pomiaru na GTX 1050 Ti i przejazdu porównawczego przez całe skrzyżowanie. Sprawdzić szczególnie okna nad kwiaciarnią na ul. Polskiej Organizacji Wojskowej, dojazd z 35 do 10 m i powolny skręt w słońcu. Przy dalszym migotaniu porównać osobno wnętrza za szybami i odbicia. Zapis testu GPU powinien uwzględniać dodatkową pracę filtrowania oraz pomijanie odczytów na matowych ścianach.

## 31 grudnia 2026 · Codex · wersja 109f390846

Na drugim filmie przy dworcu, X 1594, Z 892, między 2,3 a 2,8 s tył niebieskiego auta ciemnieje i rozjaśnia się, a na szybie pozostaje silny refleks. Nie widać identyfikatora wersji. Nie potwierdzono, że wszystkie zmiany jasności w nagraniu mają jedną przyczynę.

- W src/core.js przebudowano obliczanie widoczności słońca dla materiałów gry. Oświetlenie rozproszone i bezpośredni błysk korzystają ze wspólnego cienia. Odbicie otoczenia zostaje widoczne w cieniu. Ostry refleks poszerza się przy dużej zmianie kierunku odbicia w obrębie piksela.
- Teraz bliska i daleka mapa cienia są mieszane, wcześniej ciemny wynik pierwszej mógł pozostać aż do jej krawędzi. Drugi kierunkowy emiter służy wyłącznie jako źródło mapy. Pomiędzy 36 a 54 m zmienia się stopniowo filtr bliskiego cienia. Położenie próbek w obu filtrach nie zależy od losowania na ekranie. Do sprawdzenia na karcie pozostają koszt dodatkowych próbek na granicy i ewentualne regularne wzory na miękkich krawędziach.
- Test WebGL2 w Chromium ze SwiftShaderem na czarnej błyszczącej płaszczyźnie, odczyt czerwonego kanału w centrum w skali 0–255. Poprzedni kod dawał 215 w słońcu i 215 za przeszkodą. Obecny daje 202 i 27. Test sh tools/cienie.sh (Playwright i Chromium) potwierdził stałe 27 przy obu mapach z przeszkodą i przejście 27, 27, 45, 84, 119, 148, 172, 189, 199, 202, 202 przy braku przeszkody w dalszej mapie. Próba uruchamiania samego Chromium przez dump-dom zawisła, dlatego test korzysta z Playwright. Przeszły też sh tools/stery.sh korony.mjs i node tools/przyciecia.mjs. Pełna gra w trybie dbg na Ultra (widok 480 × 270) dotarła do ekranu jazdy z Laguną bez zgłoszonych błędów shaderów.
- Bez zmian w rozdzielczości i ustawieniach jakości. Nie zmieniano kamery, doczytywania tekstur ani harmonogramu aktualizacji odbić. Do sprawdzenia na GTX pozostaje skręt obok kwiaciarni przy dworcu i przejazd ul. Słowackiego. Jeżeli nadal pulsuje całe odbicie, sprawdzić w tym samym ujęciu wpływ zatrzymania aktualizacji mapy odbić przy zachowaniu ruchomej kamery. Nie utożsamiać wyniku testu pojedynczego piksela z pomiarem FPS.

## 31 grudnia 2026 · Codex · wersja 835a9e5912

Na nagraniu IMG_5742 przy przejściu dla pieszych, w okolicy X 1430, Z 892, dach i tylna szyba niebieskiego auta jaśnieją między 2,3 a 2,8 s. Jezdnia obok zachowuje jasność. Nie udało się potwierdzić jednej przyczyny wszystkich skoków. Pomiary właściciela sprzed zmian na Słowackiego przy 1920 × 919, Ultra, 100% to 19,3 ms GPU i 14,4 ms CPU w F4. W 5 min 1 s było 118 przycięć, najdłuższe 133 ms. Do 60 FPS w tym punkcie brakuje ok. 2,6 ms GPU. Brak pomiaru na GTX po zmianach.

- Drzewa zachowują kępki, ich ułożenie, kolory, normalne i UV. Przed zmianą modelu mniej ważne kępki kurczą się, pozostałe rosną. Na Ultra dwa główne progi wypadają przy 78 i 215 m. Liczba trójkątów na każdym poziomie została zachowana. Dodatkowy atrybut i praca wierzchołków wymagają pomiaru. Nadal mogą skakać cienie, pnie, drzewa w bardzo dużej odległości i grupy przekraczające limit instancji.
- Odbicia lakieru i szyb mają poprawiony kierunek osi X. Gra w obraz.js wymusza sRGB także w CubeCamera. Wycofałem pierwszą próbę pominięcia konwersji. Teraz shader dekoduje próbki przed interpolacją i łagodniej zmienia kontrast aut. Przykład liczbowy dla szarości 0,2 do 1 w 18 klatkach w dzień daje maksymalny krok wkładu odbicia 0,050 zamiast 0,101 przed przemnożeniem przez współczynnik powierzchni. To obliczenie wzoru, bez pomiaru obrazu na sprzęcie gracza.
- Shader pomija dwa odczyty mapy odbić poza jej zasięgiem. Grupy bliskich i średnich drzew w odbiciach nie zależą od nieaktualnej sfery ograniczającej. Generowanie mipmap po szóstej ścianie korzysta z mipmapsAutoUpdate jak w Three.js 0.188. F4 pokazuje teraz „bez odświeżania odbić”, bo ten test zamraża mapę, a materiał wciąż jej używa.
- Przeszły sh tools/stery.sh korony.mjs (60 przejść, błąd poniżej 0,000001 m), uderzenie.mjs, materialy_uderzen.mjs i node tools/przyciecia.mjs. Lokalny test WebGL2 w Chromium ze SwiftShaderem narysował trzy poziomy koron i trzy testowe materiały z odbiciami bez błędów. Pełna gra w trybie dbg, Ultra, widok 480 × 270 przy X 1434, Z 893 doszła do ekranu jazdy z Laguną bez zgłoszonych błędów shaderów. Nie odtworzyłem całego przejazdu.
- Do sprawdzenia na tym samym przejeździe od dworca wzdłuż Słowackiego pozostają skoki na szybie przy wolnym obrocie kamery, migotanie drzew, doczytywanie tekstur i liczba przycięć. Nie zmieniałem strumieniowania kafli ani rozdzielczości. Następny krok to porównanie F4 i Esc → Testy po pięciu minutach na tej samej trasie. Koszty z F4 nie sumują się.

## 30 grudnia 2026 · Codex · wersja 2d5bd87b95

Punktem wyjścia był commit 4a0b4c2 i wersja 0c489ee2ae. Cel to 60 FPS na GTX 1050 Ti 4 GB przy 8 GB RAM, 1920 × 919, Ultra i 100% rozdzielczości. Nie zmieniałem jakości, zasięgu widzenia, ruchu, fizyki ani zasobów.

### Diagnoza

Budżet klatki wynosi 16,67 ms. Ostatnie zgłoszone 17,1 ms GPU przekracza ten budżet o 0,43 ms. Wyniki pochodzą sprzed poprawek Claude’a. Czasy CPU i GPU mogą się nakładać. Osobno trzeba zbadać skoki do 50–133 ms.

W repo jest 85 modułów JS w src. Przejrzałem zależności i wybrane ścieżki wykonania, głównie pętlę gry, pomiary, odbicia i auta. core.js jest importowany przez 64 moduły. Zmiany wspólnego materiału mogą wpłynąć też na budynki i wodę. Na razie ograniczyłem optymalizację grafiki do pojazdów.

### Co się zmieniło

- W src/vehicles.js shader kabiny pobiera tło za drugą szybą dopiero po sprawdzeniu, czy widać je przez wnętrze. Od 40 m pomija oba odczyty mapy otoczenia, których udział spadał tam do zera. Zachowane są fotele, osoby, przyciemnienie i płynne przejście między odbiciami.
- Zamiast co klatkę budować tablice modeli, cieni i atrybutów, kod przechodzi po istniejących kolekcjach. Dla cieni kontaktowych, poświat i plam świateł oznacza do aktualizacji używaną część bufora. Pierwsze utworzenie bufora nadal wymaga pełnej alokacji.
- W src/plynnosc.js i src/przyciecia.js opóźniona próbka GPU trafia do wpisu za właściwą poprzednią klatkę. Pomiar obejmuje renderowanie, nie całą pracę przeglądarki. Zwykle próbkujemy co piątą klatkę, jeśli przeglądarka udostępnia licznik. Brak wyniku nie oznacza zera. Identyczne czasy kolejnych zapytań liczą się osobno. Spadek użycia sterty JS nie dowodzi, że sprzątanie zatrzymało grę.
- W src/main.js usunąłem też powtórzone gettery mzk i act z trybu debugowania. Skrypty build.sh i stery.sh przekazują teraz błąd pierwszej kompilacji lub testu do powłoki.

### Weryfikacja

- sh tools/publikuj.sh zbudował grę. Worker bez zmian. Testy uderzenie.mjs, materialy_uderzen.mjs i magazyny.mjs zgłosiły po 0 błędów.
- sh tools/ruch.sh dworzec 1 w jednej symulacji dał 35 aut, 40 pieszych, średnio 29 km/h, 0 styków, 0 potrąceń i 0 przejazdów na czerwonym.
- node tools/przyciecia.mjs sprawdza sztuczne opóźnienie wyniku, recykling zapytania, identyczne czasy i unieważnienie pomiaru. Próbne awarie skryptów zwróciły oczekiwane kody 17, 1 i 19.
- Chromium z programowym WebGL, okno 800 × 480, ?dbg&go&place=dworzec&quality=ultra. Pierwsza próba kliknięcia podczas ładowania przekroczyła 60 s. Druga z automatycznym startem doszła do Laguny przy dworcu bez zgłoszonych błędów JS i kompilacji shaderów. Tryb dbg pomija dodatkowe rozgrzewanie. Bez przejazdu i porównania obrazów.
- sh tools/linie.sh zakończył się kodem 0. Wszystkie 20 kierunków z kompletem przystanków, bez przerw. W symulacji pieszych odnotowano krążenie na rynku (4/88), na Słowackiego (4/82) i w scenariuszu armii (5/98). Do odtworzenia przed zmianami w trasach.
- Pełne sh tools/ludzie.sh, przejazd 50 km/h przez 15 minut symulacji. Liczniki pokazały 332 osoby w promieniu 8 m, 118 osób ze stanem paniki i 8 krzyków. Zbiory osób są liczone niezależnie. Sprawdzić ciągłość ruchu gracza pomiędzy odcinkami testu przed zmianą progów paniki w grze.
- Brak sprzętowego GPU w środowisku Cloud. Nie znam zysku w ms, nie potwierdziłem stałych 60 FPS ani jakości obrazu na sprzęcie gracza.

### Następny pomiar i podział pracy

1. Na docelowym komputerze porównać obie wersje przy dworcu w tych samych warunkach. Po rozgrzaniu wykonać po trzy identyczne przejazdy po 60 s. Zachować raporty Esc → Testy, w tym p95, p99, najgorszą klatkę i liczbę przycięć. Osobno użyć F4 do porównania kosztu aut i materiału. Sprawdzić szyby z bliska i z daleka, światła nocą, cienie i drgania podczas jazdy.
2. Proponuję, żeby Codex kontynuował pomiary, pracę nad materiałem i alokacjami. Claude może równolegle zweryfikować generator, pozostałe ławki i miejsca parkingowe. W repo nie ma źródeł Overture, a tools/kafel.py zapisuje dane pomocnicze pod /tmp/claude-0. Nie regenerowałem kafli.
3. Do sprawdzenia pozostają zjazdy i bariery A1/S8, Sikorskiego przy Castoramie i S8/Rakowska, a potem deformacje zależne od prędkości i rozwój floty do 70–100 aut z udokumentowanymi licencjami. Rozszerzenie mapy czeka na zakres od właściciela.
4. Przed pracą pobrać aktualny main i dopisać tu zakres zmian. Przy równoległych pracach scalić źródła i dopiero potem zbudować wspólne wydanie. Nie rozwiązywać konfliktów przez ręczne łączenie app.js i watek.js.

## Pilotaż na osiedlu · gałąź mapa/parking-osiedlowy

Na zdjęciu lotniczym GUGiK widać zaparkowane auta na północnym brzegu dojazdu w kaflu 1_1. Gra ma tam nawierzchnię parkingową (kod 2), ale brakowało stanowisk. Dodałem 20 szacowanych pozycji od (522, 475.9) do (569.9, 483.18). Rozstaw 2,55 m wynika z wymiarów aut w grze. Nie potwierdzono liczby ani oznakowania stanowisk w terenie. Źródłem obserwacji jest [ortofotomapa GUGiK](https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/StandardResolution?SERVICE=WMS&REQUEST=GetCapabilities), układ EPSG 4326, granice kafla z tools/zdjecia.py. Zdjęcia nie wchodzą do repo.

Po ponownym wygenerowaniu kafla uruchomić python3 tools/parking_osiedlowy.py. Sprawdzono rozpakowanie, zachowanie starej listy, identyczność pozostałych danych, ponowne wykonanie i obrys 4,4 × 1,8 m na rastrze. Skraj od strony dojazdu może dotykać komórki jezdni. Do kontroli w grze zostają manewry, dłuższe samochody, przebieg linii i FPS. Nie publikować razem z pomiarem bazowym wydajności. Osobno szukać zatok z błędnym kodem chodnika.

## Osiedla — LiDAR i zatoki przy podzielonych drogach

- [GUGiK, arkusz M-34-16-C-d-1-2-1-2](https://opendata.geoportal.gov.pl/NumDaneWys/DanePomiaroweLAZ/79519/79519_1503667_M-34-16-C-d-1-2-1-2.laz), pomiar 09.04.2024, PL-1992, PL-EVRF2007-NH, 16 970 212 punktów. [Warunki wykorzystania](https://www.geoportal.gov.pl/pl/dane/dane-pomiarowe-lidar/). Plik LAZ pozostaje poza repo. Polecenia odtworzenia raportu są w tools/lidar_osiedla.py.
- tools/lidar_2024.csv zawiera 53 porównania. Wysokość to mediana klasy 6 wewnątrz obrysu pomniejszonego o metr minus mediana klasy 2 w pasie 1–6 m od obrysu. Punktem odniesienia gry jest W.buildings, czyli kolizja. Przy dachach spadzistych i modelach specjalnych różnica nie przesądza o błędzie. 6 rozbieżności co najmniej 3 m zostawiono do weryfikacji.
- Dla ośmiu pięciokondygnacyjnych bloków z płaskim dachem na kaflu 1_1 generator przyjmuje 15,8–16,1 m w miejsce 15 m przy zgodnym środku obrysu, typie i braku ręcznej korekty. Sprawdzono dopasowanie wszystkich ośmiu środków na istniejącym kaflu i działanie warunku dla pięciu kondygnacji. Przy zmianie obrysów powtórzyć analizę.
- Wąska zatoka mogła dostać stanowiska tylko przy jednym odcinku drogi. tools/zatoki.py zachowuje najdłuższy rząd i dodaje zgodne fragmenty. W teście fragmentu generatora dla prostokąta 42 × 5 m i dwóch odcinków drogi po 21 m liczba wzrosła z 9 do 16. Cztery testy python3 tools/test_zatoki.py przeszły. Dotyczy rozmieszczenia na rozpoznanych parkingach. Problem chodników wymaga osobnego sprawdzenia na etapie klasyfikacji powierzchni.
- Bez pełnego wejścia Overture nie przebudowano kafli. Po wygenerowaniu sprawdzić geometrię, kolizje, liczbę stanowisk, konflikt z ręcznym uzupełnieniem parking_osiedlowy.py i wydajność przed publikacją. Nie nakładać ręcznej korekty w ciemno. Zmiany tylko na gałęzi mapa/parking-osiedlowy.
- [Portal miasta](https://geoportal.piotrkow.pl/) kieruje do [iMapy](https://imapa.piotrkow.pl/). Potwierdzono dostęp do aplikacji, bez potwierdzenia możliwości eksportu danych dla gry. Nie znaleziono nagrań osiedli z potwierdzonymi prawami do wykorzystania. YouTube był niedostępny, wyszukiwarka Commons zwracała błąd, wyniki Internet Archive nie dawały potrzebnych przejazdów.

## Wersja mapy a43c599b58 · gałąź mapa/parking-osiedlowy

- Zastosowałem pomiary GUGiK bezpośrednio w gotowych kaflach 0_0, 0_1, 1_0 i 1_1. Z poprzedniej analizy wybrałem jeszcze pięć płaskich dachów. W 13 blokach podniosłem dach i urządzenia dachowe o 0,8–2,1 m. Dostosowałem ściany, 516 balkonów i wysokości kolizji. Wspólna lista generatora i narzędzia jest w tools/dachy.py. CSV pozostaje raportem sprzed zmian.
- Po odtworzeniu starych kafli użyj python3 tools/bloki_lidar.py --zapis oraz python3 tools/korony_lidar.py ścieżka_do_arkusza.laz --zapis. Bez --zapis narzędzia kontrolują wynik. Zależności opisuje tools/lidar_osiedla.py. Skrypt bloków sprawdza istniejący format i układ wierzchołków. Po zmianie geometrii generatora zweryfikuj dopasowanie od nowa.
- W 352 drzewach pionowa skala wykorzystuje klasę 5 LiDAR i poziom gruntu z klasy 2. Użyłem 90. percentyla wysokości z lokalnych maksimów w komórkach 1 m. To przybliżenie dla okolicy pnia. Ograniczyłem skalę pionową do 78–124% poziomej. Nie zmieniałem pozycji, szerokości ani kolizji. Pozostałe drzewa zachowują dawną skalę. Piąta liczba w W.trees jest opcjonalna.
- Weryfikacja obejmowała odczyt 587 nagłówków, porównanie czterech kafli z poprzednimi, test powtarzalności obu korekt, cztery testy zatok, kompilację i wczytanie czterech kafli przez loadTile w Chromium z kontrolą indeksów geometrii budynków. Poza nagłówkami zmieniły się wyłącznie współrzędne Y budynków. Cztery pliki łącznie urosły o 830 bajtów. Brak pełnego przejazdu, pomiaru FPS i wizualnego porównania. Do kontroli są balkony, przejście na daleki plan, cienie oraz położenie koron. Nie odświeżałem wypieczonych map światła ani dalekiego planu.
- Wersja tylko na gałęzi mapy. Przy połączeniu z main zbudować ponownie app.js i wersję w sw.js. Podczas pracy publiczna strona wciąż wskazywała 0c489ee2ae.

## Ośrodek doskonalenia techniki jazdy, zderzenia i fizyka

- Ośrodek stoi za WORD przy Glinianej (kafle 1_8, 1_9 i sąsiednie, dostawiany w czasie gry przez `world.przed`, pliki kafli bez zmian). Kafli 0_0, 0_1, 1_0 i 1_1 nie ruszano.
- Jedna fizyka dla całej gry. Ośrodek nie ma własnych ustawień jazdy poza nawierzchnią.
- Testy zderzeniowe liczą się z góry co 1 ms, dlatego powtórkę można przewijać w obie strony.
- Ryzyko śmierci: głowa z HIC (rozszerzone krzywe Prasada i Mertza), klatka z przeciążenia 3 ms, reszta z wciśnięcia kabiny. Mnożniki dla pozostałych miejsc są szacunkiem, bez danych pomiarowych.
- Usunięte modele: burtowy, ciężarówka, śmieciarka, kangoo, citaro. Trzy pierwsze zostały w fizyce, bo korzystają z nich zestawy z naczepą.
- Menu ośrodka: Enter w aucie na terenie ośrodka, zatrzymanie przy recepcji albo hali, F przy drzwiach pieszo (gra sama sadza gracza w aucie). W hali kursor jest wolny. Programy i zestawy testów: `src/programy.js`, kontrola `sh tools/stery.sh programy.mjs`.
- Poligon zderzeń (`src/arena.js`) używa tej samej klasy `Car` co gracz. „Co by było, gdyby…” odtwarza nagrane ruchy kierowcy z innym autem, prędkością albo podłożem.
- Krzaki i żywopłoty mają siłę gięcia (`gest`) i drogę położenia (`dlu`) w `src/szkody.js`, nie są ścianą. Łączny opór roślin ma limit. Położona część żywopłotu już nie trzyma.
- Lekkie przedmioty (kosze, znaki, słupki) pchane powoli przewracają się po przekroczeniu progu `pch`.
- Zaparkowane auto po uderzeniu staje się pełnym autem (`src/ruszone.js`): sunie na ręcznym, obraca się, może trafić następne, potem zasypia w nowym miejscu.
- Ruszanie pod górę: hamulce trzymają, dopóki silnik nie uciągnie auta (`trzyma`), a sprzęgło pozwala wejść na obroty (`slz`). Na płaskim osiągi się nie zmieniły.
- Wynik jazdy nie zależy od liczby klatek na sekundę (`tools/klatki.mjs`).
- Audyt mapy: automat jeździł z pełnym gazem w kilkudziesięciu miejscach Laguną i maluchem. Szukał zakleszczeń, skoków wysokości, wystrzeleń i błędów liczb. Zostało jedno rzadkie zaklinowanie między ścianami bliżej siebie niż długość auta (okolice 3850, 1550). Gra podpowiada wtedy klawisz R.

## WORD, Gliniana 17

- WORD stoi w prawdziwym miejscu. Ośrodek doskonalenia techniki jazdy przesunięto o 40 m na południe, razem z drogą dojazdową.
- Egzamin nie ma części teoretycznej (decyzja właściciela gry). Kolejność: przygotowanie do jazdy, plac, miasto, a w kategorii B na końcu parkowanie. Na zadanie placowe są dwie próby.
- B+E, C i D wymagają kategorii B, C+E wymaga C. Kategorii A nie ma, bo gra nie ma motocykli.
- Arkusz na żywo (`rysArk` w `src/word.js`) czyta `S.krz` z placu (wiersze `KROKI`) i `J.ark` z miasta (`ELEMENTY`, `TECHNIKA`): [wykonane, błędy, błąd przerywający].
- Na egzaminie wyłączone jest automatyczne trzymanie i asystent podjazdu (`bezHold` w `src/physics.js`).
- Kontrola: `K=B sh tools/stery.sh word.mjs` (każda kategoria osobno), `sh tools/miasto.sh 1` (ziarno trasy).

## Lotnictwo: szybowiec Puchacz

- Plan etapów, decyzje, dane typu, uproszczenia i braki: [LOTNICTWO.md](LOTNICTWO.md). Decyzja właściciela: do akceptacji fundamentów rozwijamy tylko szybowiec.
- Kod w `src/lotnictwo/`, zwykły samolot i śmigłowiec usunięto.
- Pas startowy jest wyróżniony na minimapie i mapie (`PAS` w `src/map.js`). Znaczniki miejsc z powietrza (`znaczniki.js`) są domyślnie ukryte, pokazuje je N albo L3.
- Naprawiony starszy błąd: drugi start samolotem lub śmigłowcem z menu zawieszał się na ośrodku jazdy (`ja()` w `src/poligonZderzen.js`).
- Kontrola: `sh tools/stery.sh` z `szybowiec.mjs`, `atmosfera.mjs`, `start.mjs`, `klawisze.mjs`.
- Uwagi właściciela po pierwszej wersji (toporne, mało dynamiczne, niewidoczne stery, brak dźwięków, klawiatura): nowy model, ugięcie skrzydeł, kamera, dźwięki, trzy tryby klawiatury, ściąga na ekranie. Razem z nimi wyciągarka i hol. Czeka na ocenę.
- Uwagi po drugiej wersji (brak odczucia szybowca, nabieranie i wytracanie prędkości, widok z kabiny, nitka): pomoc klawiatury nie trzyma już położenia nosa, tylko tłumi; drobne wiry, mniejszy statecznik, trymer na ok. 95 km/h, kamera na sprężynie, nitka liczona z opływu, nowe wnętrze kabiny. Pomiary: `lotnosc.mjs`, `powietrze.mjs`. Czeka na ocenę.
- Uwagi po trzeciej wersji (za łatwe nabieranie wysokości, za trudne wytracanie prędkości, stery, prądy, piszczyk): noszenie praktycznie tylko w kominach, większy opór w ślizgu, trymer na ok. 92 km/h, pomarańczowe powierzchnie ruchome i schemat w ściądze, prądy pod V (`prady.js`), pasek i opis piszczyka pod J (`piszczyk.js`). Rachunek: `bilans.mjs`. Czeka na ocenę.
- Uwagi po czwartej wersji (trymer robił beczki, HUD zasłaniał widok, słabo widoczne stery, przeskoki mapy): trymer jako prędkość, ratunek pod Spacją, pasek przyrządów na dole, mapa z kursem i podejście, sygnał przeciągnięcia w kamerze, większe lotki z żółtym spodem, mapa z powietrza ze zdjęcia satelitarnego bez podmiany kafli. Domyślny widok w aucie i szybowcu: oddalony z tyłu. Czeka na ocenę.
- Etap domykania szybowca: audyt według instrukcji użytkowania (`tools/instrukcja.mjs`), prawdziwy trymer, warunki i rodzaje kominów, jednostki na przyrządach, menu lotnicze ze szkoleniem pod M, jednolita woda z powietrza. Dawny samolot i śmigłowiec usunięte (decyzja właściciela), `src/air.js` zostawia pas i holownik. Czeka na ocenę.
- Uwagi po domykaniu (niejasny trymer, powtarzalna kamera, zabierany ster, brak przeciągnięcia): trymer jako tempomat z podpowiedzią Q, przeciągnięcie w każdym trybie i za każdym razem inne, uszkodzenie skrzydła zamiast końca lotu, kamera na szumie z ziarnem. Czeka na ocenę.
- Przyrządy i układy na wzór symulatorów (`src/lotnictwo/przyrzady.js`, `tools/przyrzady.mjs`): opóźnienia, QFE i QNH, MacCready, błędy busoli, akumulator, ryglowane hamulce, deszcz. Czeka na ocenę.
- Przegląd całej gry: 88 sprawdzianów, 100 pojazdów, miejsca startu, klawisze, pogoda, zapis, zlecenia, autobusy, WORD, ośrodek, lekcje lotu i shadery na jakości „wysoka”. Naprawione: pad w menu lotniczym, lekcja komina o złej porze, lądowanie poza lotniskiem zaliczane jako udane, nieznana pogoda w zapisie, przestarzały test krzaka, martwy kod po samolotach.
- Duża okolica dla lotów (`src/okolice.js`, `tools/okolice.py`): ok. 102 x 77 km, od Łasku i Szczercowa po Tomaszów i od Tuszyna za Radomsko. Zdjęcie Sentinel-2, drogi, wody i bryły budynków z Overture, rzeźba terenu Copernicus co 200 m. Kafle 3,2 km w `data/o/` doczytują się wokół szybowca. Wstępny standard „dobrze z powietrza”; ruch, drzewa i ulice w 3D są nadal tylko w mieście. Koniec mapy: `ZAKRES` w `src/okolice.js`. `data/okolica.webp` (stary pierścień) nie jest już używany.
- Lotnisko i hangary według zdjęć: 13 budynków z własnymi modelami, hangary z wnętrzami, koszona trawa zamiast dzikiej łąki, płyty i ślady kół, ogrodzenie z bramą, rękawy reagujące na wiatr. Obrysy z `OBRYSY` zastępują budynki z kafli i z dalekiego planu.
- Start za wyciągarką od podstaw: siła, prędkość i kąt według podręczników, start z osi pasa, pełne ręczne sterowanie z klawiatury, skutki nieodczepienia liny, pomocnik podpinający linę, kamera z boku, ekran z objaśnieniem przed startem. Naprawione „wystrzelenie” przy przelocie nisko nad wyciągarką.
- Pełne sterowanie szybowcem bez żadnego automatu jest domyślne, także na holu. Nowa zakładka Pilotaż z pakietami wspomagań. Wyciągarka jako pracująca maszyna z operatorem, dymem, dźwiękiem i autem ściągającym linę, nowy widok kamery.
- Menu po Esc całkowicie zatrzymuje grę. Całe menu lotnicze jest w nim jako zakładka Lotnictwo we własnych barwach, a w szybowcu otwiera się od razu.
- Etapy 0.4 i 0.5 szybownictwa: hangar z wrotami, obchód, auto na start, licencja SPL z teorią, instruktor, dziennik i opłaty, przeloty, zwózka, inne szybowce. Nowe menu Flight Academy, niebieski znacznik przy aeroklubie i na mapie. Hol ukryty do czasu samolotów z silnikiem.
- Drugi szybowiec SZD-55-1: pełna fizyka, chowane koło, woda, trzy własne ćwiczenia, wybór i porównanie w Flight Academy. Model roboczy czeka na wygląd od Codexa, umowa w LOTNICTWO.md.
- Ekran z wyjaśnieniem przed każdym ćwiczeniem w Flight Academy.
- `klatki.html`: zamienia nagranie drogi na ostre zdjęcia i pakuje w pliki ZIP o wybranym rozmiarze, wszystko w przeglądarce. Pomija postoje, wybiera najostrzejszą klatkę, zapisuje czasy (`spis.csv`) i opis trasy. Odnośnik w zakładce Testy. Przyjmuje wiele nagrań naraz (także w trakcie pracy), przerabia je po kolei do wspólnych paczek, a błąd jednego nie zatrzymuje reszty. Przerwana kolejka wznawia się po ponownym dodaniu tych samych plików. Limit jest liczony w MB dziesiętnych z 1% zapasu, domyślnie 30 MB. Szybki odczyt: `lib/mediabunny.min.mjs` czyta plik, WebCodecs dekoduje, wątki pomocnicze oceniają ostrość i zapisują JPEG (5 prób na odstęp). Pierwsze zdjęcie jest porównywane z obrazem z odtwarzacza; przy niezgodności lub błędzie zostaje zwykłe odtwarzanie (do 4×). Tryb i tempo widać w stanie pracy.
