// Wspólne narzędzia: wczytywanie plików, jakość, uniformy świata i łatka materiałów (latarnie, mokro, śnieg, cienie przy ścianach)
import * as T from 'three';
export { T };
export const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const progress = { total: 0, done: 0, cb: null };
const tick = p => { progress.total++; p.finally(() => { progress.done++; progress.cb?.(progress.done / progress.total); }); return p; };
async function gz(url) { const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać ' + url); const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }
export const loadJSON = url => tick(gz(url).then(b => JSON.parse(new TextDecoder().decode(b))));
export const loadBin = url => tick(gz(url).then(buf => { const hl = new DataView(buf).getUint32(0, true); return { buf, at: 4 + hl, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) }; }));
/* kafel miasta: nagłówek + mapa światła (WebP) i nawierzchni rozpakowane do tablic */
export async function loadTile(url, n) {
  const buf = await gz(url), hl = new DataView(buf).getUint32(0, true), bin = { buf, at: 4 + hl, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) }, [lo, ll] = bin.head.light, [so, sl] = bin.head.surf;
  const ids = new Uint8Array(await new Response(new Blob([new Uint8Array(buf, bin.at + so, sl)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), im = new Image(), u = URL.createObjectURL(new Blob([new Uint8Array(buf, bin.at + lo, ll)], { type: 'image/webp' })); im.src = u; await im.decode(); URL.revokeObjectURL(u);
  const c = canvas(n), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const light = new Uint8Array(x.getImageData(0, 0, n, n).data.buffer); c.width = c.height = 1; return { bin, ids, light };
}
export const loadImg = (url, w, h) => tick((async () => { const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać ' + url); const im = new Image(); im.src = URL.createObjectURL(await r.blob()); await im.decode(); if (!w) return im; const c = canvas(w, h || w); c.getContext('2d').drawImage(im, 0, 0, w, h || w); return c; })());
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tex(img, o = {}) { const t = new T.Texture(img); t.colorSpace = o.linear ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = o.an || 4; if (o.noFlip) t.flipY = false; if (o.nearest) { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; } t.needsUpdate = true; return t; }
export function arrayTex(cs, linear, an = 8) { const s = cs[0].width, d = new Uint8Array(s * s * 4 * cs.length); cs.forEach((c, i) => d.set(c.getContext('2d').getImageData(0, 0, s, s).data, s * s * 4 * i)); const t = new T.DataArrayTexture(d, s, s, cs.length); t.format = T.RGBAFormat; t.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; }

export const U = { // wspólne dla wszystkich materiałów
  uTime: { value: 0 }, uWet: { value: 0 }, uSnow: { value: 0 }, uLamp: { value: 0 }, uNight: { value: 0 }, uLight: { value: null }, uB: { value: new T.Vector4() }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color() }, uWind: { value: 1 }, uSurf: { value: null }, uCam: { value: new T.Vector3() },
};
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.7)*.15+vn(p*8.3)*.1; }`;
/* Dokłada do materiału standardowego: światło latarni z mapy, zaciemnienie przy budynkach, mokrą nawierzchnię i śnieg.
   o.vert / o.frag / o.color / o.rough / o.emis: dodatkowe fragmenty GLSL; o.snow: ile śniegu (0..1); o.wet: podatność na wodę */
export function patch(m, o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform float uTime,uWind; ${o.vhead || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.vnormal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.); vec3 qn=objectNormal;
        #ifdef USE_INSTANCING
          q=instanceMatrix*q; qn=mat3(instanceMatrix)*qn;
        #endif
        vW=(modelMatrix*q).xyz; vWN=normalize(mat3(modelMatrix)*qn); ${o.vworld || ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform float uTime,uWet,uSnow,uLamp,uNight; uniform sampler2D uLight; uniform vec4 uB; uniform vec3 uSun,uSunC; ${NOISE} ${o.fhead || ''}`)
      .replace('#include <map_fragment>', `${o.map ?? '#include <map_fragment>'}
        vec2 lu=(vW.xz-uB.xy)/uB.zw; vec3 lm=texture2D(uLight,lu).rgb; float sn=0.;
        ${o.color || ''}
        ${o.snow === 0 ? '' : `{ float up=smoothstep(.35,.8,vWN.y); sn=uSnow*up*${(o.snow ?? 1).toFixed(2)}*smoothstep(.0,.35,uSnow*1.1-.35*vn(vW.xz*1.7)*(1.-uSnow)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.86,.92)*(.92+.08*vn(vW.xz*9.)),sn*.94); }`}`)
      .replace('#include <roughnessmap_fragment>', `${o.roughMap ?? '#include <roughnessmap_fragment>'}
        ${o.wet === 0 ? '' : `{ float up=max(vWN.y,.25), w=uWet*${(o.wet ?? .6).toFixed(2)}*up*(1.-sn); diffuseColor.rgb*=1.-.42*w; roughnessFactor=mix(roughnessFactor,.22,w*.75); ${o.puddle ? 'float pd=smoothstep(.56,.66,fbm(vW.xz*.16+4.)+uWet*.1)*smoothstep(.3,.9,uWet)*(1.-sn); roughnessFactor=mix(roughnessFactor,.03,pd); diffuseColor.rgb*=1.-.45*pd; vPd=pd;' : ''} }`}
        roughnessFactor=mix(roughnessFactor,.9,sn);`)
      .replace('#include <normal_fragment_maps>', `${o.normal ?? '#include <normal_fragment_maps>'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float hh=max(vW.y,0.); float side=.45+.55*clamp(vWN.y,0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*lm.r*uLamp*vec3(1.,.74,.44)*side*exp(-hh*.16)*(vWN.y<-.5?.1:1.); }
        ${o.emis || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float ao=${o.ao ?? '1.-lm.g*.55'}; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; ${o.light || ''} }`);
    if (o.puddle) s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat vPd=0.;');
    o.after?.(s);
  };
  m.customProgramCacheKey = () => 'p' + (o.key || JSON.stringify([o.vert, o.color, o.snow, o.wet, o.emis, o.map]));
  return m;
}
export const std = (o, p) => patch(new T.MeshStandardMaterial(o), p);
/* scalanie prostych brył z kolorem w wierzchołkach */
export function build(list) { // [geometria, macierz|null, kolor]
  const P = [], N = [], C = [], I = []; let b = 0; const c = new T.Color();
  for (let [g, m, col, e = 0] of list) { g = g.clone(); if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal; c.set(col); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b, e); } if (g.index) for (const i of g.index.array) I.push(i + b); else for (let i = 0; i < p.count; i++) I.push(i + b); b += p.count; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}
export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export const colMat = (o = {}, p = {}) => std({ roughness: .7, ...o }, { key: 'col' + (p.key || ''), vhead: 'attribute vec4 aCol; varying vec4 vCol;' + (p.vhead || ''), vert: 'vCol=aCol;' + (p.vert || ''), fhead: 'varying vec4 vCol;' + (p.fhead || ''), color: 'diffuseColor.rgb*=vCol.rgb;' + (p.color || ''), emis: p.emis || 'totalEmissiveRadiance+=vCol.rgb*vCol.a*uLamp*6.;', ...(p.rest || {}) });
