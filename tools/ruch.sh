#!/bin/sh
# Test logiki ruchu bez grafiki: sh tools/ruch.sh [miejsce] [1 = szczegóły]
cd "$(dirname "$0")" && O="$(mktemp -d)/ruch.mjs" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ruch.mjs --bundle --format=esm --platform=node --log-level=error --banner:js='globalThis.matchMedia=()=>({matches:false});globalThis.window=globalThis;if(process.env.PROFIL){let seed=444;Date.now=()=>174833;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}' --outfile="$O" && node "$O" "$PWD/.." "$1" "$2"
