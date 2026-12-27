#!/bin/sh
# Pomiar wpływu uszkodzeń na jazdę bez grafiki
cd "$(dirname "$0")" && O="${TMPDIR:-/tmp}/szkody.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild szkody.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;' --outfile="$O" && node "$O"
