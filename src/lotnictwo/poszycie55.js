// Poszycie wykonane w układzie płatowca. Odkształcenia są tylko wizualne.
import { T, mat4, colMat, std, canvas, tex } from '../core.js';
import { bezTerenu } from './modelPuchacz.js';
import { odbicie } from './wykonczenie.js';
import { SZD55 as D } from './szd55.js';

const { PI, sin, cos, sqrt } = Math;
const H = D.plat.b / 2,
  L = D.plat.lotka,
  B = D.plat.hamulec;
export const bialy = '#f4f6f7',
  czerwony = '#ec381c',
  granat = '#102f49';
export const szkliwo = () =>
  colMat(
    { side: T.DoubleSide, shadowSide: T.BackSide },
    {
      key: 'laminat55',
      vhead: 'varying vec3 vSzd;',
      vert: 'vSzd=position;',
      fhead: `
    varying vec3 vSzd;
    float pas55(float x,float w){
      float f=max(fwidth(x),.00001);
      return 1.-smoothstep(w-f*.55,w+f*.55,abs(x));
    }`,
      color: `
    vec3 granat=vec3(.006,.032,.072), czerw=vec3(.86,.042,.009);
    float x=vSzd.x, y=vSzd.y, z=abs(vSzd.z);
    if(abs(vCol.a-1.)<.02){
      // Dwie linie biegnące po krzywiźnie dziobu i zwężające się za kabiną.
      float k=y+.058+.025*x-.019*x*x/(1.+abs(x));
      float u=smoothstep(-1.77,.62,x);
      diffuseColor.rgb=mix(diffuseColor.rgb,granat,pas55(k,.043*u)*u);
      diffuseColor.rgb=mix(diffuseColor.rgb,czerw,pas55(k+.063*u,.010*u)*u);
      diffuseColor.rgb*=1.-.23*pas55(x+1.065,.0018);
    }else if(abs(vCol.a-2.)<.02){
      float d=z+.67*(x+.38);
      diffuseColor.rgb=mix(diffuseColor.rgb,granat,pas55(d-6.82,.047));
      diffuseColor.rgb=mix(diffuseColor.rgb,czerw,smoothstep(6.96,6.975,d));
      diffuseColor.rgb*=1.-.28*pas55(z-.337,.0022);
    }else if(abs(vCol.a-3.)<.02){
      float h=y+.27*x+(x>-2.?.10545:1.2285);
      diffuseColor.rgb=mix(diffuseColor.rgb,granat,smoothstep(.35,.36,h));
      diffuseColor.rgb=mix(diffuseColor.rgb,czerw,smoothstep(.85,.86,h));
    }else if(abs(vCol.a-4.)<.02){
      diffuseColor.rgb=mix(diffuseColor.rgb,czerw,smoothstep(1.09,1.10,z+.32*(x+4.25)));
    }
  `,
      emis: 'if(vCol.a>.96)' + odbicie(false),
      rest: { gloss: '(vCol.a>.96?.43:.055)', snow: 0, ao: '1.', after: bezTerenu },
    },
  );

