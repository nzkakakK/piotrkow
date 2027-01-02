# Przebudowa ulic z paczki zdjęć

Paczka to ZIP z `klatki.html`: zdjęcia `00001_0m00s.jpg`, `spis.csv` (zdjęcie, nagranie, sekunda) i `opis.txt`.

Najpierw sprawdź źródło zdjęć. Nagrania własne właściciela, Mapillary i inne wolne licencje: rób. Nagranie ekranu z Google Street View albo zdjęcia satelitarne Google: obowiązuje punkt 8 w `ZASADY.md`, zapytaj właściciela zamiast przerabiać.

1. Rozpakuj poza repozytorium, do nowego katalogu. Zdjęć nie wkładamy do gry ani do repozytorium.
2. `python3 -I tools/paczki/arkusz.py <katalog> /tmp/ark` i obejrzyj wszystkie arkusze. Ustal ulice i kierunek jazdy.
3. `python3 tools/paczki/ulica.py "Nazwa"` podaje współrzędne i kafle. `python3 tools/paczki/plan.py x0 z0 x1 z1 6 plan.png` rysuje to, co jest teraz w grze. Oś x rośnie na wschód, z na południe.
4. Zrób w grze ujęcia z tych samych miejsc i zestaw je ze zdjęciami. Spisz różnice: piętra, wysokość, dach, barwa, rodzaj płotu, latarnie, słupy, drzewa, brak chodnika.
5. Zapisz je w `tools/poprawki/<ulice>.json`. Wzory: pliki, które tam są. Pola czyta `tools/popraw.mjs`: `domy`, `nowe`, `barwy`, `ploty`, `bezPlotow`, `szpalery`, `drzewa`, `latarnie`, `bezLatarni`, `rodzajLatarni`, `slupy`, `trawa`, `bezPasow`. Numery barw: `tools/elewacje.txt` i plan z punktu 3. Płoty: `src/world.js`, 8 i wyżej opisane w `POSTEP.md`.
6. Skopiuj zmieniane kafle `data/c` na bok, potem `sh tools/popraw.sh tools/poprawki/<ulice>.json`. Plik nanosi się na kafel tylko raz. Do poprawki przywróć kafel z kopii i nanieś od nowa.
7. Obejrzyj wynik z tych samych ujęć, dniem i nocą. Nie wolno zmienić kafli 0_0, 0_1, 1_0 i 1_1.
8. Dopisz ulice do „Zrobione” w `POSTEP.md` i opublikuj przez `tools/blizniak.mjs publikuj`. Kafle zajmuj przed pracą: `biore "ulica X" data/c/3_3.bin tools/poprawki/x.json`.

Nie zapisujemy twarzy, tablic rejestracyjnych ani nazwisk z tabliczek.
