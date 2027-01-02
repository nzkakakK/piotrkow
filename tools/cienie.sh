#!/bin/sh
# Test wymaga Playwright i Chromium. Można wskazać przeglądarkę przez CHROMIUM.
set -eu
cd "$(dirname "$0")"
TEST="${1:-cienie.mjs}" CHROMIUM="${CHROMIUM:-$(command -v chromium)}" node --input-type=commonjs <<'JS'
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const [js] = buildSync({ entryPoints: [process.env.TEST], bundle: true, write: false,
  nodePaths: [process.cwd() + '/node_modules'] }).outputFiles;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || 'chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  try {
    const p = await b.newPage();
    p.on('pageerror', console.error);
    await p.addScriptTag({ content: js.text });
    await p.evaluate(() => window.koniecTestu);
    const wynik = await p.textContent('body');
    if (!wynik.startsWith('OK ')) throw Error(wynik || 'Brak wyniku');
    console.log(wynik);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
JS