// Powierzchnia parametryczna z UV. Przy łukach nie dublujemy płaskich naklejek.
export function siatkaUV(n, m, punkt, odw = false) {
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const u = i / n,
        v = j / m;
      pos.push(...punkt(u, v));
      uv.push(u, v);
      if (i && j) {
        const a = i * (m + 1) + j,
          b = a - m - 1;
        idx.push(...(odw ? [b - 1, b, a, a, a - 1, b - 1] : [b - 1, a - 1, a, a, b, b - 1]));
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function grafika(g, nazwa, geometrie, rysuj, w = 1024, h = 256) {
  const c = canvas(w, h),
    ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rysuj(ctx);
  const m = std(
    {
      map: tex(c, { clamp: true, an: 8 }),
      alphaTest: 0.42,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    },
    { key: 'druk55', snow: 0, after: bezTerenu },
  );
  let ostatni;
  for (const geo of geometrie) {
    const ob = new T.Mesh(geo, m);
    ob.name = nazwa;
    ob.frustumCulled = false;
    g.add(ob);
    ostatni = ob;
  }
  return ostatni;
}
function cieciwa(u) {
  const C = D.plat.cieciwy;
  for (let i = 1; i < C.length; i++)
    if (u <= C[i][0]) {
      const [a, c] = C[i - 1],
        [b, d] = C[i];
      return (c + ((u - a) * (d - c)) / (b - a)) * (1 - 0.38 * Math.max(0, (u - 0.988) / 0.012) ** 2);
    }
  return 0.155;
}
const natarcie = (u) => -D.plat.skos * u * H;
const profil = (t, s) =>
  0.024 * 4 * t * (1 - t) + s * 0.725 * (0.2969 * sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4);
function punkt(u, t, s, bok) {
  const c = cieciwa(u),
    kat = D.plat.klin + u * D.plat.skret;
  const grubosc = 1 - 0.8 * Math.max(0, (u - 0.988) / 0.012) ** 2;
  return [
    natarcie(u) - c * t,
    D.plat.y + u * H * Math.tan(D.plat.wznios) + c * (grubosc * profil(t, s) - t * kat),
    bok * u * H,
  ];
}
// Obwód od spływu, wokół noska i z powrotem. Przekroje końcowe zamykają szczeliny.
function profilowana(n, m, punkt, bok) {
  const geo = siatkaUV(
    n,
    2 * m + 1,
    (u, v) => {
      const j = Math.round(v * (2 * m + 1)),
        k = j <= m ? m - j : j - m - 1;
      return punkt(u, 0.5 - 0.5 * cos((PI * k) / m), j <= m ? 1 : -1);
    },
    bok < 0,
  );
  const I = Array.from(geo.index.array),
    r = 2 * m + 2;
  for (const a of [0, n * r])
    for (let j = 0; j < m; j++) {
      const l = a + j,
        h = a + r - 1 - j;
      const q = [l, l + 1, h, h, l + 1, h - 1];
      I.push(...((a === 0) === bok > 0 ? q : q.reverse()));
    }
  geo.setIndex(I);
  return geo;
}
// Położenie zawiasu liczymy na każdym przekroju zwężającego się skrzydła.
// Wspólny bufor dla cienia i obrazu. Żadnej przebudowy geometrii w locie.
function ugiecie(mesh, bok, ruchoma = false) {
  const { position: p, normal: n } = mesh.geometry.attributes;
  const baza = p.array.slice(),
    N = n.array.slice(),
    dane = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getZ(i)) / H,
      a = punkt(u, 0.795, 0, bok);
    dane.set([u * u * (1.5 - 0.5 * u), (bok * u * (3 - 1.5 * u)) / H, a[0], a[1]], 4 * i);
  }
  let stare, kat;
  return (g, r = 0) => {
    if (g === stare && kat === r) return;
    stare = g;
    kat = r;
    const c = cos(r),
      s = sin(r);
    for (let i = 0, k = 0, j = 0; i < p.count; i++, k += 3, j += 4) {
      const dx = baza[k] - dane[j + 2],
        dy = baza[k + 1] - dane[j + 3];
      if (ruchoma) p.array[k] = dane[j + 2] + c * dx - s * dy;
      p.array[k + 1] = baza[k + 1] + g * dane[j] + s * dx + (c - 1) * dy;
      n.array[k] = c * N[k] - s * N[k + 1];
      n.array[k + 1] = s * N[k] + c * N[k + 1];
      n.array[k + 2] = N[k + 2] - g * dane[j + 1] * n.array[k + 1];
    }
    p.needsUpdate = n.needsUpdate = true;
  };
}

