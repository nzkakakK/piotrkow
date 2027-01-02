#!/bin/sh
# Poprawki mapy ze zdjęć, zapis tylko w prywatnym repozytorium (domyślnie ../piotrkow-prywatne, inaczej zmienna PRYW).
# sh tools/popraw.sh <ulice> | --od-nowa | --sprawdz
set -e
cd "$(dirname "$0")/.."
PRYW=$(cd "${PRYW:-../piotrkow-prywatne}" 2>/dev/null && pwd) || { echo "Nie ma kopii piotrkow-prywatne. Bez niej nie nanosimy: publicznej mapy nie zmieniamy."; exit 1; }
export PRYW
GRA="$PWD"; export GRA
[ -n "$1" ] || { sed -n 3p "$0"; exit 1; }
mkdir -p "$PRYW/mapa/c" "$PRYW/mapa/poprawki"
if [ "$1" = --sprawdz ]; then exec node tools/popraw_baza.mjs; fi
T=$(mktemp -d)
trap 'rm -r "$T"' EXIT
NODE_PATH="$PWD/tools/node_modules" tools/node_modules/.bin/esbuild tools/popraw.mjs --bundle --platform=node --format=esm --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$T/p.mjs" --log-level=warning
if [ "$1" = --od-nowa ]; then
  mkdir "$T/stare"; cp "$PRYW"/mapa/c/*.bin "$T/stare/" 2>/dev/null || true; rm -f "$PRYW"/mapa/c/*.bin "$PRYW/mapa/zmiany.json"
  for f in "$PRYW"/mapa/poprawki/*.json; do node "$T/p.mjs" "$f" || { cp "$T"/stare/*.bin "$PRYW/mapa/c/"; echo "Błąd, przywrócone poprzednie kafle."; exit 1; }; done
else
  node "$T/p.mjs" "$PRYW/mapa/poprawki/$(basename "$1" .json).json"
fi
