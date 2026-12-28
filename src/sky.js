// Niebo, słońce, chmury, mgła, pogoda i opady
import { T, U, NOISE, lerp, sstep, clamp, damp } from './core.js';
const C = (...h) => h.map(x => new T.Color(x));
const KEY = [ // wysokość słońca w stopniach: zenit, horyzont, zamglenie bliższych planów, kolor słońca, siła słońca, kolor cienia, siła cienia
  [-14, ...C('#070c18', '#1a2432', '#10161f', '#000000'), 0, new T.Color('#4a5a78'), .55],
  [-7, ...C('#111b33', '#3d4660', '#232b3c', '#000000'), 0, new T.Color('#5f6d90'), .75],
  [-1, ...C('#2c4068', '#c98d6c', '#6d6872', '#ff7a48'), .25, new T.Color('#8088a4'), 1.05],
  [4, ...C('#46689a', '#e6b88c', '#a89a94', '#ff9f5c'), 2.2, new T.Color('#8794b4'), 1.2],
  [14, ...C('#4478ae', '#dccdb4', '#b9b3a8', '#ffc88e'), 3.5, new T.Color('#94a6c4'), 1.3],
  [32, ...C('#3a70b0', '#cbd8e0', '#b6c0c6', '#ffe6c4'), 3.9, new T.Color('#9fb2cc'), 1.4],
  [60, ...C('#336cb0', '#c2d5e4', '#b2bfc8', '#fff3e0'), 4.1, new T.Color('#a6b8d0'), 1.45]];
