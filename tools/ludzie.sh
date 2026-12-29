#!/bin/sh
# Test pieszych bez grafiki: sh tools/ludzie.sh [miejsce] [plik z trasami]
cd "$(dirname "$0")" && O="$(mktemp -d)/ludzie.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ludzie.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
