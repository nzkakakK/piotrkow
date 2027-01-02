# Próba: dźwięk silników z symulatora

Symulator: https://github.com/kadaxo/engine-sim-community-ultimate (MIT, AngeTheGreat i społeczność). Budowa: `cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DDISCORD_ENABLED=OFF`, potem `cmake --build build --target engine-sim-export`.

- `wersje.py <katalog>` (uruchamiać w katalogu symulatora): opisy silników dla wersji STI i Mondeo.
- `engine-sim-export --script wersje/ej25.mr --es-dir es --out wy1/ej25 --clips idle,pulls,revs --formats wav --wav-bits 16 --normalize set`
- `obrob.py ej25 ...`: wyrównanie barwy do widma prawdziwych nagrań i głośności.

- `petle.py`: pętle pod grę (zgodna faza zapłonów, 32 kHz), `subaru.py`: banki Subaru, `fordy.py`: warianty Forda do oceny.

Stan 2.01.2027: Subaru w grze, zaakceptowane przez właściciela. Ford: wariant B w grze (`fordy_gra.py`), w ocenie. `hdi.wav` w `assets/dzwieki` służy już tylko jako wzorzec barwy.

`szostki.py`: silniki gotowych modeli z opisów dołączonych do symulatora (`bmw/s54.mr`, `bmw/M62B44_like_v8.mr`, `forced-induction/toyota_2jz_gte.mr`, `atg-video-2/03_2jz.mr`).