export const WEATHER = { // chmury, zasłonięcie słońca, mgła, deszcz, śnieg, wiatr
  slonecznie: { n: 'Słonecznie', cl: .3, ov: 0, fog: .0019, rain: 0, snow: 0, wind: .8, wet: 0 }, pochmurno: { n: 'Pochmurno', cl: .82, ov: .8, fog: .0026, rain: 0, snow: 0, wind: 1.3, wet: 0 }, deszcz: { n: 'Deszcz', cl: 1, ov: 1, fog: .004, rain: .65, snow: 0, wind: 1.6, wet: .85 }, burza: { n: 'Burza', cl: 1, ov: 1.15, fog: .005, rain: 1, snow: 0, wind: 3, wet: 1 }, mgla: { n: 'Mgła', cl: .9, ov: .75, fog: .013, rain: 0, snow: 0, wind: .3, wet: .3 }, snieg: { n: 'Śnieg', cl: .95, ov: .85, fog: .0046, rain: 0, snow: 1, wind: 1, wet: .15 },
};
export function createSky(scene, renderer, Q) {
  const u = { top: U.uTop, hor: U.uHor, haze: U.uHaze, uNz: U.uNz, sunC: { value: new T.Color() }, sun: { value: new T.Vector3() }, cl: { value: 0 }, ov: { value: 0 }, t: { value: 0 }, night: { value: 0 }, flash: { value: 0 }, alt: { value: 0 } };
  /* niebo malowane płasko: gradient, dwutonowe chmury i pasma lasu na horyzoncie */
  const dome = new T.Mesh(new T.SphereGeometry(4000, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,hor,haze,sunC,sun; uniform float cl,ov,t,night,flash,alt; ${NOISE}
    float den(vec2 p){ return fbm(p)*.50+fbm(p*2.7+5.)*.27+fbm(p*7.1+9.)*.15+fbm(p*17.+2.)*.08; }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.), dv=1.-min(ov,1.); vec3 c=mix(hor,top,smoothstep(0.,.62,y)*.85+.15*smoothstep(0.,.12,y)); float s=max(dot(v,sun),0.);
      c+=sunC*(pow(s,5.)*.16+pow(s,40.)*.2)*dv; c=mix(c,sunC*1.15+vec3(.12),smoothstep(.9988,.9991,s)*dv);
      if(night>.01){ vec2 q=v.xz/(v.y+.3)*46.; float r=h21(floor(q)); c+=vec3(.9,.92,1.)*step(.985,r)*smoothstep(.22,.1,length(fract(q)-.5))*(.35+.65*fract(r*97.))*night*(1.-cl)*smoothstep(.03,.25,y); float mo=dot(v,normalize(vec3(-.45,.5,.55))); c=mix(c,vec3(.98,.95,.84),smoothstep(.99915,.99935,mo)*night*dv); c+=vec3(.3,.36,.5)*pow(max(mo,0.),60.)*.35*night*dv; }
      if(v.y>.01){ /* chmury kłębiaste: gęstość z kilku skal szumu, światło z różnicy gęstości w stronę słońca */
        vec2 p=v.xz/(v.y+.13)*1.15+vec2(t*.006,t*.002), sd=normalize(sun.xz+vec2(.001))*.22; vec2 w=vec2(fbm(p*1.7),fbm(p*1.7+11.))-.5; float a=den(p+w*.5), a2=den(p+w*.5+sd);
        float th=mix(.60,.30,cl), m=smoothstep(th,th+mix(.20,.34,cl),a)*smoothstep(.0,.16,v.y), gr=smoothstep(th,th+.42,a); float l=clamp(.62+(a-a2)*3.4-gr*.34,0.,1.);
        vec3 lit=mix(hor,vec3(1.),.62*(1.-night))*(1.-.25*night)+sunC*.20*dv+sunC*pow(s,7.)*.35*(1.-gr)*dv, dk=mix(hor,top,.42)*mix(.86,.6,min(ov,1.)*.6); lit=mix(lit,mix(hor,vec3(1.),.10),min(ov,1.)); c=mix(c,mix(dk,lit,l),m*mix(.94,.75,night)); }
      if(alt<1.){ float az=atan(v.z,v.x)*5.0929; float h1=.016+.02*fbm(vec2(az*1.,2.))+.006*vn(vec2(az*22.,5.)), h2=.006+.014*fbm(vec2(az*1.6,9.))+.005*vn(vec2(az*34.,1.)); float k=1.-alt; c=mix(c,mix(hor,haze,.38),step(v.y,h1*k)); c=mix(c,mix(hor,haze,.72),step(v.y,h2*k)); }
      c+=vec3(.75,.82,1.)*flash; if(v.y<0.) c=mix(hor,haze,.3); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`.replace('+.0*l2(v.xz)', '') }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome); scene.fog = new T.FogExp2(0xffffff, .0005);
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = Q.shadow > 0; sun.shadow.mapSize.set(Q.shadow || 16, Q.shadow || 16); const R = Q.shadowR; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 520 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target); /* drugi, daleki cień: tylko nieruchome bryły (warstwa 5), odświeżany co kilkadziesiąt metrów; sam nic nie świeci */
  const D = Q.dal, far = D ? new T.DirectionalLight(0xffffff, 1e-5) : null, fq = { x: 1e9, z: 0, t: 0, d: new T.Vector3() }; if (far) { far.castShadow = true; far.shadow.mapSize.set(2048, 2048); Object.assign(far.shadow.camera, { left: -D, right: D, top: D, bottom: -D, near: 1, far: 1500 }); far.shadow.camera.layers.set(5); far.shadow.bias = -.0011; far.shadow.normalBias = .35; far.shadow.autoUpdate = false; scene.add(far, far.target); }
  const hemi = new T.HemisphereLight(0xffffff, 0x4a4a38, 0); scene.add(hemi);
  /* opady */
  const NP = Q.rain, rg = new T.BufferGeometry(), rp = new Float32Array(NP * 6), rs = new Float32Array(NP * 2); for (let i = 0; i < NP; i++) { const a = [Math.random(), Math.random(), Math.random()]; rp.set(a, i * 6); rp.set(a, i * 6 + 3); rs[i * 2 + 1] = 1; } rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('e', new T.BufferAttribute(rs, 1));
  const ru = { t: U.uTime, cam: U.uCamR, a: { value: 0 }, col: { value: new T.Color() }, vel: { value: new T.Vector3() } };
  const rain = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ru, vertexShader: 'attribute float e; uniform float t; uniform vec3 cam,vel; varying float o; void main(){ vec3 B=vec3(34.,18.,34.); vec3 fall=vec3(2.,-15.,.8)*(.85+.3*position.x); vec3 p=position*B+fall*t; p=cam+(fract((p-cam)/B)-.5)*B; p-=(fall-vel)*e*.026; o=(1.-e)*.8+.2; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a; uniform vec3 col; varying float o; void main(){ gl_FragColor=vec4(col,a*o); \n#include <colorspace_fragment>\n}' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const sg = new T.BufferGeometry(), sp = new Float32Array(NP * 3).map(() => Math.random()); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const snow = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ru, px: { value: 1 } }, vertexShader: 'uniform float t,px; uniform vec3 cam; void main(){ vec3 B=vec3(30.,16.,30.); vec3 p=position*B+vec3(.8+sin(t*.7+position.z*20.)*.6,-1.5-position.x,.4+cos(t*.6+position.y*20.)*.6)*t*vec3(1.,1.,1.); p=cam+(fract((p-cam)/B)-.5)*B; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*clamp(26./-m.z,1.,7.); }', fragmentShader: 'uniform float a; uniform vec3 col; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col*1.4,a*smoothstep(.5,.15,d)); \n#include <colorspace_fragment>\n}' })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
  const S = { hour: 15.5, speed: 1, w: { ...WEATHER.slonecznie }, id: 'slonecznie', wet: 0, snow: 0, elev: 30, flashT: 6, thunder: null, expo: 1 };
  const top = new T.Color(), hor = new T.Color(), sc = new T.Color(), gray = new T.Color(); const hz = new T.Color(), sh = new T.Color();
  let fc = null; const dal = () => { if (!far || !fc) return; const d = U.uSun.value, now = performance.now(), m = Math.hypot(fc.x - fq.x, fc.z - fq.z); if (m < 40 && d.dot(fq.d) > .99996 && now - fq.t < (now - fq.t0 < 9000 ? 900 : 4000)) return; if (m > 300) fq.t0 = now; fq.x = fc.x; fq.z = fc.z; fq.t = now; fq.d.copy(d); far.target.position.set(fc.x, 0, fc.z); far.position.copy(far.target.position).addScaledVector(d, 700); far.target.updateMatrixWorld(); far.updateMatrixWorld(); far.shadow.needsUpdate = true; };
  return { dome, S, sun, hemi, snowPts: snow, dal,
    set(id, now) { S.id = id; if (now) { S.w = { ...WEATHER[id] }; S.wet = S.w.wet; S.snow = S.w.snow; } },
    update(dt, cam, focus) {
      fc = focus; S.hour = (S.hour + dt * S.speed / 60) % 24; const g = WEATHER[S.id]; for (const k of ['cl', 'ov', 'fog', 'rain', 'snow', 'wind']) S.w[k] = damp(S.w[k], g[k], .5, dt); S.wet = damp(S.wet, g.wet, g.wet > S.wet ? .2 : .05, dt); S.snow = damp(S.snow, g.snow, g.snow > S.snow ? .12 : .2, dt);
      const lat = .897, dec = .27, H = (S.hour - 12.7) / 12 * Math.PI, sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), sx = -Math.cos(dec) * Math.sin(H), sz = Math.sqrt(Math.max(0, 1 - sy * sy - sx * sx)) * (Math.cos(H) * Math.cos(dec) * Math.sin(lat) - Math.sin(dec) * Math.cos(lat) > 0 ? 1 : -1); u.sun.value.set(sx, sy, sz).normalize(); const el = S.elev = Math.asin(sy) * 180 / Math.PI;
      let i = 0; while (i < KEY.length - 2 && el > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((el - a[0]) / (b[0] - a[0]), 0, 1); top.lerpColors(a[1], b[1], t); hor.lerpColors(a[2], b[2], t); hz.lerpColors(a[3], b[3], t); sc.lerpColors(a[4], b[4], t); sh.lerpColors(a[6], b[6], t); let si = lerp(a[5], b[5], t), amb = lerp(a[7], b[7], t); const ov = Math.min(1, S.w.ov), L = .3 * hor.r + .59 * hor.g + .11 * hor.b, dk = 1 - .3 * Math.max(0, S.w.ov - .7), night = sstep(-1, -9, el);
      gray.setRGB(L * .74 * dk, L * .84 * dk, L * .92 * dk); hor.lerp(gray, ov * .85); gray.multiplyScalar(.72); top.lerp(gray, ov * .88); hz.lerp(gray, ov * .8);
      S.flash = Math.max(0, (S.flash || 0) - dt * 5); if (S.id === 'burza' && S.w.rain > .6 && (S.flashT -= dt) < 0) { S.flash = 1; S.flashT = 5 + Math.random() * 12; S.thunder?.(); }
      U.uTop.value.copy(top); U.uHor.value.copy(hor); U.uHaze.value.copy(hz); u.alt.value = sstep(60, 500, cam.position.y); u.sunC.value.copy(sc).multiplyScalar(Math.min(1, si / 2.5)); u.cl.value = S.w.cl; u.ov.value = S.w.ov; u.t.value += dt * S.w.wind; u.night.value = night; u.flash.value = S.flash * S.flash * .7;
      const moon = night * .75 * (1 - ov * .8); sun.intensity = si * (1 - ov * .9) + moon; sun.color.copy(si > .01 ? sc : gray.set(0x9db4e0)); const dir = si > .01 ? u.sun.value : new T.Vector3(-.45, .5, .55).normalize(); U.uSun.value.copy(dir); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity);
      const tx = Q.shadowR * 2 / (Q.shadow || 1); const rgt = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize(), up = new T.Vector3().crossVectors(dir, rgt), f = focus; const p = rgt.clone().multiplyScalar(Math.round(f.dot(rgt) / tx) * tx).addScaledVector(up, Math.round(f.dot(up) / tx) * tx).addScaledVector(dir, f.dot(dir)); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(dir, 260); sun.target.updateMatrixWorld();
      U.uGlow.value.copy(sc).multiplyScalar(.34 * (1 - ov) * Math.min(1, si)); U.uFog.value.set(S.w.fog * (Q.fogK || 1), .97); scene.fog.color.copy(hor); scene.fog.density = S.w.fog * (Q.fogK || 1) * .9;
      hemi.intensity = amb * (Q.post ? 1.36 + night * 1.5 : 1 + night * .15) * (1 + ov * .35 * (1 - night)) + S.flash * 2; hemi.color.copy(sh).lerp(gray.setRGB(.82, .86, .92), ov * .7 * (1 - night)); hemi.groundColor.copy(hz).multiplyScalar(Q.post ? .60 : .55); S.expo = 1;
      U.uLamp.value = sstep(1.5, -3, el - ov * 2.2) * (Q.post ? 2 : 1.3); U.uNight.value = sstep(3, -4, el - ov * 2); U.uWet.value = S.wet; U.uSnow.value = S.snow; U.uWind.value = S.w.wind;
      ru.col.value.copy(hor).multiplyScalar(1.1).addScalar(.02 + U.uLamp.value * .03); ru.a.value = S.w.rain * .42; rain.visible = S.w.rain > .03; snow.visible = S.w.snow > .03; snow.material.uniforms.a.value = 0; ru.a.value = Math.max(S.w.rain * .42, S.w.snow * .85); snow.material.uniforms.px.value = renderer.getPixelRatio();
      S.night = night; S.amb = amb;
    } };
}
