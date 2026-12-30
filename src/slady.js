// Podatny grunt i żywa woda: mapa odkształceń (koleiny, ślady butów, usypane brzegi, mokre ślady) oraz symulacja fal wokół kamery.
// Obie mapy są zawinięte jak kafelek: przy ruchu kamery czyści się tylko odsłonięty pas, więc ślady zostają na swoim miejscu.
import { T, U, clamp } from './core.js';
const LF = 48; // bok okna fal [m]
/* s.r głębokość, s.g usypany brzeg, s.b wilgoć; poza oknem zera */
export const SLAD = 'uniform sampler2D uSl; uniform vec4 uSlC; vec4 slad(vec2 p){ vec2 e=abs(p-uSlC.xy); return texture2D(uSl,p*uSlC.z)*(1.-smoothstep(uSlC.w*.86,uSlC.w*.96,max(e.x,e.y))); } float sladH(vec2 p){ vec4 s=slad(p); return s.g*.42*(1.-s.r)-s.r; }';
export const FALE = `uniform sampler2D uFa; uniform vec4 uFaC; float falka(vec2 p){ vec2 e=abs(p-uFaC.xy); return uFaC.w>0.?texture2D(uFa,p/${LF}.).r*(1.-smoothstep(17.,22.5,max(e.x,e.y))):0.; }`;
const mod = (a, b) => ((a % b) + b) % b;
export function createSlady(R, Q) {
  if (!Q.post) return null;
  const U2 = Q.post > 1, N = 2048, L = U2 ? 72 : 60, _r = R.render.bind(R), raw = (s, c) => { const m = s.children[0]?.material; if (m) m.uniformsNeedUpdate = true; _r(s, c); }, cam = new T.Camera(), one = (m, g = new T.PlaneGeometry(2, 2)) => { const s = new T.Scene(), q = new T.Mesh(g, m); q.frustumCulled = false; s.add(q); return s; };
  const rt = new T.WebGLRenderTarget(N, N, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); U.uSl.value = rt.texture; U.uSlC.value.set(1e6, 1e6, 1 / L, L / 2);
  const bl = { transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor };
  /* stemple: koło (0), but (1), okrągły ślad (2) */
  const MX = 384, A = new Float32Array(MX * 4), B = new Float32Array(MX * 4), g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2)), ia = new T.InstancedBufferAttribute(A, 4), ib = new T.InstancedBufferAttribute(B, 4); ia.usage = ib.usage = T.DynamicDrawUsage; g.setAttribute('iA', ia); g.setAttribute('iB', ib); g.instanceCount = 0;
  const st = one(new T.ShaderMaterial({ ...bl, blendEquation: T.MaxEquation, vertexShader: `attribute vec4 iA,iB; varying vec2 q; varying vec4 vA,vB; void main(){ vA=iA; vB=iB; vec2 k=iB.z<.5?vec2(iA.z,iA.w*2.1):iA.zw*1.7; q=position.xy*k; float c=cos(iB.x), s=sin(iB.x); vec2 w=iA.xy+vec2(c,-s)*q.x+vec2(s,c)*q.y; gl_Position=vec4(w/${L}.*2.-1.,0.,1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 vA,vB; void main(){ float d,r; float t=vB.z;
      if(t<.5){ float a=abs(q.y)/vA.w; vec2 w=gl_FragCoord.xy/${N}.*${L}.; float s=dot(w,vec2(cos(vB.x),-sin(vB.x))); float bi=step(.42,fract(s/.105+a*.55)); d=smoothstep(1.08,.86,a)*(.80+.20*bi)*(1.-.22*smoothstep(.10,.0,abs(a-.38))); r=smoothstep(.98,1.22,a)*smoothstep(2.05,1.35,a); }
      else if(t<1.5){ vec2 e=q/vA.zw; float w=mix(.62,1.,smoothstep(-.5,.45,e.x))-.16*smoothstep(.25,.0,abs(e.x+.18)); float k=length(vec2(max(abs(e.x)-.35,0.)/.65,e.y/w)); float pr=1.-.2*step(.5,fract(e.x*5.)); d=smoothstep(1.05,.78,k)*pr*(e.x<-.35?1.:.86); r=smoothstep(.98,1.15,k)*smoothstep(1.65,1.25,k)*.8; }
      else { float k=length(q/vA.zw); d=smoothstep(1.05,.2,k); r=smoothstep(.95,1.15,k)*smoothstep(1.65,1.25,k); }
      gl_FragColor=vec4(d*vB.y,r*vB.y*step(0.,vB.w),d*abs(vB.w),1.); }` }), g);
  const fm = new T.ShaderMaterial({ ...bl, blendEquation: T.ReverseSubtractEquation, uniforms: { k: { value: new T.Vector3() } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform vec3 k; void main(){ gl_FragColor=vec4(k,0.); }' }), fs = one(fm);
  /* fale: równanie falowe na siatce 12,5 cm, brzeg odbija falę */
  const NF = 384, wt = [0, 1].map(() => new T.WebGLRenderTarget(NF, NF, { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter })), SP = Array.from({ length: 24 }, () => new T.Vector4()), wm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uWat: { value: null }, uB: U.uB, c: { value: new T.Vector2() }, s: { value: SP }, n: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t,uWat; uniform vec4 uB; uniform vec2 c; uniform vec4 s[24]; uniform int n; void main(){ float e=1./${NF}.; vec2 w=v*${LF}.; w+=${LF}.*floor((c-w)/${LF}.+.5); vec2 a=texture2D(t,v).rg; float l=(texture2D(t,v+vec2(e,0.)).r+texture2D(t,v-vec2(e,0.)).r+texture2D(t,v+vec2(0.,e)).r+texture2D(t,v-vec2(0.,e)).r)*.2+(texture2D(t,v+e).r+texture2D(t,v-e).r+texture2D(t,v+vec2(e,-e)).r+texture2D(t,v+vec2(-e,e)).r)*.05-a.r;
      float h=a.r+(a.r-a.g)*.985+l*.92-a.r*.0004; for(int i=0;i<24;i++){ if(i>=n) break; vec2 d=w-s[i].xy; h+=.4*s[i].w*exp(-dot(d,d)/(s[i].z*s[i].z)); } vec2 q=abs(w-c); h*=1.-smoothstep(19.,23.5,max(q.x,q.y))*.25; h*=step(.002,texture2D(uWat,(w-uB.xy)/uB.zw).r); gl_FragColor=vec4(clamp(h,-.6,.6),a.r,0.,1.); }` }), ws = one(wm); let wi = 0, wa = 0, act = 0;
  const qs = [], sp = []; let cx = 1e9, cz = 1e9, fx = 1e9, fz = 1e9, ft = 0, fk = 0;
  /* czyszczenie pasów odsłoniętych po przesunięciu okna */
  const wipe = (r, n, l, x0, z0, x1, z1) => { const k = n / l, seg = (a, b) => { a = Math.round(a * k); b = Math.round(b * k); if (b - a >= n) return [[0, n]]; const p = mod(a, n), q = p + b - a; return q <= n ? [[p, q - p]] : [[p, n - p], [0, q - n]]; }; R.setRenderTarget(r); for (const [a, w] of seg(x0, x1)) for (const [b, h] of seg(z0, z1)) { if (w <= 0 || h <= 0) continue; r.scissor.set(a, b, w, h); r.scissorTest = true; R.setRenderTarget(r); R.clear(true, false, false); } r.scissorTest = false; r.scissor.set(0, 0, n, n); };
  const shift = (rs, n, l, ox, oz, x, z) => { const h = l / 2; for (const r of rs) { if (Math.abs(x - ox) >= l || Math.abs(z - oz) >= l) { wipe(r, n, l, x - h, z - h, x + h, z + h); continue; } if (x !== ox) wipe(r, n, l, x > ox ? ox + h : x - h, z - h, x > ox ? x + h : ox - h, z + h); if (z !== oz) wipe(r, n, l, x - h, z > oz ? oz + h : z - h, x + h, z > oz ? z + h : oz - h); } };
  const push = (x, z, a, b, yaw, d, t, w) => { const X = mod(x, L), Z = mod(z, L), m = 1.2; for (const ox of X < m ? [0, L] : X > L - m ? [0, -L] : [0]) for (const oz of Z < m ? [0, L] : Z > L - m ? [0, -L] : [0]) if (qs.length < MX) qs.push([X + ox, Z + oz, a, b, yaw, d, t, w]); };
  const S = {
    /* trzy małe shadery śladów i fal powstają za ekranem wczytywania, a nie przy pierwszym poślizgu */
    grzej() { const t0 = R.getRenderTarget(); fm.uniforms.k.value.set(0, 0, 0); g.instanceCount = 0; for (const [s, r] of [[fs, rt], [st, rt], [ws, wt[0]]]) { R.setRenderTarget(r); R.compile(s, cam); raw(s, cam); } R.setRenderTarget(t0); },
    in: (x, z, m = 0) => Math.abs(x - cx) < L / 2 - m && Math.abs(z - cz) < L / 2 - m, L,
    /* ślad koła od punktu do punktu; w: wilgoć (ujemna = bez usypanego brzegu) */
    kolo(x0, z0, x1, z1, hw, d, w = 0) { const l = Math.hypot(x1 - x0, z1 - z0); if (l > 3 || !S.in(x1, z1, 2)) return; push((x0 + x1) / 2, (z0 + z1) / 2, l / 2 + .025, hw, Math.atan2(-(z1 - z0), x1 - x0), d, 0, w); },
    but(x, z, yaw, d, w = 0, s = 1) { if (S.in(x, z, 2)) push(x, z, .155 * s, .062 * s, yaw, d, 1, w); },
    plama(x, z, r, d, w = 0) { if (S.in(x, z, 2)) push(x, z, r, r, 0, d, 2, w); },
    fala(x, z, r, a) { if (Math.abs(x - fx) < 21 && Math.abs(z - fz) < 21 && sp.length < 96) { sp.push([x, z, r, a]); act = 14; } },
    update(dt, c, watT, woda, deszcz) {
      const t0 = R.getRenderTarget(), ac = R.autoClear, ca = R.getClearAlpha(), cc = R.getClearColor(new T.Color()), sh = R.shadowMap.autoUpdate; R.setClearColor(0, 0); R.autoClear = false; R.shadowMap.autoUpdate = false;
      const x = Math.round(c.x / 4) * 4, z = Math.round(c.z / 4) * 4; if (x !== cx || z !== cz) { shift([rt], N, L, cx, cz, x, z); cx = x; cz = z; U.uSlC.value.set(x, z, 1 / L, L / 2); }
      const sn = U.uSnow.value; if ((ft += dt) > .5) { ft = 0; fk++; const v = sn > .2 && deszcz > .1 ? 2 : fk % 6 === 0 ? 1 : 0; fm.uniforms.k.value.set(v / 255, v / 255, 4 / 255); R.setRenderTarget(rt); raw(fs, cam); }
      if (qs.length) { qs.forEach((q, i) => { A.set([q[0], q[1], q[2], q[3]], i * 4); B.set([q[4], q[5], q[6], q[7]], i * 4); }); g.instanceCount = qs.length; ia.needsUpdate = ib.needsUpdate = true; R.setRenderTarget(rt); raw(st, cam); qs.length = 0; }
      if (deszcz > .1 && sn < .3 && woda) for (let i = 0; i < 3; i++) if (Math.random() < deszcz) S.fala(fx + (Math.random() - .5) * 34, fz + (Math.random() - .5) * 34, .16, -.035);
      if (woda && act > 0) { act -= dt; const X = Math.round(c.x / 3) * 3, Z = Math.round(c.z / 3) * 3; if (X !== fx || Z !== fz) { shift(wt, NF, LF, fx, fz, X, Z); fx = X; fz = Z; } wa = Math.min(wa + dt, .05); const w = wm.uniforms; w.uWat.value = watT; w.c.value.set(fx, fz); w.n.value = Math.min(24, sp.length); sp.splice(0, 24).forEach((s, i) => SP[i].set(...s)); while (wa > 1 / 60) { wa -= 1 / 60; w.t.value = wt[wi].texture; wi ^= 1; R.setRenderTarget(wt[wi]); raw(ws, cam); w.n.value = 0; } U.uFa.value = wt[wi].texture; U.uFaC.value.set(fx, fz, 0, 1); }
      else { U.uFaC.value.w = 0; sp.length = 0; if (woda) { fx = Math.round(c.x / 3) * 3; fz = Math.round(c.z / 3) * 3; if (act !== -1) { act = -1; for (const r of wt) { R.setRenderTarget(r); R.clear(true, false, false); } } } }
      R.setRenderTarget(t0); R.autoClear = ac; R.setClearColor(cc, ca); R.shadowMap.autoUpdate = sh;
    },
  };
  /* koła auta: ślad po każdych 12 cm drogi; stan trzymany na samym pojeździe */
  S.auto = (o, pts, yaw, hw, fn) => { const P = o.slk ||= pts.map(() => null); pts.forEach((p, i) => { const q = P[i]; if (!q || Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) > 4) { P[i] = [p[0], p[1]]; return; } if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .12) return; const [d, w] = fn(p, i); if (d > 0 || w) S.kolo(q[0], q[1], p[0], p[1], hw, clamp(d, 0, 1), w); q[0] = p[0]; q[1] = p[1]; }); };
  return S;
}
/* co zostawia ślady: koła gracza i ruchu, buty gracza i przechodniów, łodzie, pływacy; piach, śnieg i woda spod kół */
const GL = { 7: .16, 9: .9, 11: .5, 12: .3, 13: .26, 14: .62, 15: .5, 16: .5, 17: .45, 18: .45, 19: .5 };
export function createTropy(S, world, fx) {
  const at = (o, a, b) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.x + c * a + s * b, o.z - s * a + c * b]; };
  /* jak głęboko ugina się grunt pod naciskiem k */
  const dep = (x, z, y, k) => { const id = world.surface(x, z, y); if (id === 8) return 0; if (U.uSnow.value > .3) return .9 * k; const g = GL[id] || 0; return (id === 9 ? .45 + .45 * world.miekko(x, z) : id > 10 ? Math.min(1, g * (1 + .7 * U.uWet.value)) : g) * k; };
  const T_ = {
    stopa(o, x, z, y, yaw, n, run) { if (!S || Math.abs(y - (world.height(x, z, y) || 0)) > .3) return; const b = n % 2 ? .1 : -.1, X = x + Math.cos(yaw) * b, Z = z - Math.sin(yaw) * b, d = dep(X, Z, y, run ? .95 : .8); if (d > .05) S.but(X, Z, yaw - Math.PI / 2, d); else if (o.mok > .05) S.but(X, Z, yaw - Math.PI / 2, 0, -o.mok); },
    update(dt, e) {
      const { P, car, foot, motion, traffic, police, peds, boats, clock } = e, snow = U.uSnow.value; foot.sf = P.foot ? (world.surface(foot.x, foot.z, foot.y) === 9 ? world.miekko(foot.x, foot.z) : snow > .3 ? .35 : 0) : 0; if (!S) return;
      const k = dt * 60;
      if (P.foot && !P.spirit) { const d = motion.deep; if (d > .04) { foot.mok = 1; if (foot.v > .25) { const s = Math.sin(foot.yaw), c = Math.cos(foot.yaw), a = Math.min(.075, .03 * foot.v) * k; S.fala(foot.x + s * .3, foot.z + c * .3, .26, a); S.fala(foot.x - s * .25, foot.z - c * .25, .26, -a); } } else foot.mok = Math.max(0, (foot.mok || 0) - dt / 16); }
      if (P.car && Math.abs(car.gy || 0) < 2) { const w = motion.depth(car.x, car.z) > .05; car.mok = w ? 1 : Math.max(0, (car.mok || 0) - dt / 9); if (w && car.speed > .6) { const a = Math.min(.05, car.speed * .012) * k; for (const s of [-.6, 0, .6]) S.fala(...at(car, car.sp.hl * .9, s), .4, a); S.fala(...at(car, -car.sp.hl * .8, 0), .6, -a * 1.4); }
        S.auto(car, car.wh.map(q => car.wpos(q.x, q.y)), car.yaw, car.sp.big ? .15 : .1, (p, i) => { const q = car.wh[i], d = dep(p[0], p[1], car.gy, .85 + .15 * Math.min(1, q.dig || 0)); return [d, d > .05 ? 0 : -car.mok * .9]; });
        /* piach i śnieg wyrzucane spod kół */
        for (const q of car.wh) { const id = q.id, bi = snow > .3 && id !== 8; if (!bi && !(id === 9 || id === 14)) continue; const buks = q.k > .22 ? 1 : 0, n = (car.speed > 4 ? Math.min(26, car.speed * 1.5) : 0) + buks * 34; if (n && Math.random() < dt * n) { const p = car.wpos(q.x, q.y), v = Math.max(1.5, Math.min(9, car.speed * .3 + buks * 3)) * (car.u < 0 ? -1 : 1), c = Math.cos(car.yaw), s = Math.sin(car.yaw), r = Math.random; for (let j = 0; j < 2; j++) fx.add(p[0], (car.gy || 0) + .08, p[1], -c * v * r() + r() - .5, .8 + r() * 1.9 + buks, s * v * r() + r() - .5, bi ? 9 : 8, .05 + r() * .07, .85, .5 + r() * .4); if (bi && car.speed > 7) fx.add(p[0], .2, p[1], -c * v * .3, .7, s * v * .3, 2, .5, .16, .9); } } }
      const near = (o, r) => Math.abs(o.x - P.x) < r && Math.abs(o.z - P.z) < r, kola = (c, hl, hw) => S.auto(c, [at(c, hl * .6, -hw * .82), at(c, hl * .6, hw * .82), at(c, -hl * .6, -hw * .82), at(c, -hl * .6, hw * .82)], c.yaw, .1, p => [dep(p[0], p[1], c.y || 0, .85), 0]);
      for (const c of traffic.cars) if (near(c, 32) && Math.abs(c.v) > .1) kola(c, c.hl, c.hw); for (const p of police) if (near(p.c, 32)) kola(p.c, 2.4, .9);
      for (const p of peds.list) if (near(p, 26) && !(p.down > 0)) { const n = Math.floor((p.ph || 0) * 2); if (p.sn_ !== undefined && p.sn_ !== n && p.sp > .1) T_.stopa(p, p.x, p.z, p.y || 0, p.yaw, n, p.sp > 2.4); p.sn_ = n; }
      if (boats?.me && Math.abs(boats.me.v) > .2) { const b = boats.me, v = Math.min(1, Math.abs(b.v) / 5), d = Math.sign(b.v), a = .035 * v * k; for (const s of [-1, 1]) S.fala(...at(b, b.hl * .75 * d, b.hw * .7 * s), .34, a); S.fala(...at(b, -b.hl * .8 * d, 0), .5, -a * 1.7); if (b.v > 2 && Math.random() < dt * 20) { const p = at(b, b.hl * .8, (Math.random() < .5 ? -1 : 1) * b.hw); fx.add(p[0], -.15, p[1], Math.random() - .5, 1 + Math.random(), Math.random() - .5, 6, .09, .7, .6); } }
    },
  };
  return T_;
}
