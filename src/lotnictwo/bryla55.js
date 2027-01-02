import { T, mat4 as M } from '../core.js';
import { kolo } from '../samoloty.js';
import { SZD55 as D } from './szd55.js';
import { siatkaUV, grafika, bialy, granat, czerwony } from './poszycie55.js';
const { sin, cos, PI } = Math;
// Obramowania i prowadnice są już próbkowane po łuku osłony.
const rura = (pts, r, n = 8) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), Math.max(8, pts.length * 2), r, n, false);
const box = (...a) => new T.BoxGeometry(...a),
  cyl = (r, h, n = 18) => new T.CylinderGeometry(r, r, h, n);
// x, wysokość linii podziału, półszerokość, grzbiet, brzuch.
const S = [
  [1.72, -0.094, 0.001, -0.093, -0.095],
  [1.68, -0.091, 0.082, -0.02, -0.17],
  [1.51, -0.066, 0.18, 0.092, -0.234],
  [1.32, -0.022, 0.231, 0.182, -0.275],
  [1.08, 0.019, 0.269, 0.298, -0.304],
  [0.76, 0.054, 0.299, 0.425, -0.347],
  [0.44, 0.066, 0.309, 0.493, -0.368],
  [0.12, 0.071, 0.306, 0.507, -0.375],
  [-0.175, 0.072, 0.287, 0.467, -0.366],
  [-0.5, 0.075, 0.244, 0.38, -0.275],
  [-0.98, 0.079, 0.173, 0.255, -0.137],
  [-1.53, 0.087, 0.119, 0.201, -0.047],
  [-2.46, 0.11, 0.088, 0.202, 0.012],
  [-3.61, 0.14, 0.071, 0.216, 0.059],
  [-4.26, 0.158, 0.066, 0.226, 0.083],
  [-4.67, 0.16, 0.046, 0.202, 0.105],
  [-4.87, 0.159, 0.004, 0.162, 0.151],
];
function rz(t) {
  const i = Math.min(Math.floor(t), S.length - 2),
    a = S[Math.max(i - 1, 0)],
    b = S[i],
    c = S[i + 1],
    d = S[Math.min(i + 2, S.length - 1)],
    f = t - i;
  return b.map(
    (x, j) => x + f * 0.5 * (c[j] - a[j] + f * (2 * a[j] - 5 * x + 4 * c[j] - d[j] + f * (3 * (x - c[j]) + d[j] - a[j]))),
  );
}
function obrys(t, k, od = 0) {
  const [x, y, w, g, b] = rz(t);
  return [x, y + sin(k) * ((sin(k) >= 0 ? g - y : y - b) + od), cos(k) * (w + od)];
}
const linia = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n));
export function kadlub(g, grupa, siatka, szk) {
  const przod = 2,
    tyl = 8;
  const bryla = (a, b, k, z, n = 28) =>
    siatkaUV(Math.round((b - a) * 6), n, (u, v) => obrys(a + (b - a) * u, k + (z - k) * v), true);
  const dol = bryla(0, 16, PI, 2 * PI, 48),
    ind = dol.index.array,
    p = dol.attributes.position,
    I = [];
  // Dno ma 48 segmentów na półobwodzie i 6 rzędów między przekrojami.
  // Wydzielamy kompletne czworokąty i zachowujemy wspólne normalne na brzegach.
  const od = 42,
    doRzedu = 51,
    pol = 6;
  for (let i = 0; i < ind.length; i += 6) {
    const r = Math.floor(i / (6 * 48)),
      j = (i / 6) % 48;
    if (r >= od && r < doRzedu && j >= 24 - pol && j < 24 + pol) continue;
    for (let k = 0; k < 6; k++) I.push(ind[i + k]);
  }
  const pokrywy = [-1, 1].map((s) => {
    const indeks = (i, j) => (od + i) * 49 + 24 + (s < 0 ? -pol : 0) + j;
    const punkt = (i, j) => new T.Vector3().fromBufferAttribute(p, indeks(i, j));
    const zawias = s < 0 ? 0 : pol,
      n = doRzedu - od;
    const a = punkt(0, zawias),
      os = a.clone().sub(punkt(n, zawias)).normalize();
    const powierzchnia = siatkaUV(
      n,
      pol,
      (u, v) =>
        punkt(Math.round(u * n), Math.round(v * pol))
          .sub(a)
          .toArray(),
      true,
    );
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= pol; j++) {
        powierzchnia.attributes.normal.copyAt(i * (pol + 1) + j, dol.attributes.normal, indeks(i, j));
      }
    return { powierzchnia, a, os };
  });
  dol.setIndex(I);
  const L = [dol, bryla(0, przod, 0, PI), bryla(tyl, 16, 0, PI)].map((o) => [o, null, bialy, 1]);
  L.push(
    [new T.SphereGeometry(0.027, 16, 10), M(1.698, -0.094, 0, 0, 0, 0, 0.91, 0.89, 1), granat],
    [new T.TorusGeometry(0.016, 0.004, 6, 24), M(1.719, -0.094, 0, 0, PI / 2), '#848e97'],
  );
  const os = grupa(g, 'Zawiasy osłony', 0, 0.066, 0.3),
    osl = grupa(os, 'Osłona kabiny', 0, -0.066, -0.3);
  const ok = new T.Mesh(bryla(przod, tyl, 0, PI, 52), szk);
  ok.name = 'Szkło';
  ok.frustumCulled = false;
  ok.renderOrder = 3;
  osl.add(ok);
  const rama = [],
    wanna = [];
  for (const s of [-1, 1]) {
    const tor = linia(przod, tyl, 18, (t) => obrys(t, s > 0 ? 0 : PI));
    rama.push(
      [rura(tor, 0.012, 8), null, granat],
      [
        rura(
          tor.map(([x, y, z]) => [x, y + 0.009, z]),
          0.005,
          6,
        ),
        null,
        bialy,
      ],
    );
    wanna.push([
      rura(
        tor.map(([x, y, z]) => [x, y - 0.012, z - s * 0.01]),
        0.014,
      ),
      null,
      '#3b454e',
    ]);
    if (s > 0)
      for (const t of [4.6, 6.65]) L.push([cyl(0.009, 0.074), M(...obrys(t, -0.024, 0.003), 0, 0, PI / 2), '#858e92']);
    // Ruchoma osłona korzenia płata i uszczelnienie.
    L.push([new T.SphereGeometry(1, 28, 12), M(-0.378, 0.202, s * 0.221, 0, 0, 0.046, 0.414, 0.068, 0.12), bialy, 1.5]);
  }
  for (const t of [przod, tyl]) {
    wanna.push([
      siatkaUV(24, 2, (u, v) => {
        const [x, y, z] = obrys(t, u * PI);
        return [x, rz(t)[1] + v * (y - rz(t)[1]), z];
      }),
      null,
      t === tyl ? '#384450' : '#1f2c37',
    ]);
    const luk = linia(0, PI, 20, (k) => obrys(t, k));
    rama.push(
      [rura(luk, 0.011), null, granat],
      [
        rura(
          luk.map(([x, y, z]) => [x + 0.006, y, z]),
          0.009,
        ),
        null,
        bialy,
      ],
    );
  }
  // Wewnętrzny laminat pod burtami.
  wanna.push([siatkaUV(32, 32, (u, v) => obrys(2 + u * 6, PI + PI * v, -0.014)), null, '#45505b']);
  const szyber = grupa(osl, 'Suwak nawiewu');
  const okienko = (a, b, c, d) => [
    rura(
      linia(0, 1, 6, (t) => obrys(a + t * (b - a), c + t * (d - c), 0.004)),
      0.003,
      6,
    ),
    null,
    '#839ba5',
  ];
  siatka(
    [
      okienko(4.5, 5.75, 2.95, 2.95),
      okienko(4.5, 5.75, 2.61, 2.61),
      okienko(4.5, 4.5, 2.61, 2.95),
      okienko(5.75, 5.75, 2.61, 2.95),
    ],
    osl,
    'Prowadnice',
    false,
  );
  siatka(
    [
      okienko(4.53, 4.53, 2.61, 2.95),
      okienko(5.25, 5.25, 2.61, 2.95),
      [box(0.033, 0.016, 0.027), M(...obrys(4.6, 2.77, -0.009)), '#344149'],
    ],
    szyber,
    'Uchwyt nawiewu',
    false,
  );
  siatka(L, g, 'Kadłub');
  siatka(wanna, g, 'Burty', false);
  siatka(rama, osl, 'Rama osłony');
  grafika(
    g,
    'Znaki rejestracyjne',
    [-1, 1].map((s) =>
      siatkaUV(32, 12, (u, v) => {
        const t = 11.46 + (s > 0 ? 1 - u : u) * 1.12;
        return obrys(t, (s > 0 ? 0 : PI) + s * (v - 0.5) * 1.59, 0.0007);
      }),
    ),
    (ctx) => {
      ctx.fillStyle = granat;
      ctx.font = 'italic 700 178px Arial';
      ctx.fillText(D.znaki, 512, 134, 985);
    },
  );
  grafika(
    g,
    'Typ',
    [-1, 1].map((s) =>
      siatkaUV(20, 6, (u, v) =>
        obrys(4.94 + (s > 0 ? 1 - u : u) * 1.23, (s > 0 ? 0 : PI) + s * (-0.348 + 0.133 * v), 0.0016),
      ),
    ),
    (ctx) => {
      ctx.fillStyle = '#fff';
      ctx.font = 'italic 900 175px Arial';
      ctx.fillText('SZD–55–1', 512, 130);
    },
  );
  return { osl, oslG: os, ok, szyber, pokrywy };
}

