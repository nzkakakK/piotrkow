#!/bin/sh
set -e
# Osiągi, hamowanie, zawracanie i stabilność wszystkich pojazdów: sh tools/stery.sh [plik.mjs, domyślnie stery.mjs]
cd "$(dirname "$0")"
D=$(mktemp -d)
trap 'rm -r "$D"' EXIT
NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild "${1:-stery.mjs}" --bundle --platform=node --log-level=error --outfile="$D/a.js"
node "$D/a.js"
