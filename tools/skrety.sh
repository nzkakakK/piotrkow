#!/bin/sh
# Test skrętów aut bez grafiki: sh tools/skrety.sh [miejsce]
cd "$(dirname "$0")" && O="$(mktemp -d)/skrety.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild skrety.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
