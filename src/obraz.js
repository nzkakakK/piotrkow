// Obraz na mocniejszy sprzęt: cieniowanie zakamarków, blask, smugi słońca, miękki kontur jak w ilustracji i barwy filmowe.
// Świat rysuje się do bufora HDR (kolory już w sRGB, bez obcinania), a tu powstaje z niego gotowa klatka.
import { T, U, NOISE } from './core.js';
/* ta sama krzywa sRGB niezależnie od celu rysowania: przezroczystości wyglądają identycznie z potokiem i bez niego */
T.ShaderChunk.colorspace_fragment = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const LIN = 'vec3 lin(vec3 c){ c=max(c,0.); return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); } vec3 enc(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }';
const DEP = 'uniform sampler2D tD; uniform vec2 nf; float dep(vec2 u){ float z=texture2D(tD,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }';
export function createObraz(R, Q) {
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
  const A = rt({ depthBuffer: true, samples: Q.post > 1 ? 4 : 2 }); A.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const ao = rt({ type: T.UnsignedByteType }), ao2 = rt({ type: T.UnsignedByteType }), N = 5, dn = Array.from({ length: N }, () => rt()), up = Array.from({ length: N - 1 }, () => rt()), ray = rt(), od = rt();
  const nf = { value: new T.Vector2() }, tD = { value: A.depthTexture }, tan = { value: new T.Vector2() }, px = { value: new T.Vector2() }, sun = { value: new T.Vector3() }, L = { value: new T.Color() };
  const M = (fs, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: { nf, tD, tan, ...u } });
  const mAo = M(`${DEP} uniform vec2 tan; uniform vec2 px; vec3 P(vec2 u){ float z=dep(u); return vec3((u*2.-1.)*tan*z,-z); }
    void main(){ vec3 p=P(v); float z=-p.z; if(z>160.){ gl_FragColor=vec4(1.); return; }
      vec3 a=P(v+vec2(px.x,0.))-p, b=p-P(v-vec2(px.x,0.)), c=P(v+vec2(0.,px.y))-p, d=p-P(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float rn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), s=0.; const int K=${Q.post > 1 ? 16 : 9}; float W=.55+min(z*.03,1.4);
      for(int i=0;i<K;i++){ float t=(float(i)+.5+rn*.5)/float(K), an=rn*6.283+float(i)*2.4; vec2 o=vec2(cos(an),sin(an))*t*W/(tan*z*2.); o=clamp(o,-.12,.12); vec3 q=P(v+o)-p; float l=dot(q,q); s+=max(0.,dot(q,n)-.012*z*.5-.02)/(l+.03)*smoothstep(W*W*2.6,W*W*.4,l); }
      gl_FragColor=vec4(clamp(1.-s*1.15/float(K)*W*1.6,0.,1.)); gl_FragColor=mix(gl_FragColor,vec4(1.),smoothstep(90.,160.,z)); }`, { px });
  const mBl = M(`${DEP} uniform sampler2D t; uniform vec2 px; void main(){ float z=dep(v), s=0., w=0.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 u=v+(vec2(float(i),float(j))-1.5)*px; float k=exp(-abs(dep(u)-z)/(z*.02+.05)); s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(s/max(w,.001)); }`, { t: { value: ao.texture }, px });
  const src = { value: null }, sp = { value: new T.Vector2() }, first = { value: 0 };
  const mDn = M(`${LIN} uniform sampler2D t; uniform vec2 px; uniform float first; vec3 g(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; if(first>.5){ c=min(lin(c),vec3(14.)); float m=max(c.r,max(c.g,c.b)); c*=max(m-.86,0.)/max(m,.001); c/=1.+.12*m; } return c; }
    void main(){ vec3 c=g(vec2(0.))*4.+g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)); gl_FragColor=vec4(c/8.,1.); }`, { t: src, px: sp, first });
  const hi = { value: null }, mUp = M(`uniform sampler2D t,hi; uniform vec2 px; void main(){ vec3 c=vec3(0.); c+=texture2D(t,v+vec2(-1.,0.)*px).rgb*2.+texture2D(t,v+vec2(1.,0.)*px).rgb*2.+texture2D(t,v+vec2(0.,1.)*px).rgb*2.+texture2D(t,v+vec2(0.,-1.)*px).rgb*2.; c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(1.,-1.)*px).rgb+texture2D(t,v+vec2(-1.,1.)*px).rgb; gl_FragColor=vec4(texture2D(hi,v).rgb+c/12.*.9,1.); }`, { t: src, hi, px: sp });
  const mRay = M(`uniform sampler2D tD; uniform vec3 sun; uniform vec3 L; void main(){ vec2 d=(sun.xy-v)/float(${Q.post > 1 ? 40 : 24})*.92; float rn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), s=0., w=1.; vec2 u=v+d*rn; for(int i=0;i<${Q.post > 1 ? 40 : 24};i++){ vec2 q=clamp(u,.001,.999); float r=length((q-sun.xy)*vec2(1.7,1.)); s+=step(.99999,texture2D(tD,q).r)*w*smoothstep(.75,.0,r); w*=.965; u+=d; } gl_FragColor=vec4(L*s/${Q.post > 1 ? '40.' : '24.'}*sun.z,1.); }`, { sun, L });
  /* mokra jezdnia: odbicie szukane w gotowym obrazie, tylko na powierzchniach poziomych */
  const mw = { value: new T.Matrix4() }, vup = { value: new T.Vector3() }, pr = { value: new T.Matrix4() };
  const mOd = M(`${DEP} ${LIN} ${NOISE} uniform sampler2D t; uniform vec2 tan,px; uniform mat4 mw,pr; uniform vec3 vup; uniform float uWet; vec3 P(vec2 u){ float z=dep(u); return vec3((u*2.-1.)*tan*z,-z); }
    void main(){ gl_FragColor=vec4(0.); vec3 p=P(v); float z=-p.z; if(z>120.) return; vec3 a=P(v+vec2(px.x,0.))-p, b=p-P(v-vec2(px.x,0.)), c=P(v+vec2(0.,px.y))-p, d=p-P(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)); float up=dot(n,vup); if(up<.93) return;
      vec3 w=(mw*vec4(p,1.)).xyz; float pud=smoothstep(.5,.74,fbm(w.xz*.16+4.)+uWet*.1); float rn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      vec2 rip=(vec2(vn(w.xz*3.1),vn(w.zx*3.3+7.))-.5)*mix(.10,.018,pud); vec3 N=normalize(vup+(viewMatrixN(rip))), V=normalize(p), r=reflect(V,N); float s=.25+rn*.35; vec2 q=v; float hit=0.; for(int i=0;i<${Q.post > 1 ? 34 : 22};i++){ vec3 h=p+r*s; vec4 k=pr*vec4(h,1.); if(k.w<.1) break; q=k.xy/k.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) break; float dz=-h.z-dep(q); if(dz>.02&&dz<.6+s*.35){ hit=1.; break; } s*=${Q.post > 1 ? '1.2' : '1.32'}; }
      if(hit<.5&&s>20.&&r.y>0.){ hit=.7; } vec2 e=smoothstep(vec2(0.),vec2(.12),q)*smoothstep(vec2(0.),vec2(.08),1.-q); float fr=.12+.88*pow(1.-max(dot(-V,vup),0.),3.5); gl_FragColor=vec4(min(lin(texture2D(t,clamp(q,.001,.999)).rgb),vec3(9.)),hit*e.x*e.y*fr*uWet*mix(.5,.95,pud)*(1.-smoothstep(70.,120.,z))); }`.replace('viewMatrixN(rip)', '(vec4(rip.x,0.,rip.y,0.)*mw).xyz'), { t: { value: A.texture }, px, mw, pr, vup, uWet: U.uWet, uNz: U.uNz });
  const mOut = M(`${LIN} ${DEP} uniform sampler2D t,tA,tB,tR,tO; uniform float uWet; uniform vec2 px; uniform vec3 uHaze,uHor; uniform float uNight,uUnd,uTime,tusz;
    void main(){ vec3 c=lin(texture2D(t,v).rgb); float z=dep(v), a=texture2D(tA,v).r;
      c*=mix(mix(vec3(.30,.27,.42),vec3(1.),a),vec3(1.),smoothstep(60.,150.,z)*.7);
      if(uWet>.05){ vec2 h=px*2.; vec4 o=(texture2D(tO,v)*2.+texture2D(tO,v+vec2(0.,h.y))+texture2D(tO,v-vec2(0.,h.y))+texture2D(tO,v+vec2(0.,h.y*2.6))+texture2D(tO,v-vec2(0.,h.y*2.6)))/6.; c=mix(c,o.rgb,o.a); }
      /* kontur: skok odwrotności głębi, na płaszczyznach zawsze zero */
      float iz=1./z, e=abs(1./dep(v+vec2(px.x,0.))+1./dep(v-vec2(px.x,0.))+1./dep(v+vec2(0.,px.y))+1./dep(v-vec2(0.,px.y))-4.*iz)*z; c*=1.-tusz*smoothstep(.10+z*.006,.5+z*.012,e)*(1.-smoothstep(16.,48.,z))*vec3(.62,.56,.42);
      c+=texture2D(tB,v).rgb*(.16+.12*uNight)+texture2D(tR,v).rgb;
      if(uUnd<=0.){ float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,1.13); vec3 sh=mix(vec3(.90,.97,1.12),vec3(.93,.96,1.10),uNight), hl=vec3(1.05,1.005,.93); c*=mix(sh,hl,smoothstep(.02,.55,l)); c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(c,vec3(1.))); }
      /* miękkie światła zamiast obcięcia do bieli */
      float m=max(c.r,max(c.g,c.b)); if(m>.72){ float k=.72+.28*(1.-exp(-(m-.72)/.34)); c=mix(c*(k/m),vec3(k),smoothstep(1.2,5.,m)*.7); }
      vec2 q=v-.5; c*=1.-dot(q,q)*.42; c=enc(c); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(.06711056,.00583715))))-.5)*.016; gl_FragColor=vec4(c,1.); }`,
    { t: { value: A.texture }, tA: { value: ao2.texture }, tB: { value: up[0].texture }, tR: { value: ray.texture }, tO: { value: od.texture }, uWet: U.uWet, px: { value: new T.Vector2() }, uHaze: U.uHaze, uHor: U.uHor, uNight: U.uNight, uUnd: U.uUnd, uTime: U.uTime, tusz: { value: 1 } });
  const S = new T.Vector2(); let W = 0, H = 0; const w = new T.Vector3(), f = new T.Vector3();
  const size = () => { R.getDrawingBufferSize(S); if (S.x === W && S.y === H) return; W = S.x; H = S.y; A.setSize(W, H); const h = k => [Math.max(2, W >> k), Math.max(2, H >> k)]; ao.setSize(...h(1)); ao2.setSize(...h(1)); od.setSize(...h(1)); ray.setSize(...h(2)); dn.forEach((d, i) => d.setSize(...h(i + 1))); up.forEach((d, i) => d.setSize(...h(i + 1))); };
  const pass = (draw, m, to) => { quad.material = m; R.setRenderTarget(to); draw(sc, oc); };
  return { A, mOut, render(draw, scene, cam) {
    size(); R.setRenderTarget(A); draw(scene, cam); const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    nf.value.set(cam.near, cam.far); const ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); tan.value.set(ty * cam.aspect, ty); px.value.set(1 / ao.width, 1 / ao.height); pass(draw, mAo, ao); pass(draw, mBl, ao2);
    if (U.uWet.value > .05) { mw.value.copy(cam.matrixWorld); pr.value.copy(cam.projectionMatrix); vup.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); pass(draw, mOd, od); }
    for (let i = 0; i < N; i++) { const s = i ? dn[i - 1] : A; src.value = s.texture; first.value = i ? 0 : 1; sp.value.set(1 / s.width, 1 / s.height); pass(draw, mDn, dn[i]); }
    for (let i = N - 2; i >= 0; i--) { const s = i === N - 2 ? dn[N - 1] : up[i + 1]; src.value = s.texture; hi.value = dn[i].texture; sp.value.set(1 / s.width, 1 / s.height); pass(draw, mUp, up[i]); }
    /* słońce na ekranie: smugi tylko wtedy, gdy patrzymy mniej więcej w jego stronę */
    w.copy(U.uSun.value).multiplyScalar(1000).add(cam.position); cam.getWorldDirection(f); const c = f.dot(U.uSun.value); w.project(cam); const k = Math.max(0, Math.min(1, (c - .35) / .4)) * (U.uUnd.value > 0 ? 0 : 1) * (1 - U.uNight.value * .8); sun.value.set(w.x * .5 + .5, w.y * .5 + .5, k); L.value.copy(U.uGlow.value).multiplyScalar(2.1);
    if (k > .001) pass(draw, mRay, ray); else if (ray.k !== 0) { R.setRenderTarget(ray); R.clear(); } ray.k = k > .001 ? 1 : 0;
    mOut.uniforms.px.value.set(1.15 / W * Math.max(1, H / 1100), 1.15 / H * Math.max(1, H / 1100)); pass(draw, mOut, null); R.shadowMap.autoUpdate = auto;
  } };
}
