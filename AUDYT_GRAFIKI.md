# Obraz i płynność w Piotrkowie

Punktem odniesienia dla zmian kodu jest commit `7c2c6de`. Pomiary z komputera gracza dotyczą wcześniejszej wersji. Wyniki porównawcze poniżej pochodzą z Chromium z programowym WebGL2 (SwiftShader).

## Co powodowało problemy

- **Lampy i witryny.** Poświata uliczna dostawała wartość do 2 jako przezroczystość. Barwa sygnalizacji zmieniała się skokowo wraz z kwantowanym natężeniem oświetlenia. Bloom powstawał z surowej klatki HDR, więc nawet przy włączonym TAA jasny piksel mógł zapalać i gasić poświatę. Różne pochylenia sąsiednich szyb potęgowały skoki odbić z daleka. Odświeżanie odbić auta liczono w klatkach.
- **Ostrość.** F8 zmienia zapisaną opcję TAA. W obu wariantach Ultra korzysta z MSAA ×2. Klasyczny filtr krawędzi działa tylko bez TAA. W kodzie nie ma DLSS, FSR, SMAA ani automatycznej ekspozycji zależnej od treści kadru. TAA ponownie interpoluje poprzednią klatkę, co odbiera kontrast drobnym wzorom. `src/plynnosc.js` ma minimum skali 1. Próbę 60% uruchamia diagnostyka F4. F8 nie zmienia skali, liczby lamp ani ekspozycji.
- **Tekstury.** W Ultra działały już mipmapy z interpolacją trójliniową i AF do ×8 zależnie od sprzętu. Stratny WebP mieszał niezależne kanały normalnych i szorstkości. Obrócona próbka gruntu miała odwrócone składowe nachylenia po uwzględnieniu konwencji zielonego kanału.
- **Koszt.** Na zdjęciu F4 GPU zajmował 19,3 ms, CPU 14,4 ms. Do 60 FPS potrzeba 16,67 ms na klatkę. Wyłączenie aut oszczędzało 4,6 ms, drzew ok. 2,4 ms, uproszczenie podłoża 2,1 ms, pominięcie liczenia cieni 1,9 ms. To osobne próby, różnic nie należy sumować. Samo odjęcie odbić lakieru było w granicach szumu. Skoki 100–133 ms również na postoju wykraczają poza zmierzoną pracę JS. Dostępny zapis nie rozstrzyga, czy blokowała karta, sterownik, przeglądarka czy sprzątanie pamięci.

## Zmiany

- `src/obraz.js`, `src/taa.js` — stabilizacja przed bloom i mokrymi odbiciami, miękki próg jasności, stały mnożnik ekspozycji 1,12 i kompresja świateł. Historia zależy od czasu klatki, zgodności głębokości, koloru i ruchu. Przy dojeździe do elewacji zmniejsza się korekta detalu. Wyostrzanie luminancji ma limit lokalny. AO korzysta z dwóch buforów R8 i filtra 3×3 z uwzględnieniem głębokości. Ostatnie składanie poświaty wykonuje shader końcowy. Pełnoekranowe przebiegi nadpisują cel bez dodatkowego czyszczenia.
- `src/world.js`, `src/vehicles.js`, `src/odbicia.js` — narastanie jasności lamp według czasu, ograniczenie mocy reflektorów w poświacie, pominięcie zgaszonych poświat i niewidocznych plam w dzień. Kolory sygnalizacji trafiają na kartę przy zmianie fazy. Zachowane celowe miganie na przejściach i skrzyżowaniach. Zapis danych instancji aut i lamp bez tymczasowych tablic. Odświeżanie odbić ograniczone do jednej ściany na klatkę, z pierwszeństwem dalekiego cienia.
- `src/core.js`, `src/materialBudynkow.js` — łagodniejsze zniekształcenia szyb w oddali i ograniczenie emisji najjaśniejszych wnętrz. Mocniejszy detal bliskich elewacji i nawierzchni. Druga para próbek podłoża jest pomijana przy zerowym udziale, z pochodnymi UV liczonymi przed rozgałęzieniem.
- `src/main.js` — F3 podaje rozmiar i skalę obrazu, tryb AA, średni i maksymalny czas klatki z okna ok. 0,5 s, wygładzone CPU i GPU, liczbę wywołań rysowania, świateł 3D i osobno poświat oraz plam aut. GPU jest próbkowane asynchronicznie co piątą klatkę poza diagnostyką. Brak rozszerzenia pomiarowego oznacza brak wyniku. Światła 3D to źródła Three.js, nie wszystkie świecące piksele i obiekty emisyjne.

## Materiały Ultra

