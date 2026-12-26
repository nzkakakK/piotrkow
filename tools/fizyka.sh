#!/bin/sh
# Pomiar modelu jazdy (przyspieszenia, hamowanie, zakręty) bez grafiki
cd "$(dirname "$0")" && O="${TMPDIR:-/tmp}/fizyka.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild fizyka.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O"