export function podwozie(g, grupa, siatka, pokrywy) {
  const [KG, KO] = D.podwozie.kola,
    rk = 0.19,
    ro = 0.085,
    stal = '#9aa8b2';
  const gol = grupa(g, 'Goleń', -KG.x - 0.3, -0.105, 0),
    kg = grupa(gol, 'Koło główne', 0.3, KG.y + rk + 0.105, 0);
  const ko = grupa(g, 'Kółko ogonowe', -KO.x, KO.y + ro, 0);
  for (const [q, r, w] of [
    [kg, rk, 0.13],
    [ko, ro, 0.05],
  ]) {
    const L = [
      [kolo(r, w, 40), null, '#202126'],
      [cyl(0.57 * r, w, 28), M(0, 0, 0, PI / 2), stal],
    ];
    for (const s of [-1, 1]) {
      L.push(
        [cyl(0.445 * r, w * 0.09, 24), M(0, 0, s * w * 0.523, PI / 2), '#49515a'],
        [cyl(0.19 * r, w * 0.15), M(0, 0, s * w * 0.56, PI / 2), stal],
        [new T.TorusGeometry(r * 0.995, r * 0.012, 5, 40), M(0, 0, s * w * 0.135), '#101318'],
      );
      for (let i = 0; i < 6; i++)
        L.push([
          cyl(r * 0.036, 0.006, 6),
          M(r * 0.33 * sin((i * PI) / 3), r * 0.33 * cos((i * PI) / 3), s * w * 0.58, PI / 2),
          bialy,
        ]);
    }
    siatka(L, q, 'Opona i piasta');
  }
  const wid = [],
    stale = [[box(0.51, 0.02, 0.193), M(-0.115, -0.234, 0), granat]];
  const klap = [-1, 1].map((s) => {
    wid.push(
      [
        rura(
          [
            [0, 0, s * 0.105],
            [0.15, -0.17, s * 0.1],
            [0.3, -0.365, s * 0.083],
          ],
          0.016,
        ),
        null,
        stal,
      ],
      [cyl(0.025, 0.038), M(0.3, -0.365, s * 0.085, PI / 2), stal],
    );
    stale.push([
      rura(
        [
          [-4.35, 0.122, s * 0.038],
          [-4.45, -0.06, s * 0.04],
          [-4.45, -0.155, s * 0.034],
        ],
        0.013,
      ),
      null,
      stal,
    ]);
    const { powierzchnia, a, os } = pokrywy[s > 0 ? 1 : 0];
    const q = grupa(g, 'Klapka', a.x, a.y, a.z);
    siatka([[powierzchnia, null, bialy, 1.5]], q, 'Osłona koła');
    return [q, s, os];
  });
  siatka(stale, g, 'Komora i płoza');
  siatka(wid, gol, 'Widelec');
  const haki = D.zaczep;
  const hak = (a, n) => {
    const q = grupa(g, n, -a[0], a[1], 0);
    siatka(
      [
        [
          rura(
            [
              [0, 0.01, 0],
              [-0.025, 0, 0],
              [-0.015, -0.019, 0],
              [0.008, -0.01, 0],
            ],
            0.006,
          ),
          null,
          stal,
        ],
      ],
      q,
      'Zaczep',
    );
    return q;
  };
  const zaczep = grupa(g, 'Wspornik zaczepu', 0, -0.335, 0);
  siatka([[box(0.038, 0.145, 0.034), M(-0.02, -0.09, 0), stal]], zaczep, 'Wspornik');
  siatka([[new T.TorusGeometry(0.025, 0.006, 6, 24), M(1.562, -0.16, 0, 0, PI / 2), stal]], g, 'Gniazdo');
  return {
    gol,
    kg,
    ko,
    rk,
    ro,
    klap,
    zaczep,
    hak: hak(haki.dolny, 'Zaczep dolny'),
    nos: hak(haki.przedni, 'Zaczep przedni'),
  };
}
