# Próba: dźwięk silników z symulatora

Symulator: https://github.com/kadaxo/engine-sim-community-ultimate (MIT, AngeTheGreat i społeczność). Budowa: `cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DDISCORD_ENABLED=OFF`, potem `cmake --build build --target engine-sim-export`.

- `wersje.py <katalog>` (uruchamiać w katalogu symulatora): opisy silników dla wersji STI i Mondeo.
- `engine-sim-export --script wersje/ej25.mr --es-dir es --out wy1/ej25 --clips idle,pulls,revs --formats wav --wav-bits 16 --normalize set`
- `obrob.py ej25 ...`: wyrównanie barwy do widma prawdziwych nagrań i głośności.

Stan 2.01.2027: próbki czekają na ocenę właściciela, w grze nic z tego nie ma.
