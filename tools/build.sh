#!/bin/sh
set -e
# Składa ../src w jeden plik ../app.js
cd "$(dirname "$0")"
NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ../src/main.js --bundle --minify --format=esm --target=es2022,safari16.4 --define:WERSJA="\"${WERSJA:-robocza}\"" --outfile=../app.js
NODE_PATH="$PWD/node_modules" node_modules/.bin/esbuild ../src/watek.js --bundle --minify --format=iife --target=es2022,safari16.4 --log-level=warning --outfile=../watek.js
