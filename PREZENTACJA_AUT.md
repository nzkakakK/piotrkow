# Mondek MK5 i Impreska STI · prezentacja aut

W garażu szukaj **Mondek MK5** (`mondeo5`) i **Impreska STI** (`wrxsti`). Starszy Mondek i Impreska WRX mają osobne identyfikatory. Przeróbki są autorską interpretacją przesłanych zdjęć. W projekcie nie ma kopii zdjęć z wyszukiwarki ani tekstur z innych gier.

## Trzeci etap · osiem napędów i dwie lampy

Wersja a2a5db8962. W garażu wybierz silnik i „Posłuchaj silnika”. Odsłuch odtwarza krótki przebieg obrotów bez jazdy. Podczas jazdy stan napędu pochodzi z symulacji.

- `src/prezentacja/napedAudio.js` generuje własny rytm zapłonów, dolot, wydech, mechanikę i doładowanie. To synteza Web Audio. MK5 ma TDCi 150, Biturbo 210, EcoBoost 160 i 240 oraz hybrydę 187. Impreska ma boksery 300, S208 329 i WRX 268. Szczegółowe źródła działają przy pojeździe gracza. Ruch korzysta ze wspólnych próbek.
- `src/main.js`, `src/audio.js` i `src/silniki.js` przekazują typ pojazdu, dane specyfikacji (w tym sp.d, idle, red), obroty, gaz, moc car.nkw w kW, bieg, zmianę biegu, stan napędu i kabiny. Gdy brakuje mocy, obciążenie wynika z gazu. Przy dodawaniu wariantu sprawdź dopasowanie w odmiana() i opis w odsluch.js. Symulacja pozostaje po stronie Claude’a.
- `src/prezentacja/reflektory.js` i `src/core.js` wyliczają dwa rozkłady światła w jednym przebiegu, ze wspólną odpowiedzią materiału. Wejścia obejmują yaw, tryb lamp, długie, przeciwmgielne oraz dmg.lamp(1,0) dla lewej i dmg.lamp(1,1) dla prawej. W ruchu i przy uproszczonej projekcji src/vehicles.js używa dwóch kanałów jednej tekstury. Po ciemku sprawdź uszkodzenia najpierw pod ścianą, następnie na drodze.
- `node tools/para_test.cjs /tmp/naped --audio --gama` zapisuje próby z przyspieszaniem, odpuszczeniem gazu i przejściem do kabiny. `sh tools/cienie.sh reflektory.mjs` sprawdza obraz WebGL przy dwóch orientacjach. `sh tools/cienie.sh flota_kadr.mjs` sprawdza też maski uszkodzeń floty.

## Drugi etap · materiały i detal z bliska

Wersja da7fdd138e. Pozostają licencjonowane bryły bazowe i dotychczasowe sterowanie. W garażu wybierz pierwszy wariant felg. Inny zapisany wzór pozostaje bez zmian.