export function platy(g, siatka, bok) {
  const pas = (a, b, t, h, n, m) => [
    profilowana(n, m, (u, v, s) => punkt(a + (b - a) * u, t + (h - t) * v, s, bok), bok),
    null,
    bialy,
    2,
  ];
  const staly = siatka(
    [
      pas(0.028, L.od, 0, 1, 16, 19),
      pas(L.od, L.do, 0, 0.793, 22, 18),
      pas(L.do, 0.988, 0, 1, 2, 16),
      pas(0.988, 1, 0, 1, 6, 16),
    ],
    g,
    'Skrzydło ' + (bok > 0 ? 'prawe' : 'lewe'),
  );
  const lotka = siatka([pas(L.od + 0.0008, L.do - 0.0008, 0.798, 1, 22, 7)], g, 'Lotka ' + (bok > 0 ? 'prawa' : 'lewa'));
  const zginaj = ugiecie(staly, bok),
    wychyl = ugiecie(lotka, bok, true);
  // Znaki pod lewym płatem, numer zawodniczy nad prawym.
  const sp = bok < 0;
  const druk = grafika(
    g,
    sp ? 'Rejestracja płata' : 'Numer płata',
    [
      siatkaUV(32, 12, (u, v) => {
        const z = sp ? 2.54 + (u - 0.5) * 2.65 : 5.7 + (u - 0.5) * 0.81;
        const P = punkt(z / H, 0.412 + (0.5 - v) * (sp ? 0.62 : 0.5), bok, bok);
        P[1] += bok * 0.0014;
        return P;
      }),
    ],
    (ctx) => {
      ctx.font = 'italic 900 212px Arial';
      ctx.fillStyle = granat;
      ctx.fillText(sp ? D.znaki : '55', 512, 136, 975);
    },
  );
  const oznaczenie = ugiecie(druk, bok);
  const dl = (B.do - B.od) * H;
  const plyta = [],
    wieko = [],
    wnęka = [];
  for (let i = 0; i < 8; i++) {
    const v = B.od + ((i + 0.5) * (B.do - B.od)) / 8;
    const [x, y, z] = punkt(v, 0.51, 1, bok);
    const M = (h = 0) => mat4(x, y + h, z, -bok * D.plat.wznios, 0, bok * (-D.plat.skos + 0.008));
    wnęka.push([new T.BoxGeometry(0.061, 0.005, dl / 8 + 0.001), M(), granat]);
    wieko.push([new T.BoxGeometry(0.049, 0.007, dl / 8 + 0.001), M(0.003), bialy, 1.5]);
    plyta.push([new T.BoxGeometry(0.009, 0.108, dl / 8 + 0.001), M(-0.055), czerwony]);
    if (i % 3 === 0) plyta.push([new T.BoxGeometry(0.019, 0.183, 0.022), M(-0.092), '#596673']);
  }
  const ramka = siatka(wnęka, g, 'Kaseta', false),
    klapa = siatka(wieko, g, 'Pokrywa'),
    ham = siatka(plyta, g, 'Hamulec');
  const kaseta = ugiecie(ramka, bok),
    pokrywa = ugiecie(klapa, bok),
    zmien = ugiecie(ham, bok);
  const p = ham.geometry.attributes.position,
    orig = p.array.slice();
  const progi = Float32Array.from({ length: p.count }, (_, i) => punkt(Math.abs(p.getZ(i)) / H, 0.51, 1, bok)[1]);
  let gi = 0,
    kat = 0,
    wys = -1;
  // Wysuwamy tylko fragment płyty nad profilem, bez przenikania przez spód.
  function wysun() {
    const a = wys * 0.182;
    klapa.position.y = a;
    ham.visible = a > 0.001;
    if (!ham.visible) return;
    zmien(gi);
    for (let i = 0; i < p.count; i++) {
      const v = Math.abs(orig[i * 3 + 2]) / H;
      const prog = progi[i];
      p.setY(i, Math.max(prog - 0.004, orig[i * 3 + 1] + a) + gi * v * v * (1.5 - 0.5 * v));
    }
    p.needsUpdate = true;
  }
  return {
    lotka,
    gnij(v) {
      if (v === gi) return;
      gi = v;
      zginaj(gi);
      oznaczenie(gi);
      wychyl(gi, kat);
      kaseta(gi);
      pokrywa(gi);
      wysun();
    },
    steruj(a, h) {
      kat = a;
      wychyl(gi, kat);
      if (h !== wys) {
        wys = h;
        wysun();
      }
    },
  };
}

export function ogon(g, grupa, siatka) {
  const h = D.poziomy.y;
  const sk = grupa(g, 'Ster kierunku', -4.715, 0.15, 0),
    sw = grupa(g, 'Ster wysokości', -4.34, h, 0);
  for (const ruch of [false, true]) {
    const pion = profilowana(
      16,
      14,
      (u, v, s) => {
        const x = -3.93 - 0.38 * u ** 0.68,
          c = 1.2 - 0.5 * u;
        const a = (x + 4.715) / c;
        const f = ruch ? a + 0.006 + v * (0.994 - a) : v * a;
        return [
          x - c * f + (ruch ? 4.715 : 0),
          0.1 + u * (h - 0.1) - (ruch ? 0.15 : 0),
          s * 0.078 * sin(PI * f ** 0.65) * (1 - 0.5 * u),
        ];
      },
      -1,
    );
    siatka([[pion, null, bialy, 3]], ruch ? sk : g, ruch ? 'Płótno steru' : 'Statecznik pionowy');
    const poziom = [-1, 1].map((s) => [
      profilowana(
        14,
        12,
        (u, v, k) => {
          const x = -4.005 - 0.16 * u ** 1.45,
            c = -4.49 + 0.036 * u,
            xx = ruch ? -4.344 + v * (c + 4.344) : x + v * (-4.34 - x);
          return [
            xx + (ruch ? 4.34 : 0),
            (ruch ? 0 : h) + k * 0.026 * sin(PI * ((x - xx) / (x - c)) ** 0.61) * (1 - 0.56 * u),
            (s * u * D.poziomy.b) / 2,
          ];
        },
        s,
      ),
      null,
      bialy,
      4,
    ]);
    siatka(poziom, ruch ? sw : g, ruch ? 'Płat steru wysokości' : 'Statecznik poziomy');
  }
  grafika(
    g,
    'Numer startowy',
    [-1, 1].map((s) =>
      siatkaUV(16, 9, (u, v) => {
        const y = 0.475 + 0.25 * v,
          x = -4.48 + s * (u - 0.5) * 0.394,
          f = (y - 0.1) / (h - 0.1),
          t = (-3.93 - 0.38 * f ** 0.68 - x) / (1.2 - 0.5 * f);
        return [x, y, s * (0.001 + 0.078 * sin(PI * t ** 0.65) * (1 - 0.5 * f))];
      }),
    ),
    (ctx) => {
      ctx.fillStyle = '#fff';
      ctx.font = 'italic 900 234px Arial';
      ctx.translate(512, 134);
      ctx.scale(1.87, 1);
      ctx.fillText('55', 0, 0);
    },
    1024,
  );
  return { sk, sw };
}
