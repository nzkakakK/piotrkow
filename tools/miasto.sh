#!/bin/sh
# Egzamin w mieście bez grafiki: sh tools/miasto.sh [ziarno]
cd "$(dirname "$0")" && O="$(mktemp -d)/miasto.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild miasto.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
