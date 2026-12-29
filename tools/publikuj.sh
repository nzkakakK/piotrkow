#!/bin/sh
# Buduje app.js i wpisuje do sw.js skrót treści, żeby zainstalowana aplikacja pobrała nową wersję
cd "$(dirname "$0")/.." && WERSJA="$(TZ=Europe/Warsaw date '+%d.%m, %H:%M')" tools/build.sh && V=$(find index.html style.css app.js watek.js data assets fonts -type f | sort | xargs cat | sha1sum | cut -c1-10) && sed -i "s/^const V = .*/const V = '$V';/" sw.js && echo "wersja $V"
