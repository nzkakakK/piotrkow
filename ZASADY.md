# Zasady projektu (ustalone z właścicielem)

Obowiązują Claude'a i Codexa. Stan prac jest w `POSTEP.md`. Sposób pracy w kilka sesji: `WSPOLPRACA.md`.

## Treści publiczne i prywatne (2.01.2027)

Gra i repozytoria `piotrkow` oraz `piotrkow-mapa-N` są publiczne. Każdy plik, który do nich trafi, jest opublikowany, także w historii gita.

1. **Do repozytorium publicznego** wchodzą tylko treści własne albo z licencją, która na to pozwala (np. CC0, CC BY z podanym autorem, ODbL; CC BY-NC tylko dopóki gra jest darmowa i bez reklam). Źródło i licencję wpisujemy w `README.md`.
2. **Gdy regulamin lub prawa autorskie budzą wątpliwości**, treść idzie do prywatnego repozytorium `piotrkow-prywatne`. Gra dołącza ją tylko na urządzeniach właściciela.
3. Gra bez klucza działa w całości: każda treść prywatna ma publiczny odpowiednik, a brak dostępu nie powoduje błędu.
4. Klucz dostępu (tylko odczyt, tylko jedno repozytorium) właściciel wpisuje w ustawieniach gry. Zostaje w jego przeglądarce. Nigdy nie trafia do kodu, commitów, dziennika, zgłoszeń ani czatu.
5. W publicznym kodzie nie ma prywatnych plików ani ich fragmentów, także przerobionych. Prywatne repozytorium nie dostaje współpracowników i nie jest udostępniane dalej.
6. Przy każdym pliku prywatnym zapisujemy w `ZRODLA.md` prywatnego repozytorium: skąd jest, czyje jest i od kogo przyszło.
7. Nie pobieramy sami z serwisów, które tego zabraniają (np. YouTube). Najpierw szukamy źródeł z licencją. Gdy ich nie ma, podajemy właścicielowi linki, a on dostarcza plik na własny użytek.
8. Ulice robimy z nagrań właściciela, Mapillary i innych zdjęć na wolnej licencji oraz z danych GUGiK i OSM.
9. Mapa poprawiona na podstawie zdjęć i nagrań właściciela jest tylko w `piotrkow-prywatne` (`mapa/`): gotowe kafle i opisy poprawek. Publiczne `data/c` i `data/miasto.json.gz` zostają bez tych poprawek (decyzja właściciela, 2.01.2027).
10. Prywatne miejsce nie jest na rzeczy, których nie wolno mieć w ogóle, ani na dane osobowe obcych osób.

## Dźwięki silników

- Nie słyszymy wyników, więc brzmienie ocenia właściciel. Nowy dźwięk najpierw dostaje jako próbkę.
- Przed użyciem nagrania mierzymy pasmo i zakres obrotów. Nagranie bez energii powyżej 2 kHz się nie nadaje.
