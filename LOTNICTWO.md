# Lotnictwo: LOT Flight Academy i system lotniczy

Zasada nadrzędna: najpierw jakość fundamentów, później ilość zawartości. Do akceptacji właściciela gry jedyną maszyną rozwijaną w nowym systemie jest szybowiec SZD-50-3 Puchacz.

## Stan etapów

| Etap | Zakres | Stan |
| --- | --- | --- |
| 0.1 fundament aerodynamiczny | model, silnik lotu, stery, przeciągnięcie, korkociąg, start z zadanej wysokości, diagnostyka | zrobione, do oceny właściciela |
| 0.2 powietrze | wiatr, podmuchy, turbulencja, kominy, duszenia, zbocza, wpływ słońca i podłoża | zrobione, do oceny właściciela |
| 0.3 jakość pilotażu | kabina, przyrządy, trymer, hamulce, animacje, dźwięki, kamery, kontakt z ziemią | czwarta wersja: rachunek energii i kominów, widoczne stery i prądy, wskaźnik piszczyka; do oceny właściciela |
| 0.4 operacje na lotnisku | hangar z ruchomymi wrotami, obchód, transport autem na start i z powrotem, wyciągarka, lina | zrobione, do oceny; hol odłożony do etapu samolotów z silnikiem |
| 0.5 szybownictwo | ćwiczenia, teoria, instruktor, licencja SPL, przeloty, zwózka, dziennik, opłaty, szybowce innych pilotów, menu Flight Academy | zrobione, do oceny |

### Czego brakuje

- Start z powietrza (panel testowy) zostaje jako narzędzie do prób, normalnie startuje się wyciągarką albo za samolotem.
- **Uproszczenia startu:** nowa lina pojawia się przy szybowcu od razu, bez ciągnika, który by ją przywiózł. Pomocnik trzyma skrzydło, ale nie biega. Holownik po wyczepieniu wraca i ląduje według prostego automatu, bez kręgu nadlotniskowego innych maszyn.
- Lotnisko według zdjęć (`src/lotnisko.js`, plan w `src/lotniskoPlan.js`): rząd hangarów przy Lotniczej, aeroklub z salą kontroli, hale strefy spadochronowej, akademia przy Łanowej, płyty, lądowisko, rękawy wiatru, samoloty na postoju. Fasady hangarów od strony płyty i wnętrza są przyjęte, bo zdjęcia ich nie pokazują. Wrota są nieruchome, a stojące samoloty to dekoracja.
- W kabinie nie ma radia, a instruktor z tylnego miejsca jeszcze nic nie mówi.
- Model powstał z danych i ogólnego wyglądu typu, bez rysunków warsztatowych. Znaki SP-3050 są umowne.
- Dźwięki są syntezowane, nie nagrane.
- Zderzenie z przeszkodą kończy lot. Nie ma uszkodzeń częściowych.
- Za granicą mapy (ok. 1,2 km) szybowiec wraca nad lotnisko.
- Dawny samolot i śmigłowiec zostały usunięte na życzenie właściciela. Nowe maszyny powstaną od podstaw na silniku `platowiec.js`.

## Drugi szybowiec: SZD-55-1

Przeciwieństwo Puchacza, żeby silnik lotu miał dwa punkty odniesienia: jedno miejsce, 15 m, 9,6 m², chowane koło, 150 l wody, usterzenie T.

- **Przełączanie:** `typy.js`. `D` to jeden żywy obiekt z danymi wybranego typu, `wybierzTyp(id)` podmienia zawartość razem z tabelą trymera i biegunową. Wybór gracza jest w `cfg.sztyp`, woda w `cfg.szwoda`. Ćwiczenie ma własny typ (`typ` w `szkolenie.js`, domyślnie Puchacz) i samo go podstawia. `ustawTyp()` w `szybowce.js` działa przy każdym nowym ustawieniu szybowca.
- **Silnik lotu** dostał chowane koło (`podwozie.chow`, `st.podw`), balast (`masa.woda`, `S.woda`, `c.zrzut`) i słabsze zasłonięcie usterzenia T (`poziomy.cien`). Puchacz liczy się co do bitu tak samo jak przed zmianą.
- **Źródła:** strona producenta (masy, prędkości, doskonałość 44,1), świadectwo typu EP-2020T03 (Vw 145, Vt 155, Va i Vra 195 km/h), karta typu BGA (środek ciężkości 283 do 441 mm, bezpiecznik 660 kG), wyciąg instrukcji z akt NTSB (przeciągnięcie 63 km/h, podejście 90 do 105, zrzut wody do 200 m), krzywa opadania Cumulus Soaring. Dokumenty czytane przez wyniki wyszukiwarki, bo ich strony są zablokowane w środowisku pracy.
- **Szacunki** (w `szd55.js` znak [S]): momenty bezwładności, obrys skrzydła, opór koła, czas zrzutu wody, skuteczność lotek, zachowanie w korkociągu. Przyjęto też, że środek ciężkości mierzy się od krawędzi natarcia przy kadłubie.
- **W grze** (`sh tools/stery.sh szd55.mjs`): doskonałość 43, koło skraca lot o 13%, z wodą przy 140 km/h 40 zamiast 30, przeciągnięcie 64 i 79 km/h, przechylanie 27°/s, start na linie ok. 295 m.
- **Klawisze:** G koło, Y zawór wody. Na padzie krzyżak w lewo w locie rusza kołem, wody na padzie nie ma. Przy schowanym kole i otwartych hamulcach działa ostrzeżenie. Lądowanie na brzuchu kończy się naprawą.

