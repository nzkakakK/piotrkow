#!/bin/sh
# nanosi poprawki ze zdjęć na kafle miasta: sh tools/popraw.sh tools/poprawki/plik.json
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
NODE_PATH="$PWD/tools/node_modules" tools/node_modules/.bin/esbuild tools/popraw.mjs --bundle --platform=node --format=esm --outfile="$T/p.mjs" --log-level=warning
node "$T/p.mjs" "$1"
rm -r "$T"
