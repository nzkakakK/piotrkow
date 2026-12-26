# Piotrków: jazda po mieście

Symulator jazdy po Piotrkowie Trybunalskim (okolice Focus Mall i Osiedle Źródlana). Działa w przeglądarce na komputerze i na iPhonie; po dodaniu do ekranu początkowego także bez internetu.

- `src/`: kod gry, `tools/publikuj.sh` buduje `app.js` i wersję w `sw.js` (wymaga `npm install` w `tools/`)
- `tools/world.py`: buduje miasto z danych mapy, `tools/fizyka.sh`: pomiary modelu jazdy
- Dane mapy: © OpenStreetMap contributors (ODbL), Overture Maps Foundation, GUGiK. Postacie: Microsoft Rocketbox (MIT). Drzewa: ez-tree (MIT). Asfalt: Poly Haven (CC0). three.js (MIT). Czcionka Saira (OFL).

Obrysy budynków i układ ulic pochodzą z mapy. Elewacje, ogrodzenia i zieleń są odtworzone w przybliżeniu.
