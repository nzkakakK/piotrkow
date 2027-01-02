#!/bin/sh
# Audyt dróg całej mapy: sh tools/audyt.sh [wynik.json] [sieć.json]
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
trap 'rm -r "$T"' EXIT
NODE_PATH="$PWD/tools/node_modules" tools/node_modules/.bin/esbuild "tools/${SKRYPT:-audyt_drog.mjs}" --bundle --platform=node --format=esm --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$T/a.mjs"
GRA="$PWD" node --max-old-space-size=6000 "$T/a.mjs" "$@"