### Ekrany ćwiczeń

`opisyCwiczen.js`: przed każdym ćwiczeniem ekran z celem, rysunkiem, przebiegiem, warunkami na trzy gwiazdki i typowymi błędami. Klawisze wstawiają się według ustawień i pada. Nowe ćwiczenie w `szkolenie.js` wymaga opisu, pilnuje tego `sh tools/stery.sh opisy.mjs`. Wyłącznik: `cfg.szcw`.

### Model SZD-55-1: umowa

`modelSzd55.js` składa model, animuje pilota, stery i wodę. `bryla55.js` tworzy kadłub, osłonę i podwozie. `poszycie55.js` tworzy laminat, oznaczenia, płaty i usterzenie T. Ugięcie oraz obrót lotek są liczone od pierwotnych współrzędnych, żeby zmiany nie kumulowały się przez kolejne klatki. Test `sh tools/cienie.sh szd55_kadr.mjs` sprawdza mechanizmy i rysowanie WebGL.

Interfejsem dla reszty gry jest `modelSzd55()` zwracające `T.Group` z `userData`:

| Pole | Co robi |
| --- | --- |
| `mech` | osłona, nawiew, zaczep: `oslona, wskaz, otwarta, zamknieta, nawiew, przelacz, zamknij, powietrze, wyczep, zapis, odczyt, reset, krok, pociagniecie, hak` |
| `toczenie` | obrót i ugięcie kół: `krok, zapis, odczyt` |
| `stery(st, d)` | wychylenia lotek, sterów, hamulców, koło `st.podw` (1 wysunięte), smugi wody `d.zrzut`, dźwignie, ręce pilota |
| `ugnij([lewa, prawa])` | ugięcie końcówek w metrach |
| `uszkodz`, `oczy`, `tablica`, `jasnosc`, `pilot`, `tyl`, `oszk`, `gi` | odpadnięta lotka, widok z kabiny, przyrządy, światło tablicy, widoczność pilota, pusta grupa drugiego miejsca, szyby |

Układ: x do przodu, y w górę, z w prawo, początek na krawędzi natarcia przy kadłubie, na osi kadłuba. Położenia kół, zaczepów i oka pilota są w `szd55.js` (liczone do tyłu) i model ma się z nimi zgadzać. Rysowanie jest w wysokości bezwzględnej, więc materiały potrzebują `bezTerenu` albo `surowy`. Siatki klikane w kabinie mają `userData.klawisz` (G, Y, U, E).

## Flight Academy i pełny lot

- **Wejścia do menu:** wybór „Aeroklub, Flight Academy” w menu startowym, zakładka Lotnictwo po Esc, M w szybowcu i niebieski znacznik przy drzwiach aeroklubu (`znak.js`, widoczny też na mapie, minimapie i w nawigacji szybowca).
- `akademia.js` (bez grafiki): wymagania licencji, 36 pytań z wyjaśnieniami, dziennik rozpoznający start i lądowanie, cennik, sześć przelotów. Profil w `cfg.lotnik`, gwiazdki ćwiczeń w `cfg.szkol`.
- **Licencja** wzoruje się na europejskich przepisach o szybowcach, ale liczby są skrócone: 5 lotów z instruktorem, 3 samodzielne, 1 przelot. Loty zaczęte w powietrzu się nie liczą. Nic nie jest zablokowane bez licencji, a konsekwencji prawnych jeszcze nie ma.
- `hangar.js`: wrota, sześć miejsc obchodu, auto z dyszlem (`zestaw()`, geometria przyczepy), kropki trasy. Pokrowiec na dajniku zatrzymuje prędkościomierz na zerze, miękkie koło zwiększa opory toczenia. W czasie jazdy `hg.stan` to `jazda`, a silnik lotu stoi.
- `autoAeroklubu.js`: auto do holowania szybowca to Hiluks z katalogu gry, rysowany systemem aut z miasta. Osobno dorysowane są belka z kogutami, chorągiewka, napisy, hak i ładunek. Auto od liny wyciągarki zostaje swoje (`wyciagarka.js`), na życzenie właściciela.
- `instruktor.js`: uwagi z tych samych odczytów co ćwiczenia; głos z przeglądarki (`speechSynthesis`), bez polskiego głosu zostają napisy. Na egzaminie i w ćwiczeniach psujących lot milczy.
- `inni.js`: cztery szybowce o uproszczonym locie (biegunowa i prawdziwy ruch powietrza). Krążą, zmieniają kominy, lądują po lewej stronie pasa. Nie startują za wyciągarką: po postoju pojawiają się znowu z daleka, gdy gracz nie patrzy z bliska.
- **Zwózka:** po lądowaniu dalej niż 1,6 km klawisz 3 zamawia przyczepę, a szybowiec wraca na start po ściemnieniu ekranu. Demontażu skrzydeł nie widać.
- **Brakuje:** egzaminatora na pokładzie, innych uczniów na linii startu z własnym szybowcem, konsekwencji lotu bez licencji, ekonomii wynajmu.

## Analiza architektury i decyzje

