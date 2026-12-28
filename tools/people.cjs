// Uruchamia people.html w Chromium i zapisuje ../data/people.bin.gz. Użycie: node people.cjs <katalog roboczy z three, nm, gh/av i postacie.json> [pc]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = process.argv[2];
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = u === '/people.html' ? path.join(__dirname, 'people.html') : path.join(root, u); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': /js$/.test(p) ? 'text/javascript' : /html$/.test(p) ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), g = await b.newPage(); g.on('pageerror', e => { console.log('ERR', e.message); process.exit(1); });
  await g.goto(`http://localhost:${s.address().port}/people.html${process.argv[3] === 'pc' ? '?pc' : ''}`); await g.waitForFunction('window.done', undefined, { timeout: 900000 });
  for (const i of await g.evaluate('info')) console.log(JSON.stringify(i));
  const bufs = []; let off = 0; const put = l => l.map(p => { const d = Buffer.from(p, 'base64'), pad = Buffer.alloc((4 - d.length % 4) % 4), at = off; bufs.push(d, pad); off += d.length + pad.length; return [at, d.length]; });
  const anim = await g.evaluate('anim'); for (const k in anim) { anim[k].at = put(anim[k].parts); delete anim[k].parts; } const n = await g.evaluate('out.length'), heads = [];
  for (let i = 0; i < n; i++) { const o = await g.evaluate(`out[${i}]`); o.head.at = put(o.parts); heads.push(o.head); }
  let h = Buffer.from(JSON.stringify({ people: heads, anim })); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
  const z = zlib.gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }); fs.writeFileSync(path.join(__dirname, process.argv[3] === 'pc' ? '../data/people_pc.bin.gz' : '../data/people.bin.gz'), z); console.log('people', z.length); await b.close(); s.close();
});
