#!/bin/sh
# Sprawdzian fizyki lotu: sh tools/lot.sh
D=$(mktemp -d); K=$(dirname "$0"); cp "$K/../src/lot.js" "$D/lot_kopia.mjs"; cp "$K/lot.mjs" "$D/lot.mjs"; node "$D/lot.mjs"; rm -r "$D"
