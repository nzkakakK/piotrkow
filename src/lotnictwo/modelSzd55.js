// SZD-55-1. Układ i interfejs wizualny opisane w LOTNICTWO.md.
import { T, build, std, mat4, canvas, tex } from '../core.js';
import { rura } from '../samoloty.js';
import { SZD55 as D } from './szd55.js';
import { bezTerenu, surowy, CIEN } from './modelPuchacz.js';
import { tablica } from './wskazniki.js';
const PI = Math.PI,
  box = (a, b, c) => new T.BoxGeometry(a, b, c),
  cyl = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n),
  og = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  glad = (x) => ((x = og(x)), x * x * (3 - 2 * x)),
  idz = (x, c, k) => x + Math.sign(c - x) * Math.min(k, Math.abs(c - x));
import { szkliwo, platy, ogon, siatkaUV, grafika } from './poszycie55.js';
import { kadlub, podwozie } from './bryla55.js';
import { odbicie, oprawki, rekawica } from './wykonczenie.js';
import { Nitka } from './nitka.js';
const kula = (...args) => new T.SphereGeometry(...args);
const K = { c: '#20282e', s: '#a6afb1', p: '#d83c26', f: '#454e57' };
export function modelSzd55() {
  const g = new T.Group();
  g.name = 'SZD-55-1';
  const lak = szkliwo(),
    szk = std(
      { color: '#76b4d2', transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false },
      { key: 'plexi55', gloss: 0, emis: odbicie(true), snow: 0, after: bezTerenu },
    );
  const siatka = (L, par, n, cien = true) => {
      const m = new T.Mesh(build(L), lak);
      m.name = n;
      m.castShadow = cien;
      m.receiveShadow = true;
      m.frustumCulled = false;
      if (cien) m.customDepthMaterial = CIEN;
      par.add(m);
      return m;
    },
    grupa = (par, n, x = 0, y = 0, z = 0) => {
      const q = new T.Group();
      q.name = n;
      q.position.set(x, y, z);
      par.add(q);
      return q;
    };
  const { osl, oslG, ok, szyber, pokrywy } = kadlub(g, grupa, siatka, szk);
  const { gol, kg, ko, rk, ro, klap, zaczep, hak, nos } = podwozie(g, grupa, siatka, pokrywy);
  const skr = [-1, 1].map((s) => platy(g, siatka, s)),
    { sw, sk } = ogon(g, grupa, siatka);
  const siedzenie = [],
    cialo = [],
    twarz = [];
  function owal(L, x, y, z, a, b, c, k, kat = 0) {
    L.push([kula(1, 18, 12), mat4(x, y, z, 0, 0, kat, a, b, c), k]);
  }
  owal(siedzenie, 0.49, -0.238, 0, 0.33, 0.041, 0.178, K.f);
  owal(siedzenie, 0.206, -0.024, 0, 0.38, 0.064, 0.208, K.f, -0.87);
  owal(siedzenie, 0.04, 0.27, 0, 0.075, 0.132, 0.115, K.c);
  const pilot = grupa(g, 'Pilot'),
    glowa = grupa(pilot, 'Głowa', 0.303, 0.282, 0);
  owal(cialo, 0.348, 0.016, 0, 0.283, 0.108, 0.174, '#32668b', -0.97);
  owal(cialo, 0.297, 0.21, 0, 0.057, 0.089, 0.057, '#bb8363');
  owal(twarz, 0, 0.025, 0, 0.106, 0.133, 0.091, '#d7a47e');
  owal(twarz, 0.098, 0.021, 0, 0.025, 0.026, 0.018, '#d09972');
  owal(twarz, 0.006, 0.1, 0, 0.116, 0.066, 0.102, '#e8e4d7');
  owal(twarz, 0.081, 0.087, 0, 0.106, 0.009, 0.098, '#29415b', -0.05);
  owal(twarz, 0.093, 0.042, 0, 0.017, 0.007, 0.036, K.c);
  twarz.push(
    [
      rura(
        [
          [0.093, -0.012, -0.023],
          [0.098, -0.015, 0],
          [0.093, -0.012, 0.023],
        ],
        0.0018,
        5,
      ),
      null,
      '#8e5940',
    ],
    [
      rura(
        [
          [0.113, 0.085, 0],
          [0.081, 0.157, 0],
          [0.006, 0.166, 0],
          [-0.098, 0.124, 0],
        ],
        0.0017,
        5,
      ),
      null,
      '#c7c5b9',
    ],
  );
  for (const s of [-1, 1]) {
    twarz.push([
      rura(
        [
          [0.095, 0.046, s * 0.069],
          [0.06, 0.049, s * 0.088],
          [0.001, 0.046, s * 0.091],
        ],
        0.0033,
        5,
      ),
      null,
      K.c,
    ]);
    owal(twarz, 0.109, 0.054, s * 0.047, 0.003, 0.004, 0.021, '#819dad');
    for (let i = 0; i < 5; i++) siedzenie.push([box(0.015, 0.002, 0.023), mat4(0.35 + i * 0.14, 0.028, s * 0.236), K.s]);
    owal(cialo, 0.29, 0.12, s * 0.13, 0.097, 0.084, 0.05, '#32668b');
    owal(cialo, 0.291, 0.16, s * 0.16, 0.033, 0.015, 0.02, '#df4425');
    owal(twarz, 0.088, 0.045, s * 0.048, 0.026, 0.027, 0.039, '#162435');
    owal(twarz, 0.007, 0.016, s * 0.09, 0.032, 0.047, 0.015, '#ce9275');
    owal(cialo, 0.75, -0.16, s * 0.122, 0.258, 0.055, 0.052, '#343c47', 0.19);
    owal(cialo, 1.14, -0.132, s * 0.099, 0.203, 0.044, 0.048, '#2d3641', -0.24);
    owal(cialo, 1.321, -0.109, s * 0.076, 0.046, 0.071, 0.037, K.c, -0.36);
    owal(siedzenie, 0.48, -0.179, s * 0.17, 0.285, 0.044, 0.032, K.c);
    cialo.push(
      [
        rura(
          [
            [0.166, 0.164, 0.112 * s],
            [0.285, 0.198, 0.104 * s],
            [0.392, 0.103, s * 0.087],
            [0.5, -0.102, 0.044 * s],
          ],
          0.022,
        ),
        null,
        '#192a39',
      ],
      [box(0.015, 0.056, 0.045), mat4(0.383, 0.115, s * 0.09, 0, 0, 0.5), K.s],
    );
    siedzenie.push(
      [box(0.726, 0.021, 0.037), mat4(0.66, 0.016, 0.239 * s, 0, 0, -0.045), K.c],
      [box(0.7, 0.005, 0.006), mat4(0.66, 0.03, 0.235 * s, 0, 0, -0.045), K.s],
    );
  }
  siatka(cialo, pilot, 'Uprząż i kombinezon', false);
  siatka(twarz, glowa, 'Pilot w okularach', false);
  siatka(siedzenie, g, 'Fotel i konsole', false);
  const rece = [-1, 1].map((s) => {
    const segment = (r, kol) =>
      siatka(
        [
          [cyl(r * 0.84, r, 1), mat4(0, 0.5, 0), kol],
          [kula(r, 12, 8), mat4(0, 0, 0, 0, 0, 0, 1, 4, 1), kol],
        ],
        pilot,
        'Rękaw',
        false,
      );
    return {
      bark: new T.Vector3(0.306, 0.118, s * 0.15),
      lokiec: new T.Vector3(),
      cel: new T.Vector3(0.58, 0.073, 0.049 * s),
      ramie: segment(0.048, '#32668b'),
      przed: segment(0.037, '#264e72'),
      dlon: siatka(rekawica(kula, mat4, s), pilot, 'Dłoń', false),
    };
  });
  const dr = grupa(g, 'Drążek', 0.62, -0.25, 0);
  siatka(
    [
      [kula(0.013, 12, 8), mat4(0.005, 0.373, 0), K.p],
      [cyl(0.022, 0.035, 0.092), mat4(0, 0.055, 0), K.c],
      [cyl(0.012, 0.012, 0.3, 10), mat4(0, 0.15, 0), K.s],
      [cyl(0.021, 0.019, 0.11, 12), mat4(0, 0.32, 0), K.c],
    ],
    dr,
    'Drążek',
  );
  const galka = (n, k, x, y, z) => {
      const q = grupa(g, n, x, y, z);
      siatka(
        [
          [cyl(0.006, 0.006, 0.05, 8), mat4(0, 0, 0.02, PI / 2), K.s],
          [new T.SphereGeometry(0.019, 12, 9), mat4(0, 0, 0.045), k],
        ],
        q,
        n,
        false,
      );
      return q;
    },
    dz = {
      ham: galka('Dźwignia hamulców', '#2b6fd0', 0.81, 0.049, -0.245),
      trym: galka('Trymer', '#2f9e4f', 1.026, 0.043, -0.232),
      podw: galka('Dźwignia podwozia', '#17181a', 0.426, 0.053, -0.245),
      hak: galka('Wyczep liny', '#e6b422', 1.22, 0.015, -0.211),
      woda: grupa(g, 'Zawór wody', 0.62, 0.03, 0.245),
      osl: grupa(g, 'Zamek osłony', 0.95, 0.08, 0.255),
    };
  siatka([[box(0.07, 0.012, 0.012), mat4(0.02, 0, -0.02), '#58b4e8']], dz.woda, 'Zawór wody', false);
  siatka([[box(0.09, 0.014, 0.014), mat4(0, 0, -0.02), K.p]], dz.osl, 'Zamek osłony', false);
  const ped = [-1, 1].map((s) => siatka([[box(0.015, 0.099, 0.056), mat4(1.37, -0.108, s * 0.075), K.s]], g, 'Pedał', false));
  const tc = canvas(1024, 700),
    tx = tc.getContext('2d'),
    tt = tex(tc, { clamp: true, an: 8 });
  const tm = surowy(new T.MeshBasicMaterial({ map: tt, toneMapped: true }), 't55');
  const tab = grupa(g, 'Tablica', 1.099, 0.028, 0);
  tab.rotation.z = -0.145;
  const panel = new T.Mesh(new T.PlaneGeometry(0.355, 0.243), tm);
  panel.rotation.y = -PI / 2;
  panel.position.set(-0.003, 0.012, 0);
  panel.frustumCulled = false;
  tab.add(panel);
  const luk = (u) => [-0.038, 0.141 + 0.026 * (1 - u * u), 0.187 * u];
  const obudowa = [
    ...oprawki(T, mat4),
    [box(0.057, 0.262, 0.376), mat4(0.028, 0.012, 0), K.c],
    [box(0.086, 0.146, 0.094), mat4(0.038, -0.18, 0), K.f],
    [
      siatkaUV(16, 3, (u, v) => {
        const [x, y, z] = luk(2 * u - 1);
        return [x + 0.118 * v, y - 0.018 * v, z];
      }),
      null,
      '#1b2024',
    ],
    [
      rura(
        Array.from({ length: 13 }, (_, i) => luk(i / 6 - 1)),
        0.006,
      ),
      null,
      '#13181d',
    ],
  ];
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.016;
    obudowa.push(
      [cyl(0.006, 0.018, 0.012), mat4(-0.009, -0.139, z, 0, 0, PI / 2), K.c],
      [cyl(0.002, 0.003, 0.021), mat4(-0.021, -0.139, z, 0, 0, 1.26), K.s],
    );
  }
  siatka(obudowa, tab, 'Oprawy i przełączniki', false);
  grafika(tab, 'Tabliczka znamionowa', [siatkaUV(1, 1, (u, v) => [-0.006, -0.206 + 0.042 * v, 0.079 * (u - 0.5)])], (ctx) => {
    ctx.fillStyle = '#19252d';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#fff';
    ctx.font = '700 135px Arial';
    ctx.fillText(D.znaki, 512, 100);
    ctx.font = '62px Arial';
    ctx.fillText('SZD-55-1    •    STANDARD', 512, 218);
  });
  // Nitka ślizgu korzysta z istniejącego stanu opływu. Wysokość z siatki pleksi.
  const szklo = ok.geometry.attributes.position;
  function dach(x, z) {
    const j = 26 + (Math.asin(og(z / 0.273, -1, 1)) * 52) / PI;
    const k = Math.floor(j),
      f = j - k;
    let i = 0;
    while (i < 35 && szklo.getX(i * 53) > x) i++;
    const a = 53 * Math.max(0, i - 1),
      b = 53 * i;
    const h = (t) => szklo.getY(t + k) * (1 - f) + szklo.getY(t + k + 1) * f;
    return h(a) + (h(b) - h(a)) * og((szklo.getX(a) - x) / (szklo.getX(a) - szklo.getX(b) || 1));
  }
  const nit = new Nitka(dach, 1.16);
  const nitka = siatka([[siatkaUV(9, 1, () => [0, 0, 0]), null, '#ec2411']], osl, 'Nitka', false);
  nitka.geometry.attributes.normal.array.fill(0.58);
  siatka(
    [
      [
        siatkaUV(4, 4, (u, v) => {
          const x = 1.156 + 0.024 * u,
            z = 0.044 * (v - 0.5);
          return [x, dach(x, z) + 0.003, z];
        }),
        null,
        K.c,
      ],
    ],
    osl,
    'Taśma',
    false,
  );
  // Wstęgi o malejącej gęstości. Dwa ujścia, brak osobnych obiektów na kroplę.
  const rozprysk = canvas(256, 64),
    cx = rozprysk.getContext('2d');
  for (let i = 0; i < 1500; i++) {
    const x = (i * 137.29) % 256,
      y = 32 + Math.sin(i * 42) * Math.cos(i * 13.7) * 31;
    cx.fillStyle = 'rgba(215,241,255,' + 0.44 * (1 - x / 256) * (1 - Math.abs(y - 32) / 33) + ')';
    cx.fillRect(x, y, 7, 1.4);
  }
  const wm = surowy(
    new T.MeshBasicMaterial({
      map: tex(rozprysk, { clamp: true }),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    'woda55',
  );
  const smu = [-1, 1].flatMap((s) =>
    [0, 1].map((i) => {
      const q = new T.Mesh(
        siatkaUV(20, 1, (u, v) => [
          -9 * u,
          -u * (0.21 + u * 1.1) + (i ? 0 : v - 0.5) * (0.02 + u),
          i ? (v - 0.5) * (0.03 + u * 0.88) : 0,
        ]),
        wm,
      );
      q.userData.baza = q.geometry.attributes.position.array.slice();
      q.position.set(-0.42, 0.24, s * D.masa.woda.z);
      q.frustumCulled = false;
      q.visible = false;
      q.name = 'Smuga wody';
      g.add(q);
      return q;
    }),
  );
  /* ---------- mechanizmy: ten sam zestaw poleceń co w Puchaczu ---------- */
  const cele = [],
    wybor = (o, k) =>
      o.traverse((q) => {
        if (q.isMesh) {
          q.userData.klawisz = k;
          cele.push(q);
        }
      });
  wybor(dz.osl, 'U');
  wybor(dz.podw, 'G');
  wybor(dz.woda, 'Y');
  wybor(dz.hak, 'E');
  const pr = new T.Raycaster();
  let fa = 0,
    otw = false,
    went = 0,
    wc = 0,
    cz = 1,
    rek = false,
    typ = '';
  const ust = () => {
    oslG.rotation.x = glad((fa - 0.12) / 0.88) * 1.39;
    dz.osl.rotation.y = glad(fa / 0.12) * 1.12;
    szyber.position.x = -went * 0.121;
  };
  const mech = {
    oslona: osl,
    wskaz(cam, x, y) {
      pr.setFromCamera({ x, y }, cam);
      return pr.intersectObjects(cele, false)[0]?.object.userData.klawisz;
    },
    get otwarta() {
      return otw;
    },
    get zamknieta() {
      return fa === 0 && !otw;
    },
    get nawiew() {
      return went;
    },
    przelacz() {
      return (otw = !otw);
    },
    zamknij() {
      otw = false;
    },
    powietrze() {
      return (wc = 1 - wc);
    },
    wyczep(r, a) {
      cz = 0;
      typ = r;
      rek = a;
    },
    zapis: () => [fa, otw, wc, went, cz, rek, typ],
    odczyt(s) {
      if (!s) return;
      [fa, otw, wc, went, cz, rek, typ] = s;
      ust();
    },
    reset() {
      cz = 1;
      fa = went = wc = 0;
      otw = false;
      ust();
    },
    krok(dt) {
      cz = Math.min(1, cz + dt);
      fa = idz(fa, +otw, dt / 1.3);
      went = idz(went, wc, dt / 0.32);
      ust();
    },
    get pociagniecie() {
      return rek ? glad(cz / 0.13) * (1 - glad((cz - 0.22) / 0.24)) : 0;
    },
    hak: (k) => (k === typ ? glad(cz / 0.055) * (1 - glad((cz - 0.16) / 0.23)) : 0),
  };
  const KO_ = [
      [kg, rk, 'główne', 0.05],
      [ko, ro, 'ogon', 0.02],
    ],
    bazy = KO_.map((k) => k[0].position.y),
    pv = [0, 0],
    toczenie = {
      krok(d, dt) {
        if (d.powtorka) return;
        KO_.forEach(([k, r, n, lim], i) => {
          const p = d.toczenie?.[n],
            h = Math.min(lim, p?.h || 0);
          if (!dt) {
            pv[i] = 0;
            k.position.y = bazy[i] + h;
            return;
          }
          pv[i] += ((h ? p.v : 0) - pv[i]) * -Math.expm1(-dt * (h ? 32 : 1.3 + (i ? 0 : (d.hamKolo || 0) * 12)));
          k.rotation.z -= (dt * pv[i]) / r;
          k.position.y += (bazy[i] + h - k.position.y) * -Math.expm1(-28 * dt);
        });
      },
      zapis: () => KO_.flatMap(([k]) => [k.rotation.z, k.position.y]),
      odczyt(a, b = a, t = 0) {
        if (a && b)
          KO_.forEach(([k], i) => {
            k.rotation.z = a[i * 2] + (b[i * 2] - a[i * 2]) * t;
            k.position.y = a[i * 2 + 1] + (b[i * 2 + 1] - a[i * 2 + 1]) * t;
          });
      },
    };
  const cel = new T.Vector3(),
    os = new T.Vector3(0, 1, 0),
    wektor = new T.Vector3();
  function ustaw(m, a, b) {
    m.position.copy(a);
    wektor.subVectors(b, a);
    m.scale.y = wektor.length();
    m.quaternion.setFromUnitVectors(os, wektor.normalize());
  }
  let t = 0;
  g.userData = {
    mech,
    toczenie,
    pilot,
    tyl: grupa(g, 'Brak drugiego miejsca'),
    oszk: [ok],
    gi: [0, 0],
    oczy(w) {
      glowa.visible = !w;
      szk.opacity = w ? 0.04 : 0.2;
    },
    tablica(d) {
      tablica(tx, d);
      tt.needsUpdate = true;
    },
    jasnosc(v) {
      tm.color.setScalar(v);
    },
    ugnij(gi) {
      g.userData.gi = gi;
      skr[0].gnij(gi[0]);
      skr[1].gnij(gi[1]);
    },
    uszkodz(u) {
      skr.forEach((s, i) => (s.lotka.visible = !u?.[i]));
    },
    stery(st, d = {}) {
      const dt = d.dt || 0,
        drg = og((d.sep || 0) * 0.8 + (d.fl || 0)),
        podw = st.podw ?? 1;
      t += dt;
      for (let i = 0; i < 2; i++) {
        const a = i ? -st.lotki : st.lotki;
        skr[i].steruj(a * (a > 0 ? D.plat.lotka.dol : D.plat.lotka.gora) + drg * 0.05 * Math.sin(t * 31 + i * 2), st.ham);
      }
      const e = og(-st.ster + st.trym * 0.42, -1.15, 1.15);
      sw.rotation.z = e * (e > 0 ? D.poziomy.dol : D.poziomy.gora) + drg * 0.03 * Math.sin(t * 37);
      sk.rotation.y = st.kier * D.pionowy.wych;
      gol.rotation.z = 1.03 * (1 - glad((podw - 0.18) / 0.82));
      for (const [q, s, os] of klap) q.quaternion.setFromAxisAngle(os, -s * glad(podw / 0.22) * 1.37);
      // Zaczep przy kole znika we wnęce przed domknięciem klapek.
      zaczep.position.y = -0.335 + 0.216 * (1 - glad((podw - 0.2) / 0.63));
      hak.position.y = zaczep.position.y + D.zaczep.dolny[1] + 0.335;
      hak.rotation.z = -0.9 * mech.hak('wyciag');
      nos.rotation.z = -0.9 * mech.hak('hol');
      wm.opacity = idz(wm.opacity, d.zrzut ? 0.65 : 0, dt * 1.35);
      for (let i = 0; i < smu.length; i++) {
        const q = smu[i];
        q.visible = wm.opacity > 0.001;
        if (!q.visible) continue;
        q.position.y = 0.23 + 0.127 * g.userData.gi[i >> 1];
        const pos = q.geometry.attributes.position,
          baza = q.userData.baza;
        for (let j = 0; j < pos.count; j += 2) {
          const u = j / (pos.count - 2),
            f = u * (0.056 * Math.sin(24 * u - 12 * t + i) + 0.022 * Math.sin(63 * u - 19 * t));
          pos.setY(j, baza[3 * j + 1] + f);
          pos.setY(j + 1, baza[3 * j + 4] + f);
        }
        pos.needsUpdate = true;
        q.scale.x = og((d.V || 0) / 30, 0.08, 1.8);
        q.rotation.z = 0.025 * Math.sin(t * 7 + i) + 0.4 * (1 - og((d.V || 0) / 15));
      }
      dr.rotation.z = st.ster * 0.3;
      dr.rotation.x = st.lotki * 0.3;
      dz.ham.position.x = 0.81 - st.ham * 0.2;
      dz.trym.position.x = 1.026 + st.trym * 0.076;
      dz.podw.position.x = 0.426 + (1 - podw) * 0.135;
      dz.hak.position.x = 1.22 - 0.08 * mech.pociagniecie;
      dz.woda.rotation.y = idz(dz.woda.rotation.y, d.zrzut ? 1.2 : 0, dt * 6);
      ped.forEach((p, i) => (p.position.x = (i ? 1 : -1) * st.kier * 0.05));
      glowa.rotation.set((d.roll || 0) * -0.12, og(-(d.roll || 0) * 0.7 - st.lotki * 0.2, -0.9, 0.9), 0);
      dr.updateMatrix();
      for (let i = 0; i < 2; i++) {
        const r = rece[i];
        if (i) cel.set(0, 0.313, 0).applyMatrix4(dr.matrix);
        else {
          const lw = mech.pociagniecie > 0.05 ? dz.hak : podw > 0.02 && podw < 0.98 ? dz.podw : st.ham > 0.02 ? dz.ham : null;
          if (lw) {
            cel.copy(lw.position);
            cel.z += 0.045;
          } else cel.set(0.59, -0.054, -0.138);
        }
        r.cel.lerp(cel, i || !dt ? 1 : -Math.expm1(-dt * 17));
        r.dlon.position.copy(r.cel);
        r.lokiec.lerpVectors(r.bark, r.cel, 0.43);
        r.lokiec.y -= Math.max(0.015, 0.178 - 0.21 * (r.cel.x - 0.5));
        r.lokiec.z = (i ? 1 : -1) * 0.177;
        ustaw(r.ramie, r.bark, r.lokiec);
        ustaw(r.przed, r.lokiec, r.cel);
      }
      toczenie.krok(d, dt);
      if (dt) nit.krok(dt, d);
      const a = nitka.geometry.attributes.position;
      nit.p.forEach(([x, y, z], i) => {
        a.setXYZ(i * 2, x, y + 0.002, z - 0.0018);
        a.setXYZ(i * 2 + 1, x, y + 0.002, z + 0.0018);
      });
      a.needsUpdate = true;
    },
  };
  g.userData.stery({ ster: 0, lotki: 0, kier: 0, ham: 0, trym: 0, podw: 1 });
  return g;
}
