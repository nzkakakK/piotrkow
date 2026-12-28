#!/bin/sh
# Test tras autobusów bez grafiki: sh tools/linie.sh [numery kierunków po przecinku]
cd "$(dirname "$0")" && O="$(mktemp -d)/linie.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild linie.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