- `src/lotnictwo/` jest osobnym modułem. `wek`, `platowiec`, `atmosfera`, `lot` i `puchacz` nie znają grafiki, więc testują się w Node.
- `szybowce.js` podaje szybowiec w tej samej postaci co samolot i śmigłowiec (`wlacz(air)`). Wsiadanie, menu, mapa, zapis i pauza działają bez zmian.
- **Wysokość bezwzględna.** Reszta gry liczy na płaskiej mapie, a wysokość terenu dodaje karta graficzna każdemu wierzchołkowi. W locie wyginałoby to skrzydła nad pagórkami. Szybowiec liczy się i rysuje w wysokości bezwzględnej, a jego materiały mają wyłączone podnoszenie terenu (`bezTerenu`, `surowy`).
- **Stały krok 1/200 s** i stan pośredni do rysowania. Ten sam lot przy 17 i 144 klatkach na sekundę różni się po 40 s o 8 cm.
- Mgła rzednie z wysokością, bo gęstość dobrana do ulicy zasłaniała ziemię z 600 m.
- Pomoce sterowania ruszają wyłącznie sterami. Nie zmieniają sił.

### Silnik lotu (`platowiec.js`)

Bryła sztywna o sześciu stopniach swobody. Skrzydło ma 20 pasów, każdy z własnym kątem natarcia, oderwaniem i wpływem lotki albo hamulca. Prędkości indukowane liczy linia nośna. Dlatego przeciągnięcie jednego skrzydła, niekorzystne odchylenie, samoobrót i korkociąg wynikają z obliczeń i nie są osobnymi skryptami. Do tego usterzenie z opóźnionym odchyleniem strug, kadłub z momentem Munka, wpływ ziemi, moment bezwładności i środek masy zależne od załogi oraz podwozie ze sprężyną, tłumieniem i tarciem.

### Atmosfera (`atmosfera.js`)

Jedno ciągłe pole w przestrzeni i czasie: ten sam punkt o tej samej chwili daje zawsze ten sam ruch powietrza. Wiatr rośnie z wysokością zależnie od szorstkości podłoża. Kominy powstają nad gruntem, który lepiej się nagrzewa (z mapy miasta), żyją ok. 19 minut, dryfują z wiatrem i mają wokół duszenia. Suma ruchu pionowego jest zerowa. Turbulencja jest polem nieruchomym względem powietrza, z wirami od 9 do 620 m: małe stukają, średnie kołyszą skrzydłami, duże unoszą i duszą. Mocniejsza jest w kominach i na ich brzegach, a wieczorem i pod chmurami cichnie. Chmury kłębiaste stoją nad prawdziwymi kominami.

**Warunki:** kominy zaczynają się po rozgrzaniu ziemi (zwykle po 10), najmocniejsze są od 12 do 16. Każdy dzień gry ma własną stałość i wilgotność powietrza, stąd dni mocne, słabe i bezchmurne. Podstawa chmur to ok. 122 m na każdy stopień różnicy temperatury i punktu rosy. Gdy wymieszane powietrze tam nie sięga, kominy są bez chmur i słabną niżej. Powyżej ok. 5 m/s wiatru układają się w szlaki, a powyżej 6 m/s są rozrywane przy ziemi. Wieczorem słabo i szeroko noszą las, woda i miasto. Nagrzewanie pól zależy od ich barwy na zdjęciu satelitarnym: jasne i suche grzeją się mocniej.

**Rodzaje:** zwykły, wąski i mocny (burzliwy brzeg), szeroki i spokojny, bąbel (nosi tylko na swojej wysokości). Wpływ na maszynę wynika z obciążenia skrzydła, promienia krążenia i rozpiętości, bo powietrze liczy się w czterech punktach płatowca.

Komin ma równy rdzeń, wyraźny brzeg i szerokie, słabe duszenie dookoła (`profilK`). Słoneczne popołudnie daje w rdzeniu 2,5 do 3,8 m/s, więc krążąc zyskuje się ok. 1 do 2 m/s, na 200 m rzadko ponad 1. Duże wiry turbulencji są w pionie stłumione, żeby poza kominem nic długo nie niosło.

**Widoczne prądy (`prady.js`, klawisz V):** smużki w kominach do 3 km i 230 m wokół szybowca. Położenie, szybkość i siła pochodzą z tej samej atmosfery, którą czuje szybowiec, tylko bez turbulencji. Żółte i pomarańczowe idą w górę, niebieskie w dół.

## Dlaczego Puchacz

Dwumiejscowy szybowiec szkolny polskiej produkcji, latany w aeroklubach, dopuszczony do korkociągu. Ma publicznie dostępne dane i instrukcję. Dwa miejsca przydadzą się w szkoleniu z instruktorem.

### Dane

Oznaczenia w `puchacz.js`: [D] z dokumentów, [W] wyliczone z dokumentów, [S] oszacowane.

| Wielkość | Wartość | Skąd |
| --- | --- | --- |
| rozpiętość, pole, długość | 16,67 m, 18,16 m², 8,38 m | D |
| masa pusta, największa | 368 kg (podawane 360–380), 570 kg | D |
| środek ciężkości | 23,5–44% średniej cięciwy | D |
| prędkość dopuszczalna, w turbulencji, manewrowa, za wyciągarką | 215, 160, 150, 110 km/h | D |
| przeciążenia | +5,3 / −2,65 g | D |
| wznios, wychylenia sterów, momenty bezwładności, pola usterzeń, ramiona foteli | w pliku | S |