- `tools/atlas_aut.py` rozwija UV najbliższej siatki blach i wykończeń (materiały 0, 3, 4). Zacienienie liczy na bazowej geometrii przed dołożeniem osprzętu, po 32 promienie na próbkę. Drobna faktura normalnych jest proceduralna. Nie mamy skanu ani gęstszej siatki źródłowej.
- Powtórzenie po zmianie modelu wymaga Pythona 3 oraz numpy, scipy, pillow, xatlas i embreex. Uruchom `python3 tools/atlas_aut.py mondeo5 wrxsti` z głównego katalogu. Zawsze wersjonuj plik UV razem z obiema teksturami dla danego auta. Rozmieszczenie wysp może być inne przy ponownym generowaniu.
- `assets/auta/<id>.uv.gz` wiąże narożniki trójkątów z UV. Dwa bezstratne pliki WebP 2048 × 2048 mieszczą pięć map. W `-barwa.webp` RGB to kolor sRGB mnożony na lakierze przez wybrany odcień, A to metaliczność. W liniowym `-relief.webp` RG koduje składowe XY mikroreliefu, B zacienienie wnęk, A chropowatość. Alfa nie oznacza tu przezroczystości. Szyby, lampy, koła i kokpity zachowują własne materiały.
- `src/auta.js`, `src/prezentacja/atlas.js`, `lakier.js`, `src/vehicles.js` i `src/powloka.js` łączą te mapy z oświetleniem. Warunek odczytu to px ≥ 1024. Kontrola indeksów poprzedza zmianę siatki. Przy błędzie gra zachowuje bazowy materiał. Filtrowanie anizotropowe do 8×, mipmapy i wygaszenie detalu z odległości ograniczają przeciekanie wysp. Panorama odbić jest przybliżeniem otoczenia. Nie renderuje ulicy po raz drugi.
- `nadwozie.js`, `pakiet.js`, `src/klosze.js` i `src/funkcje.js` odpowiadają za osprzęt, wnęki, grille, znaki, lampy przeciwmgielne, końcówki wydechu i ruch szyb. Nowe części w buforze nadwozia korzystają z deformacji gry. Poprawiono również osie drzwi. `src/kola.js`, `src/nowe.js` i `src/widokKol.js` dodają osobne wzory obręczy, tarcze i zaciski. Zacisk skręca z kołem, obrót felgi jest kompensowany w shaderze.
- `kokpit.js`, `deska.js` i `oznaczenia.js` dodają m.in. faktury skóry i metalu, oznaczenia, szwy i mieszek lewarka. Zewnętrzny widok przez szybę nadal ma uproszczone wnętrze. Brakuje rzeczywistego obrazu z lusterek i animacji rąk kierowcy.

### Koszt i weryfikacja

Łącznie około 8,5 MiB do pobrania. Po rozpakowaniu mapy RGBA8 z mipmapami zajmują teoretycznie około 42,7 MiB na auto, bez geometrii i kopii po stronie procesora. Na testowej scenie 1280 × 640 z domyślną felgą uzyskano następujące wyniki.

| Kadr | MK5, wywołania / trójkąty | STI, wywołania / trójkąty |
| --- | --- | --- |
| Przód | 13 / 57 825 | 13 / 74 004 |
| Kabina | 18 / 50 034 | 20 / 47 806 |
| Otwarte panele | 28 / 82 210 | 28 / 109 090 |
| Uszkodzenia | 15 / 117 832 | 15 / 145 316 |

Dodatkowe kadry 13–16 obejmują grill, koło, wydech i bok. Do porównań zachowaj kolejność `KADRY=16,0,13,14,15,2,1,8,4,5 node tools/para_test.cjs /tmp/para` po utworzeniu katalogu. Próby odbić uruchamiaj przez `sh tools/cienie.sh lakier.mjs`, `materialy_obrazu.mjs` i `odbicia.mjs`. Sprawdź również `sh tools/stery.sh widokKol.mjs`. Wyniki wywołań z pojedynczego modelu nie mierzą płynności jazdy w mieście.

## Audyt wejściowy sprzed pilotażu

| Właściwość | Mondek MK5 | Impreska STI |
| --- | --- | --- |
| Bazowy model CC BY 4.0, szczegóły w README i w grze | Fusion, Mpgs.studio3DModels | WRX STI, Skyborg |
| Trójkąty kolejnych siatek w data/auta przed złożeniem auta | 48 473 / 17 278 / 5 331 / 2 684 | 48 361 / 20 943 / 5 675 / 4 851 |
| Kolor i UV | Kolory wierzchołków i maski, brak atlasu albedo nadwozia | Częściowe UV i assets/auta/wrxsti.webp z mipmapami |
| Wzorzec wnętrza | Europejska deska MK5, poziome nawiewy nad ekranem, zwężana ramka, dolne ramię V | Nowsza generacja z górnym wyświetlaczem, trzema pokrętłami, czerwonymi akcentami i krótką gałką |

Oba modele korzystały z uniwersalnej deski w src/kabina.js. Brak osobnego kompletnego rigu kabiny. Gra już obsługiwała obrót i skok kół, wycinanie paneli z siatki, wnęki w shaderze, strefy zgniotu, odłamki szkła, dym, pył, iskry, dźwięki zderzeń zależne od materiału i profile silników z próbkami. Pozostały ich dotychczasowe źródła i licencje. Geometria widoczna po otwarciu drzwi z zewnątrz jest uproszczona.

