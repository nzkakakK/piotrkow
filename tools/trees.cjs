// Uruchamia trees.html w Chromium i zapisuje ../data/trees.bin.gz. Użycie: node trees.cjs <katalog roboczy z trees.html, three, nm i gh>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = process.argv[2];
const s = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': /js$/.test(p) ? 'text/javascript' : /html$/.test(p) ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), g = await b.newPage(); g.on('pageerror', e => console.log('ERR', e.message));
  await g.goto(`http://localhost:${s.address().port}/trees.html`); await g.waitForFunction('window.done', { timeout: 110000 });
  console.log(JSON.stringify(await g.evaluate('info')));
  const n = await g.evaluate('out.length'), heads = [], bufs = []; let off = 0;
  for (let i = 0; i < n; i++) { const o = await g.evaluate(`out[${i}]`); o.head.at = o.parts.map(p => { const d = Buffer.from(p, 'base64'), pad = Buffer.alloc((4 - d.length % 4) % 4), at = off; bufs.push(d, pad); off += d.length + pad.length; return [at, d.length]; }); heads.push(o.head); }
  let h = Buffer.from(JSON.stringify({ trees: heads })); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
  const z = zlib.gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }); fs.writeFileSync(path.join(__dirname, '../data/trees.bin.gz'), z); console.log('trees', z.length); await b.close(); s.close();
});
