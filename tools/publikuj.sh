#!/bin/sh
# Buduje app.js i wpisuje do sw.js skrót treści, żeby zainstalowana aplikacja pobrała nową wersję
cd "$(dirname "$0")/.." && tools/build.sh && V=$(cat index.html style.css app.js data/* assets/* | sha1sum | cut -c1-10) && sed -i "s/^const V = .*/const V = '$V';/" sw.js && echo "wersja $V"