W `assets/mat/2048/` odtworzono pliki d.webp i n.webp o numerach 0 (asfalt), 1 (płyty), 2 (kostka), 8 (tynk), 9 (beton), 10 (cegła) ze źródeł [Poly Haven CC0](https://polyhaven.com/license). Zależności generatora to Python, Pillow i NumPy.

```sh
WARSTWY=0,1,2,8,9,10 BOKI=2048 python3 tools/materialy/zloz.py /tmp/mat-src
```

Albedo ma jakość 92. Po zaokrągleniu danych do kroku 4 generator zapisuje normalne RG i szorstkość B bezstratnie. Średni błąd bezwzględny względem pobranych map JPG w poziomach na 255 spadł odpowiednio z 4,80 / 3,74 / 7,25 do 1,00 / 1,00 / 0,99. Dwanaście plików zajmuje 33,02 zamiast 9,57 MiB. Obie tablice 21 warstw RGBA8 z mipmapami na Ultra nadal wymagają teoretycznie ok. 896 MiB VRAM. WebP oszczędza transfer, nie pamięć GPU. Pozostałe warstwy zachowują poprzednie pliki.

`src/materialy.js` po błędzie pliku próbuje tej samej warstwy 1024, potem 512, dopasowując rozmiar do tablicy. W razie braku wszystkich wariantów zgłasza plik. Przy podmianie zachować orientację OpenGL, rozmiar powtórzenia, średnie barwy z `tools/materialy/srednie.json` i udokumentować licencję.

## Wyniki porównawcze

| Próba | Klasyczne przed → po | TAA przed → po |
|---|---:|---:|
| Średnia zmiana jasności obok przesuwającego się źródła HDR (0–255) | 6,18 → 3,03 | 6,18 → 2,70 |
| Szczyt jasności wzorca | 255 → 251 | 255 → 251 |
| Kontrast wzoru o okresie 4 pikseli, więcej to lepiej | 24,27 → 24,92 | 14,90 → 16,38 |
| Wywołania rysowania w scenie testowej HDR | 13 → 12 | 14 → 13 |
| Największy skok jasności witryny przy kroku 0,025 m | 33 → 31 | 6 → 4 |
| Największy skok jasności witryny przy kroku 0,18 m | 61 → 61 | 20 → 14 |
| Skoki powyżej 20 poziomów przy kroku 0,18 m na 25 tys. porównań | 113 → 151 | 0 → 0 |

Największa poprawa dotyczy TAA. Klasyczny tryb nadal mocniej eksponuje ruch cienkich linii witryny. W teście syntetycznym odsłonięte tło wraca do 118/255 przy wartości referencyjnej 118. Nie wyklucza to smug za autem, bo reprojekcja używa ruchu kamery i głębokości, bez osobnego bufora prędkości obiektów. Próbka materiału dworca po obu stronach osi i na osi dała 53/53/53. Syntetyczne próby mierzą piksele, nie czas GTX 1050 Ti.

```sh
for t in ostrosc taa witryna odblask materialy_obrazu odbicia cienie cien_jazda chmury; do
  sh tools/cienie.sh "$t.mjs" || exit 1
done
sh tools/stery.sh rytm_odbic.mjs
sh tools/stery.sh swiatlo.mjs
sh tools/stery.sh awaria_materialu.mjs
node tools/przyciecia.mjs
```

## Weryfikacja na GTX 1050 Ti

1. Ustaw Ultra, 1920×919, stałą porę i pogodę oraz ten sam ruch. Przejedź trasę raz na rozgrzanie. Sprawdź F3 i 100%. W menu Testy wyzeruj wyniki przed każdym przejazdem.
2. Przejedź od dworca wzdłuż Słowackiego dwa razy, z klasycznym AA i z TAA pod F8. Porównaj okna podczas wolnego i szybkiego dojazdu, poświaty hamulców, refleks na dachu, zarys auta na tle asfaltu oraz korony drzew. Powtórz po zmroku i na mokrej jezdni.
3. Po każdym przejeździe sprawdź czasy co 20. i co 100. klatki w Esc → Testy. Przy 60 Hz istotne są też przeskoki z 16,7 na 33,3 ms. Oddzielnie wykonaj F4 w tym samym miejscu i kierunku. W trakcie F4 zmieniają się mierzone warianty, więc nie oceniaj wtedy płynności jazdy.
4. Jeśli GPU nadal przekracza 16,67 ms przy dworcu, porównaj przede wszystkim koszt karoserii i szyb. Dla długich pauz przy krótkim czasie CPU i GPU potrzebny jest ślad Performance z Chrome obejmujący konkretną pauzę. Przy ciasnej pamięci karty warto osobno zmierzyć kompresję GPU KTX2 dla map danych i porównać błędy kanałów.