Źródła: [EASA TCDS A.312](https://www.easa.europa.eu/sites/default/files/dfu/EASA-TCDS-A.312_SZD--50--3_Puchacz-01-22032007.pdf), [instrukcja użytkowania](https://www.soarcsa.org/uploads/file/aircraft/Puchacz%20Flight%20Manual.pdf), [FAA TCDS](https://www.soarcsa.org/uploads/file/aircraft/Puchacz%20TCDS%20G02ce-1.pdf), [biegunowa](https://www.cumulus-soaring.com/store/polar-data-szd), [Wikipedia](https://en.wikipedia.org/wiki/SZD-50_Puchacz), [samolotypolskie.pl](http://www.samolotypolskie.pl/samoloty/2890/86/SZD-50). Dane odczytano z wyników wyszukiwania. Pełnych dokumentów nie udało się otworzyć z tego środowiska, więc warto je porównać ponownie.

### Obliczenia a dane typu

| Sprawdzian | Gra | Dane |
| --- | --- | --- |
| opadanie przy 75 km/h | 0,72 m/s | 0,70 |
| opadanie przy 85 km/h | 0,77 m/s | 0,79 |
| opadanie przy 143 km/h | 1,98 m/s | 2,09 |
| opadanie przy 200 km/h | 5,34 m/s | 4,93 (jedno niepotwierdzone źródło) |
| największa doskonałość | 30,8 | 30–32 |
| przeciągnięcie, sam pilot | 56 km/h | ok. 57 |
| przeciągnięcie, pełna masa | 64 km/h | ok. 65 |

Znane odchyłki: z wysuniętymi hamulcami przeciągnięcie wypada ok. 58 i 65 km/h, a instrukcja podaje 65–76 km/h. Z dwiema osobami środek ciężkości jest z przodu i korkociąg przechodzi w spiralę.

## Sterowanie

Pad jest podstawą: lewa gałka drążek, LT i RT nogi, RB i LB hamulce aerodynamiczne, krzyżak góra i dół trymer, B trymuje bieżącą prędkość, A ratunek, a przy ziemi hamulec koła, prawa gałka rozglądanie, R3 patrz przed siebie, L3 kolejno miejsca, prądy, podejście, wyłączone, krzyżak w lewo od nowa, w prawo mapa, X panel testowy, View kamera.

Klawiatura ma trzy tryby, przełącza je T:

- **Wspomagane** (domyślne): klawisz rusza drążkiem, im dłużej trzymany, tym dalej, Shift od razu do oporu. Po puszczeniu drążek wraca do położenia z trymera, a resztę robi płatowiec: nadmiar prędkości sam unosi nos, brak go opuszcza, podmuch przechyla. Ręka tylko lekko tłumi kołysanie, dociąga w zakręcie, powoli prostuje skrzydło i popuszcza powyżej ok. 4 g. Nic nie jest zablokowane: pętla, beczka, przeciągnięcie i korkociąg są możliwe.
- **Pełne**: klawisze to wprost wychylenia sterów.
- **Proste**: zadaje się przechył i prędkość.

Układ: prawa ręka na strzałkach (drążek), lewa na A D (nogi), W S (hamulce), Z X (trymer), Q (zdejmij siłę z drążka), Spacja (ratunek, na ziemi hamulec koła), E (odczep linę), 1 i 2 (wyciągarka, hol), C kamera, N miejsca i odległości, V prądy, J objaśnienia, L kurs na lotnisko, O podejście, K panel, M menu i szkolenie, H klawisze. Panel pozwala przenieść drążek na WASD i odwrócić górę z dołem. Kafel „Stery” w pasku na dole pokazuje szybowiec od tyłu z ruchomymi powierzchniami. Na modelu wszystko, co się rusza, jest pomarańczowe, a płyty hamulców czerwone.

### Obsługa kabiny Puchacza

Na postoju bez liny **U** otwiera i zamyka osłonę. Start z ziemi **1** lub **2** czeka na zamknięcie i zaryglowanie. Podczas domykania **U** odwołuje start. Na linie i w locie osłona jest zablokowana.

Wybierz kamerę pilota klawiszem **C**, skieruj wzrok na element i wciśnij **Tab**, żeby uwolnić kursor. Kliknij czerwoną klamkę (**U**), czarny suwak nawiewu (**I**), żółty wyczep (**E**) lub zielony trymer bieżącej prędkości (**Q**). Ponowne **Tab** przywraca rozglądanie. **H** przełącza widoki pomocy i przyrządów.

### Trymer i ratunek (`trymer.js`, `pilot.js`)

- Zielony suwak po lewej stronie kabiny, połączony z klapką na sterze wysokości. Pilot nie nastawia prędkości: ustawia nos drążkiem, a potem przesuwa suwak, aż z drążka zejdzie siła. Z: na nos, X: na ogon, Q krótko: suwak jedzie tam, gdzie szybowiec sam utrzyma obecną prędkość, Q przytrzymane: neutralnie.
- Zakres jest z instrukcji: lekki pilot solo 59 do 150 km/h, ciężka załoga 78 do 215 km/h. To samo położenie daje inną prędkość przy innym wyważeniu. Do startu: solo na nos, we dwoje neutralnie.
- Suwak na oporze rozpędza albo zwalnia szybowiec, ale drążek zawsze to przełamuje (`klawisze.mjs`).
- Spacja (pad: A powyżej 15 m) to ratunek: przerywa korkociąg, prostuje skrzydła i wraca do lotu.

- Dla gracza trymer jest tempomatem: ustaw prędkość, Q, puść. Kafel pokazuje prędkość, do której szybowiec wróci po puszczeniu drążka, i sam podpowiada Q, gdy dłużej trzyma się stałą prędkość. Wzór: Condor (jeden klawisz zapamiętuje obecne położenie drążka) i pomoc „auto-trim” w MSFS (M, Ustawienia, domyślnie wyłączona).

### Nic nie zabiera steru

- Przeciągnąć i wejść w korkociąg można w każdym trybie, także w „Proste”. W przeciągnięciu drążek i nogi są dokładnie tam, gdzie trzyma je gracz.
- Przekroczenie prędkości nie kończy lotu. Powyżej ok. 228 km/h skrzydła drgają, po kilku sekundach odpada końcówka jednego z nich (`S.utrata`), tak samo przy ok. 8 g. Taki szybowiec da się doprowadzić do ziemi przy ok. 110 km/h.
- Przerwana lekcja nie zaczyna się sama, lot trwa dalej. Za granicą mapy można lecieć 7 km.
- Każdy lot ma własne ziarno (`S.los`): minimalną nierówność skrzydeł i przebieg oderwania. Dlatego raz zwala się lewe skrzydło, raz prawe, a czasem tylko opada nos. Sprawdziany liczą z ziarnem zero.
- Zacienienie usterzenia i mocniejszy ster z opisu korkociągu działają dopiero przy wirowaniu (`poziomy.obr`). Wcześniej działały też w prostym przeciągnięciu i szybowiec wisiał płasko zamiast zwalić się na nos.

### Przyrządy i układy (`przyrzady.js`)

Wzorce: Condor (osobne stałe czasowe wariometrów, średnia, QNH i QFE), MSFS (energia całkowita i netto), podręczniki. Sprawdzian: `przyrzady.mjs`.

- **Prędkościomierz:** opóźnienie 0,2 s, zaniża w ślizgu i korkociągu, skacze przy oderwaniu. Niebieski znacznik to prędkość przeskoku według MacCready'ego i chwilowego ruchu powietrza.
- **Wysokościomierz:** czyste ciśnienie, QFE albo QNH (lotnisko 206 m n.p.m.), pokrętło co 1 hPa. Ciśnienie dnia od 1001 do 1031 hPa. W ciepły dzień zaniża, zębatki mają ok. 2 m tarcia.
- **Wariometr:** wskazówka z dyszą energii całkowitej, 2,5 s. Piszczyk jest elektryczny, 1,5 s. „śr.” to średnia z 20 s.
- **Busola:** tarcza wisi w pozornym ciężarze i łapie pionową składową pola (nachylenie 67°). Stąd błędy w zakręcie i przy przyspieszaniu. Deklinacja pominięta.
- **Zakrętomierz:** żyroskop z akumulatora, rozkręca się 12 s. Kulka ma bezwładność.
- **Hamulce:** zaryglowane na zerze. Odryglowane powyżej ok. 130 km/h same wychodzą i ciężko je schować.
- **Trymer:** wysunięte hamulce obniżają prędkość wyważenia (112 na 96 km/h przy pełnych), kafel to uwzględnia. W zakręcie 30° szybowiec puszczony leci ok. 17 km/h szybciej.
- **Deszcz:** większy opór i mniejsza największa siła nośna skrzydła.

### Kamera (`wrazenia.js`, `szum.js`)

- Drżenie i kołysanie to ciągły szum z losowym ziarnem, a nie powtarzalne sinusy. Siła bierze się z oderwania, prędkości, podmuchów i podłoża.
- Kadr powoli wędruje jak u operatora, w zakręcie wychyla się do środka łuku, przeciążenie lekko odsuwa kamerę i przyciemnia brzegi.
- Przy przepadaniu kamera zostaje u góry, a w korkociągu nie kręci się razem z szybowcem. Prędkość jej obrotu jest ograniczona.
- M, Ustawienia: ruch kamery pełny, spokojny albo wyłączony.

### Ster wysokości z klawiatury (`oddaj` w `pilot.js`)

- Przytrzymany nos w dół prowadzi do ok. 45° i tam trzyma (tryb wspomagany, bez ujemnego przeciążenia), Shift oddaje drążek do oporu. Wcześniej wychylenie malało z prędkością do ok. 0,1 i rozpędzony szybowiec sam wychodził w górę mimo trzymanego klawisza.
- Na modelu i w kaflu „Stery” małe wychylenia steru wysokości są podkreślone (potęga 0,6), fizyka liczy prawdziwe.

### Pasek przyrządów (`pulpit.js`, `wskazniki.js`, `piszczyk.js`, `nawigacja.js`)

- Wszystko jest w jednym pasku na dole: mapa, podejście, stery, trymer, hamulce, trzy zegary, piszczyk. Ma być czytelny bez powiększania. Kliknięcie kafla albo J otwiera objaśnienie, H pokazuje klawisze.
- Zbliżanie się do przeciągnięcia (`blisko` w `szybowce.js`): obraz pływa, potem drży, brzegi ciemnieją, a kafel sterów pisze „ZA WOLNO”. Prawdziwy Puchacz nie ma alarmu, więc nie ma też dźwięku.
- L: kurs na lotnisko (albo własny cel z mapy B). O: podejście. `podejscie.js` dobiera kierunek do wiatru oraz wysokość i prędkość do osiągów szybowca, `tools/podejscie.mjs` sprawdza sześć lądowań.

## Menu lotnicze i szkolenie (`menu.js`, `szkolenie.js`)

- M w szybowcu (na padzie przez panel X). Gra staje w miejscu razem z ruchem, pogodą i dźwiękiem. Zakładki: szkolenie, skrót instrukcji, starty, powietrze dziś, ustawienia.
- Jedenaście ćwiczeń: stery, trymer, zakręty, hamulce, przeciągnięcie, korkociąg, wyciągarka, hol, komin, lądowanie, lot sprawdzający. Każde ma kroki z warunkiem, czasem utrzymania i powodem niepowodzenia. Ocena od 1 do 3 gwiazdek zapisuje się w `cfg.szkol`.
- `tools/szkolenie.mjs`: automat zalicza klawiszami sześć ćwiczeń, które nie wymagają lotniska.
- Jednostki (`jednostki.js`): domyślnie km/h, m, m/s. Do wyboru węzły i stopy.

## Audyt według instrukcji użytkowania w locie (wydanie 3, 1985)

Źródło: [instrukcja SZD-50-3](https://www.soarcsa.org/uploads/file/aircraft/Puchacz%20Flight%20Manual.pdf), przeczytane rozdziały o masach, ograniczeniach i pilotażu. Liczby sprawdza `sh tools/stery.sh instrukcja.mjs`.

| Punkt | Instrukcja | Gra |
| --- | --- | --- |
| opadanie przy 80, 100, 120, 140, 159, 180 km/h | 0,72 / 0,95 / 1,33 / 1,92 / 2,73 / 3,75 m/s | 0,73 / 0,91 / 1,29 / 1,85 / 2,63 / 3,71 |
| przeciągnięcie solo, z hamulcami | 57, 65 km/h | 57, 64 |
| przeciągnięcie ciężkiej załogi, z hamulcami | do 72, do 76 km/h | 64, 72 |
| trymer solo, ciężka załoga | 59–150, 78–215 km/h | 60–148, 80–215 |
| korkociąg solo | wskazanie 0–60 km/h, wyprowadzenie poniżej obrotu | tak |
| niepełny drążek w korkociągu z ciężką załogą | rozpędza się powyżej 100 km/h i sam się kończy | 117 km/h |
| dobieg bez hamulca koła i z hamulcem | 90–110 m, 60–80 m | ok. 108 m, ok. 59 m |
| ślizg z pełną nogą, przechył 10–15° | leci prawie prosto, prędkościomierz zaniża | tak |

Dostrojone po tym porównaniu: ramiona foteli i ciężarki w nosie, hamulce (zrywają opływ nad swoim odcinkiem skrzydła), usterzenie w oderwanych strugach, wskazanie prędkościomierza, opór trawy.

Wyposażenie: jest drążek, pedały, hamulce, trymer, hamulec koła, zaczep liny, prędkościomierz, wysokościomierz, wariometr, zakrętomierz z kulką, busola. Nie ma: przewietrzania, regulacji pedałów w locie, awaryjnego zrzutu kabiny i skoku ze spadochronem, radia.

Znane odchyłki: ciężka załoga przeciąga o kilka km/h wcześniej niż podaje górna granica. Z dwiema osobami korkociąg chwilami przechodzi w spiralę do ok. 110 km/h, a instrukcja podaje najwyżej ok. 80. Przyspieszający korkociąg z bocznym obciążeniem nie był sprawdzany.

## Ziemia z powietrza (`src/mapaLotu.js`, `tools/lotnicza.py`, `tools/okolica.py`)

- Powyżej ok. 200 m nie ma podmiany kafli. Całe miasto i okolica to jedna mapa: ogólna 3,1 m na piksel i ostra 0,78 m na piksel w kaflach 800 m, wtapianych wokół szybowca. Obie są wypalone z tych samych danych, więc barwa się nie zmienia.
- Ulice, place i drzewa pochodzą z kafli gry, a barwy pól, łąk i lasów ze zdjęcia Sentinel-2 (10 m na piksel, wyostrzone granice). Za granicą miasta są drogi, lasy i budynki z Overture.
- Szczegółowe kafle wracają przed zejściem niżej i przenikają z mapą przez 0,7 s. Daleka trawa na kaflu ma barwę z tej samej mapy.
- Po zmianie kafli w `data/c` trzeba uruchomić `python3 tools/lotnicza.py` (kilka minut).

## Start z ziemi (`lina.js`, `ziemia.js`)

Lina to łańcuch mas połączonych sprężyście, z ciężarem, oporem powietrza i tarciem o trawę. Siła działa na prawdziwy zaczep pod kadłubem, więc sama zadziera nos albo go opuszcza. Bezpiecznik pęka przy 750 daN. Holownik ma własny ciąg, opór i reakcję na linę: uniesienie jego ogona kończy się odczepieniem. Za śmigłem jest strumień powietrza.

| Sprawdzian | Wynik w grze |
| --- | --- |
| wyciągarka, bez wiatru, lina 960 m | ok. 305-320 m, 75 km/h po 6,4 s, cały start ok. 37 s |
| wyciągarka, 6 m/s pod wiatr | ok. 375 m |
| hol do 600 m | ok. 3,5 min, 3,2 m/s |

Start jest z osi pasa, za znakami progu południowego.

**Wyciągarka.** Operator (`operator()` w `lina.js`) reguluje siłę na linie: ok. połowy ciężaru na rozbiegu, więcej dopiero po przejściu na strome, mniej pod szczytem, gaz zamknięty przy ok. 70° kąta liny. Domyślnie nikt nie prowadzi ani nie odczepia za gracza, także z klawiatury. Na linie krótkie naciśnięcie strzałki to drobna poprawka, przytrzymanie spokojnie ściąga, Shift wychyla do oporu. Spóźnione odczepienie: bęben jest hamowany, lina ściąga nos w dół, zaczep wyrzuca ją przy 80-88° albo się zacina (ok. 30% spóźnień). Wtedy trzeba odczepić dwa razy, a operator obcina linę u siebie i szybowiec ciągnie ją za sobą. Przed startem pokazuje się objaśnienie (`przewodnik.js`, wyłączane, wraca z menu M, Starty). Źródła: [instrukcja startów za wyciągarką GFA](https://glidingaustralia.org/wp-content/uploads/2020/09/OPS-0007-Winch-Launch-Manual-November-2015.pdf), [symulacja Gäb i Santel](https://ts.ostiv.org/index.php/ts/article/download/76/69), [instrukcja wyciągarki Matamata](https://glidingmatamata.co.nz/pilots_info/fleet/the_winch_v8_two_drum/511.file).

Naprawiony błąd: przelot nisko nad wyciągarką z napiętą liną dawał miliony km/h. Siła liny ma teraz granicę, a lina jest obcinana 95 m przed bębnem.

**Ustawienia pilotażu** (`pilotaz.js`, `cfg.szas`): zakładka Pilotaż w menu lotniczym, które otwiera M, a po Esc jest zakładką Lotnictwo w menu gry (`menu.js`, `osadz()`). Pakiety Pełna symulacja (domyślny, bez żadnej pomocy), Lekkie wsparcie, Uproszczone oraz osobne przełączniki: nogi z lotkami, prowadzenie na linie, samo odczepienie, trymer automatyczny, ratunek, zacięcia zaczepu, czułość drążka, WASD, odwrócona oś. `prowadzWyciag` i `prowadzHol` działają w grze tylko przy włączonym prowadzeniu.

**Maszyna** (`wyciagarka.js`): wszystko rusza się z obliczeń z `lina.js`. Obroty i dym z gazu, bęben z prędkości liny, nawój z długości liny, układacz, głowica śledząca linę, taśma hamulca, gilotyna, dźwignie i wskaźniki, operator wsiadający do kabiny. Po starcie auto jedzie po koniec liny, podpina ją, ściąga na początek pasa (ok. 3 minuty) i parkuje. Nowy start przed końcem ustawia linę od razu. Widok „przy wyciągarce” jest ostatni pod klawiszem C.

Hol czeka na osobny etap razem z modelem samolotu. Limity 110 km/h za wyciągarką i 150 km/h za samolotem oraz bezpiecznik: [karta danych BGA](https://members.gliding.co.uk/wp-content/uploads/sites/3/2015/04/Puchacz-Data-sheet1.pdf).

## Piszczyk (`dzwiek.js`, `piszczyk.js`)

Dźwiękowy wariometr energii całkowitej: tylko informuje, nie zmienia lotu, na samo ściągnięcie drążka nie reaguje. Opóźnienie ok. 1,5 s.

| Wskazanie | Dźwięk |
| --- | --- |
| powyżej +0,1 m/s | pikanie, szybsze i wyższe w mocniejszym prądzie |
| −0,35 do +0,1 | rzadkie tykanie |
| −1,7 do −0,35 | cisza, zwykłe opadanie |
| poniżej −1,7 | niski ciągły ton |

Pasek nad zegarami (w kabinie z prawej na dole) ma skalę ±3, ±6 albo ±10 m/s dobieraną do siły prądu, kreskę wartości chwilowej, trójkąt średniej i lampkę zapalaną razem z dźwiękiem. Progi dźwięku, paska i opisu są jedne (`PROG`). J otwiera opis.

## Odczucie lotu (`wrazenia.js`, `dzwiek.js`)

- Skrzydła uginają się sprężyście i oddziałują na opływ: ok. 17 cm w locie prostym, 65 cm przy 3,7 g (sztywność oszacowana [S]). Oderwane strugi trzęsą ogonem, koła czują nierówności.
- Kamera: pole widzenia rośnie z prędkością, przeciążenie i zrywy ją odsuwają, głowa w kabinie siedzi na sprężynach i patrzy w zakręt. Drobiny w powietrzu i smugi z końcówek przy dużym przeciążeniu.
- Szybkość przechylania zależy od prędkości: 18°/s przy 80, 26 przy 110 i 35 przy 150 km/h.
- Dźwięki: wariometr słychać w każdym widoku, przerywany ton w noszeniu, niski w mocnym duszeniu; ostrzeżenie o prędkości, zamki hamulców, ząbki trymera, trzeszczenie skorupy, koło, zaczep, pęknięcie liny.

- Kamera z tyłu leci na sprężynie za torem lotu, więc widać podmuchy, noszenie i ślizg.
- Nitka na osłonie (`nitka.js`) to łańcuch punktów niesiony przez opływ, przylepiony do szkła. Pokazuje ślizg z przesadą (powietrze przyspiesza nad kabiną), łopocze z prędkością, na postoju opada. Ten sam rachunek czytają sprawdziany.

### Zachowanie w liczbach (`lotnosc.mjs`, `powietrze.mjs`, dwie osoby, jeśli nie podano inaczej)

Wartości pól usterzenia i siły hamulców są dobrane [S], nie pochodzą z dokumentów.

| Próba | Wynik |
| --- | --- |
| neutralny drążek, trymer na zero | ok. 100 km/h |
| 90 → 160 km/h w nurkowaniu 20° | 7,2 s i 82 m (z samej energii 69 m, reszta to opór) |
| 168 → 87 km/h w locie poziomym | 57 s |
| świeca z 200 do 86 km/h | +111 m (z samej energii 128 m) |
| przejście 45° na −45° przy 95 km/h | 4,1 s, bez nóg ślizg do 14° |
| pełne hamulce przy 90 km/h | opadanie 4,2 m/s |
| lot na wprost w słoneczne popołudnie, 500 m | przeciążenie 0,7 do 1,3, nitka do 8° |
| to samo wieczorem | przeciążenie 0,9 do 1,2, nitka do 3° |

### Rachunek energii (`bilans.mjs`, dwie osoby)

| Próba | Wynik |
| --- | --- |
| opadanie w spokoju przy 75, 95, 143, 200 km/h | 0,73, 0,87, 2,00, 5,04 m/s |
| największa doskonałość | ok. 30 przy 85 do 95 km/h |
| krążenie 30°, 45°, 60° | 1,04, 1,46, 2,44 m/s |
| pompowanie i szarpanie sterami | nigdy nie dodaje energii |
| przelot na wprost w słońcu | średnio −0,92 m/s (w spokoju −0,86) |
| noszenie poza kominami | 0,3 do 0,4% drogi |
| puszczony drążek | wraca do 91 do 94 km/h |
| ślizg pełną nogą przy 90 km/h | opadanie 2,4 m/s |
| pełne hamulce w locie poziomym | ze 150 do 89 km/h w 6 s |

Poprawione po uwadze właściciela: ponad połowa noszeń była poza kominami (przypadkowe duże wiry), ślizg hamował za słabo (1,9 m/s), a szybowiec z puszczonym drążkiem wracał do 103 km/h.

## Tryb testowy (klawisz K, na padzie X)

Start z dowolnej wysokości i prędkości, masy załogi, wiatr, turbulencja, noszenia, słońce, podstawa chmur, temperatura, wektory sił, kominy, strzałki ruchu powietrza, ślad lotu, odczyty na żywo, powtórka z regulacją tempa i dowolną kamerą, plik CSV z zapisem lotu oraz lot wzorcowy rysowany białą linią do porównywania zmian.

## Kontrola

- `sh tools/stery.sh szybowiec.mjs`: osiągi, przeciągnięcie, korkociąg, lądowanie, postój.
- `sh tools/stery.sh atmosfera.mjs`: ciągłość pola, zerowa suma ruchu pionowego, krążenie w kominie, niezależność od liczby klatek.
- `sh tools/stery.sh lotnosc.mjs`: pomiar zachowania płatowca: stateczność, energia, przechylanie, ślizg.
- `sh tools/stery.sh powietrze.mjs`: ile ruchu powietrza czuć w locie i co pokazuje nitka.
- `sh tools/stery.sh bilans.mjs`: skąd bierze się każdy metr wysokości, hamowanie, wyważenie.
- `sh tools/stery.sh klawisze.mjs`: klawiatura, trymer, ratunek; `podejscie.mjs`: sześć lądowań według przyrządu.
- `sh tools/stery.sh instrukcja.mjs`: zgodność z instrukcją Puchacza; `szkolenie.mjs`: ćwiczenia.

## Plan

### 0.3 domknięcie
- poprawki po uwagach właściciela do prowadzenia, siły sterów i czułości pada
- tylna kabina i instruktor, otwierana osłona, nagrane dźwięki opływu i podwozia

### Po akceptacji fundamentów
Kolejno: samoloty tłokowe na nowym silniku lotu (od podstaw) i porządny hol, Skyvan i spadochrony, śmigłowce, wiatrakowce, samoloty dwusilnikowe i odrzutowe, loty nocne i według przyrządów, pełny ruch lotniczy z rezerwacją pasa i radiem.
- `sh tools/stery.sh szd55.mjs`: SZD-55-1 obok danych z dokumentów.
- `sh tools/stery.sh akademia.mjs`: licencja, teoria, dziennik, przeloty, instruktor. `awaria.mjs`: zerwanie liny i lądowanie na wprost. `inni.mjs`: szybowce innych pilotów.
- `sh tools/stery.sh wyciagarka.mjs`: start prowadzony samymi klawiszami, bierny gracz, spóźnione odczepienie, zacięty zaczep.
- `sh tools/stery.sh start.mjs`: wyciągarka i hol, wiatr, turbulencja, zerwanie liny, odczepienie.
- `sh tools/stery.sh klawisze.mjs`: sterowanie wspomagane, pętla, przeciągnięcie, zadarty nos, ugięcie skrzydeł.
