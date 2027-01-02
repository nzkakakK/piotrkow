# Przebudowa ulic z paczki zdjęć

Wynik jest tylko w repozytorium `piotrkow-prywatne`, sklonowanym obok: `../piotrkow-prywatne` (inne miejsce: zmienna `PRYW`). Gra z kluczem bierze stamtąd kafel zamiast publicznego.

Paczka to ZIP z `klatki.html`: zdjęcia `00001_0m00s.jpg`, `spis.csv` (zdjęcie, nagranie, sekunda) i `opis.txt`.

1. Rozpakuj poza repozytorium, do nowego katalogu. Zdjęć nie wkładamy do gry ani do repozytorium.
2. `python3 -I tools/paczki/arkusz.py <katalog> /tmp/ark` i obejrzyj wszystkie arkusze. Ustal ulice i kierunek jazdy.
3. `python3 tools/paczki/ulica.py "Nazwa"` podaje współrzędne i kafle. `python3 tools/paczki/plan.py x0 z0 x1 z1 6 plan.png` rysuje to, co jest teraz w grze. Oś x rośnie na wschód, z na południe.
4. Zrób w grze ujęcia z tych samych miejsc i zestaw je ze zdjęciami. Spisz różnice: piętra, wysokość, dach, barwa, rodzaj płotu, latarnie, słupy, drzewa, brak chodnika.
5. Zapisz je w prywatnym repozytorium, w `mapa/poprawki/<ulice>.json`. Wzory: pliki, które tam są. Pola czyta `tools/popraw.mjs`: `domy`, `nowe`, `barwy`, `ploty`, `bezPlotow`, `szpalery`, `drzewa`, `latarnie`, `bezLatarni`, `rodzajLatarni`, `slupy`, `trawa`, `bezPasow`. Numery barw: `tools/elewacje.txt` i plan z punktu 3. Płoty: `src/world.js`, 8 i wyżej opisane w `POSTEP.md`.
6. `sh tools/popraw.sh <ulice>` czyta publiczny kafel i zapisuje poprawiony w prywatnym `mapa/c`. Plik nanosi się na kafel tylko raz. Po zmianie opisu albo publicznego kafla: `sh tools/popraw.sh --od-nowa`. Kontrola: `sh tools/popraw.sh --sprawdz`.
7. Obejrzyj wynik z tych samych ujęć, dniem i nocą. Nie wolno zmienić kafli 0_0, 0_1, 1_0 i 1_1.
8. Dopisz ulice do `mapa/README.md` w prywatnym repozytorium i wyślij je tam (`git push`). Do publicznego nie trafiają ani kafle, ani opisy, ani lista ulic. Na tablicy zajmuj tylko numer kafla: `biore "kafel ze zdjęć 3_3" data/c/3_3.bin`.

Nie zapisujemy twarzy, tablic rejestracyjnych ani nazwisk z tabliczek.

# Autostrada A1 ze zdjęć (oba kierunki)

Gra ma A1 od km 319,8 (Łódź Południe) do 414,3 (Mykanów). Obiekty, słupki kilometrowe i nazwy węzłów z OSM: `a1_osm.json` (robi go `a1_dane.py`). Kierunek `S` to Katowice, `N` to Łódź. Poniżej `$W` to katalog roboczy poza repozytorium.

1. **Spis**: `PRYW=../piotrkow-prywatne SKRYPT=trasa_a1.mjs sh tools/audyt.sh $W/spis.json`. Wszystkie wiadukty, tory, kładki, przejścia dla zwierząt, mosty i węzły z kilometrem oraz to, co jest w grze (`BRAK`, `ODWROTNIE`, `ZA NISKO`).
2. **Stan przed zmianami**: `node tools/paczki/przejezdnosc.cjs $W/spis.json $W/przed.json`. Jedzie wszystkimi pasami A1 i drogami poprzecznymi, zgłasza ściany, słupy, dziury i uskoki. Całość ok. 2 min, można podać zakres: `334 336`.
3. **Zdjęcia do kilometrów**: `python3 -I tools/paczki/trasa.py <zdjęcia> $W/spis.json S $W/s 12=323.16 240=334.57 …`. Kotwice biorę ze słupków, tablic węzłów i wiaduktów. Dokładność: kotwica co 3 km ok. 20 m, co 1,5 km ok. 10 m. Najpierw 2–3 kotwice na nagranie, potem dokładam tam, gdzie na arkuszach `obiekty_NN.jpg` wiadukt jest przesunięty.
4. **Porównanie**: `node tools/paczki/ujecia.cjs $W/s/przypisane.json $W/spis.json $W/pary 330 340 200,90,20`. Ten sam kilometr i pas: góra zdjęcie, dół gra. Ok. 3–8 s na ujęcie. Jasność w ujęciach jest tylko orientacyjna.
5. **Poprawki** do prywatnego `mapa/poprawki/a1_<od>_<do>.json`, najlepiej po 10 km. Te same pola co dla ulic, a do tego `wiadukty`: `usun` `[[x, z, promień]]`, `dodaj` `[{p, f0, f1, H, h, w, mw}]` (linia, początek i koniec części płaskiej w metrach, wysokość, połowa szerokości korpusu, szerokość jezdni, szerokość środka). Kafle za miastem pobierają się same z `piotrkow-mapa-1`.
6. `sh tools/popraw.sh a1_330_340`, potem od nowa punkt 1, 2 i 4. **Wolno wysłać dopiero, gdy `przejezdnosc.cjs` nie pokazuje w tym zakresie nic nowego względem `przed.json`, a w spisie nie przybyło `ODWROTNIE` ani `ZA NISKO`.**
7. Na węzłach dodatkowo `SKRYPT=ruch_mapa.mjs sh tools/audyt.sh "x,z" 90 1`: czy auta wjeżdżają i zjeżdżają.

Kolejność pracy: najpierw przejezdność i poziomy (co górą, co dołem), potem bryły wiaduktów, na końcu ekrany, bariery, znaki i zieleń. Tory pod i nad A1 sprawdzać na zdjęciach osobno: poza miastem gra nie ma jeszcze torów, więc spis pokazuje tylko wysokość jezdni.

