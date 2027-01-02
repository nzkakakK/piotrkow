import { zdarz } from './przyciecia.js';
import { ustawCien, modelSwiatla } from './swiatlo.js';
// Niebo, słońce, chmury, mgła, pogoda i opady
import { T, U, NOISE, lerp, sstep, clamp, damp } from './core.js';
const C = (...h) => h.map(x => new T.Color(x));
const KEY = [ // wysokość słońca w stopniach: zenit, horyzont, zamglenie bliższych planów, kolor słońca, siła słońca, kolor cienia, siła cienia
  [-14, ...C('#070b16', '#2b2a32', '#151820', '#000000'), 0, new T.Color('#4c596c'), .55],
  [-7, ...C('#131c38', '#5a5560', '#2a2d38', '#000000'), 0, new T.Color('#69758a'), .75],
  [-1, ...C('#2b3a70', '#e8804e', '#84607a', '#ff6a3a'), .5, new T.Color('#8482ac'), 1.0],
  [4, ...C('#3d6299', '#f5a45e', '#c08a7c', '#ff8a40'), 3.0, new T.Color('#8490b8'), 1.1],
  [14, ...C('#3f76ae', '#ecc894', '#c6b09a', '#ffb870'), 4.0, new T.Color('#8fa2c4'), 1.2],
  [32, ...C('#3a70b0', '#cbd8e0', '#b6c0c6', '#ffe6c4'), 3.9, new T.Color('#9fb2cc'), 1.4],
  [60, ...C('#336cb0', '#c2d5e4', '#b2bfc8', '#fff3e0'), 4.1, new T.Color('#a6b8d0'), 1.45]];
export const WEATHER = { // chmury, zasłonięcie słońca, mgła, deszcz, śnieg, wiatr
  slonecznie: { n: 'Słonecznie', cl: .3, ov: 0, fog: .0019, rain: 0, snow: 0, wind: .8, wet: 0 }, pochmurno: { n: 'Pochmurno', cl: .82, ov: .8, fog: .0026, rain: 0, snow: 0, wind: 1.3, wet: 0 }, deszcz: { n: 'Deszcz', cl: 1, ov: 1, fog: .004, rain: .65, snow: 0, wind: 1.6, wet: .85 }, burza: { n: 'Burza', cl: 1, ov: 1.15, fog: .005, rain: 1, snow: 0, wind: 3, wet: 1 }, mgla: { n: 'Mgła', cl: .9, ov: .75, fog: .013, rain: 0, snow: 0, wind: .3, wet: .3 }, snieg: { n: 'Śnieg', cl: .95, ov: .85, fog: .0046, rain: 0, snow: 1, wind: 1, wet: .15 },
};
/* chmury: barwa E dodawana do nieba i przepuszczalność T */
const CHMURY = `      if(v.y>.01){ /* chmury kłębiaste: gęstość z kilku skal szumu, światło z różnicy gęstości w stronę słońca */
        vec2 p=v.xz/(v.y+.13)*1.15+vec2(t*.006,t*.002), sd=normalize(sun.xz+vec2(.001))*.22; vec2 w=vec2(fbm(p*1.7),fbm(p*1.7+11.))-.5; float a=den(p+w*.5), a2=den(p+w*.5+sd);
        float th=mix(.60,.30,cl), m=smoothstep(th,th+mix(.20,.34,cl),a)*smoothstep(.0,.16,v.y), gr=smoothstep(th,th+.42,a); float l=clamp(.62+(a-a2)*3.4-gr*.34,0.,1.); l=mix(l,.3+.35*l,night);
        vec3 lit=mix(hor,vec3(1.),.62*(1.-night))*(1.-.25*night)+sunC*.20*dv+sunC*pow(s,7.)*.35*(1.-gr)*dv, dk=mix(hor,top,.42)*mix(.86,.6,min(ov,1.)*.6); lit=mix(lit,mix(hor,vec3(1.),.10),min(ov,1.)); float ma=m*mix(.94,.75,night); E=mix(E,mix(dk,lit,l),ma); T*=1.-ma; }
      if(uPr>.01&&v.y>.012&&night<.95){ /* cumulusy: osobne kłęby o płaskiej, ciemniejszej podstawie; próbki wzdłuż promienia dają bryłę */
        vec2 sd=normalize(sun.xz+vec2(.001)); float al=0., li=0.; for(int i=0;i<7;i++){ float h=float(i)/6.; vec2 p=v.xz/(v.y+.045)*(.62+h*.16)+vec2(t*.004,t*.0015)+3.; float b=fbm(p*.9+7.), g=b*.62+fbm(p*3.1+2.)*.26+fbm(p*9.+5.)*.12; float th=.545-.12*cl+h*h*.17, q=smoothstep(th,th+.05,g); float g2=fbm((p+sd*.16)*.9+7.)*.62+fbm((p+sd*.07)*3.1+2.)*.26+.06; float lu=clamp(.30+.62*h+(g-g2)*3.2,0.,1.); li+=(1.-al)*q*lu; al+=(1.-al)*q*.62; }
        float fa=smoothstep(.012,.10,v.y)*al*uPr*(1.-min(ov,1.)*.8); vec3 lit=mix(vec3(.96,.97,1.),sunC*.35+.68,.5), dk=mix(hor,top,.35)*.80; vec3 k=mix(dk,lit,clamp(li/max(al,.01),0.,1.)); k=mix(k,hor,smoothstep(.22,.02,v.y)*.55); fa*=1.-night; E=mix(E,k,fa); T*=1.-fa; }`;
