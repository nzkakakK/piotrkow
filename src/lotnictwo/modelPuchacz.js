// Model szybowca SZD-50-3 Puchacz: bryła z przekrojów, osobne lotki, stery i hamulce, dwie kabiny, tablica przyrządów. Wymiary z puchacz.js.
import { mechanizmy, podwozie } from './mechanizmy.js';
import { szum1 } from './szum.js';
import { odbicie, oznaczenia, oprawki, rekawica } from './wykonczenie.js';
import { Nitka } from './nitka.js'; import { T, build, colMat, mat4, std, canvas, tex } from '../core.js';
import { loft, kolo, rura } from '../samoloty.js';
import { PUCHACZ as D } from './puchacz.js';
import { tablica } from './wskazniki.js';
const PI = Math.PI, box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
/* reszta gry podnosi każdy wierzchołek o wysokość terenu pod nim. W locie wyginałoby to skrzydła nad pagórkami, dlatego lotnictwo rysuje się w wysokości bezwzględnej */
export const NIC = 'float relH(highp vec2 p){ return 0.; }\n', bezTerenu = s => { s.vertexShader = s.vertexShader.replace('#define USE_RELIEF\n', NIC); };
export const surowy = (m, k = '') => { m.onBeforeCompile = s => { s.vertexShader = NIC + s.vertexShader; }; m.customProgramCacheKey = () => 'bezter' + m.type + k; return m; };
export const CIEN = surowy(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.BackSide }), 'c');
/* profil: grubość i wysklepienie jak w laminarnych profilach Wortmanna; zwraca [t cięciwy, y] po obwodzie między a i b */
const prof = (t, gr, wk, s) => { const y = 5 * gr * (.2969 * Math.sqrt(t) - .126 * t - .3516 * t * t + .2843 * t ** 3 - .1036 * t ** 4), c = wk * 4 * t * (1 - t); return c + s * y; };
function obrys(a, b, gr, wk, n = 13) { const o = []; for (let i = 0; i <= n; i++) { const t = b + (a - b) * (a === 0 ? 1 - (1 - i / n) ** 2 : i / n); o.push([t, prof(t, gr, wk, 1)]); } for (let i = a === 0 ? 1 : 0; i <= n; i++) { const t = a + (b - a) * (a === 0 ? (i / n) ** 2 : i / n); o.push([t, prof(t, gr, wk, -1)]); } return o; }
/* powierzchnia nośna między przekrojami; fn(u) -> { le: [x, y, z] krawędź natarcia, c cięciwa, kl zaklinowanie, gr, wk }; pion: statecznik pionowy */
function plat(us, a, b, fn, pion, s = 1) {
  const P = [], I = []; let m = 0; us.forEach((u, i) => { const q = fn(u), O = obrys(a, b, q.gr, q.wk); m = O.length; for (const [t, y] of O) { const X = -t * q.c, Y = y * q.c, c = Math.cos(q.kl || 0), n = Math.sin(q.kl || 0), dx = X + .25 * q.c, xx = dx * c - Y * n - .25 * q.c, yy = dx * n + Y * c; pion ? P.push(q.le[0] + X, q.le[1], q.le[2] + Y) : P.push(q.le[0] + xx, q.le[1] + yy, q.le[2]); } if (i) for (let j = 0; j < m; j++) { const k = (j + 1) % m, A = (i - 1) * m + j, B = (i - 1) * m + k, C = i * m + j, E = i * m + k; I.push(...(s > 0 === !!pion ? [A, B, C, C, B, E] : [A, C, B, B, C, E])); } });
  for (const i of [0, us.length - 1]) { const o = i * m, c = P.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < m; j++) { x += P[(o + j) * 3]; y += P[(o + j) * 3 + 1]; z += P[(o + j) * 3 + 2]; } P.push(x / m, y / m, z / m); for (let j = 0; j < m; j++) { const k = (j + 1) % m; I.push(...((i === 0) === (s > 0) === !!pion ? [c, o + k, o + j] : [c, o + j, o + k])); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const R = D.plat, H2 = R.b / 2, ciec = u => { const K = R.cieciwy; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K.at(-1)[1]; };
const skrz = s => u => { const y = u * H2, k = u > .975 ? 1 - ((u - .975) / .025) ** 2 * .45 : 1; return { le: [-R.skos * y, R.y + y * Math.sin(R.wznios), s * y * Math.cos(R.wznios)], c: ciec(u) * k, kl: R.klin + R.skret * u, gr: (.168 - .04 * u) * (k < 1 ? k : 1), wk: .034 }; };
const poz = u => { const c = .72 - .26 * u; return { le: [-(D.poziomy.x - .18) - .10 * u, D.poziomy.y, 0], c: c * (u > .96 ? .82 : 1), kl: D.poziomy.klin, gr: .12, wk: 0 }; }, Hb = D.poziomy.b / 2;
const pio = u => ({ le: [-(5.02 + .32 * u), .26 + 1.05 * u, 0], c: (1.04 - .30 * u) * (u > .95 ? .86 : 1), gr: .13, wk: 0 });
const PO = [[2.32, -.07, .015, .015, 1], [2.24, -.064, .236, .246, 1], [1.92, -.03, .48, .54, .96], [1.45, .06, .64, .92, .9], [.8, .12, .70, 1.14, .88], [.05, .12, .70, 1.14, .88], [-.6, .12, .62, .96, .92], [-1.3, .15, .45, .68, 1], [-2.2, .18, .33, .48, 1], [-3.5, .22, .26, .36, 1], [-4.8, .26, .21, .30, 1], [-5.6, .28, .16, .28, 1], [-6.03, .29, .05, .22, 1]];
/* pełna przegroda tablicy: przekrój kadłuba ścięty u góry */
function tarczaT() { const s = new T.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * PI * 2, c = Math.cos(a), n = Math.sin(a), z = Math.sign(c) * Math.abs(c) ** .96 * .239, y = Math.min(.162, -.062 + Math.sign(n) * Math.abs(n) ** .96 * .263); i ? s.lineTo(z, y) : s.moveTo(z, y); } const g = new T.ShapeGeometry(s); g.rotateY(-PI / 2); return g; }
const mi = (a, b) => PO.filter(p => p[0] <= a && p[0] >= b), S0 = .30; /* kąt, na którym leży krawędź burty */
/* skrzydła uginają się w cieniowaniu: każdy wierzchołek unosi się z kwadratem odległości od kadłuba, razem z nim lotki, hamulce, napisy i cień */
export const GIE = { uSzP: { value: new T.Vector3() }, uSzR: { value: new T.Vector3(0, 0, 1) }, uSzU: { value: new T.Vector3(0, 1, 0) }, uSzG: { value: new T.Vector2() } };
const gnij = s => { Object.assign(s.uniforms, GIE); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSzP,uSzR,uSzU; uniform vec2 uSzG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 gw=modelMatrix*vec4(transformed,1.); float gz=dot(gw.xyz-uSzP,uSzR), gq=max(abs(gz)-.35,0.)/8.; transformed+=transpose(mat3(modelMatrix))*(uSzU*(gz<0.?uSzG.x:uSzG.y)*gq*gq); }'); };
const gieTeren = s => { bezTerenu(s); gnij(s); }, gieSur = (m, k = '') => { m.onBeforeCompile = s => { s.vertexShader = NIC + s.vertexShader; gnij(s); }; m.customProgramCacheKey = () => 'bezgie' + m.type + k; return m; };
const CIENG = gieSur(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.BackSide }), 'c');
/* daszek nad tablicą: wygięta, matowa osłona od słońca */
function daszek(w, l) { const q = new T.PlaneGeometry(l, 2 * w, 5, 18); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = p.getZ(i) / w; p.setXYZ(i, x + l / 2 - .052, .167 + .026 * (1 - u * u) - Math.max(0, x) * .25, p.getZ(i) * (1 - Math.max(0, x) * .8)); } q.computeVertexNormals(); return q; }
export function modelPuchacz() {
  const g = new T.Group(), BI = '#f4f4ef', CZ = '#c8171c', PO_ = '#e8481c', SZ = '#6d7274', CI = '#26292b', SC = '#3b3f42';
  /* lakier: pasy, podziały i szczeliny rysuje cieniowanie. Kody w vCol.a: .08 kadłub, .10 skrzydło, .12 usterzenie */
  const lak = colMat({ side: T.DoubleSide, shadowSide: T.BackSide }, { key: 'puch', vhead: 'varying vec3 vL,vLn;', vert: 'vL=position; vLn=normal;', fhead: 'varying vec3 vL,vLn; float kr(float a,float w){ float f=fwidth(a)+1e-5; return clamp((w*.5+f*.5-abs(a))/f,0.,1.)*min(1.,w/f+.12); }', emis: odbicie(false), color: `
    vec3 cz=vec3(.56,.012,.014), po=vec3(.80,.10,.018); float l=0.;
    if(vCol.a>.125&&vCol.a<.135){
      float dol=1.-smoothstep(-.3,.12,vLn.y);
      diffuseColor.rgb=mix(vec3(.85,.055,.012),vec3(.99,.31,.025),dol);
    }
    if(vCol.a>.07&&vCol.a<.09){ float k=vL.y-.02-vL.x*.03, sz=.036+.03*smoothstep(-1.5,1.4,vL.x); diffuseColor.rgb=mix(diffuseColor.rgb,cz,smoothstep(sz+.004,sz-.004,abs(k))*step(vL.x,1.78)); diffuseColor.rgb=mix(diffuseColor.rgb,cz,.0+smoothstep(sz+.034,sz+.030,abs(k))*smoothstep(sz+.018,sz+.022,abs(k))*step(vL.x,1.78));
      diffuseColor.rgb=mix(diffuseColor.rgb,po,smoothstep(1.98,1.985,vL.x)); l=max(l,kr(vL.x-1.80,.006)); l=max(l,kr(vL.x+1.05,.004)*.6); l=max(l,kr(vL.x+4.55,.005)); vec2 q=vec2(vL.x+2.05,vL.y-.13); l=max(l,.8*kr(max(abs(q.x)-.16,abs(q.y)-.09),.005)*step(.3,abs(vLn.z))); l=max(l,step(length(vec2(vL.x+3.2,vL.y-.12)),.011)); diffuseColor.rgb*=1.-.20*smoothstep(-.05,-.42,vL.y)*fbm(vL.xz*3.); }
    else if(vCol.a>=.09&&vCol.a<.11){ float z=abs(vL.z), xx=vL.x-.0507*z; float c=z<4.165?mix(1.55,1.1535,z/4.165):mix(1.1535,.5,(z-4.165)/4.17); float t=-xx/c; diffuseColor.rgb=mix(diffuseColor.rgb,po,smoothstep(8.03,8.04,z));
      l=max(l,.55*kr(z-1.0,.004)); l=max(l,.35*kr(t-.42,.004)*step(z,8.)); l=max(l,kr(max(abs(z-3.334)-.86,abs(t-.462)-.018),.007)); l=max(l,.6*step(length(vec2(z-5.75,(t-.55)*c)),.045)); diffuseColor.rgb*=1.-.13*smoothstep(.05,.0,t)*fbm(vec2(z*5.,vL.y*30.)); diffuseColor.rgb*=.97+.05*fbm(vec2(z*1.4,t*3.)); }
    else if(vCol.a>=.11&&vCol.a<.13){ float z=abs(vL.z); l=max(l,.5*kr(z-.06,.004)); }
    ${oznaczenia}
    diffuseColor.rgb*=1.-.62*l;`, rest: { after: gieTeren, ao: '1.', gloss: 0, snow: 0 } });
  const mat = colMat({ side: T.DoubleSide, shadowSide: T.BackSide }, { key: 'puchw', emis: ' ', vhead: 'varying vec3 vTkan;', vert: 'vTkan=position;', fhead: 'varying vec3 vTkan;', color: `
    if(vCol.a>.49){
      vec2 uv=vec2(vTkan.x+vTkan.z,vTkan.y+vTkan.z*.22);
      float wid=max(length(fwidth(uv)),.00001);
      float splot=sin(uv.x*1650.)*sin(uv.y*1850.);
      diffuseColor.rgb*=.95+.13*(vn(uv*94.)-.5)+.16*splot*(1.-smoothstep(.0006,.002,wid));
    }`, rest: { after: gieTeren, ao: '.82', gloss: '.10' } });
  const mesh = (l, m, p = g, c = true) => { const q = new T.Mesh(build(l), m); q.castShadow = c; q.receiveShadow = true; q.customDepthMaterial = CIENG; q.frustumCulled = false; p.add(q); return q; }, us = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), kula = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
  /* ---------- kadłub ---------- */
  // SZD-50-3, instrukcja użytkowania w locie, rys. 2 i 2a.
  // Otwór ciśnienia całkowitego w poszyciu. Przekroje pośrednie
  // odtworzone z profilu, bez zmiany punktów mocowania osłony kabiny.
  // Przekroje zagęszczone przy czubku, bez załamań stycznej.
  const K1 = Array.from({length: 33}, (_,i) => {
    const t=i/32, u=t*t, r=Math.sqrt(u*(1.15-.15*u));
    return [2.32-.40*u, -.07+.04*u, Math.hypot(.015,.48*r), Math.hypot(.015,.54*r), 1-.04*u];
  });
  K1[32]=PO[2];
  const K2 = PO.slice(2, 7), K3 = PO.slice(6), F = .08, l = [[loft(K1, 0, PI * 2, 48, 1), null, BI, F], [loft(K2, PI - S0, PI * 2 + S0, 48, 9), null, BI, F], [loft(K3, 0, PI * 2, 48, 7), null, BI, F]];
  /* owiewki przejścia skrzydła w kadłub i garb za kabiną */ for (const s of [-1, 1]) l.push([loft([[.30, .255, .02, .02, 1], [.16, .262, .16, .10, 1], [-.15, .285, .26, .25, 1], [-.65, .29, .28, .27, 1], [-1.15, .272, .25, .20, 1], [-1.62, .25, .17, .11, 1], [-2.05, .235, .02, .02, 1]], 0, PI * 2, 26, 6), mat4(0, 0, s * .285), BI, .085 - .005]); mesh(l, lak);
  const haki=[];
  { const q = new T.Group(); q.name='Hak wyciag'; q.position.set(.13, -.46, 0);
    const zaczep=mesh([[rura([[.13, -.46, 0], [.14, -.53, 0], [.07, -.55, 0]], .011, 6), null, SZ]],mat,q);
    zaczep.position.copy(q.position).negate(); g.add(q); haki.push(q); }
  { const q = new T.Group(); q.name='Hak hol'; q.position.set(2.07, -.27, 0);
    const zaczep=mesh([[rura([[2.07, -.27, 0], [2.10, -.33, 0], [2.03, -.34, 0]], .010, 6), null, SZ]],mat,q);
    zaczep.position.copy(q.position).negate(); g.add(q); haki.push(q); }
  mesh([
    [new T.CylinderGeometry(.0075,.0075,.024,24,1,true), mat4(2.308,-.07,0,0,0,PI/2), '#292d30'],
    [new T.CircleGeometry(.0075,24), mat4(2.296,-.07,0,0,PI/2), '#090c0e'],
    /* antena, sonda na stateczniku, zaczepy, stopień */
    [cyl(.004, .006, .34, 6), mat4(-1.75, .56, 0, 0, 0, .35), CI], [cyl(.0045, .0045, .42, 6), mat4(-5.02, 1.05, 0, 0, 0, PI / 2 - .12), SZ], [cyl(.007, .007, .05, 6), mat4(-4.81, 1.075, 0, 0, 0, PI / 2 - .12), CZ], [box(.10, .05, .035), mat4(.10, -.455, 0), SC], [box(.09, .05, .035), mat4(2.03, -.28, 0, 0, 0, .55), SC], ...[-1, 1].map(s => [cyl(.016, .016, .05, 10), mat4(-4.05, .20, s * .115, PI / 2), CI]), ...[-1, 1].map(s => [box(.13, .018, .03), mat4(.10, -.30, s * .30), SC]) ], mat);
  /* przekrój kadłuba w miejscu x (jak w loft) i połowa szerokości ścianki na wysokości y: okucia i wykładzina leżą na ścianie, a nie obok niej */
  const przek = x => { let i = 1; while (i < PO.length - 2 && PO[i + 1][0] > x) i++; const kb_ = i >= 2 && i < 6 /* odcinek kabiny jest osobną powłoką, więc krzywa zaczyna się i kończy na jego brzegach */, p = [PO[kb_ ? Math.max(2, i - 1) : i - 1], PO[i], PO[i + 1], PO[Math.min(kb_ ? 6 : PO.length - 1, i + 2)]], t = (x - p[1][0]) / (p[2][0] - p[1][0]), t2 = t * t, t3 = t2 * t; return [1, 2, 3, 4].map(c => { const [a, b, d, e] = p.map(q => q[c]), m1 = (d - a) / 2, m2 = (e - b) / 2; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * d + (t3 - t2) * m2; }); }, sciana = (x, y, k = .955) => { const [y0, w, h, q] = przek(x), s = Math.min(.999, Math.abs(y - y0) * 2 / (h * k)) ** (1 / q); return Math.sqrt(1 - s * s) ** q * w * k / 2; }, burta = x => { const [y0, w, h, q] = przek(x); return [y0 + Math.sin(S0) ** q * h / 2, Math.cos(S0) ** q * w / 2]; };
  /* płat wykładziny przylegający do ścianki: s strona, k odsunięcie od poszycia */
  const lata = (x0, x1, ya, yb, s, k = .925, n = 16) => { const q = new T.PlaneGeometry(1, 1, n, 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = x0 + (x1 - x0) * (p.getX(i) + .5), y = ya(x) + (yb(x) - ya(x)) * (p.getY(i) + .5); p.setXYZ(i, x, y, s * sciana(x, y, k)); } q.computeVertexNormals(); return q; };
  const tab = new T.Group(), mech = mechanizmy(g,mesh,mat,burta,tab), oslona = mech.oslona;
  /* ---------- oszklenie: jedna osłona, gruba biała rama, zawiasy, okienko i klamki ---------- */
  const szk = std({ color: '#75a9c2', transparent: true, opacity: .19, side: T.DoubleSide, depthWrite: false }, { key: 'puchs', gloss: 0, emis: odbicie(true), snow: 0, after: gieTeren }), G1 = [.42, .12, .705, 1.142, .88], kab = S => { const q = new T.Mesh(loft(S, S0, PI - S0, 64, 14), szk); q.frustumCulled = false; q.renderOrder = 3; oslona.add(q); return q; }, oszk = [kab([PO[2], PO[3], PO[4], G1]), kab([G1, PO[5], PO[6]])];
  { const r = [], kab_ = (x, y, w, h, q, a) => { const c = Math.cos(a), n = Math.sin(a); return [x, y + Math.sign(n) * Math.abs(n) ** q * h / 2, Math.sign(c) * Math.abs(c) ** q * w / 2]; }; for (const [x, y, w, h, q, gr] of [[1.90, -.027, .487, .557, .955, .009], [.47, .12, .708, 1.147, .88, .016], [.385, .12, .708, 1.147, .88, .020], [-.57, .12, .632, .977, .918, .018]]) r.push([rura(us(S0, PI - S0, 20).map(a => kab_(x, y, w, h, q, a)), gr, 8), null, BI]); for (const s of [0, 1]) { r.push([rura([PO[2], PO[3], PO[4], G1, PO[5], PO[6]].map(([x, y, w, h, q]) => kab_(x, y, w * 1.004, h, q, s ? PI - S0 : S0)), .017, 8), null, BI]); }
    { const p = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * PI * 2; const u = 1.02 + Math.cos(a) * .13, v = .62 + Math.sin(a) * .16; p.push(kab_(u, .114, .69, 1.10, .885, PI - v)); } r.push([rura(p, .005, 5), null, SC]); } mesh(r, mat, oslona); }
  /* ---------- wnętrze ---------- */
  const wy = (S, a, k) => S.map(([x, y, w, h, q]) => [x, y, w * k, h * k, q]), PZ = [1.05, -.08]; { const n = [[loft(wy(K2, 0, .955), PI - S0, PI * 2 + S0, 30, 5), null, '#a3a8a4'], [box(1.95, .018, .32), mat4(.52, -.29, 0), '#575c5e'], [box(.04, .62, .56), mat4(-.52, .02, 0), '#8b908d']]; for (const x of PZ) { n.push([box(.50, .08, .43), mat4(x + .10, -.235, 0, 0, 0, .12), '#2f3d49', .5], [box(.09, .74, .42), mat4(x - .235, .07, 0, 0, 0, .34), '#2f3d49', .5], [box(.10, .16, .22), mat4(x - .317, .42, 0, 0, 0, .30), '#26313b', .5]); for (const z of [-.115, .115]) n.push([box(.012, .56, .045), mat4(x - .155, .10, z, 0, 0, .34), '#5d6b34', .5], [box(.34, .012, .045), mat4(x + .10, -.185, z * .9, 0, 0, .12), '#5d6b34', .5]); n.push([box(.05, .05, .05), mat4(x + .02, -.12, 0), '#c9ccce']); for (const z of [-1, 1]) n.push([box(.50, .022, .045), mat4(x + .20, .055, z * (sciana(x + .20, .055, .9) - .018)), '#2b3135'], [rura([[x + .46, .055, z * (sciana(x + .45, .055, .9) - .012)], [x + .20, .068, z * (sciana(x + .20, .055, .9) - .022)], [x - .05, .068, z * (sciana(x - .05, .055, .9) - .022)]], .012, 8), null, '#3a4247']); } const d = x => burta(x)[0] - .035, dl = x => -.20;
    // Uszczelka i rant pozostają na kadłubie po podniesieniu osłony.
    for(const s of [-1,1]){
      const punkty=us(-.596,1.919,42).map(x=>{
        const [y,z]=burta(x); return [x,y-.006,s*(z-.009)];
      });
      n.push([rura(punkty,.011,8),null,'#262d31']);
      for(const x of [-.26,.1,.76,1.12,1.47]){
        const [y,z]=burta(x);
        n.push([kula(.005),mat4(x,y+.003,s*(z-.009)),SZ]);
      }
    }
    for (const s of [-1, 1]) { /* wykładzina: tkanina pod burtą, ciemniejszy pas niżej, szwy */ for (const [a, b] of [[1.78, 1.32], [1.31, .72], [.55, -.02], [-.03, -.42]]) n.push([lata(a, b, x => d(x) - .13, d, s), null, '#54616b', .5], [lata(a, b, dl, x => d(x) - .137, s), null, '#3c464e', .5]); n.push([rura(us(1.80, -.44, 24).map(x => [x, d(x) + .006, s * sciana(x, d(x) + .006, .915)]), .006, 6), null, '#23282b']); }
    /* kieszeń na mapę po prawej, płytka suwaka hamulców po lewej, nawiew z kulką, uchwyty awaryjnego zrzutu osłony */ for (const x of PZ) { n.push([lata(x + .46, x + .14, () => -.10, () => .06, 1, .875), null, '#2b3338'], [rura(us(x + .46, x + .14, 6).map(q => [q, .062, sciana(q, .062, .875)]), .005, 6), null, '#6d7274']); n.push([lata(x + .52, x + .06, () => -.055, () => .015, -1, .90), null, '#8d9395']); }
    for (const [x, y] of [[1.66, .10], [.60, .16]]) { const z = -sciana(x, y, .93); n.push([cyl(.026, .030, .018, 18), mat4(x, y, z, PI / 2), '#1a1d1f'], [new T.SphereGeometry(.019, 14, 10), mat4(x, y, z + .010), '#3b4145']); } for (const [x, s] of [[1.60, 1], [1.60, -1]]) { const y = d(x) - .035, z = s * (sciana(x, y, .945) - .014); n.push([rura([[x + .035, y, z], [x + .025, y - .002, z - s * .018], [x - .025, y - .002, z - s * .018], [x - .035, y, z]], .006, 8), null, CZ]); } mesh(n, mat, g, false); }
  /* ---------- tablice przyrządów: przednia pełna, tylna na ramce między miejscami ---------- */
  const tc = canvas(1024, 700), tx = tc.getContext('2d'), tt = tex(tc, { clamp: true, an: 8 }), tm = surowy(new T.MeshBasicMaterial({ map: tt, toneMapped: true }), 't'); tab.position.set(1.86, .03, 0); g.add(tab); mesh([...oprawki(T, mat4), [tarczaT(), null, CI], [daszek(.195, .155), null, '#1b1e1f'], [rura(us(-1, 1, 18).map(u => [-.052, .163 + .026 * (1 - u * u), u * .195]), .006, 8), null, '#121415'], [box(.07, .11, .11), mat4(-.025, -.225, 0), SZ]], mat, tab); { const p = new T.Mesh(new T.PlaneGeometry(.355, .243), tm); p.rotation.y = -PI / 2; p.position.set(-.004, .012, 0); p.frustumCulled = false; tab.add(p); const p2 = new T.Mesh(new T.PlaneGeometry(.33, .225), tm); p2.rotation.y = -PI / 2; p2.position.set(.655, .235, 0); p2.frustumCulled = false; g.add(p2); mesh([[box(.03, .27, .38), mat4(.675, .235, 0), CI], [box(.10, .012, .38), mat4(.66, .375, 0), '#17191a'], ...[-1, 1].map(z => [box(.03, .40, .03), mat4(.69, .0, z * .15), SZ])], mat); }
  /* ---------- drążki, dźwignie, pedały; ruszają się razem w obu miejscach ---------- */
  const drazki = [1.60, .47].map(x => { const d = new T.Group(); d.position.set(x, -.32, 0); g.add(d); mesh([[cyl(.012, .014, .32, 10), mat4(0, .16, 0), '#9a9fa1'], [cyl(.021, .017, .12, 12), mat4(0, .36, 0), '#111314'], [kula(.008, 8, 6), mat4(.012, .425, 0), CZ], [cyl(.045, .06, .05, 14), mat4(0, .02, 0), CI]], mat, d, false); return d; }), dzwX = [1.45, .34], dzw = dzwX.map(x => { const d = new T.Group(); d.position.set(x, -.02, -.255); g.add(d); mesh([[cyl(.008, .008, .34, 8), mat4(-.15, 0, 0, 0, 0, PI / 2), '#b9bdbf'], [cyl(.015, .015, .10, 12), mat4(0, .03, .02), '#1c5fc4']], mat, d, false); return d; }), trD = new T.Group(); trD.position.set(1.55, -.13, -.25); g.add(trD); mesh([[kula(.018, 10, 8), mat4(0, .02, .02), '#2f9e4f'], [cyl(.004, .004, .05, 6), mat4(0, 0, .01), SZ]], mat, trD, false); const zol = [1.84, .64].map(x => { const d = new T.Group(); d.position.set(x, -.07, -.18); g.add(d); mesh([[kula(.022, 12, 8), null, '#f0bd1f'], [cyl(.004, .004, .07, 6), mat4(.035, 0, 0, 0, 0, PI / 2), SZ]], mat, d, false); return d; }); const ped = [1.96, .93].map(x => [-1, 1].map(z => { const q = new T.Group(); q.name = "Pedał"; q.position.set(x, -.127, z * .076); g.add(q); mesh([[box(.02, .13, .08), mat4(0, 0, 0, 0, 0, -.3), '#8b9092'], [cyl(.006, .006, .041, 8), mat4(0, -.079, 0), SZ]], mat, q, false); return q; }));
  mech.dodajCel(zol[0],'E','Odczep linę');
  mech.dodajCel(trD,'Q','Trymuj obecną prędkość');
  /* ---------- załoga: głowy patrzą w zakręt, ręce trzymają drążek i dźwignię hamulców ---------- */
  const zaloga = [[1.05, '#35608f', '#ece6d2'], [-.08, '#a33b2e', '#2c4a7a']].map(([x, kos, cz], nr) => {
    const p = new T.Group(); g.add(p); const sk = '#cf9d79', sp = '#474c55', b = [[loft([[x + .25, .28, .13, .05, 1], [x + .205, .235, .36, .13, 1], [x + .15, .12, .40, .23, .95], [x + .11, -.02, .37, .24, .95], [x + .08, -.15, .35, .23, .95], [x + .06, -.21, .30, .16, 1]], 0, PI * 2, 24, 4), null, kos]]; for (const z of [-1, 1]) b.push([rura([[x + .09, -.17, z * .10], [x + .50, -.07, z * .125], [x + .79, -.163, z * .077]], .064, 12), null, sp], [kula(.04,16,10), mat4(x + .833, -.154, z * .077, 0, 0, .55, 1.93, .93, .96), '#1d1f21']); const tul = mesh([b[0], ...[-1, 1].map(z => [box(.014, .44, .042), mat4(x + .262, .06, z * .10, 0, 0, .10), '#5d6b34', .5])], mat, p); const nogi = [0,1].map(j=>{
      const cz=mesh(b.slice(1+2*j,3+2*j),mat,p);
      const biodro=new T.Group();
      biodro.position.set(x+.09,-.17,j?.1:-.1);
      cz.position.copy(biodro.position).negate();
      biodro.add(cz); p.add(biodro);
      return biodro;
    });
    const h = new T.Group(); h.position.set(x + .245, .33, 0); p.add(h);
    const sluchawki = [];
    for (const z of [-1,1]) {
      sluchawki.push([kula(.042,16,10),mat4(.006,.111,z*.091,0,0,0,.91,1.19,.47),'#161c20'],
        [kula(.035,16,10),mat4(.006,.111,z*.103,0,0,0,.93,1.18,.54),'#48564f'],
        [cyl(.008,.008,.006,12),mat4(.006,.111,z*.122,PI/2),'#282f32'],
        [rura([[.006,.115,z*.116],[-.021,.151,z*.108],[-.041,.168,z*.087]],.004,6),null,'#71777a']);
    }
    sluchawki.push([rura([[.02,.101,-.121],[.085,.073,-.09],[.132,.081,-.022]],.003,7),null,'#272d30'],
      [kula(.012),mat4(.132,.081,-.017,0,0,0,1,1,1.5),'#16191b']);
    mesh([...sluchawki,[cyl(.048, .056, .10, 14), mat4(0, 0, 0), sk], [kula(.098, 22, 16), mat4(.02, .125, 0, 0, 0, 0, 1.02, 1.22, .86), sk], [kula(.018, 10, 8), mat4(.122, .115, 0, 0, 0, 0, 1, 1.5, .8), sk], ...[-1, 1].map(z => [kula(.022, 10, 8), mat4(.012, .118, z * .085, 0, 0, 0, .8, 1.3, .5), sk]), ...[-1, 1].map(z => [kula(.027, 12, 8), mat4(.111, .148, z * .036, 0, 0, 0, .55, .85, 1.1), '#0d0f11']), [box(.085, .006, .172), mat4(.055, .160, 0), '#15181a'], [new T.SphereGeometry(.108, 22, 10, 0, PI * 2, 0, PI / 2), mat4(.012, .168, 0, 0, 0, 0, 1.0, .85, .92), cz], [cyl(.150, .160, .010, 26), mat4(.018, .176, 0, 0, 0, -.06), cz], [cyl(.110, .110, .022, 24), mat4(.012, .184, 0), nr ? '#e9e9e4' : '#8a2a22']], mat, h);
    /* ramiona: dwa walce i dłoń, ustawiane co klatkę między barkiem a uchwytem */ const re = [1, -1].map(z => { const u = [.043, .035].map((r, i) => { const m = mesh([[new T.CylinderGeometry(r * .82, r, 1, 20), mat4(0, .5, 0), i ? sk : kos], [kula(r * 1.02, 12, 8), null, i ? sk : kos], ...(i ? [[new T.CylinderGeometry(r * 1.16, r * 1.32, .36, 14), mat4(0, .17, 0), kos], [kula(r * 1.32, 14, 10), mat4(0, 0, 0, 0, 0, 0, 1, 3, 1), kos]] : [])], mat, p, false); return m; }), d = mesh(rekawica(kula,mat4,z), mat, p, false); return { z, u, d }; }); return { p, h, tul, re, x, nogi };
  });
  const lokiec = new T.Vector3(), UP = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), kosc = (m, a, b) => { v1.copy(b).sub(a); const d = v1.length() || .01; m.position.copy(a); m.quaternion.setFromUnitVectors(UP, v1.divideScalar(d)); m.scale.set(1, d, 1); }, ramie = (R_, bark, dlon) => { const L1 = .29, L2 = .28, d = v2.copy(dlon).sub(bark), l = Math.min(d.length(), L1 + L2 - .005), a = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); d.normalize(); const e = lokiec.set(0, -1, R_.z * .19).addScaledVector(d, d.y - d.z * R_.z * .19).normalize().multiplyScalar(h).addScaledVector(d, a).add(bark); e.z = clampK(e.z,.221); kosc(R_.u[0], bark, e); kosc(R_.u[1], e, dlon); R_.d.position.copy(dlon); };
  /* ---------- skrzydła, lotki, hamulce aerodynamiczne ---------- */
  const L = R.lotka, zaw = .70 /* w oryginale ok. .77: lotka jest trochę szersza, żeby jej ruch było widać z oddalonej kamery */, sq = .02, lotki = [], ham = [], W = .10; for (const s of [-1, 1]) { const f = skrz(s); mesh([[plat(us(0, L.od, 10), 0, 1, f, 0, s), null, BI, W], [plat(us(L.od, L.do, 9), 0, zaw, f, 0, s), null, BI, W], [plat([L.do, .973, .975, .983, .990, .996, 1], 0, 1, f, 0, s), null, BI, W]], lak); /* ciemne dno szczeliny */ mesh([[plat(us(L.od, L.do, 9), zaw - .01, zaw + sq + .01, u => { const q = f(u); return { ...q, gr: q.gr * .72 }; }, 0, s), null, '#1b1d1f']], mat);
    const p = u => { const q = f(u), dx = -(zaw + sq * .5 - .25) * q.c; return new T.Vector3(q.le[0] - .25 * q.c + dx * Math.cos(q.kl), q.le[1] + dx * Math.sin(q.kl) + .012 * q.c, q.le[2]); }, a = p(L.od), b = p(L.do), os = b.clone().sub(a).normalize(), q = new T.Group(); q.position.copy(a); const m = mesh([[plat(us(L.od + .0015, L.do - .0015, 9), zaw + sq, 1, f, 0, s), null, PO_ /* wszystko, co się rusza, jest pomarańczowe: na białym skrzydle wychylenia ginęły */, .13]], lak, q); m.position.copy(a).negate(); g.add(q); /* popychacz lotki z owiewką pod skrzydłem */ { const c = p(.735), h = new T.Group(); mesh([[loft([[.20, 0, .005, .005, 1], [.12, 0, .035, .045, 1], [-.02, 0, .04, .055, 1], [-.14, 0, .005, .005, 1]], 0, PI * 2, 12, 3), mat4(c.x + .06, c.y - .062, c.z), BI]], mat, h); g.add(h); } q.name = s>0 ? 'Lotka prawa' : 'Lotka lewa';
    lotki.push({ q, os, s });
    const h0 = f(R.hamulec.od), h1 = f(R.hamulec.do), hp = q => new T.Vector3(q.le[0] - .46 * q.c, q.le[1] + .02 * q.c, q.le[2]), ha = hp(h0), hb = hp(h1), sr = ha.clone().add(hb).multiplyScalar(.5), dl = ha.distanceTo(hb); for (const k of [1, -1]) { const e = new T.Group(), x = k > 0 ? .02 : -.02; e.position.copy(sr); e.rotation.y = Math.atan2(hb.x - ha.x, hb.z - ha.z); g.add(e); const w = [[box(.010, .035, dl), mat4(x, k * .175, 0), CZ], [box(.010, .030, dl), mat4(x, k * .03, 0), CZ], [box(.010, .022, dl), mat4(x, k * .105, 0), CZ], [box(.045, .007, dl + .012), mat4(x, k * .195, 0), BI], [box(.02, .19, .025), mat4(x - .015, k * .09, -dl * .32), SZ], [box(.02, .19, .025), mat4(x - .015, k * .09, dl * .32), SZ]]; for (let i = 0; i <= 14; i++) w.push([box(.010, .17, .022), mat4(x, k * .10, (i / 14 - .5) * (dl - .02)), CZ]); // Rozkładana płyta. Każdy punkt startuje przy powierzchni
      // profilu po właściwej stronie, także na zwężającym się końcu.
      const plyta = mesh(w, mat, e), geo = plyta.geometry, pos = geo.attributes.position;
      const baza = new Float32Array(pos.count), wys = new Float32Array(pos.count);
      for (let i=0; i<pos.count; i++) {
        const u = R.hamulec.od + (R.hamulec.do-R.hamulec.od)*(.5+pos.getZ(i)/dl);
        const przekroj = f(u), t = .46 - s*x/przekroj.c;
        baza[i] = przekroj.le[1]-sr.y + przekroj.c*(prof(t,przekroj.gr,przekroj.wk,k)*Math.cos(przekroj.kl)+(.25-t)*Math.sin(przekroj.kl)) - k*.003;
        wys[i] = pos.getY(i);
      }
      pos.setUsage(T.DynamicDrawUsage);
      geo.boundingSphere = new T.Sphere(new T.Vector3(),dl*.5+.4);
      e.name = k>0 ? "Hamulec górny" : "Hamulec dolny"; e.userData = { pos,baza,wys,ostatni:-1 }; ham.push(e); } }
  /* ---------- usterzenia ---------- */
  const Q = .12, uz = [-1, 1].map(s => u => { const q = poz(u); q.le = [q.le[0], q.le[1], s * u * Hb]; return q; }), usp = [0, .15, .3, .45, .6, .75, .9, .95, .98, 1], upi = [0, .15, .3, .45, .6, .75, .9, .95, .98, 1], chud = (fn, k) => u => { const q = fn(u); return { ...q, gr: q.gr * k }; }; mesh([[plat(upi, 0, .575, pio, 1), null, BI, Q], ...uz.map((f, i) => [plat(usp, 0, .585, f, 0, i ? 1 : -1), null, BI, Q])], lak); mesh([[plat([0, .5, .97], .565, .615, chud(pio, .7), 1), null, '#1b1d1f'], ...uz.map((f, i) => [plat([.01, .5, .97], .575, .625, chud(f, .7), 0, i ? 1 : -1), null, '#1b1d1f'])], mat); mesh([[loft([[-5.10, D.poziomy.y, .02, .02, 1], [-5.22, D.poziomy.y, .20, .12, 1], [-5.55, D.poziomy.y, .22, .13, 1], [-5.86, D.poziomy.y, .10, .07, 1], [-5.98, D.poziomy.y, .01, .01, 1]], 0, PI * 2, 20, 4), null, BI, F], [loft([[-3.95, .36, .02, .03, 1], [-4.5, .40, .07, .18, 1], [-5.05, .46, .11, .34, 1], [-5.4, .46, .10, .34, 1]], 0, PI * 2, 18, 4), null, BI, F]], lak);
  const sw = new T.Group(), zs = poz(0); sw.position.set(zs.le[0] - .60 * zs.c, D.poziomy.y, 0); sw.name = "Ster wysokości"; g.add(sw); const klT = new T.Group(); klT.name = 'Klapka trymera'; klT.position.set(-.235, .002, .42); sw.add(klT); mesh([[box(.085, .014, .46), mat4(-.045, 0, 0), '#2f9e4f'], [cyl(.004, .004, .08, 6), mat4(-.02, -.02, 0, 0, 0, .9), SZ]], mat, klT, false); { const m = mesh(uz.map((f, i) => [plat([.045, ...usp.slice(1)], .612, 1, f, 0, i ? 1 : -1), null, PO_, .13]), lak, sw); m.position.copy(sw.position).negate(); } const sk = new T.Group(), k0 = pio(0), k1 = pio(1), ka = new T.Vector3(k0.le[0] - .59 * k0.c, k0.le[1], 0), kb = new T.Vector3(k1.le[0] - .59 * k1.c, k1.le[1], 0), osK = kb.clone().sub(ka).normalize(); sk.position.copy(ka); sk.name = "Ster kierunku"; g.add(sk); { const m = mesh([[plat(upi, .603, 1, pio, 1), null, PO_, .13]], lak, sk); m.position.copy(ka).negate(); }
  /* ---------- podwozie: koło główne z hamulcem, przednie w owiewce, ogonowe na widelcu ---------- */
  const kolko = (r, w, x, y, bok) => { const k = new T.Group(); k.position.set(x, y, 0); g.add(k); const L_ = [[kolo(r, w, 32), null, '#17191a'], [cyl(r * .56, r * .56, w * .8, 22), mat4(0, 0, 0, PI / 2), '#c4c8c9'], [cyl(r * .16, r * .16, w * 1.25, 12), mat4(0, 0, 0, PI / 2), SZ]]; for (let i = 0; i < 5; i++) L_.push([cyl(r * .07, r * .07, w * .86, 8), mat4(Math.cos(i * 1.257) * r * .36, Math.sin(i * 1.257) * r * .36, 0, PI / 2), CI]); mesh(L_, mat, k); void bok; return k; }, kg = kolko(.2, .13, -.47, -.54), kp = kolko(.15, .09, 1.42, -.52), ko = kolko(.09, .05, -5.45, .03);
  mesh([[loft([[-.08, -.41, .04, .10, 1], [-.22, -.43, .22, .20, 1], [-.47, -.42, .27, .24, 1], [-.75, -.41, .20, .18, 1], [-1.05, -.36, .03, .06, 1]], 0, PI * 2, 22, 4), null, BI, F], [loft([[1.75, -.36, .03, .06, 1], [1.60, -.39, .15, .16, 1], [1.40, -.40, .18, .18, 1], [1.16, -.40, .12, .13, 1], [1.0, -.39, .02, .04, 1]], 0, PI * 2, 20, 4), null, BI, F], [loft([[-5.12, .14, .02, .05, 1], [-5.3, .12, .09, .14, 1], [-5.5, .13, .09, .13, 1], [-5.72, .17, .02, .05, 1]], 0, PI * 2, 16, 4), null, BI, F]], lak); mesh([...[-1, 1].map(z => [box(.035, .17, .010), mat4(-.47, -.46, z * .085), SZ]), ...[-1, 1].map(z => [box(.03, .15, .008), mat4(1.42, -.45, z * .062), SZ]), ...[-1, 1].map(z => [box(.02, .10, .006), mat4(-5.45, .065, z * .036), SZ]), [cyl(.075, .075, .012, 20), mat4(-.47, -.54, .078, PI / 2), '#8f9699']], mat);
  /* nitka na osłonie: rurka z przędzy rozpięta na punktach z rachunku, przylepiona paskiem taśmy do szkła. Wysokość szkła zdjęta z samej osłony, więc nitka na nim leży */
  const siat = (() => { const NX = 25, NZ = 25, X = [1.30, 1.92], Z = .26, q = new T.Mesh(loft([PO[2], PO[3], PO[4], G1], 0, PI, 80, 24), new T.MeshBasicMaterial({ side: T.DoubleSide })), rc = new T.Raycaster(), t = new Float32Array(NX * NZ); q.updateMatrixWorld(); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { rc.set(new T.Vector3(X[0] + (X[1] - X[0]) * i / (NX - 1), 2, -Z + 2 * Z * j / (NZ - 1)), new T.Vector3(0, -1, 0)); t[i * NZ + j] = rc.intersectObject(q, false)[0]?.point.y ?? .05; } return (x, z) => { const a = Math.max(0, Math.min(NX - 1.001, (x - X[0]) / (X[1] - X[0]) * (NX - 1))), b = Math.max(0, Math.min(NZ - 1.001, (z + Z) / (2 * Z) * (NZ - 1))), i = a | 0, j = b | 0, u = a - i, v = b - j; return (t[i * NZ + j] * (1 - v) + t[i * NZ + j + 1] * v) * (1 - u) + (t[(i + 1) * NZ + j] * (1 - v) + t[(i + 1) * NZ + j + 1] * v) * u; }; })();
  const nit = new Nitka(siat), NB = 5, wg = new T.BufferGeometry(), wp = new Float32Array(nit.p.length * NB * 3), wn = new Float32Array(wp.length); { const I = []; for (let i = 1; i < nit.p.length; i++) for (let j = 0; j < NB; j++) { const a = (i - 1) * NB + j, b = (i - 1) * NB + (j + 1) % NB; I.push(a, a + NB, b, b, a + NB, b + NB); } wg.setAttribute('position', new T.BufferAttribute(wp, 3)); wg.setAttribute('normal', new T.BufferAttribute(wn, 3)); wg.setIndex(I); const w = new T.Mesh(wg, std({ color: '#e8261f', emissive: '#7a0f0b', side: T.DoubleSide }, { key: 'puchw', gloss: 0, snow: 0, after: gieTeren })); w.frustumCulled = false; oslona.add(w); }
  const rysujNit = () => { const P = nit.p, n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1, sx = -tz / l, sz = tx / l, r = i === n - 1 ? .0008 : .00165; for (let j = 0; j < NB; j++) { const f = j / NB * 6.2832, c = Math.cos(f), s = Math.sin(f), k = (i * NB + j) * 3; wn[k] = sx * c; wn[k + 1] = s; wn[k + 2] = sz * c; wp[k] = P[i][0] + sx * c * r; wp[k + 1] = P[i][1] + s * r; wp[k + 2] = P[i][2] + sz * c * r; } } wg.attributes.position.needsUpdate = wg.attributes.normal.needsUpdate = true; }; rysujNit();
  { const pl = (x, w, l) => { const q = new T.PlaneGeometry(l, w, 6, 4); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Z = p.getZ(i); p.setXYZ(i, X, siat(X, Z) + .0026, Z); } q.computeVertexNormals(); return q; }; mesh([[pl(nit.x0 + .006, .034, .020), null, '#e9e7dc']], mat, oslona, false); }
  /* ---------- napisy ---------- */
  const rc = new T.Raycaster(), V3_ = (x, y, z) => new T.Vector3(x, y, z), posz = g.children.filter(q => q.material === lak); const napis = (t, w, h, kol, x, y, z, rx, ry, rz, cz_ = 104) => { const c = canvas(1024, 256), q = c.getContext('2d'); q.fillStyle = kol; q.font = `700 ${cz_ * 2}px Arial`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 512, 136, 980); const m = new T.Mesh(new T.PlaneGeometry(w, h, 20, 6), std({ map: tex(c, { clamp: true, an: 8 }), transparent: true, alphaTest: .25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { key: 'puchn', after: gieTeren })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.frustumCulled = false; g.add(m); /* folia przylega do poszycia: każdy wierzchołek rzucony na powierzchnię */ m.updateMatrix(); const P = m.geometry.attributes.position, N_ = V3_(0, 0, 1).applyQuaternion(m.quaternion), od = m.matrix.clone().invert(), v = V3_(0, 0, 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrix); rc.set(v.clone().addScaledVector(N_, .3), N_.clone().negate()); rc.far = .6; const t = rc.intersectObjects(posz, false)[0]; if (t) v.copy(t.point).addScaledVector(N_, .0035); v.applyMatrix4(od); P.setXYZ(i, v.x, v.y, v.z); } return m; };
  for (const z of [-1, 1]) { const y0 = z > 0 ? .021 : PI - .021; napis('SP-3050', 1.32, .33, '#15181a', -2.95, .225, z * .170, 0, y0, 0); napis('PUCHACZ', .62, .12, '#c8171c', -1.35, .02, z * .232, 0, z > 0 ? .13 : PI - .13, 0, 92); napis('AEROKLUB', .42, .08, '#26406e', -5.27, .86, z * .064, 0, z > 0 ? .02 : PI - .02, 0, 84); }
  { /* znaki na skrzydłach: od spodu po lewej, z wierzchu po prawej */ const f = skrz(-1), q = f(.62), wzn = R.wznios; napis('SP-3050', 2.5, .56, '#15181a', q.le[0] - .40 * q.c, q.le[1] - .058, q.le[2], PI / 2 + wzn, 0, -PI / 2 + PI); const h = skrz(1)(.62); napis('SP-3050', 2.5, .56, '#15181a', h.le[0] - .40 * h.c, h.le[1] + .112, h.le[2], -PI / 2 + wzn, 0, -PI / 2); }
  let czas = Math.random() * 200; const rozg = [0, 0]; const toczenie = podwozie([kg,kp,ko]); const bk = new T.Vector3(), dn = new T.Vector3(), gl = [0, 0, 0]; g.userData = { mech, toczenie, pilot: zaloga[0].p, /* z kabiny widać własne nogi i ręce, bez tułowia i głowy */ oczy(w) { zaloga[0].h.visible = zaloga[0].tul.visible = !w; for (const r of zaloga[0].re) r.u[0].visible = !w; /* bark i ramię są poza polem widzenia pilota */ szk.opacity = w ? .038 : .19; }, tyl: zaloga[1].p, oszk, tablica(d) { tablica(tx, d); tt.needsUpdate = true; }, nit, jasnosc(v) { tm.color.setScalar(v); },
    /* ugięcie końcówek [lewa, prawa] w metrach; model bez ugięcia ma wznios z postoju */
    ugnij(gi) { const q = g.quaternion; GIE.uSzP.value.copy(g.position); GIE.uSzR.value.set(0, 0, 1).applyQuaternion(q); GIE.uSzU.value.set(0, 1, 0).applyQuaternion(q); GIE.uSzG.value.set(gi[0], gi[1]); },
    /* st: rzeczywiste wychylenia sterów, d: kontakt kół, parametry lotu i czas */
    /* po uszkodzeniu końcówki lotka po tej stronie odpada */ uszkodz(u) { for (const l of lotki) l.q.visible = !(u && u[l.s > 0 ? 1 : 0]); },
    stery(st, d = {}) { czas += d.dt || 0; const bic = Math.min(1, (d.sep || 0) * .8 + (d.fl || 0)) /* lotki i ster telepią się w oderwanych strugach i przy flatterze */; klT.rotation.z = -st.trym * 1.1; /* klapka trymera odchyla się przeciwnie do steru, który ma wychylić */
      /* Czytelny środek zakresu, pełne wychylenie zgodne z danymi płatowca. */ const wz = v => v * (1 + .55 * (1 - Math.min(1, Math.abs(v))) ** 2), R2 = D.plat.lotka; for (const l of lotki) { const e = wz(l.s > 0 ? -st.lotki : st.lotki), a = e > 0 ? e * R2.dol : e * R2.gora; l.q.quaternion.setFromAxisAngle(l.os, a * l.s + bic * .05 * szum1(czas * 13, 60 + l.s * 3)); } /* ster wysokości pracuje w locie głównie w małym zakresie, więc ten zakres jest na modelu mocniej podkreślony; pełne wychylenie bez zmian */ const ew = Math.max(-1.15, Math.min(1.15, -st.ster + st.trym * .42)), e = Math.sign(ew) * Math.abs(ew) ** .6; sw.rotation.z = (e > 0 ? e * D.poziomy.dol : e * D.poziomy.gora); sk.quaternion.setFromAxisAngle(osK, wz(st.kier) * D.pionowy.wych); for (const h of ham) { const u = h.userData, w = Math.min(1,Math.max(0,st.ham));
        h.visible = w > .01;
        if (!h.visible || w === u.ostatni) continue;
        u.ostatni = w;
        for(let i=0;i<u.pos.count;i++) u.pos.setY(i,u.baza[i]+u.wys[i]*w);
        u.pos.needsUpdate = true; }
      drazki.forEach(q => { q.rotation.z = st.ster * .30; q.rotation.x = st.lotki * .32; }); dzw.forEach((q, i) => q.position.x = dzwX[i] - st.ham * .20); trD.position.x = 1.55 + st.trym * .09; ped.forEach(([a, b], i) => { const x = i ? .93 : 1.96; a.position.x = x - st.kier * .05; b.position.x = x + st.kier * .05;
        const nogi=zaloga[i].nogi;
        nogi[0].scale.x=1-st.kier*.05/.743;
        nogi[1].scale.x=1+st.kier*.05/.743; }); toczenie.krok(d, d.dt || 0);
      const pociagnij=mech.pociagniecie;
      zol[0].position.x=1.84-.087*pociagnij;
      zol[1].position.x=.64-.087*pociagnij;
      haki[0].rotation.z=-.94*mech.hak('wyciag');
      haki[1].rotation.z=-.94*mech.hak('hol');
      if (d.dt) { nit.krok(d.dt, d); rysujNit(); }
      const ce = [clampK((d.roll || 0) * -.75 - st.lotki * .22, .9), clampK(((d.n || 1) - 1) * -.10, .3)]; gl[0] += (ce[0] - gl[0]) * -Math.expm1(-5 * (d.dt ?? 0)); gl[1] += (ce[1] - gl[1]) * -Math.expm1(-9.75 * (d.dt ?? 0)); zaloga.forEach((z, i) => { if (!z.p.visible) return; /* każdy z załogi rozgląda się po swojemu: raz dłużej w bok, raz na przyrządy */ const ro = szum1(czas * .23, 70 + i * 9), rz = Math.abs(ro) > .32 ? ro * 1.1 : 0; rozg[i] += (rz - rozg[i]) * -Math.expm1(-3 * (d.dt ?? 0)); z.h.rotation.set((d.roll || 0) * -.12, gl[0] * (i ? .6 : 1) + rozg[i], gl[1] - .12 * Math.max(0, szum1(czas * .31, 90 + i * 5))); const q = drazki[i]; q.updateMatrix(); bk.set(z.x + .20, .195, .20); dn.set(-.015, .36, .01).applyMatrix4(q.matrix); ramie(z.re[0], bk, dn); z.re[0].d.quaternion.copy(q.quaternion); bk.z = -.20; dn.set(dzwX[i] - st.ham * .20, .02, -.235);
        if(i===0) dn.lerp(zol[0].position,pociagnij);
        ramie(z.re[1], bk, dn); });
    } };
  g.userData.stery({ ster: 0, lotki: 0, kier: 0, ham: 0, trym: 0 }); return g;
}
const clampK = (v, m) => v < -m ? -m : v > m ? m : v;