## Pierwszy etap · 673a30d0e4

- `src/prezentacja/model.js` wiąże pakiet z autem gracza lub ostatnio pozostawionym autem. `stan.js` udostępnia jeden odczyt na klatkę. `src/main.js` łączy go z kamerą, pogodą, światłami, audio i F4. Dla innych aut zostaje dotychczasowa kabina.
- `kokpit.js` i `deska.js` tworzą zaokrąglone przekroje, wnęki, nawiewy, osobne obręcze, przyciski, zegary, ekran, siedzenia i tunel. Wskazówki reagują co klatkę, tekst na ekranach około 12 razy na sekundę oraz przy zmianie biegu. Lusterko wewnętrzne ma statyczny obraz. Przyciski radia i klimatyzacji są dekoracyjne.
- `lakier.js`, `src/powloka.js`, `src/vehicles.js` i `src/traffic.js` integrują drobny relief, pył, ślady przetarć, ruch bocznych szyb i składanie lusterek z materiałami i instancjami. Lokalny detal i mipmapy pozwalają korzystać również z siatki bez pełnych UV. To uproszczony materiał gry. Osobne UV i mapy dla obu karoserii dodano w drugim etapie.
- `osprzet.js`, `src/klosze.js` i `src/funkcje.js` odpowiadają za lewy wlew bez tradycyjnego korka w MK5, prawy z korkiem w STI, zawiasy, otwieranie paneli, obrysy lamp i ich barwy. Profil zmienia klosze i barwę istniejącej wiązki. Cztery opcje są stylizacjami, bez gwarancji zgodności z katalogiem konkretnego rocznika. Skrzydło STI jest stałe względem klapy.
- `pakiet.js` obsługuje wycieraczki, pęknięcia w polu widzenia, otarcia spodu i cztery odłączane elementy wykończenia. Po przekroczeniu progów przesuwają się od aktualnego punktu montażu po animowanym łuku. Nie mają kolizji. Główne blachy, dach i odkształcenia nadal korzystają z systemu szkód gry. Brak osobnego podziału panelu oznacza pozostanie przy deformacji siatki.
- `brzmienie.js`, `src/audio.js` i `src/profile.js` różnicują dolot, wydech, turbo i tłumienie po zamknięciu kabiny. Sześć współdzielonych źródeł pakietu obsługuje przekładnię, hamowanie, nawierzchnię, wycieraczki, stuki i przekaźnik kierunkowskazów. Od trzeciego etapu silniki obu aut korzystają z modułu napedAudio.js.
- `tools/para_*` odtwarzają sceny i audio. Do publikacji służą wynikowe app.js i sw.js.

## Kontrakt dla Claude’a

Wywołanie `czytnik()(k,c,tryb,L,deszcz,dt)` pokazuje kolejność argumentów. Utwórz czytnik **raz**. Wynik jest nadpisywany, więc nie przechowuj jego referencji jako historii. Poza dwoma modelami wynik jest pusty. Nie dodano sił, kolizji ani obliczeń napędu.

| Wejście | Znaczenie |
| --- | --- |
| k, tryb, dt, deszcz | identyfikator, 2 dla kabiny, sekundy, intensywność 0–1 |
| c.x, z, heave, gy, yaw, roll, pitch | pozycja i wysokość gruntu w metrach, kąty w radianach |
| c.speed, u, rpm, sp.red, gear, thr, brk, steer, zga | prędkości w m/s, obroty i limit w obr./min, bieg z ujemnym wstecznym, pedały, skręt i stan silnika |
| c.wh, lot, brzuch | dotychczasowy skok i obrót każdego koła, oderwanie i kontakt podwozia |
| c.dmg | a[0..3] narożniki od przodu, b[0..3] pary boków, dach, zal, any i stan naprawy. DMG.mode steruje widocznością szkód |
| c.fn.c, c.fn.v, c.fn.optyka | cel mechanizmu, płynny postęp 0–1 i profil 0–3. Zapisuje je moduł funkcji auta |
| L | bieżące światła, w tym head, far, brake, l, r i rev. Kierunkowskazy korzystają z fazy gry |

