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
