// Ukształtowanie terenu. Cała logika gry (kolizje, ruch, budynki) liczy się na płaskiej mapie; prawdziwa wysokość gruntu dochodzi dopiero przy rysowaniu,
// tak samo dla każdego materiału: wierzchołek w punkcie (x, z) podnosi się o wysokość terenu w tym punkcie. Dzięki temu nic nie odkleja się od podłoża.
import { T, U, clamp } from './core.js';
export const D = { nx: 2, nz: 2, x: 0, z: 0, g: 40, h: new Float32Array(4) };
const at = (i, j) => D.h[clamp(j, 0, D.nz - 1) * D.nx + clamp(i, 0, D.nx - 1)];
/* wysokość jest liniowa w trójkątach siatki: oczko podzielone przekątną x − z = const */
function relM(x, z) { const X = clamp((x - D.x) / D.g, 0, D.nx - 1.0001), Z = clamp((z - D.z) / D.g, 0, D.nz - 1.0001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, a = at(i, j), c = at(i + 1, j + 1), b = u >= v ? at(i + 1, j) : at(i, j + 1); return u >= v ? a + u * (b - a) + v * (c - b) : a + v * (b - a) + u * (c - b); }
/* okolica poza miastem: wysokości co 200 m. Przy granicy miasta przechodzą łagodnie w jego dokładną siatkę. Cieniowanie miasta o nich nie wie, rysuje je tylko okolice.js */
export const OK = { nx: 0, nz: 0, x: 0, z: 0, g: 200, h: null, b: null };
export function setOkolice({ buf, at: o, head: h }, b) { const q = new Int16Array(buf.slice(o, o + h.nx * h.nz * 2)), H = new Float32Array(q.length); for (let i = 0; i < q.length; i++) H[i] = q[i] / 10; Object.assign(OK, h, { h: H, b }); const x = new T.DataTexture(H, h.nx, h.nz, T.RedFormat, T.FloatType); x.needsUpdate = true; U.uOk.value = x; U.uOkB.value.set(h.x, h.z, h.g, 1); U.uOkR.value.set(...b); }
export function relH(x, z) {
  const b = OK.b; if (!b || x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return relM(x, z); const d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])), X = clamp((x - OK.x) / OK.g, 0, OK.nx - 1.001), Z = clamp((z - OK.z) / OK.g, 0, OK.nz - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * OK.nx + i, H = OK.h; const e = (u >= v ? H[k] + u * (H[k + 1] - H[k]) + v * (H[k + OK.nx + 1] - H[k + 1]) : H[k] + v * (H[k + OK.nx] - H[k]) + u * (H[k + OK.nx + 1] - H[k + OK.nx])); const t = clamp(d / 1600, 0, 1), w = t * t * (3 - 2 * t); return relM(x, z) * (1 - w) + e * w;
}
/* spadek wzdłuż kierunku (dx, dz), wygładzony na odcinku 2r */
export const grade = (x, z, dx, dz, r = 4) => (relH(x + dx * r, z + dz * r) - relH(x - dx * r, z - dz * r)) / (2 * r);
export function setRelief({ buf, at: o, head: h }) {
  const n = h.nx * h.nz, q = new Int16Array(buf.slice(o, o + n * 2)), H = new Float32Array(n), t = new Float32Array(n * 8); for (let j = 0; j < h.nz; j++) { let s = 0; for (let i = 0; i < h.nx; i++) H[j * h.nx + i] = (s = (s + q[j * h.nx + i] << 16 >> 16)) / 100; }
  Object.assign(D, { nx: h.nx, nz: h.nz, x: h.x, z: h.z, g: h.g, h: H });
  // Górna połowa tekstury: cztery narożniki komórki w jednym tekselu.
  // Dolna: oryginalne gradienty dla normalnych nawierzchni.
  for (let j = 0; j < h.nz; j++) for (let i = 0; i < h.nx; i++) {
    const k = (j*h.nx+i)*4;
    t[k] = at(i,j);
    t[k+1] = at(i+1,j);
    t[k+2] = at(i,j+1);
    t[k+3] = at(i+1,j+1);
    t[4*n+k+1] = (at(i+1,j)-at(i-1,j))/(2*h.g);
    t[4*n+k+2] = (at(i,j+1)-at(i,j-1))/(2*h.g);
  }
  const x = new T.DataTexture(t, h.nx, h.nz*2, T.RGBAFormat, T.FloatType); x.needsUpdate = true; U.uRel.value = x; U.uRelB.value.set(h.x, h.z, h.g, 0);
}
/* ---------- cieniowanie: wspólne fragmenty wszystkich materiałów ---------- */
export const RGLSL = `
uniform highp sampler2D uRel,uOk; uniform highp vec4 uRelB,uOkB,uOkR;
ivec2 relRozmiar(){
  ivec2 n=textureSize(uRel,0);
  return ivec2(n.x,n.y/2);
}
float relM(highp vec2 p){
  ivec2 m=relRozmiar()-1;
  highp vec2 q=clamp((p-uRelB.xy)/uRelB.z,vec2(0.),vec2(m));
  ivec2 i=min(ivec2(q),m-1);
  highp vec2 f=q-vec2(i);
  highp vec4 h=texelFetch(uRel,i,0);
  if(f.x>=f.y) return h.x+f.x*(h.y-h.x)+f.y*(h.w-h.y);
  return h.x+f.y*(h.z-h.x)+f.x*(h.w-h.z);
}
// Poza granicą miasta: wysokości co 200 m, przy granicy przejście na odcinku 1,6 km, tak samo jak relH w JS.
float relO(highp vec2 p, float a, highp float d){
  ivec2 m=textureSize(uOk,0)-1; highp vec2 q=clamp((p-uOkB.xy)/uOkB.z,vec2(0.),vec2(m)-.001); ivec2 i=ivec2(q); highp vec2 f=q-vec2(i);
  highp float h0=texelFetch(uOk,i,0).r, h3=texelFetch(uOk,i+1,0).r, h1=f.x>=f.y?texelFetch(uOk,i+ivec2(1,0),0).r:texelFetch(uOk,i+ivec2(0,1),0).r;
  highp float e=f.x>=f.y?h0+f.x*(h1-h0)+f.y*(h3-h1):h0+f.y*(h1-h0)+f.x*(h3-h1); return mix(a,e,smoothstep(0.,1600.,d));
}
float relH(highp vec2 p){ float a=relM(p); if(uOkB.w<.5) return a; highp float d=length(max(max(uOkR.xy-p,p-uOkR.zw),vec2(0.))); return d>0.?relO(p,a,d):a; }
vec2 relG(highp vec2 p){ if(uOkB.w>.5&&(p.x<uOkR.x||p.y<uOkR.y||p.x>uOkR.z||p.y>uOkR.w)){ return vec2(relH(p+vec2(60.,0.))-relH(p-vec2(60.,0.)),relH(p+vec2(0.,60.))-relH(p-vec2(0.,60.)))/120.; }  ivec2 m=relRozmiar()-1; highp vec2 q=clamp((p-uRelB.xy)/uRelB.z,vec2(0.),vec2(m)); ivec2 i=min(ivec2(q),m-1); vec2 f=q-vec2(i); i.y+=m.y+1; return mix(mix(texelFetch(uRel,i,0).yz,texelFetch(uRel,i+ivec2(1,0),0).yz,f.x),mix(texelFetch(uRel,i+ivec2(0,1),0).yz,texelFetch(uRel,i+1,0).yz,f.x),f.y); }
`;
const C = T.ShaderChunk; C.common += '\n#ifdef USE_RELIEF' + RGLSL + '#endif\n';
C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', 'float rdy=relH((modelMatrix*mvPosition).xz); mvPosition = modelViewMatrix * mvPosition; mvPosition.xyz+=viewMatrix[1].xyz*rdy;');
C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition; worldPosition.y+=rdy;');
if (!C.project_vertex.includes('rdy') || !C.worldpos_vertex.includes('rdy')) throw new Error('Nieznana wersja biblioteki 3D');
export const relU = s => { s.uniforms.uRel = U.uRel; s.uniforms.uRelB = U.uRelB; s.uniforms.uOk = U.uOk; s.uniforms.uOkB = U.uOkB; s.uniforms.uOkR = U.uOkR; s.vertexShader = '#define USE_RELIEF\n' + s.vertexShader; };
/* materiały bez własnej łatki dostają mapę wysokości automatycznie; łatki z core.js i cienie wołają relU same */
T.Material.prototype.onBeforeCompile = function (s) { relU(s); };
/* odrzucanie niewidocznych siatek musi znać prawdziwą wysokość */
const is = T.Frustum.prototype.intersectsSphere, S0 = new T.Sphere(); T.Frustum.prototype.intersectsSphere = function (s) { S0.center.copy(s.center); S0.center.y += relH(s.center.x, s.center.z); S0.radius = s.radius * 1.05 + (s.radius > 500 ? 45 : s.radius > 90 ? 9 : 1); return is.call(this, S0); };
/* schowane gałęzie sceny nie są przeliczane; po odsłonięciu cała gałąź liczy się od nowa */
{ const u = T.Object3D.prototype.updateMatrixWorld; T.Object3D.prototype.updateMatrixWorld = function (f) { if (!this.visible && this.parent) { this.zalegla = true; return; } if (this.zalegla) { this.zalegla = false; f = true; } u.call(this, f); }; }
/* ---------- krojenie siatek wzdłuż oczek, żeby płaskie trójkąty leżały dokładnie na terenie ---------- */
/* drapeK robi to samo co drape, ale oddaje sterowanie co kilka tysięcy trójkątów, żeby duży kafel nie zatrzymał klatki */
export function drape(g, ox, oz) { const k = drapeK(g, ox, oz); let q; while (!(q = k.next()).done); return q.value; }
export function* drapeK(g, ox = 0, oz = 0) {
  if (!g.index) { const n = g.attributes.position.count; g.setIndex(new T.BufferAttribute(new Uint32Array(n).map((_, i) => i), 1)); }
  const P = g.attributes.position, I = g.index.array, G = D.g, X = ox - D.x, Z = oz - D.z, names = Object.keys(g.attributes), as = names.map(k => g.attributes[k]), n0 = P.count, add = as.map(() => []), out = []; let n = n0, cut = 0;
  const px = P.array, get = (k, v, c) => { const a = as[k], s = a.itemSize; return v < n0 ? a.array[v * s + c] : add[k][(v - n0) * s + c]; }, F = [v => (get(ip, v, 0) + X) / G, v => (get(ip, v, 2) + Z) / G, v => (get(ip, v, 0) + X - get(ip, v, 2) - Z) / G], ip = names.indexOf('position');
  const mid = (a, b, t) => { for (let k = 0; k < as.length; k++) { const s = as[k].itemSize; for (let c = 0; c < s; c++) { const p = get(k, a, c), q = get(k, b, c); add[k].push(p + (q - p) * t); } } return n++; };
  const split = (poly, f, L) => { /* podział wypukłego wielokąta prostą f = L */ const A = [], B = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], u = f(a) - L, v = f(b) - L; if (u <= 1e-6) A.push(a); if (u >= -1e-6) B.push(a); if (u < -1e-6 && v > 1e-6 || u > 1e-6 && v < -1e-6) { const m = a < b ? mid(a, b, u / (u - v)) : mid(b, a, v / (v - u)); A.push(m); B.push(m); } } return [A, B]; };
  for (let i = 0; i < I.length; i += 3) {
    if (i % 2250 === 2247) yield; const a = I[i], b = I[i + 1], c = I[i + 2]; if (a === b || b === c) continue; const xa = (px[a * 3] + X) / G, za = (px[a * 3 + 2] + Z) / G, xb = (px[b * 3] + X) / G, zb = (px[b * 3 + 2] + Z) / G, xc = (px[c * 3] + X) / G, zc = (px[c * 3 + 2] + Z) / G; let polys = null;
    for (let k = 0; k < 3; k++) { const u = k === 0 ? xa : k === 1 ? za : xa - za, v = k === 0 ? xb : k === 1 ? zb : xb - zb, w = k === 0 ? xc : k === 1 ? zc : xc - zc, lo = Math.floor(Math.min(u, v, w) + 1e-5) + 1, hi = Math.ceil(Math.max(u, v, w) - 1e-5) - 1; if (lo > hi) continue; polys ||= [[a, b, c]]; for (let L = lo; L <= hi; L++) { const nx = []; for (const p of polys) { const [A, B] = split(p, F[k], L); if (A.length > 2) nx.push(A); if (B.length > 2) nx.push(B); } polys = nx; } }
    if (!polys) { out.push(a, b, c); continue; } cut++; for (const p of polys) for (let k = 2; k < p.length; k++) out.push(p[0], p[k - 1], p[k]);
  }
  if (!cut) return g; for (let k = 0; k < as.length; k++) { const a = as[k], A = new a.array.constructor(n * a.itemSize); A.set(a.array.subarray(0, n0 * a.itemSize)); A.set(add[k], n0 * a.itemSize); g.setAttribute(names[k], new T.BufferAttribute(A, a.itemSize, a.normalized)); }
  g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); return g;
}