Prezentacja czyta te dane i wykrywa zmianę biegu, kontakt spodu, domknięcie i nawrót wycieraczki. Do niezależnego zrywania drzwi w przyszłości przyda się od fizyki identyfikator panelu, lokalny punkt uderzenia i impuls. Obecny etap nie wymaga zmiany interfejsu fizyki.

## Kontrola w grze

1. Wybierz oba auta kolejno. Sprawdź kamerę zewnętrzną i **C** dwa razy od domyślnej. Sprawdź skręt, wskazówki i zmianę biegu. Porównaj dźwięk przy zamkniętych i opuszczonych szybach.
2. **K** otwiera panel auta. **1–5** obsługują bagażnik, maskę, drzwi kierowcy, pasażera i szyby. **6** włącza wycieraczki ręcznie, w deszczu działają automatycznie. **7** składa lusterka. **8** otwiera wlew na postoju, powyżej 3 km/h klapka się domyka.
3. Po zmroku włącz mijania klawiszem **L** i naciskaj **9**. Porównaj neutralny LED, ciepły halogen, chłodny ksenon i selektywny żółty. **Z/X/V** służą do kontroli kierunkowskazów i awaryjnych. Sprawdź też STOP i cofanie.
4. Przy włączonych uszkodzeniach sprawdź na poligonie lekkie otarcie, mocniejszy kontakt narożnikiem, bokiem i naprawę. Obejrzyj pęknięcia od środka, listwy z zewnątrz i posłuchaj uderzenia.
5. Na Ultra przy 100% obrazu wykonaj porównywalne przejazdy dworzec – Słowackiego w stronę rynku, z takim samym ruchem, godziną i pogodą. W Esc → Testy porównaj czasy CPU, GPU, co 20. i co 100. klatki. F4 pokazuje koszt GPU i liczbę przydzielonych źródeł pakietu, a nie sumę wszystkich dźwięków. Przy włączonym audio oczekuj 6/6.

## Próby techniczne i budżet pierwszego etapu

```sh
sh tools/stery.sh para_stan.mjs
sh tools/stery.sh uderzenie.mjs
sh tools/stery.sh materialy_uderzen.mjs
sh tools/stery.sh magazyny.mjs
sh tools/cienie.sh flota_kadr.mjs
mkdir -p /tmp/para
node tools/para_test.cjs /tmp/para
node tools/para_test.cjs /tmp/para --audio
```

Test wymaga Chromium, Playwright i esbuild. Ścieżkę przeglądarki określa CHROMIUM. Kadry na neutralnym tle mierzą samo auto w WebGL. Zamknięte nadwozie ma 12 wywołań rysowania w tej scenie, wnętrze MK5 15 i 38 454 trójkąty, STI 17 i 36 444. Otwarte panele podnoszą koszt do 27 wywołań. Osprzęt ma granicę 32 m, otwarty wlew 22 m. Liczby nie określają FPS całego miasta. Test programowy przy dworcu wykrył konflikt samplerów cieni i tapicerki. Po poprawce przekazania uniformów odczyt WebGL wynosił 0 również po użyciu 6 i 7. Próba w mieście dotyczyła STI przed końcową korektą detali konsoli. Brakuje pomiaru sprzętowego na GTX 1050 Ti.

## Rozszerzenie floty

Najpierw pomiar w ruchu i ocena obu kabin na docelowym sprzęcie. Potem dla kolejnego nadwozia zmierzyć pozycję oczu, punkty zawiasów, lampy i UV. Wydzielić parametry deski oraz osprzętu i dodać profil dźwięku odpowiedni do silnika. Uruchomić te same kadry dzienne, nocne i powypadkowe oraz test częstotliwości aktualizacji. Pozostawić ruch uliczny w instancjach, bez budowania pełnej kabiny i osobnego miksu dla każdego mijanego auta.
