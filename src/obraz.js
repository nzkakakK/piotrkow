// Obraz na mocniejszy sprzęt: cieniowanie zakamarków, blask, smugi słońca i barwy jak z aparatu.
// Świat rysuje się do bufora HDR (kolory już w sRGB, bez obcinania), a tu powstaje z niego gotowa klatka.
import { createTAA } from './taa.js';
import { T, U, NOISE } from './core.js';
/* ta sama krzywa sRGB niezależnie od celu rysowania: przezroczystości wyglądają identycznie z potokiem i bez niego */
T.ShaderChunk.colorspace_fragment = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const LIN = 'vec3 lin(vec3 c){ c=max(c,0.); return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); } vec3 enc(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }';
const DEP = 'uniform sampler2D tD; uniform vec2 nf; float dep(vec2 u){ float z=texture2D(tD,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }';
export function createObraz(R, Q) {
  // Jeden trójkąt pokrywa cały ekran. Nie ma podwójnego cieniowania
  // bloków 2x2 wzdłuż przekątnej w każdym przebiegu.
  const ekran = new T.BufferGeometry();
  ekran.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  ekran.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const quad = new T.Mesh(ekran), sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad); sc.userData.bezRamki = true;
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
  const A = rt({ depthBuffer: true, samples: 2 }); /* resztę schodków usuwa filtr krawędzi w ostatnim przebiegu */ A.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const ao = rt({ type: T.UnsignedByteType, format:T.RedFormat }), ao2 = rt({ type: T.UnsignedByteType, format:T.RedFormat }), N = 5, dn = Array.from({ length: N }, () => rt()), up = Array.from({ length: N - 1 }, (_,i) => i ? rt() : null), ray = rt(), od = rt();
  const nf = { value: new T.Vector2() }, tD = { value: A.depthTexture }, tan = { value: new T.Vector2() }, px = { value: new T.Vector2() }, sun = { value: new T.Vector3() }, L = { value: new T.Color() };
  /* bufory powstają raz, w pełnym rozmiarze ekranu, a scena w mniejszej rozdzielczości zajmuje tylko ich część (uKs). Dawniej każda zmiana rozdzielczości tworzyła je od nowa i karta stawała na 100–200 ms */
  // Przy pełnym buforze CLAMP_TO_EDGE już wykonuje to ograniczenie.
  // Tylko pomiar ze zmniejszonym viewportem potrzebuje ręcznej granicy.
  const uKs = { value: new T.Vector2(1, 1) }, POB = 'uniform vec2 uKs; vec2 ks(sampler2D s, vec2 u){ if(uKs.x==1.)return u; vec2 m=.5/vec2(textureSize(s,0)); return clamp(u*uKs,m,max(uKs-m,m)); } vec4 pob(sampler2D s, vec2 u){ return texture(s,ks(s,u)); } vec4 pobL(sampler2D s, vec2 u, float l){ return textureLod(s,ks(s,u),l); }\n';
  const M = (fs, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + POB + fs.split(NOISE).map(q => q.replace(/texture2D\(/g, 'pob(').replace(/textureLod\(/g, 'pobL(')).join(NOISE), uniforms: { nf, tD, tan, uKs, ...u } });
  const mAo = M(`${DEP} uniform vec2 tan; uniform vec2 px; vec3 P(vec2 u){ float z=dep(u); return vec3((u*2.-1.)*tan*z,-z); }
    void main(){ vec3 p=P(v); float z=-p.z; if(z>160.){ gl_FragColor=vec4(1.); return; }
      vec3 a=P(v+vec2(px.x,0.))-p, b=p-P(v-vec2(px.x,0.)), c=P(v+vec2(0.,px.y))-p, d=p-P(v-vec2(0.,px.y)); vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d); n*=inversesqrt(max(dot(n,n),1e-16));
      float rn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), s=0.; const int K=${Q.post > 1 ? 12 : Q.lek ? 7 : 9}; float W=.55+min(z*.03,1.4);
      // Te same kierunki co rn*6.283+i*2.4. Jedna para sin/cos na piksel,
      // następne kierunki przez obrót o stały kąt 2.4 radiana.
      vec2 kier=vec2(cos(rn*6.283),sin(rn*6.283));
      const mat2 obrot=mat2(-.737393716,.675463181,-.675463181,-.737393716);
      vec2 skala=W/(float(K)*tan*z*2.);
      for(int i=0;i<K;i++){
        vec2 o=kier*(float(i)+.5+rn*.5)*skala;
        kier=obrot*kier;
         o=clamp(o,-.12,.12); vec3 q=P(v+o)-p; float l=dot(q,q); s+=max(0.,dot(q,n)-.012*z*.5-.02)/(l+.03)*(1.-smoothstep(W*W*.4,W*W*2.6,l)); }
      gl_FragColor=vec4(clamp(1.-s*1.15/float(K)*W*1.6,0.,1.)); gl_FragColor=mix(gl_FragColor,vec4(1.),smoothstep(90.,160.,z)); }`, { px });
  // Środek próbki należy do tej samej powierzchni. Przy krawędzi
  // odrzucamy sąsiadów z innego planu, zamiast tworzyć czarną obwódkę.
  const mBl = M(`${DEP} uniform sampler2D t; uniform vec2 px;
    void main(){
      float z=dep(v);
      if(z>160.){gl_FragColor=vec4(1.);return;}
      float s=texture2D(t,v).r*4.,w=4.;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
        if(i==0 && j==0)continue;
        vec2 u=v+vec2(float(i),float(j))*px;
        float dz=(dep(u)-z)/(.025*z+.045);
        float k=float((2-abs(i))*(2-abs(j)))/(1.+dz*dz);
        s+=texture2D(t,u).r*k; w+=k;
      }
      gl_FragColor=vec4(s/w);
    }`,{t:{value:ao.texture},px});
  const src = { value: null }, sp = { value: new T.Vector2() }, first = { value: 0 };
  // Wydzielamy jasne partie z ustabilizowanego HDR. Miękki próg
  // nie wzmacnia pojedynczego rozgrzanego piksela na całym ekranie.
  const mDn = M(`${LIN} uniform sampler2D t; uniform vec2 px; uniform float first;
    vec3 g(vec2 o){
      vec3 c=texture2D(t,v+o*px).rgb;
      if(first<.5)return c;
      c=lin(clamp(c,0.,3.));
      float m=max(c.r,max(c.g,c.b));
      float kolano=clamp(m-.63,0.,.80);
      float energia=max(m-1.03,kolano*kolano*.625);
      return c*(energia/(max(.001,m)*(1.+.32*energia)));
    }
    void main(){
      vec3 c=g(vec2(0.))*4.+g(vec2(1.))+g(vec2(-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.));
      gl_FragColor=vec4(c*.125,1.);
    }`, {t:src,px:sp,first});
  const hi={value:null}, mUp=M(`uniform sampler2D t,hi; uniform vec2 px;
    void main(){
      vec2 o=px*.78;
      vec3 c=texture2D(t,v+o).rgb+texture2D(t,v-o).rgb+
             texture2D(t,v+vec2(o.x,-o.y)).rgb+texture2D(t,v+vec2(-o.x,o.y)).rgb;
      gl_FragColor=vec4(texture2D(hi,v).rgb+c*.225,1.);
    }`,{t:src,hi,px:sp});
  const mRay = M(`uniform sampler2D tD; uniform vec3 sun; uniform vec3 L; void main(){ vec2 d=(sun.xy-v)/float(${Q.post > 1 ? 40 : 24})*.92; float rn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), s=0., w=1.; vec2 u=v+d*rn; for(int i=0;i<${Q.post > 1 ? 40 : 24};i++){ vec2 q=clamp(u,.001,.999); float r=length((q-sun.xy)*vec2(1.7,1.)); s+=step(.99999,texture2D(tD,q).r)*w*smoothstep(.75,.0,r); w*=.965; u+=d; } gl_FragColor=vec4(L*s/${Q.post > 1 ? '40.' : '24.'}*sun.z,1.); }`, { sun, L });
  /* mokra jezdnia: odbicie szukane w gotowym obrazie, tylko na powierzchniach poziomych */
  const mw = { value: new T.Matrix4() }, vup = { value: new T.Vector3() }, pr = { value: new T.Matrix4() };
  const mOd = M(`${DEP} ${LIN} ${NOISE} uniform sampler2D t; uniform vec2 tan,px; uniform mat4 mw,pr; uniform vec3 vup; uniform float uWet; vec3 P(vec2 u){ float z=dep(u); return vec3((u*2.-1.)*tan*z,-z); }
    void main(){ gl_FragColor=vec4(0.); vec3 p=P(v); float z=-p.z; if(z>120.) return; vec3 a=P(v+vec2(px.x,0.))-p, b=p-P(v-vec2(px.x,0.)), c=P(v+vec2(0.,px.y))-p, d=p-P(v-vec2(0.,px.y)); vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d); n*=inversesqrt(max(dot(n,n),1e-16)); float up=dot(n,vup); if(up<.90) return;
      vec3 w=(mw*vec4(p,1.)).xyz; float pud=smoothstep(.5,.74,fbm(w.xz*.16+4.)+uWet*.1);
      vec2 rip=(vec2(vn(w.xz*3.1),vn(w.zx*3.3+7.))-.5)*mix(.16,.014,pud); vec3 N=normalize(vup+(viewMatrixN(rip))), V=normalize(p), r=reflect(V,N); float s=.35, d0=0.; vec2 q=v, uv0=v; float hit=0.; for(int i=0;i<${Q.post > 1 ? 34 : 22};i++){ vec3 h=p+r*s; vec4 k=pr*vec4(h,1.); if(k.w<.1) break; q=k.xy/k.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) break; float dz=-h.z-dep(q); if(dz>.02&&dz<.6+s*.35){
          // Odszukaj brzeg odbicia między próbkami zamiast przeskakiwać o cały krok.
          // Zachowaj poprzednią próbkę, bez drugiego odczytu głębi.
          if(d0<0.) q=mix(uv0,q,clamp(-d0/(dz-d0),0.,1.));
          hit=1.-smoothstep(.43+s*.24,.6+s*.35,dz);
          break;
        }
        uv0=q; d0=dz;
        s*=${Q.post > 1 ? '1.2' : '1.32'};
      }
      if(hit==0.&&s>20.) hit=.7*smoothstep(.0,.15,dot(r,vup)); vec2 e=smoothstep(vec2(0.),vec2(.12),q)*smoothstep(vec2(0.),vec2(.08),1.-q); float fr=.12+.88*pow(1.-max(dot(-V,vup),0.),3.5); gl_FragColor=vec4(min(lin(texture2D(t,clamp(q,.001,.999)).rgb),vec3(9.)),hit*e.x*e.y*fr*uWet*smoothstep(.05,.16,uWet)*smoothstep(.90,.98,up)*mix(.28,.92,pud)*(1.-smoothstep(70.,120.,z))); }`.replace('viewMatrixN(rip)', '(vec4(rip.x,0.,rip.y,0.)*mw).xyz'), { t: { value: A.texture }, px, mw, pr, vup, uWet: U.uWet, uNz: U.uNz });
  const mOut = M(`${LIN} ${DEP} uniform sampler2D t,tA,tB,tB0,tR,tO; uniform bool czasowe; uniform float uWet; uniform vec2 px; uniform vec3 uHaze,uHor; uniform float uNight,uUnd,uPr,uOst; uniform vec2 pa;
    float lum(vec3 c){ return dot(min(c,1.),vec3(.299,.587,.114)); }
    /* wygładzenie krawędzi i odzyskanie ostrości: obraz sceny może mieć mniejszą rozdzielczość niż ekran */
    vec3 wez(vec2 u){ vec3 m=texture2D(t,u).rgb, a=texture2D(t,u+vec2(-pa.x,-pa.y)*.75).rgb, b=texture2D(t,u+vec2(pa.x,-pa.y)*.75).rgb, e=texture2D(t,u+vec2(-pa.x,pa.y)*.75).rgb, f=texture2D(t,u+pa*.75).rgb; float lm_=lum(m), la=lum(a), lb=lum(b), le=lum(e), lf=lum(f), mn=min(lm_,min(min(la,lb),min(le,lf))), mx=max(lm_,max(max(la,lb),max(le,lf))), rz=mx-mn;
      vec3 r=m; if(!czasowe && rz>max(.045,mx*.12)){ vec2 d=vec2(-((la+lb)-(le+lf)),(la+le)-(lb+lf)); float re=max((la+lb+le+lf)*.03125,.008); d=clamp(d/(min(abs(d.x),abs(d.y))+re),-6.,6.)*pa; vec3 p=.5*(textureLod(t,u-d*.1667,0.).rgb+textureLod(t,u+d*.1667,0.).rgb), q=p*.5+.25*(textureLod(t,u-d*.5,0.).rgb+textureLod(t,u+d*.5,0.).rgb); float lq=lum(q); r=mix(m,lq<mn||lq>mx?p:q,.95); }
      vec3 o=(a+b+e+f)*.25; vec3 lo=min(m,min(min(a,b),min(e,f))), hi=max(m,max(max(a,b),max(e,f))); // Wyostrzenie luminancji bez kolorowych obwódek i bez dzwonienia na lampach.
      float detal=lum(r)-lum(o);
      float sila=uOst*(1.-smoothstep(.15,.55,rz))*smoothstep(.004,.035,rz);
      // Płytkie gradienty bez historii łatwo wzmocnić w ruchomą morę.
      if(!czasowe) sila*=smoothstep(.021,.048,abs(detal));
      float limit=min(.034,rz*.17);
      vec3 wynik=r+vec3(clamp(detal*sila,-limit,limit));
      return clamp(wynik,lo-(hi-lo)*.07,hi+(hi-lo)*.07); }
    void main(){ vec3 c=lin(clamp(wez(v),0.,4.)); float z=dep(v), a=texture2D(tA,v).r;
      c*=mix(mix(vec3(.28,.29,.32),vec3(1.),a),vec3(1.),smoothstep(60.,150.,z)*.7);
      if(uWet>.05){ vec2 h=px*2.; vec4 o=(texture2D(tO,v)*2.+texture2D(tO,v+vec2(0.,h.y))+texture2D(tO,v-vec2(0.,h.y))+texture2D(tO,v+vec2(0.,h.y*2.6))+texture2D(tO,v-vec2(0.,h.y*2.6)))/6.; c=mix(c,o.rgb,o.a); }
      c+=(texture2D(tB0,v).rgb+.9*texture2D(tB,v).rgb)*(.061+.067*uNight)+texture2D(tR,v).rgb;
      if(uUnd<=0.){ float l=dot(c,vec3(.22,.70,.08)); c=max(mix(vec3(l),c,.96),0.); c*=mix(vec3(.98,1.,1.03),vec3(1.02,1.,.97),smoothstep(.03,.5,l));
        if(uPr>.001){ /* barwy z drogi za miastem: zieleń przygaszona w stronę oliwki, ciepłe światła, głębszy cień */ float gr=clamp((c.g-max(c.r,c.b))/max(c.g,.001)*2.2,0.,1.); vec3 k=mix(vec3(l),c,.84); k=mix(k,vec3(k.g*.98,k.g*.93,k.b*.92),gr*.45); k*=mix(vec3(.93,.97,1.02),vec3(1.05,1.005,.93),smoothstep(.02,.42,l)); c=mix(c,max(k,0.),uPr*(1.-uNight*.6)); } }
      /* krzywa filmowa: głębsze cienie i miękkie światła zamiast obcięcia do bieli */
      // Ekspozycja stała względem zawartości kadru. Łagodny bark
      // zachowuje szczegóły w światłach i nie pompuje jasności przy mijaniu aut.
      c*=1.12;
      vec3 film=c*(1.5562*c+.060)/(c*(1.5066*c+.46)+.14);
      vec3 jas=max(film-.78,0.);
      c=min(film,.78)+jas/(1.+jas*1.35);
      c+=.060*c*(1.-c)*(2.*c-1.);
      vec2 q=v-.5; c*=1.-dot(q,q)*.30; c=enc(c); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.005; gl_FragColor=vec4(c,1.); }`,
    { czasowe: { value: false }, t: { value: A.texture }, tA: { value: ao2.texture }, tB: { value: up[1].texture }, tB0: { value: dn[0].texture }, tR: { value: ray.texture }, tO: { value: od.texture }, uWet: U.uWet, px: { value: new T.Vector2() }, pa: { value: new T.Vector2() }, uOst: { value: .2 }, uHaze: U.uHaze, uHor: U.uHor, uNight: U.uNight, uUnd: U.uUnd, uPr: U.uPr });
  const S = new T.Vector2(); let W = 0, H = 0; const w = new T.Vector3(), f = new T.Vector3();
  let k0 = 0; const wsz = (t, w, h) => { t.vw = Math.max(2, Math.round(w)); t.vh = Math.max(2, Math.round(h)); t.viewport.set(0, 0, t.vw, t.vh); t.scissor.set(0, 0, t.vw, t.vh); };
  const size = () => { R.getDrawingBufferSize(S); const m = Math.max(1, API.k), w = Math.max(64, Math.round(S.x * m)), h = Math.max(36, Math.round(S.y * m)); if (w !== W || h !== H) { W = w; H = h; k0 = 0; const r = k => [Math.max(2, W >> k), Math.max(2, H >> k)]; A.setSize(W, H); ao.setSize(...r(1)); ao2.setSize(...r(1)); od.setSize(...r(1)); ray.setSize(...r(2)); dn.forEach((d, i) => d.setSize(...r(i + 1))); up.forEach((d, i) => d?.setSize(...r(i + 1))); }
    if (k0 === API.k) return; k0 = API.k; const k = API.k / m; uKs.value.set(k, k); for (const t of [A, ao, ao2, od, ray, ...dn, ...up.slice(1)]) wsz(t, t.width * k, t.height * k); mOut.uniforms.pa.value.set(1 / A.vw, 1 / A.vh);  };
  const pass = (draw, m, to) => { quad.material = m; R.setRenderTarget(to); draw(sc, oc); };
  let historia;
  const API = { resetHistorii(){ historia?.reset(); }, dt:1/60, taa: false, k: 1, A, mOut, /* smugi słońca i mokre odbicia rysują się rzadko; raz za ekranem wczytywania, żeby nie kompilowały się w jeździe */ grzej(draw) { size(); const t = R.getRenderTarget(); pass(draw, mRay, ray); pass(draw, mOd, od); R.setRenderTarget(t); }, render(draw, scene, cam) {
    size(); R.setRenderTarget(A);
    const taa = this.taa && !this.tylko && cam.isPerspectiveCamera;
    mOut.uniforms.czasowe.value = !!taa;
    mOut.uniforms.uOst.value = (taa ? .64 : .43) + Math.max(0,1-API.k)*.65;
    mOut.uniforms.t.value = A.texture;
    if (taa) {
      historia ??= createTAA(A, rt, M);
      historia.rysuj(draw, scene, cam, this.dt);
    } else {
      historia?.reset();
      draw(scene, cam);
    }
    if (this.tylko) { pass(draw, mOut, null); return; }
    const auto=R.shadowMap.autoUpdate, clear=R.autoClear;
    R.shadowMap.autoUpdate=false;
    R.autoClear=false;
    try {
    nf.value.set(cam.near, cam.far); const ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); tan.value.set(ty * cam.aspect, ty); px.value.set(1 / ao.vw, 1 / ao.vh); const kolor=taa ? historia.polacz(pass,draw) : A.texture;
    mOut.uniforms.t.value=mOd.uniforms.t.value=kolor;
    pass(draw, mAo, ao); pass(draw, mBl, ao2);
    if (U.uWet.value > .05) { mw.value.copy(cam.matrixWorld); pr.value.copy(cam.projectionMatrix); vup.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); pass(draw, mOd, od); }
    for (let i = 0; i < N; i++) { const s = i ? dn[i - 1] : A; src.value = i ? s.texture : kolor; first.value = i ? 0 : 1; sp.value.set(1 / s.vw, 1 / s.vh); pass(draw, mDn, dn[i]); }
    for (let i = N - 2; i >= 1; i--) { const s = i === N - 2 ? dn[N - 1] : up[i + 1]; src.value = s.texture; hi.value = dn[i].texture; sp.value.set(1 / s.vw, 1 / s.vh); pass(draw, mUp, up[i]); }
    /* słońce na ekranie: smugi tylko wtedy, gdy patrzymy mniej więcej w jego stronę */
    w.copy(U.uSun.value).multiplyScalar(1000).add(cam.position); cam.getWorldDirection(f); const c = f.dot(U.uSun.value); w.project(cam); const k = Math.max(0, Math.min(1, (c - .35) / .4)) * (U.uUnd.value > 0 ? 0 : 1) * (1 - U.uNight.value * .8); sun.value.set(w.x * .5 + .5, w.y * .5 + .5, k); L.value.copy(U.uGlow.value).multiplyScalar(1.1);
    // Brak promieni pod horyzontem i przy pełnym zachmurzeniu.
    const promienie = k > .001 && L.value.r + L.value.g + L.value.b > .001;
    if (promienie) pass(draw, mRay, ray); else if (ray.k !== 0) { R.setRenderTarget(ray); R.clear(); } ray.k = promienie ? 1 : 0;

    mOut.uniforms.px.value.set(1.15 / W * Math.max(1, H / 1100), 1.15 / H * Math.max(1, H / 1100)); pass(draw, mOut, null);
    } finally { R.autoClear=clear; R.shadowMap.autoUpdate=auto; }
  } }; return API;
}