export function createSky(scene, renderer, Q) {
  const u = { top: U.uTop, hor: U.uHor, haze: U.uHaze, uNz: U.uNz, uPr: U.uPr, sunC: { value: new T.Color() }, sun: { value: new T.Vector3() }, cl: { value: 0 }, ov: { value: 0 }, t: { value: 0 }, night: { value: 0 }, flash: { value: 0 }, alt: { value: 0 } };
  /* na PC chmury liczą się do osobnej mapy nieba (ośmiościan rozłożony na kwadrat), po jednym pasku na klatkę; kopuła tylko z niej czyta */
  const MAPA = Q.post ? (Q.post > 1 ? 2048 : 1536) : 0, PASKI = 32, mapa = MAPA ? new T.WebGLRenderTarget(MAPA, MAPA, { type: T.HalfFloatType, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false }) : null; if (mapa) u.uCh = { value: mapa.texture };
  const mq = mapa && new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 w; void main(){ w=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 w; uniform vec3 top,hor,haze,sunC,sun; uniform float cl,ov,t,night,flash,alt,uPr; ${NOISE}
    float den(vec2 p){ return fbm(p)*.50+fbm(p*2.7+5.)*.27+fbm(p*7.1+9.)*.15+fbm(p*17.+2.)*.08; }
    void main(){ vec2 o=vec2(w.x+w.y,w.x-w.y)*.5; vec3 v=normalize(vec3(o.x,max(1.-abs(o.x)-abs(o.y),0.),o.y)), E=vec3(0.); float T=1., dv=1.-min(ov,1.), s=max(dot(v,sun),0.);
${CHMURY}
      gl_FragColor=vec4(E,T); }` })), ms = mapa && new T.Scene(), mc = mapa && new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); let pasek = 0, pelna = true; const ps = new T.Vector3(), pw = [0, 0]; if (mapa) { mq.frustumCulled = false; ms.add(mq); }
  const chmury = () => {
    if (!mapa) return;
    const d = u.sun.value, kat = d.dot(ps);
    const zmiana = Math.abs(u.cl.value - pw[0]) + Math.abs(u.ov.value - pw[1]);
    // Pełna mapa tylko na start i po skoku czasu. Wcześniej narastający
    // deszcz wielokrotnie wymuszał przeliczenie całych 2048 × 2048 naraz.
    if (pelna || kat < .995) {
      mapa.scissorTest = false;
      pelna = false;
      pasek = 0;
    } else {
      const h = MAPA / PASKI;
      const ile = Math.min(PASKI-pasek, zmiana>.045 || kat<.9998 ? 4 : zmiana>.014 ? 2 : 1);
      mapa.scissorTest = true;
      mapa.scissor.set(0, pasek*h, MAPA, ile*h);
      pasek = (pasek+ile)%PASKI;
    }
    if (!pasek) {
      ps.copy(d); pw[0]=u.cl.value; pw[1]=u.ov.value;
    }
    const t0 = renderer.getRenderTarget(), ac = renderer.autoClear, sh = renderer.shadowMap.autoUpdate;
    renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
    try { renderer.setRenderTarget(mapa); renderer.render(ms, mc); }
    finally { renderer.setRenderTarget(t0); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; }
  };
  /* niebo malowane płasko: gradient, dwutonowe chmury i pasma lasu na horyzoncie */
  const dome = new T.Mesh(new T.SphereGeometry(4000, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; ${MAPA ? 'uniform sampler2D uCh;' : ''} uniform vec3 top,hor,haze,sunC,sun; uniform float cl,ov,t,night,flash,alt,uPr; ${NOISE}
    float den(vec2 p){ return fbm(p)*.50+fbm(p*2.7+5.)*.27+fbm(p*7.1+9.)*.15+fbm(p*17.+2.)*.08; }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.), dv=1.-min(ov,1.); vec3 c=mix(hor,top,smoothstep(0.,.62,y)*.85+.15*smoothstep(0.,.12,y)); float s=max(dot(v,sun),0.);
      // Ciepły pas przy słońcu, chłodniejszy horyzont po przeciwnej stronie.
      float nisko=1.-smoothstep(.04,.48,sun.y);
      float pas=(1.-smoothstep(.0,.32,y))*nisko*dv*(1.-night);
      // Zmierzch po stronie przeciwnej do słońca ma chłodniejszy dolny pas
      // i wąską różową poświatę powyżej cienia Ziemi.
      float przeciw=max(0.,-dot(v,sun));
      float zmierzch=(1.-smoothstep(.015,.23,abs(sun.y)))*dv*przeciw*(1.-night);
      float luk=1.-smoothstep(.015,.105,abs(y-.105));
      c=mix(c,top,(.19*pas+.34*zmierzch)*(1.-s));
      c=mix(c,vec3(.78,.32,.35),zmierzch*luk*.34);
      float s2=s*s,s5=s2*s2*s,s10=s5*s5,s20=s10*s10;
      c+=sunC*(s5*(.14+.26*pas)+s20*s20*.23)*dv;
      // Tarcza i szersza poświata. Wygładzanie tarczy w skali piksela.
      float odl=length(v-sun), pxSl=max(.0004,.6*fwidth(odl));
      float tarcza=1.-smoothstep(.005-pxSl,.005+pxSl,odl);
      c+=sunC*dv*(.33/(1.+1750.*odl*odl)+1.55*tarcza);
      if(night>.01){
        vec2 q=v.xz/(y+.3)*46.;
        float r=h21(floor(q));
        float filtr=clamp(length(fwidth(q))*.45,.035,.28);
        float punkt=1.-smoothstep(.15-filtr,.15+filtr,length(fract(q)-.5));
        c+=vec3(.9,.92,1.)*step(.985,r)*punkt*(.35+.65*fract(r*97.))*night*(1.-cl)*smoothstep(.03,.25,y);
        vec3 ks=normalize(vec3(-.45,.5,.55));
        float dystans=length(v-ks), szer=max(.0004,.6*fwidth(dystans));
        float tarczaK=1.-smoothstep(.0046-szer,.0046+szer,dystans);
        c+=vec3(.32,.43,.69)*(.09/(1.+120.*dystans*dystans)+.21/(1.+2400.*dystans*dystans))*night*dv;
        c=mix(c,vec3(1.,.96,.84),tarczaK*night*dv);
      }
      ${MAPA ? 'if(v.y>.004){ vec2 q=v.xz/(abs(v.x)+v.y+abs(v.z)); vec4 ch=textureLod(uCh,vec2(q.x+q.y,q.x-q.y)*.5+.5,0.); c=c*ch.a+ch.rgb; }' : CHMURY.replace('float ma=m*mix(.94,.75,night); E=mix(E,mix(dk,lit,l),ma); T*=1.-ma;', 'c=mix(c,mix(dk,lit,l),m*mix(.94,.75,night));').replace('fa*=1.-night; E=mix(E,k,fa); T*=1.-fa;', 'c=mix(c,mix(k,c,night),fa);')}
      if(alt<1.){ float az=atan(v.z,v.x)*5.0929; float h1=.016+.02*fbm(vec2(az*1.,2.))+.006*vn(vec2(az*22.,5.)), h2=.006+.014*fbm(vec2(az*1.6,9.))+.005*vn(vec2(az*34.,1.)); float k=1.-alt;
        float px=max(.0004,fwidth(v.y)*.7);
        c=mix(c,mix(hor,haze,.38),1.-smoothstep(h1*k-px,h1*k+px,v.y));
        c=mix(c,mix(hor,haze,.72),1.-smoothstep(h2*k-px,h2*k+px,v.y)); }
      c+=vec3(.75,.82,1.)*flash; if(v.y<0.) c=mix(hor,haze,.3); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`.replace('+.0*l2(v.xz)', '') }));
  dome.frustumCulled = false; dome.renderOrder = 90; /* na końcu: chmury liczą się tylko tam, gdzie nic nie zasłania nieba */ scene.add(dome); scene.fog = new T.FogExp2(0xffffff, .0005);
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = Q.shadow > 0; sun.shadow.mapSize.set(Q.shadow || 16, Q.shadow || 16); const R = Q.shadowR; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 520 }); sun.shadow.bias = -.00014; sun.shadow.normalBias = .05; if (Q.post && Q.shadow > 2100) sun.shadow.radius = 1 / (2 * R); /* miękki cień z core.js; wartość mówi, jaka część mapy przypada na metr */ scene.add(sun, sun.target); /* drugi, daleki cień: tylko nieruchome bryły (warstwa 5), odświeżany co kilkadziesiąt metrów; sam nic nie świeci */
  const D = Q.dal, far = D ? new T.DirectionalLight(0xffffff, 1e-5) : null, fq = { x: 1e9, z: 0, t: 0, d: new T.Vector3() }; if (far) { far.castShadow = true; far.shadow.mapSize.set(2048, 2048); Object.assign(far.shadow.camera, { left: -D, right: D, top: D, bottom: -D, near: 1, far: 1500 }); far.shadow.camera.layers.set(5); far.shadow.bias = -.0011; far.shadow.normalBias = .35; far.shadow.autoUpdate = false; scene.add(far, far.target); }
  const hemi = new T.HemisphereLight(0xffffff, 0x4a4a38, 0); scene.add(hemi);
  /* opady */
  const NP = Q.rain, rg = new T.BufferGeometry(), rp = new Float32Array(NP * 6), rs = new Float32Array(NP * 2); for (let i = 0; i < NP; i++) { const a = [Math.random(), Math.random(), Math.random()]; rp.set(a, i * 6); rp.set(a, i * 6 + 3); rs[i * 2 + 1] = 1; } rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('e', new T.BufferAttribute(rs, 1));
  const ru = { t: U.uTime, cam: U.uCamR, a: { value: 0 }, col: { value: new T.Color() }, vel: { value: new T.Vector3() } };
  const rain = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ru, vertexShader: 'attribute float e; uniform float t; uniform vec3 cam,vel; varying float o; void main(){ vec3 B=vec3(34.,18.,34.); vec3 fall=vec3(2.,-15.,.8)*(.85+.3*position.x); vec3 p=position*B+fall*t; p=cam+(fract((p-cam)/B)-.5)*B; p-=(fall-vel)*e*.026; o=(1.-e)*.8+.2; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a; uniform vec3 col; varying float o; void main(){ gl_FragColor=vec4(col,a*o);\n#include <colorspace_fragment>\n}' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const sg = new T.BufferGeometry(), sp = new Float32Array(NP * 3).map(() => Math.random()); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const snow = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ru, px: { value: 1 } }, vertexShader: 'uniform float t,px; uniform vec3 cam; void main(){ vec3 B=vec3(30.,16.,30.); vec3 p=position*B+vec3(.8+sin(t*.7+position.z*20.)*.6,-1.5-position.x,.4+cos(t*.6+position.y*20.)*.6)*t*vec3(1.,1.,1.); p=cam+(fract((p-cam)/B)-.5)*B; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*clamp(26./-m.z,1.,7.); }', fragmentShader: 'uniform float a; uniform vec3 col; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col*1.4,a*smoothstep(.5,.15,d));\n#include <colorspace_fragment>\n}' })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
  const S = { hour: 15.5, speed: 1, w: { ...WEATHER.slonecznie }, id: 'slonecznie', wet: 0, snow: 0, elev: 30, flashT: 6, thunder: null, expo: 1 };
  const top = new T.Color(), hor = new T.Color(), sc = new T.Color(), gray = new T.Color(); const hz = new T.Color(), sh = new T.Color();
  const swiatlo = modelSwiatla(sun,hemi,u,S,Q);
  const celDali = new T.Vector3();
  let fc = null;
  const dal = () => {
    if (!far || !fc) return;
    const d = U.uSun.value, now = performance.now(), m = Math.hypot(fc.x - fq.x, fc.z - fq.z);
    if (m < 85 && d.dot(fq.d) > .99996 && now - fq.t < (now - fq.t0 < 9000 ? 900 : 4000)) return;
    if (m > 300) fq.t0 = now;
    fq.x = fc.x; fq.z = fc.z; fq.t = now; fq.d.copy(d);
    ustawCien(far,d,celDali.set(fc.x,0,fc.z),D*2/2048,700);
    far.shadow.needsUpdate = true;
    zdarz('daleki cień');
  };
  return { swiatla: { scena: scene, kier: far ? [sun, far] : [sun], polsf: hemi, refl: null }, get dalCzeka() { return !!far?.shadow.needsUpdate; }, chmury, dome, S, sun, hemi, snowPts: snow, dal,
    set(id, now) { if (!WEATHER[id]) id = 'slonecznie'; /* nieznana nazwa ze starego zapisu */ S.id = id; if (now) { S.w = { ...WEATHER[id] }; S.wet = S.w.wet; S.snow = S.w.snow; } },
    update(dt, cam, focus) {
      fc = focus; S.hour = (S.hour + dt * S.speed / 60) % 24; const g = WEATHER[S.id]; for (const k of ['cl', 'ov', 'fog', 'rain', 'snow', 'wind']) S.w[k] = damp(S.w[k], g[k], .5, dt); S.wet = damp(S.wet, g.wet, g.wet > S.wet ? .2 : .05, dt); S.snow = damp(S.snow, g.snow, g.snow > S.snow ? .12 : .2, dt);
      const lat = .897, dec = .27, H = (S.hour - 12.7) / 12 * Math.PI, sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), sx = -Math.cos(dec) * Math.sin(H), sz = Math.sqrt(Math.max(0, 1 - sy * sy - sx * sx)) * (Math.cos(H) * Math.cos(dec) * Math.sin(lat) - Math.sin(dec) * Math.cos(lat) > 0 ? 1 : -1); u.sun.value.set(sx, sy, sz).normalize(); const el = S.elev = Math.asin(sy) * 180 / Math.PI;
      let i = 0; while (i < KEY.length - 2 && el > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((el - a[0]) / (b[0] - a[0]), 0, 1); top.lerpColors(a[1], b[1], t); hor.lerpColors(a[2], b[2], t); hz.lerpColors(a[3], b[3], t); sc.lerpColors(a[4], b[4], t); sh.lerpColors(a[6], b[6], t); let si = lerp(a[5], b[5], t), amb = lerp(a[7], b[7], t); const ov = Math.min(1, S.w.ov), L = .3 * hor.r + .59 * hor.g + .11 * hor.b, dk = 1 - .3 * Math.max(0, S.w.ov - .7), night = sstep(-1, -9, el);
      gray.setRGB(L * .74 * dk, L * .84 * dk, L * .92 * dk); hor.lerp(gray, ov * .85); gray.multiplyScalar(.72); top.lerp(gray, ov * .88); hz.lerp(gray, ov * .8); if (night > 0) { /* łuna miasta na chmurach */ hor.lerp(gray.set('#4c3f42'), night * ov * .7); hz.lerp(gray.set('#292730'), night * ov * .6); top.lerp(gray.set('#191a24'), night * ov * .7); }
      S.flash = Math.max(0, (S.flash || 0) - dt * 5); if (S.id === 'burza' && S.w.rain > .6 && (S.flashT -= dt) < 0) { S.flash = 1; S.flashT = 5 + Math.random() * 12; S.thunder?.(); }
      U.uTop.value.copy(top); U.uHor.value.copy(hor); U.uHaze.value.copy(hz); u.alt.value = sstep(60, 500, cam.position.y); u.sunC.value.copy(sc).multiplyScalar(Math.min(1, si / 2.5)); u.cl.value = S.w.cl; u.ov.value = S.w.ov; u.t.value += dt * S.w.wind; u.night.value = night; u.flash.value = S.flash * S.flash * .7;
      const dir = swiatlo(dt,el,si,amb,sc,sh,ov,night,L);
      ustawCien(sun,dir,focus,2*R/(Q.shadow || 1),260);
      const mg = 1 + 1.1 * sstep(-7, 1, el) * sstep(15, 5, el); U.uFog.value.set(S.w.fog * (Q.fogK || 1) * mg, .97); scene.fog.color.copy(hor); scene.fog.density = S.w.fog * (Q.fogK || 1) * .9;
      S.expo = 1;
      U.uLamp.value = sstep(1.5, -3, el - ov * 2.2) * (Q.post ? 2 : 1.3); U.uNight.value = sstep(3, -4, el - ov * 2); U.uWet.value = S.wet; U.uSnow.value = S.snow; U.uWind.value = S.w.wind;
      ru.col.value.copy(hor).multiplyScalar(1.1).addScalar(.02 + U.uLamp.value * .03); ru.a.value = S.w.rain * .42; rain.visible = S.w.rain > .03; snow.visible = S.w.snow > .03; snow.material.uniforms.a.value = 0; ru.a.value = Math.max(S.w.rain * .42, S.w.snow * .85); snow.material.uniforms.px.value = renderer.getPixelRatio();
      S.night = night; S.amb = amb;
    } };
}
