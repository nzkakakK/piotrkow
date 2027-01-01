// Wspólne narzędzia: wczytywanie plików, jakość, uniformy świata i łatka materiałów (latarnie, mokro, śnieg, cienie przy ścianach)
import * as T from 'three';
import { BLASK } from './powloka.js';
export { T };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
export const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const progress = { total: 0, done: 0, cb: null };
const tick = p => { progress.total++; p.finally(() => { progress.done++; progress.cb?.(progress.done / progress.total); }); return p; };
export async function gz(url) { const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać ' + url); const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }
export const loadJSON = url => tick(gz(url).then(b => JSON.parse(new TextDecoder().decode(b))));
export const loadBin = url => tick(gz(url).then(buf => { const hl = new DataView(buf).getUint32(0, true); return { buf, at: 4 + hl, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) }; }));
/* kafel miasta: nagłówek + mapa światła (WebP) i nawierzchni rozpakowane do tablic */
export async function loadTile(url, n) {
  const buf = await gz(url), hl = new DataView(buf).getUint32(0, true), bin = { buf, at: 4 + hl, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) }, [lo, ll] = bin.head.light, [so, sl] = bin.head.surf;
  const ids = new Uint8Array(await new Response(new Blob([new Uint8Array(buf, bin.at + so, sl)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), im = new Image(), u = URL.createObjectURL(new Blob([new Uint8Array(buf, bin.at + lo, ll)], { type: 'image/webp' })); im.src = u; await im.decode(); URL.revokeObjectURL(u);
  const c = canvas(n), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const light = new Uint8Array(x.getImageData(0, 0, n, n).data.buffer); c.width = c.height = 1; const lk = bin.head.lak; let lak = null; if (lk) { const q = new Uint8Array(await new Response(new Blob([new Uint8Array(buf, bin.at + lk[0], lk[1])]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), m = q.length / 2; lak = new Uint8Array(q.length); for (let i = 0; i < m; i++) { lak[i * 2] = q[i]; lak[i * 2 + 1] = q[m + i]; } } return { bin, ids, light, lak };
}
export const loadImg = (url, w, h) => tick((async () => { const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać ' + url); const im = new Image(); im.src = URL.createObjectURL(await r.blob()); await im.decode(); if (!w) return im; const c = canvas(w, h || w); c.getContext('2d').drawImage(im, 0, 0, w, h || w); return c; })());
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tex(img, o = {}) { const t = new T.Texture(img); t.colorSpace = o.linear ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = o.an || 4; if (o.noFlip) t.flipY = false; if (o.nearest) { t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; } t.needsUpdate = true; return t; }
export function arrayTex(cs, linear, an = 8) { const s = cs[0].width, d = new Uint8Array(s * s * 4 * cs.length); cs.forEach((c, i) => d.set(c.getContext('2d').getImageData(0, 0, s, s).data, s * s * 4 * i)); const t = new T.DataArrayTexture(d, s, s, cs.length); t.format = T.RGBAFormat; t.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.NearestFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; }

/* Oba kierunkowe źródła opisują jedno słońce. Drugie dostarcza tylko mapę
   odległych cieni. Ten sam wynik oświetla powierzchnię i słoneczny refleks. */
const oswietlenie = T.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= [^\n]*getShadow\( directionalShadowMap\[ i \][^\n]*;/,
  `#if UNROLLED_LOOP_INDEX == 0
    if ( directLight.visible && receiveShadow ) {
      float udzialDali = 0.;
      #if NUM_DIR_LIGHT_SHADOWS > 1
        vec2 brzeg = abs( vDirectionalShadowCoord[ 0 ].xy - .5 );
        udzialDali = smoothstep( .42, .495, max( brzeg.x, brzeg.y ) );
      #endif
      if ( udzialDali < 1. ) widokSlonca = getShadow( directionalShadowMap[ 0 ],
        directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity,
        directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 0 ] );
      #if NUM_DIR_LIGHT_SHADOWS > 1
        if ( udzialDali > 0. ) {
          DirectionalLightShadow daleki = directionalLightShadows[ 1 ];
          vec2 b = abs( vDirectionalShadowCoord[ 1 ].xy - .5 );
          float skraj = smoothstep( .405, .495, max( b.x, b.y ) );
          float dal = 1.;
          if ( skraj < 1. ) dal = mix( getShadow( directionalShadowMap[ 1 ], daleki.shadowMapSize,
            daleki.shadowIntensity, daleki.shadowBias, daleki.shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., skraj );
          widokSlonca = mix( widokSlonca, dal, udzialDali );
        }
      #else
        vec2 brzeg = abs( vDirectionalShadowCoord[ 0 ].xy - .5 );
        widokSlonca = mix( widokSlonca, 1., smoothstep( .42, .495, max( brzeg.x, brzeg.y ) ) );
      #endif
      directLight.color *= widokSlonca;
    }
  #elif UNROLLED_LOOP_INDEX == 1
    directLight.color = vec3( 0. );
  #else
    $&
  #endif`);
if (oswietlenie === T.ShaderChunk.lights_fragment_begin) console.warn('Zmienił się kod cieni Three.js');
/* cień słońca z bliska: przy styku ostry, a rzucany z wysoka (korony, dachy) miękki jak w naturze. Najpierw kilka próbek na szerokim kole: gdy wszystkie w słońcu albo wszystkie w cieniu, na tym koniec.
   Mapa cieni pozwala tylko porównywać, więc odległość tego, co zasłania, poznaje się po drugim porównaniu, przesuniętym o 2,2 m ku słońcu. Promień < .1 oznacza to światło i mówi, ile mapy przypada na metr */
{ const C = T.ShaderChunk, k = C.shadowmap_pars_fragment, i = k.indexOf('float getShadow( sampler2DShadow'), a = 'if ( frustumTest ) {', j = k.indexOf(a, i); if (i < 0 || j < 0) console.warn('miękki cień: zmienił się kod three.js'); else C.shadowmap_pars_fragment = k.slice(0, j) + `if ( frustumTest && shadowRadius < .1 ) {
      // Stały układ próbek w mapie cienia. Ruch kamery nie losuje filtra na nowo.
      vec2 u = shadowCoord.xy, texel = 1. / shadowMapSize;
      float z = shadowCoord.z, zf = z - ${(2.2 / 519).toFixed(6)};
      // Na obrzeżu kadru głębokość wzdłuż osi widoku maleje przy samym
      // obrocie kamery. Miękkość cienia zależy od odległości od obserwatora.
      #ifdef LAMBERT
        float blisko = smoothstep( 1./54., 1./36., inversesqrt( dot( vViewPosition, vViewPosition ) ) );
      #else
        float blisko = smoothstep( 1./54., 1./36., gl_FragCoord.w );
      #endif
      vec2 promien = mix( texel * 1.1, vec2(.17 * shadowRadius), blisko );
      float a = texture( shadowMap, vec3( u, z ) );
      for ( int i = 0; i < 5; i ++ ) {
        float t = float( i ) * 1.256637;
        a += texture( shadowMap, vec3( u + vec2( cos( t ), sin( t ) ) * promien, z ) );
      }
      shadow = a / 6.;
      if ( blisko > 0. && a < 6. ) {
        float b = 0.;
        for ( int i = 0; i < 11; i ++ ) b += texture( shadowMap, vec3( u + vogelDiskSample( i, 11, .31 ) * promien, zf ) );
        float kontakt = 1.;
        if ( b > 0. ) {
          float n = 0., f = 0.;
          for ( int i = 0; i < 4; i ++ ) {
            vec2 q = u + ( vec2( float( i & 1 ), float( i >> 1 ) ) - .5 ) * texel * 1.5;
            n += texture( shadowMap, vec3( q, z ) );
            f += texture( shadowMap, vec3( q, zf ) );
          }
          kontakt = min( 1., (n + .025) / (f + .025) );
        }
        shadow = mix( shadow, b / 11. * kontakt, blisko * smoothstep(0., .45, 6. - a) );
      }
    } else ` + k.slice(j).replace('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', 'float phi = .71;'); }
export const U = { // wspólne dla wszystkich materiałów
  uTime: { value: 0 }, uPr: { value: 0 }, uDr: { value: null }, uSl: { value: null }, uSlC: { value: new T.Vector4(0, 0, 1, 0) }, uFa: { value: null }, uFaC: { value: new T.Vector4() }, uUnd: { value: 0 }, uWet: { value: 0 }, uSnow: { value: 0 }, uLamp: { value: 0 }, uNight: { value: 0 }, uLight: { value: null }, uB: { value: new T.Vector4() }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color() }, uWind: { value: 1 }, uSurf: { value: null }, uCam: { value: new T.Vector3() }, uCamR: { value: new T.Vector3() }, uRel: { value: null }, uRelB: { value: new T.Vector4(0, 0, 1, 0) },
  uAuto: { value: new T.Vector4() }, uGr: { value: new T.Vector4() }, /* gracz: korony drzew między nim a kamerą są wycinane */ uFh: { value: null }, uMd: { value: null }, uMn: { value: null }, uNeon: { value: null }, uNeB: { value: new T.Vector4(0, 0, 1, 0) }, uNeK: { value: 0 }, uEnv: { value: null }, uEnvK: { value: 0 }, uEnvP: { value: new T.Vector3() }, uEnv2: { value: null }, uEnvM: { value: 1 }, uEnvP2: { value: new T.Vector3() }, uEnvC: { value: new T.Vector3() }, uHor: { value: new T.Color() }, uTop: { value: new T.Color() }, uHaze: { value: new T.Color() }, uGlow: { value: new T.Color() }, uFog: { value: new T.Vector2(.001, 1) },
};
/* szum z małej tekstury zamiast liczenia w shaderze: jeden odczyt na próbkę (kratka 32 jednostki; R = kilka oktaw, G = jedna oktawa) */
U.uNz = { value: (() => {
  const n = 128, d = new Uint8Array(n * n * 4), h = (i, j, m, s) => { const v = Math.sin((((i % m) + m) % m) * 127.1 + (((j % m) + m) % m) * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const v = (x, y, m, s) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return lerp(lerp(h(i, j, m, s), h(i + 1, j, m, s), a), lerp(h(i, j + 1, m, s), h(i + 1, j + 1, m, s), a), b); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / 4, y = j / 4, k = (j * n + i) * 4, a = v(x, y, 32, 1); d[k] = 255 * (a * .55 + v(x * 2, y * 2, 64, 2) * .3 + v(x * 4 + .5, y * 4 + .5, 128, 3) * .15); d[k + 1] = 255 * a; d[k + 3] = 255; }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})() };
export const pustyKub = new T.WebGLCubeRenderTarget(2).texture; U.uEnv.value = U.uEnv2.value = pustyKub;
export const NOISE = `
uniform sampler2D uNz;
float hcal(float x, float y, float s){ uint h=uint(int(x)+4096)*374761393u+uint(int(y)+64)*668265263u+uint(int(s))*2246822519u; h=(h^(h>>13u))*1274126177u; return (float((h^(h>>16u))&4095u)+.5)/4096.; } /* całkowity skrót: na każdej karcie i w JS ta sama liczba */
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ return texture2D(uNz,p/32.).g; }
float fbm(vec2 p){ return texture2D(uNz,p/32.).r; }
/* wersja do wnętrza warunków: bez niej kompilator na Windows liczy obie strony każdego warunku */
float vn0(vec2 p){ return textureLod(uNz,p/32.,0.).g; }`;
/* mgła warstwowa: bliżej kolor zamglenia, dalej kolor horyzontu, pod słońce poświata; wspólna dla wszystkich materiałów */
/* uUnd > 0: kamera pod wodą, wartość to jasność dnia */
export const HAZE = `
uniform float uUnd;
vec3 haze(vec3 c, vec3 w){
  vec3 V=w-uCam;
  float d=length(V);
  if(uUnd<=0. && d<=25.) return c;
  V/=max(d,.001);
  if(uUnd>0.){
    float k=clamp(V.y*.55+.42,0.,1.);
    vec3 m=mix(vec3(.012,.04,.034),vec3(.085,.24,.185),k*k)*uUnd;
    m*=1.+.5*smoothstep(.45,.9,vn(V.xz/(abs(V.y)+.35)*5.+uTime*.15))*max(V.y,0.);
    return mix(c*exp(-d*vec3(.16,.05,.08)),m,1.-exp(-d*.135));
  }
  // Zamglenie zależy od średniej wysokości drogi światła nad terenem.
  // Gdy patrzymy z góry, ulice pozostają w gęstszej warstwie powietrza.
  float wysokosc=max(0.,(uCam.y+w.y)*.5);
  float gestosc=1.-.76*smoothstep(8.,120.,wysokosc);
  float f=1.-exp(-(d-25.)*uFog.x*gestosc);
  float slonce=clamp(dot(V,uSun),0.,1.);
  float s2=slonce*slonce;
  vec3 h=mix(uHaze,uHor,smoothstep(.26,.94,f));
  h=mix(h,uTop,.28*smoothstep(.02,.58,V.y));
  // Rozproszenie do przodu przy niskim słońcu, chłodniejszy cień po przeciwnej stronie.
  h+=uGlow*(s2*s2*slonce)*(.42+.58*f);
  return mix(c,h,f*uFog.y);
}`;
/* Lekki materiał gry: zwykły Lambert, a do niego światło latarni z mapy, cień przy ścianach, mokro, śnieg, mgła i (opcjonalnie) płaski odblask nieba.
   o.vert / o.map / o.color / o.emis / o.normal: dodatkowe fragmenty GLSL; o.snow, o.wet: podatność 0..1; o.gloss: siła odblasku (liczba albo wyrażenie GLSL) */
/* materiały nieruchome, które na PC dostają drobną fakturę: [siła barwy, siła nierówności] */
const FAKT = { ground: [1, 1], bld: [.8, .8], obj: [.7, .7], conc: [.8, .8], front: [.8, .8], gex: [.4, .3], stp: [.8, .8], plac: [.8, .8], twp: [.8, .8], kme: [.7, .6], mce: [.6, .5], tree: [.8, .9] };
/* Dane kadru (kamera, słońce, mgła, pora dnia, światła) leżą w jednym buforze wspólnym dla wszystkich programów. Wcześniej szły osobno do każdego z ok. 80 programów: ponad tysiąc poleceń na klatkę */
const RAM = [['vec3', 'uCam'], ['float', 'uTime'], ['vec3', 'uSun'], ['float', 'uWet'], ['vec3', 'uSunC'], ['float', 'uSnow'], ['vec3', 'uHor'], ['float', 'uLamp'], ['vec3', 'uTop'], ['float', 'uNight'], ['vec3', 'uHaze'], ['float', 'uWind'], ['vec3', 'uGlow'], ['float', 'uUnd'], ['vec4', 'uB'], ['vec4', 'uGr'], ['vec2', 'uFog'], ['vec2', 'uRezerwa']], RAMS = new Set(RAM.map(q => q[1])), NSW = 12;
const RAMKA = '\nlayout(std140) uniform RAMKA { ' + RAM.map(([t, n]) => `highp ${t} ${n};`).join(' ') + ` highp vec4 uSw[${NSW}]; };\n`;
const bezRamki = s => s.replace(/uniform\s+((?:highp|mediump|lowp)\s+)?(float|vec2|vec3|vec4)\s+([^;{}()]+);/g, (c, p, t, l) => { const z = l.split(',').map(q => q.trim()), r = z.filter(q => !RAMS.has(q)); return r.length === z.length ? c : r.length ? `uniform ${p || ''}${t} ${r.join(',')};` : ''; });
/* światła: 0–3 dwa kierunkowe, 4–7 reflektor, 8–10 półsfera */
const swiatla = s => { if (!s.includes('#include <lights_pars_begin>')) return s; const zam = q => q.replace(/directionalLights\[ i \]/g, 'swK( UNROLLED_LOOP_INDEX )').replace(/spotLights\[ i \]/g, 'swR( UNROLLED_LOOP_INDEX )').replace(/hemisphereLights\[ i \]/g, 'swP( UNROLLED_LOOP_INDEX )');
  const p = zam(T.ShaderChunk.lights_pars_begin).replace(/uniform DirectionalLight directionalLights\[ NUM_DIR_LIGHTS \];/, 'DirectionalLight swK(int k){ return DirectionalLight(uSw[k*2].xyz,uSw[k*2+1].xyz); }').replace(/uniform SpotLight spotLights\[ NUM_SPOT_LIGHTS \];/, 'SpotLight swR(int k){ return SpotLight(uSw[4].xyz,uSw[5].xyz,uSw[6].xyz,uSw[4].w,uSw[5].w,uSw[6].w,uSw[7].x); }').replace(/uniform HemisphereLight hemisphereLights\[ NUM_HEMI_LIGHTS \];/, 'HemisphereLight swP(int k){ return HemisphereLight(uSw[8].xyz,uSw[9].xyz,uSw[10].xyz); }');
  return s.replace('#include <lights_pars_begin>', p).replace('#include <lights_fragment_begin>', 'float widokSlonca = 1.;\n' + zam(oswietlenie)); };
const zRamka = s => { s.vertexShader = bezRamki(s.vertexShader).replace('#include <common>', '#include <common>' + RAMKA); s.fragmentShader = swiatla(bezRamki(s.fragmentShader)).replace('#include <common>', '#include <common>' + RAMKA); for (const n of RAMS) delete s.uniforms[n]; };
/* wysyła bufor przed każdym rysowaniem, jeśli coś się zmieniło */
export function ramka(R, swiatlaSceny) {
  const gl = R.getContext(), n = 40 + NSW * 4, A = new Float32Array(n), B = new Float32Array(n).fill(NaN), b = gl.createBuffer(), v = new T.Vector3(), w = new T.Vector3(), f = R.render; gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, A.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, b);
  const wpisz = (sc, cam) => { let i = 0; for (const [t, k] of RAM) { const q = U[k]?.value; if (t === 'float') A[i++] = q; else if (t === 'vec3') { if (q.isColor) { A[i++] = q.r; A[i++] = q.g; A[i++] = q.b; } else { A[i++] = q.x; A[i++] = q.y; A[i++] = q.z; } } else if (t === 'vec4') { A[i++] = q.x; A[i++] = q.y; A[i++] = q.z; A[i++] = q.w; } else { A[i++] = q ? q.x : 0; A[i++] = q ? q.y : 0; } }
    const S = swiatlaSceny(); if (!cam.isCamera || sc !== S.scena) return; /* przebiegi efektów nie mają świateł */ if (!cam.parent && cam.matrixWorldAutoUpdate) cam.updateMatrixWorld(); const V = cam.matrixWorldInverse, pol = (o, l, s = 1) => { A[o] = l.r * s; A[o + 1] = l.g * s; A[o + 2] = l.b * s; }, kier = (o, l) => { v.setFromMatrixPosition(l.matrixWorld).sub(w.setFromMatrixPosition(l.target.matrixWorld)).transformDirection(V); v.toArray(A, o); };
    S.kier.forEach((l, k) => { l.updateMatrixWorld(); l.target.updateMatrixWorld(); kier(40 + k * 8, l); pol(44 + k * 8, l.color, l.intensity); }); const r = S.refl; if (r) { r.updateMatrixWorld(); r.target.updateMatrixWorld(); v.setFromMatrixPosition(r.matrixWorld).applyMatrix4(V).toArray(A, 56); A[59] = r.distance; kier(60, r); A[63] = r.decay; pol(64, r.color, r.intensity); A[67] = Math.cos(r.angle); A[68] = Math.cos(r.angle * (1 - r.penumbra)); }
    const h = S.polsf; if (h) { h.updateMatrixWorld(); v.setFromMatrixPosition(h.matrixWorld).transformDirection(V).toArray(A, 72); pol(76, h.color, h.intensity); pol(80, h.groundColor, h.intensity); } };
  R.render = function (sc, cam) { wpisz(sc, cam); for (let i = 0; i < n; i++) if (A[i] !== B[i]) { B.set(A); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, A); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, b); break; } return f.call(this, sc, cam); };
}
/* każdy materiał gry utworzony przed startem: rozgrzewka kompiluje także te, których jeszcze nic nie używa (kabina, łodzie, warsztat) */
export const REJ = { l: [] };
export function patch(m, o = {}) {
  const gl = o.gloss === undefined || o.gloss === 0 ? (o.puddle ? 'pd' : '') : typeof o.gloss === 'number' ? o.gloss.toFixed(2) : o.gloss;
  const fk = U.uFh.value && FAKT[(o.key || '').replace(/^col(?=.)/, '')];
  const kt = (o.key || '').replace(/^col(?=.)/, '');
  const ne = !!U.uFh.value, env = /^lag/.test(o.key || '') || ne && /^fleet/.test(o.key || '') || ne && !!o.odb;
  REJ.l?.push(m); m.name ||= o.key || ''; /* nazwa trafia do shadera, żeby zapis przycięć mówił, co się kompilowało */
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
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform float uTime,uWet,uSnow,uLamp,uNight; uniform sampler2D uLight; uniform vec4 uB; uniform vec3 uSun,uSunC,uHor,uTop,uHaze,uGlow; uniform vec2 uFog; uniform vec3 uCam; uniform vec4 uGr; ${ne ? 'uniform sampler2D uNeon; uniform vec4 uNeB; uniform float uNeK;' : ''} ${env ? 'uniform samplerCube uEnv,uEnv2; uniform float uEnvK,uEnvM; uniform vec3 uEnvP,uEnvP2,uEnvC; vec3 odbLin(vec3 c){ c=max(c,0.); return c*(c*(.305306*min(c,1.)+.682171)+.012523); }' : ''} ${fk ? 'uniform sampler2D uFh; uniform mediump sampler2DArray uMd,uMn; float fR=0., ceg=0.; vec2 fN=vec2(0.); vec3 fT=vec3(1.,0.,0.), fB=vec3(0.,0.,1.);' : ''} ${NOISE} ${HAZE} ${o.fhead || ''}`)
      .replace('#include <map_fragment>', `${/^(liscie|lisc2|tree)$/.test(kt) ? 'if(uGr.w>.5){ vec3 ga=vW-uCam, gb=uGr.xyz-uCam; float gl=length(gb), gt=dot(ga,gb)/gl; if(gt<gl-.9&&gt>-3.&&length(ga-gb*(gt/gl))<1.5+.9*h21(floor(gl_FragCoord.xy)*.37)+max(0.,gt)*.06) discard; }\n' : ''}${o.map ?? '#include <map_fragment>'}
        vec2 lu=(vW.xz-uB.xy)/uB.zw; vec3 lm=texture2D(uLight,lu).rgb; float sn=0., pd=0.;
        ${o.color || ''}
        ${fk ? `{ vec3 fa=abs(vWN); bool gor=fa.y>.6; vec2 fu; if(gor) fu=vW.xz; else if(fa.x>fa.z){ fu=vec2(vW.z,-vW.y); fT=vec3(0.,0.,1.); fB=vec3(0.,-1.,0.); } else { fu=vec2(vW.x,-vW.y); fB=vec3(0.,-1.,0.); }
          ${o.key === 'ground' ? `/* nawierzchnie: warstwa, skala, barwa i udział zdjęcia dobrane do rodzaju */
          int gi=int(vL+.5); float la=0., sk=.34, ud=.92; vec3 tn=vec3(1.); if(!gor){ la=9.; tn=vec3(1.1); }
          else if(gi==0) tn=vec3(.60,.62,.65); else if(gi==1) tn=vec3(.82,.83,.85); else if(gi==2){ la=1.; sk=.5; tn=vec3(1.18,1.32,1.6); } else if(gi==3){ la=9.; sk=.5; tn=vec3(1.25,1.38,1.85); } else if(gi==4){ la=2.; sk=.42; tn=vec3(3.1,3.3,3.5); } else if(gi==5){ la=2.; sk=.42; tn=vec3(3.4,2.1,1.7); } else if(gi==6){ la=1.; sk=.25; tn=vec3(1.45,1.62,1.95); }
          else if(gi==7){ la=6.; sk=.6; tn=vec3(.95,1.08,1.45); } else if(gi==9){ la=6.; sk=.3; tn=vec3(1.75,1.8,1.95); } else if(gi==10){ la=6.; sk=.4; tn=vec3(1.5,.85,.8); } else if(gi==11){ la=6.; sk=.3; tn=vec3(.8,.76,.72); } else if(gi==12){ la=7.; sk=.33; tn=vec3(.72,.86,1.1); } else if(gi==13){ la=4.; sk=.3; tn=vec3(.62,1.08,.9); } else ud=0.;
          vec4 h2=texture2D(uFh,fu*.085+.37); float mie=smoothstep(.42,.58,vn(fu*.31+3.)); bool wz=la>.5&&la<3.5; vec3 g1=texture(uMd,vec3(fu*sk,la)).rgb, q1=texture(uMn,vec3(fu*sk,la)).rgb; vec2 f2=vec2(fu.y,-fu.x)*sk*.83+.37;
          vec2 dx2=dFdx(f2), dy2=dFdy(f2);
          if(!wz && mie>0.){ g1=mix(g1,textureGrad(uMd,vec3(f2,la),dx2,dy2).rgb,mie); vec3 q2=textureGrad(uMn,vec3(f2,la),dx2,dy2).rgb; q1=mix(q1,vec3(q2.y,1.-q2.x,q2.z),mie); }

#if KL==0
          if(gi<2&&gor){ vec3 pe=texture(uMd,vec3(fu*.16,15.)).rgb; g1*=mix(1.,clamp(pe.g*8.,.25,1.12),smoothstep(.5,.62,vn(fu*.07+9.))); }

#endif
          vec3 g2=g1*tn*(.74+.52*h2.b);
#if KL==3
 if(gi==13) g2=mix(g2,texture(uMd,vec3(fu*.27,5.)).rgb*vec3(.55,.80,.60),smoothstep(.45,.7,vn(fu*.11))*.7);
#endif
 diffuseColor.rgb=mix(diffuseColor.rgb,g2*mix(.62,1.,vK),ud); fN=vec2(q1.x-.5,.5-q1.y)*2.*ud*(.9+.20*(1.-smoothstep(4.,32.,length(vW-uCam)))); fR=1.-q1.z;` : `
          vec4 h2=texture2D(uFh,fu*.085+.37); float la=8., sk=.4, av=.40; ${o.key === 'bld' ? 'if(gor||vWN.y>.25){ if(vI.x>8.5&&vI.x<9.5||vI.x>10.5&&vI.x<11.5){ la=11.; fu=vec2(vB.x,-vB.y)*1.5; sk=.5; av=.195; } else { la=9.; av=.22; } } else if(vI.x>.5&&vI.x<1.5||vI.x>13.5) la=8.; else { la=9.; av=.22; }' : kt === 'obj' ? 'if(ceg>.5){ la=10.; sk=.55; av=.055; } else if(vWN.y>.3&&vWN.y<.97){ la=12.; av=.105; }' : o.key === 'coltree' ? 'la=13.; av=.10; sk=.6;' : ''}
          vec3 szk=diffuseColor.rgb; vec3 g1=texture(uMd,vec3(fu*sk,la)).rgb, q1=texture(uMn,vec3(fu*sk,la)).rgb; float gm=dot(g1,vec3(.3,.6,.1))/av; gm+=(gm-1.)*.14*(1.-smoothstep(6.,40.,length(vW-uCam))); ${kt === 'obj' ? 'if(ceg>.5) diffuseColor.rgb=mix(diffuseColor.rgb*gm,g1*1.9,.55); else' : ''} diffuseColor.rgb*=mix(1.,clamp(gm,.25,1.9),${fk[0].toFixed(2)}); float k=.84+.32*h2.b;
          if(!gor){ float zac=texture2D(uFh,vec2(fu.x*.21,fu.y*.012)).g; k*=1.-.26*smoothstep(.52,.72,zac)*smoothstep(.35,.6,h2.b); k*=mix(.70,1.,smoothstep(0.,.9,vW.y+h2.b*.7-.35)); } diffuseColor.rgb*=mix(1.,k,${fk[0].toFixed(2)}); fN=vec2(q1.x-.5,.5-q1.y)*2.*${fk[1].toFixed(2)}; fR=1.-q1.z; ${o.key === 'bld' ? 'fN*=1.-min(gG*4.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,szk,min(gG*1.5,1.));' : kt === 'obj' ? 'if(oG>0.){ fN*=.05; diffuseColor.rgb=szk; }' : ''}`} }` : ''}
        ${o.snow === 0 ? '' : `if(uSnow>.01){ float up=smoothstep(.35,.8,vWN.y); sn=uSnow*up*${(o.snow ?? 1).toFixed(2)}*smoothstep(.0,.35,uSnow*1.1-.35*vn(vW.xz*1.7)*(1.-uSnow)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.98),sn*.94); }`}
        ${o.wet === 0 ? '' : `if(uWet>.01){ diffuseColor.rgb*=1.-.45*uWet*${(o.wet ?? .6).toFixed(2)}*max(vWN.y,.3)*(1.-sn); ${o.puddle ? 'pd=smoothstep(.66,.80,fbm(vW.xz*.16+4.)+uWet*.1+(vn(vW.xz*2.3)-.5)*.05)*smoothstep(.3,.9,uWet)*(1.-sn); diffuseColor.rgb*=1.-.35*pd;' : ''} }`}`)
      .replace('#include <normal_fragment_maps>', `${o.normal ?? '#include <normal_fragment_maps>'}${fk ? `\n normal=normalize(normal+(viewMatrix*vec4(fT*fN.x+fB*fN.y,0.)).xyz*(1.-pd)*(1.-uWet*.4)*(1.-sn));` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(uLamp>.01){ float hh=max(vW.y,0.); float side=.45+.55*clamp(vWN.y,0.,1.); totalEmissiveRadiance+=diffuseColor.rgb*lm.r*(.92+.95*smoothstep(.10,.50,lm.r))*uLamp*vec3(1.22,.84,.46)*side*exp(-hh*.16)*(vWN.y<-.5?.1:1.); }
        ${ne ? 'if(uNeK>0.){ vec2 nu=(vW.xz-uNeB.xy)*vec2(1.,-1.)*uNeB.z+.5; vec2 nw=vec2(vWN.x,-vWN.z)*uNeB.z*1.6; if(all(greaterThan(nu,vec2(0.)))&&all(lessThan(nu,vec2(1.)))) totalEmissiveRadiance+=(diffuseColor.rgb+.02)*texture2D(uNeon,nu+nw).rgb*uNeK*exp(-max(vW.y-3.,0.)*.3); }' : ''}
        ${o.emis || ''}
        ${gl ? `vec3 blaskSlonca=vec3(0.);
          ${o.key === 'ground' ? `
          #if KL != 2
            if(uWet>.3)
          #endif
          ` : ''}
          { vec3 I=normalize(vW-uCam), wn=normalize((vec4(normal,0.)*viewMatrix).xyz); ${o.odb && ne ? `/* każda szyba osadzona minimalnie inaczej i lekko falista, więc odbicia się łamią */ { vec2 k=${o.key === 'bld' ? 'floor(vB*vec2(2.,1.))+vI.z' : 'floor(vec2(dot(vW,vec3(vWN.z,0.,-vWN.x))/1.6,vW.y/3.1))'}; float fal=1.-.78*smoothstep(8.,65.,length(vW-uCam)); wn=normalize(wn+(vec3(vWN.z,0.,-vWN.x)*(h21(k)-.5)+vec3(0.,h21(k+5.)-.5,0.))*.044*fal+(vn(vW.xy*1.4+vW.z*1.4)-.5)*.017*fal); }` : ''} vec3 rr=reflect(I,wn); /* normalna odwrócona od patrzącego (wygładzona krawędź blachy) nie może dać pełnego lustra */ float nd=dot(-I,wn); nd=max(nd,0.)+.5*(1.-smoothstep(-.08,.10,nd)); float fr=${o.metal ? o.metal.toFixed(2) : o.odb && ne ? '.10' : '.05'}+${o.metal ? (1 - o.metal).toFixed(2) : '.95'}*pow(1.-clamp(nd,0.,1.),4.); vec2 sa=rr.xz/(abs(rr.x)+abs(rr.z)+.001);
          ${o.warstwa ? `
          // Odległe auta dostają obie skale szumu z tej samej tekstury.
          vec2 zabudowa=texture2D(uNz,(sa*7.+vW.xz*.02)/32.).rg;
          float sk=.045+.26*zabudowa.g+.085*zabudowa.r;
          ` : o.key === 'tafla' ? 'rr.y=min(abs(rr.y),.38); float sk=.035+.06*vn(sa*7.)+.012*vn(sa*31.);' : 'float sk=.05+.30*vn(sa*7.+vW.xz*.02)+.05*vn(sa*31.);'}
          vec3 rc=mix(uHaze*${o.key === 'tafla' ? '.52' : '.22'},mix(uHor,uTop,smoothstep(.05,.7,rr.y)),${o.key === 'tafla' ? 'smoothstep(sk-.05,sk+.10,rr.y)' : 'smoothstep(sk-.055,sk+.055,rr.y)'});
          ${o.odb && ne ? `{
            // Dalsza zabudowa. Ciągły kierunek także przy zmianie znaku rr.z.
            float az=dot(sa,vec2(8.,5.))+dot(vW.xz,vec2(.035,.021));
            float szer=clamp(fwidth(az),.012,.45);
            float bh=vn(vec2(az*.72,3.)), wy=.07+.26*bh;
            float dr=.05+.16*vn(vec2(az*2.3,1.))+.04*vn(vec2(az*13.,rr.y*40.));
            vec2 siatka=vec2(az*5.,rr.y*26.);
            vec2 ok=abs(fract(siatka)-vec2(.5,.55)), filtr=clamp(fwidth(siatka),.04,.5);
            vec2 rama=1.-smoothstep(vec2(.22,.25)-filtr,vec2(.22,.25)+filtr,ok);
            float h=.014+.12*szer;
            rc=mix(rc,uHaze*(.26+.30*bh)*(1.-.5*rama.x*rama.y),1.-smoothstep(wy-h,wy+h,rr.y));
            vec3 drzewa=uHaze*vec3(.13,.18,.09)*(.6+.8*vn(vec2(az*30.,rr.y*60.)));
            rc=mix(rc,drzewa,1.-smoothstep(dr-h,dr+h,rr.y));
            rc=mix(uHaze*.16,rc,smoothstep(-.02,.02,rr.y));
          }` : o.warstwa ? 'rc*=mix(.72+.55*zabudowa.r,1.,smoothstep(sk-.08,sk+.08,rr.y));' : 'rc*=mix(1.,.6+.9*vn(vec2(sa.x*40.,rr.y*30.)),smoothstep(0.,.03,rr.y)*(1.-smoothstep(sk-.04,sk+.04,rr.y)));'}
          float silaMaterialu=(${gl});
          ${o.warstwa ? 'float szorstkosc=.24;' : ''}
          ${env ? `{ /* obraz.js wymusza sRGB także w CubeCamera. Przybliżenie sRGB do liniowego RGB przed mieszaniem.
               Dla tekstur z kamery Three.js kierunek X pozostaje bez zmian. */
          // Ograniczona paralaksa. Przesunięcie ma długość poniżej 0.5,
          // więc nigdy nie wyzeruje ani nie odwróci jednostkowego kierunku rr.
          const float r2=${o.odb ? '484.' : '196.'};
          vec3 p1=vW-uEnvP, p2=vW-uEnvP2;
          vec3 ray1=rr+p1*inversesqrt(r2+4.*dot(p1,p1));
          vec3 ray2=rr+p2*inversesqrt(r2+4.*dot(p2,p2));
          const float rozmycieO=${o.odb ? '1.8' : '2.297'};
          vec3 dx1=dFdx(ray1)*rozmycieO, dy1=dFdy(ray1)*rozmycieO;
          vec3 dx2=dFdx(ray2)*rozmycieO, dy2=dFdy(ray2)*rozmycieO;
          float wO=1.-smoothstep(${o.odb ? '18.,34.' : '10.,40.'},distance(vW,uEnvC));
          if(uEnvK>.5 && wO>0. && silaMaterialu>0.){
            // Łącz w przestrzeni percepcyjnej. Pojedynczy jasny refleks
            // nie rozjaśnia całego przejścia po wyjeździe z cienia.
            vec3 probka=textureGrad(uEnv,ray1,dx1,dy1).rgb;
            ${o.warstwa ? 'vec3 szeroka=textureLod(uEnv,ray1,5.5).rgb;' : ''}
            if(uEnvM<.999){
              probka=mix(textureGrad(uEnv2,ray2,dx2,dy2).rgb,probka,uEnvM);
              ${o.warstwa ? 'szeroka=mix(textureLod(uEnv2,ray2,5.5).rgb,szeroka,uEnvM);' : ''}
            }
            vec3 er=odbLin(probka);
            ${/^fleet|^lag/.test(o.key || '') ? 'float jas=dot(er,vec3(.3,.6,.1)); er*=mix((.32+.62*jas)/(1.+jas*(.38+.62*jas)),1.,uNight);' : ''}
            // Miękki limit energii odbicia, wspólny dla trzech kanałów.
            float maksimum=max(er.r,max(er.g,er.b));
            float nad=max(0.,maksimum-1.05);
            er*=(1.05+nad/(1.+nad*1.25))/max(1.05,maksimum);
            ${o.warstwa ? `
            // Szerokie plamy pochodzą z ciągłego gradientu nieba i jezdni.
            // Różnica względem rozmytej mapy zachowuje kontury mijanych obiektów.
            // Obie skale mają ten sam kierunek, punkt obserwacji i fazę.
            vec3 bazaO=mix(uHaze*.15,mix(uHor*.53,uTop*.68,smoothstep(.03,.78,rr.y)),
                           smoothstep(-.16,.33,rr.y));
            vec3 detalO=clamp(probka-szeroka,-.52,.52);
            vec3 lokalne=max(vec3(0.),bazaO*.78+er*.22+detalO*.28);
            er=mix(lokalne,er,uNight*.48);` : ''}
            rc=mix(rc,er,wO);
          } }` : ''}
          ${o.warstwa || ''}
          totalEmissiveRadiance+=rc*fr*silaMaterialu;
          // Rozszerzenie wąskiego błysku na krawędziach bez zwiększania jego energii.
          vec3 rozmycie=fwidth(rr);
          float kierunek=clamp(dot(rr,uSun),0.,1.);
          ${o.warstwa ? BLASK : `float ostrosc=480./(1.+40.*dot(rozmycie,rozmycie));
          blaskSlonca=uSunC*${o.metal ? (1 + o.metal * 2).toFixed(1) + '*' : ''}silaMaterialu*
            (.72*(ostrosc/480.)*pow(kierunek,ostrosc)+.15*pow(kierunek,45.));`} }` : ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        ${gl ? 'totalEmissiveRadiance+=blaskSlonca*widokSlonca;' : ''}
        ${o.key === 'ground' && fk ? `
        #if KL == 0
          // Matowy asfalt łapie światło nieba pod małym kątem. Woda wygładza ziarno.
          if(vL<1.5 && vWN.y>.6){
            vec3 oczy=normalize(uCam-vW);
            float gladkosc=clamp(fR+.35*uWet,0.,1.);
            float brzeg=1.-clamp(dot(oczy,vWN),0.,1.);
            float polysk=(.008+.035*gladkosc+.034*uWet)*(1.-sn)*(1.-pd)*vK;
            float slonce=max(dot(reflect(-oczy,vWN),uSun),0.);
            // Rozkład odblasku zwęża się na wygładzonym, mokrym kruszywie.
            float szer=mix(.14,.016,gladkosc);
            float pas=szer/(szer+(1.-slonce)*.5);
            float fresnel=brzeg*brzeg;
            totalEmissiveRadiance+=polysk*(mix(uHor,uTop,.28*(1.-brzeg))*fresnel*(.44+.24*uWet)+
              uSunC*widokSlonca*pas*pas*mix(.24,.86,gladkosc));
          }
        #endif
        ` : ''}
        { float ao=${o.ao ?? '1.-lm.g*.5'}; reflectedLight.indirectDiffuse*=ao; ${o.light || ''} }`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW);').replace('#include <opaque_fragment>', '#include <opaque_fragment>').replace('#include <colorspace_fragment>', '').replace('gl_FragColor.rgb=haze(gl_FragColor.rgb,vW);', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW);\n#include <colorspace_fragment>');
    s.vertexShader = '#define USE_RELIEF\n' + s.vertexShader; o.after?.(s); REJ.witryny?.(s, o.key); zRamka(s);
  };
  m.userData.klucz = o.key || ''; m.customProgramCacheKey = () => 'p' + (fk ? 'akt_' : '') + (o.odb ? 'odb' : '') + (o.key || JSON.stringify([o.vert, o.color, o.snow, o.wet, o.emis, o.map])) + gl;
  return m;
}
/* o: jak w MeshLambertMaterial; roughness i metalness zamieniają się w siłę płaskiego odblasku */
export const std = (o, p = {}) => { const { roughness: r = .8, metalness: k = 0, ...q } = o; return patch(new T.MeshLambertMaterial(q), { gloss: r < .5 ? +((.5 - r) * 1.4 + k * .25).toFixed(2) : 0, ...p }); };
/* scalanie prostych brył z kolorem w wierzchołkach */
/* siatki rysowane wyłącznie do mapy cieni: warstwa włącza się tylko na czas liczenia cieni */
export const CIENIE = []; export function samCien(R) { const f = R.shadowMap.render; R.shadowMap.render = function (...a) { for (const m of CIENIE) m.layers.mask = m.userData.wyl ? 0 : 1; f.apply(this, a); for (const m of CIENIE) m.layers.mask = 0; }; }
export function build(list) { // [geometria, macierz|null, kolor]
  /* od razu do tablic o znanej długości: miasto składa tak tysiące drobnych brył w trakcie jazdy */
  let np = 0, ni = 0, b = 0, w = 0; for (const [g] of list) { np += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(np * 3), N = new Float32Array(np * 3), C = new Float32Array(np * 4), I = np > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), c = new T.Color(), nm = new T.Matrix3(); let kol = null;
  for (const [g, m, col, e = 0] of list) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, k = g.attributes.position.count, M = m?.elements, Z = m ? nm.getNormalMatrix(m).elements : null; if (col !== kol) { c.set(col); kol = typeof col === 'object' ? null : col; }
    for (let i = 0; i < k; i++) { const a = i * 3, o = (b + i) * 3, q = (b + i) * 4, x = p[a], y = p[a + 1], z = p[a + 2], u = n[a], v = n[a + 1], t = n[a + 2];
      if (M) { P[o] = M[0] * x + M[4] * y + M[8] * z + M[12]; P[o + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; P[o + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; const X = Z[0] * u + Z[3] * v + Z[6] * t, Y = Z[1] * u + Z[4] * v + Z[7] * t, W = Z[2] * u + Z[5] * v + Z[8] * t, l = Math.sqrt(X * X + Y * Y + W * W) || 1; N[o] = X / l; N[o + 1] = Y / l; N[o + 2] = W / l; }
      else { P[o] = x; P[o + 1] = y; P[o + 2] = z; N[o] = u; N[o + 1] = v; N[o + 2] = t; }
      C[q] = c.r; C[q + 1] = c.g; C[q + 2] = c.b; C[q + 3] = e; }
    if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i++) I[w++] = x[i] + b; } else for (let i = 0; i < k; i++) I[w++] = i + b; b += k; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aCol', new T.BufferAttribute(C, 4)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
export const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
// Obie odmiany okien muszą mierzyć odległość do ściany przed promieniem.
// Przy d tuż poniżej zera sign(d + epsilon) wskazywał przeciwny kierunek
// niż step(0, d). Ujemna odległość powodowała błyski na osi widoku.
export const PROMIEN_POKOJU = `
  vec3 odleglosciScian(vec3 p, vec3 d){
    return mix(p,1.-p,step(vec3(0.),d))/(abs(d)+1e-5);
  }`;
/* wnętrze za nieprzezroczystą szybą: pomieszczenia 3,2 × 3,1 m liczone z kierunku patrzenia; zwraca barwę dzienną, noc: barwa pokoju przy zapalonym świetle, on: czy się świeci */
export const POKOJ = PROMIEN_POKOJU + `vec3 pokoj(vec3 kol,out vec3 noc,out float on){ vec3 I=normalize(vW-uCam), N=normalize(vec3(vWN.x,0.,vWN.z)); if(dot(I,N)>0.) N=-N; vec3 tw=vec3(N.z,0.,-N.x); vec2 u=vec2(dot(vW,tw)/3.2,vW.y/3.1), c=floor(u); u-=c; vec3 d=vec3(dot(I,tw)/3.2,I.y/3.1,max(-dot(I,N),.02)/4.6), p0=vec3(u,0.), e=odleglosciScian(p0,d); float t=min(min(e.x,e.y),e.z), h=h21(c+7.), h2=h21(c*1.9+3.); vec3 r=p0+d*t, m=mix(vec3(.60,.59,.55),vec3(.46,.52,.56),step(.5,h)); vec3 q=m*.85; if(t==e.y) q=d.y>0.?mix(vec3(.72),vec3(1.5),step(.36,fract(r.x*2.))*step(fract(r.x*2.),.62)*step(.3,fract(r.z*2.))):vec3(.30,.29,.28); else if(t==e.z){ q=mix(m,mix(vec3(.24,.15,.09),vec3(.42,.43,.45),step(.5,h2)),step(r.y,.28+.4*step(.6,h21(vec2(floor(r.x*4.),c.x))))); } q*=mix(1.,.45,r.z); float szer=max(fwidth(vW.y),.0001);
  float zal=h2<.35?clamp((u.y-1.+h*.8)*3.1/szer+.5,0.,1.):0.;
  // Średnia jasność żaluzji w obrębie piksela. Przy szerokości całego
  // okresu lub większej poszczególne listwy przestają być rozróżnialne.
  float faza=fract(vW.y*9.), w=min(1.,szer*9.);
  vec2 krawe=faza+vec2(-.5,.5)*w;
  vec2 jasne=.5*floor(krawe)+max(fract(krawe)-.5,0.);
  float pas=(jasne.y-jasne.x)/w;
  q=mix(q,vec3(.62)*(.75+.25*pas),zal*.85); noc=q; on=step(.45,h21(c+31.)); return mix(q*mix(vec3(.13),vec3(.42),zal),kol*.5,.22); }`;
export const colMat = (o = {}, p = {}) => std({ roughness: .7, ...o }, { key: 'col' + (p.key || ''), vhead: 'attribute vec4 aCol; varying vec4 vCol;' + (p.vhead || ''), vert: 'vCol=aCol;' + (p.vert || ''), fhead: 'varying vec4 vCol;' + (p.fhead || ''), color: 'diffuseColor.rgb*=vCol.rgb;' + (p.color || ''), emis: p.emis || 'totalEmissiveRadiance+=vCol.rgb*vCol.a*uLamp*6.;', ...(p.rest || {}) });
