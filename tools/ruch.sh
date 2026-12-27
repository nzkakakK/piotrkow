#!/bin/sh
# Test logiki ruchu bez grafiki: sh tools/ruch.sh [miejsce] [1 = szczegóły]
cd "$(dirname "$0")" && O="$(mktemp -d)/ruch.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ruch.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
