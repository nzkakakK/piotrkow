// Pamięć podręczna: po pierwszym uruchomieniu gra działa bez internetu
const V = 'dcd47a59ff';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'watek.js', 'manifest.webmanifest', 'ikona-180.png', 'ikona-192.png', 'ikona-512.png', 'assets/ludzie.webp', 'assets/rosliny.webp', 'data/daleki.bin.gz', 'data/lotnicza.webp', 'data/okol.webp', 'data/okol.bin.gz', 'data/dno.bin.gz', 'data/laguna.bin.gz', 'data/mapa.webp', 'data/miasto.json.gz', 'data/people.bin.gz', 'data/teren.bin.gz', 'data/vehicles.bin.gz', 'fonts/rowdies-latin-700-normal.woff2', 'fonts/rowdies-latin-ext-700-normal.woff2', 'fonts/saira-latin-ext-wght-normal.woff2', 'fonts/saira-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => fetch(f + '?v=' + V, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; return c.put(new Request(f), r); })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.length === 10).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Kafle miasta (data/c) trafiają do pamięci dopiero wtedy, gdy gracz do nich dojedzie
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range') || u.pathname.includes('/radio/')) return;
  e.respondWith(caches.open(V).then(async c => { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; /* numer wersji w adresie: serwer pośredni nie odda wtedy starego kafla tuż po publikacji */ const n = await fetch(u.origin + u.pathname + '?v=' + V, { cache: 'no-cache' }).catch(() => fetch(e.request)); if (n.ok && /\/data\/[clowg]\/|piotrkow-mapa-\d+\/|\/(auta|mat|ludzie|dzwieki|menu|tlo)\//.test(u.pathname)) c.put(e.request, n.clone()).catch(() => 0); return n; }));
});
