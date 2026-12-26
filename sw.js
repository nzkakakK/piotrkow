// Pamięć podręczna: po pierwszym uruchomieniu gra działa bez internetu
const V = 'd2bc93be65';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'ikona-180.png', 'ikona-192.png', 'ikona-512.png', 'assets/asphalt.webp', 'assets/bark_birch.webp', 'assets/bark_oak.webp', 'assets/bark_pine.webp', 'assets/grass.webp', 'assets/leaves.webp', 'assets/p0.webp', 'assets/p1.webp', 'assets/p2.webp', 'assets/p3.webp', 'assets/p4.webp', 'assets/p5.webp', 'assets/p6.webp', 'assets/p7.webp', 'assets/p8.webp', 'assets/p9.webp', 'data/daleki.bin.gz', 'data/daleki.webp', 'data/laguna.bin.gz', 'data/mapa.webp', 'data/miasto.json.gz', 'data/people.bin.gz', 'data/trees.bin.gz', 'data/vehicles.bin.gz', 'fonts/saira-latin-ext-wght-normal.woff2', 'fonts/saira-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' }))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.length === 10).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Kafle miasta (data/c) trafiają do pamięci dopiero wtedy, gdy gracz do nich dojedzie
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; const n = await fetch(e.request); if (n.ok && u.pathname.includes('/data/c/')) c.put(e.request, n.clone()).catch(() => 0); return n; }));
});
