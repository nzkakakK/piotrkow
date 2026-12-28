#!/bin/sh
# Składa ../src w jeden plik ../app.js
cd "$(dirname "$0")" && NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ../src/main.js --bundle --minify --format=esm --target=es2022,safari16.4 --define:WERSJA="\"${WERSJA:-robocza}\"" --outfile=../app.js
