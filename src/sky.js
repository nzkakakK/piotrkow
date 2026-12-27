// Niebo, słońce, chmury, mgła, pogoda i opady
import { T, U, NOISE, lerp, sstep, clamp, damp } from './core.js';
const C = (...h) => h.map(x => new T.Color(x));
const KEY = [ // wysokość słońca w stopniach: zenit, horyzont, zamglenie bliższych planów, kolor słońca, siła słońca, kolor cienia, siła cienia
  [-14, ...C('#0b1638', '#22406a', '#142548', '#000000'), 0, new T.Color('#3d5fa8'), .62],
  [-7, ...C('#16265c', '#5b4f8c', '#2b3566', '#000000'), 0, new T.Color('#5a68b4'), .8],
  [-1, ...C('#2f4488', '#f0805c', '#7a5488', '#ff6a3a'), .25, new T.Color('#8f80c0'), 1.15],
  [4, ...C('#5a78b0', '#ffb066', '#c4786e', '#ff9448'), 2.1, new T.Color('#9a86cc'), 1.4],
  [14, ...C('#5a9fc0', '#ffd08a', '#e09a70', '#ffb868'), 3.2, new T.Color('#979cd8'), 1.6],
  [32, ...C('#46a0c8', '#fbe6b8', '#cfc09c', '#ffdca0'), 3.4, new T.Color('#9db0e0'), 1.75],
  [60, ...C('#3c93d0', '#cde9ee', '#a9cbd2', '#fff2d2'), 3.5, new T.Color('#a8bfe6'), 1.8]];
export const WEATHER = { // chmury, zasłonięcie słońca, mgła, deszcz, śnieg, wiatr
  slonecznie: { n: 'Słonecznie', cl: .3, ov: 0, fog: .0019, rain: 0, snow: 0, wind: .8, wet: 0 }, pochmurno: { n: 'Pochmurno', cl: .82, ov: .8, fog: .0026, rain: 0, snow: 0, wind: 1.3, wet: 0 }, deszcz: { n: 'Deszcz', cl: 1, ov: 1, fog: .004, rain: .65, snow: 0, wind: 1.6, wet: .85 }, burza: { n: 'Burza', cl: 1, ov: 1.15, fog: .005, rain: 1, snow: 0, wind: 3, wet: 1 }, mgla: { n: 'Mgła', cl: .9, ov: .75, fog: .013, rain: 0, snow: 0, wind: .3, wet: .3 }, snieg: { n: 'Śnieg', cl: .95, ov: .85, fog: .0046, rain: 0, snow: 1, wind: 1, wet: .15 },
};
export function createSky(scene, renderer, Q) {
  const u = { top: U.uTop, hor: U.uHor, haze: U.uHaze, uNz: U.uNz, sunC: { value: new T.Color() }, sun: { value: new T.Vector3() }, cl: { value: 0 }, ov: { value: 0 }, t: { value: 0 }, night: { value: 0 }, flash: { value: 0 }, alt: { value: 0 } };
  /* niebo malowane płasko: gradient, dwutonowe chmury i pasma lasu na horyzoncie */
  const dome = new T.Mesh(new T.SphereGeometry(4000, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,hor,haze,sunC,sun; uniform float cl,ov,t,night,flash,alt; ${NOISE}
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.), dv=1.-min(ov,1.); vec3 c=mix(hor,top,smoothstep(0.,.62,y)*.85+.15*smoothstep(0.,.12,y)); float s=max(dot(v,sun),0.);
      c+=sunC*(pow(s,5.)*.16+pow(s,40.)*.2)*dv; c=mix(c,sunC*1.15+vec3(.12),smoothstep(.9988,.9991,s)*dv);
      if(night>.01){ vec2 q=v.xz/(v.y+.3)*46.; float r=h21(floor(q)); c+=vec3(.9,.92,1.)*step(.985,r)*smoothstep(.22,.1,length(fract(q)-.5))*(.35+.65*fract(r*97.))*night*(1.-cl)*smoothstep(.03,.25,y); float mo=dot(v,normalize(vec3(-.45,.5,.55))); c=mix(c,vec3(.98,.95,.84),smoothstep(.99915,.99935,mo)*night*dv); c+=vec3(.3,.36,.5)*pow(max(mo,0.),60.)*.35*night*dv; }
      if(v.y>.01){ vec2 p=v.xz/(v.y+.16)*vec2(2.6,4.4)+vec2(t*.012,t*.004); float a=fbm(p)*.62+fbm(p*.41+3.)*.5; float th=mix(.76,.4,cl), m=smoothstep(th,th+.03,a)*smoothstep(.015,.1,v.y); float b=fbm(p+vec2(.0,.55)*sign(v.z)+.35)*.62+fbm(p*.41+3.2)*.5; float l=smoothstep(th+.02,th+.05,a)*smoothstep(-.02,.02,a-b+.06); vec3 lit=mix(hor,vec3(1.),.5*(1.-night))+sunC*.22*dv, dk=mix(hor,top,.3+.2*night); lit=mix(lit,mix(hor,vec3(1.),.12),min(ov,1.)); c=mix(c,mix(dk,lit,l),m*.92); }
      if(alt<1.){ float az=atan(v.z,v.x)*5.0929; float h1=.016+.02*fbm(vec2(az*1.,2.))+.006*vn(vec2(az*22.,5.)), h2=.006+.014*fbm(vec2(az*1.6,9.))+.005*vn(vec2(az*34.,1.)); float k=1.-alt; c=mix(c,mix(hor,haze,.38),step(v.y,h1*k)); c=mix(c,mix(hor,haze,.72),step(v.y,h2*k)); }
      c+=vec3(.75,.82,1.)*flash; if(v.y<0.) c=mix(hor,haze,.3); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`.replace('+.0*l2(v.xz)', '') }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome); scene.fog = new T.FogExp2(0xffffff, .0005);
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = Q.shadow > 0; sun.shadow.mapSize.set(Q.shadow || 16, Q.shadow || 16); const R = Q.shadowR; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 520 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target); const hemi = new T.HemisphereLight(0xffffff, 0x4a4a38, 0); scene.add(hemi);
  /* opady */
  const NP = Q.rain, rg = new T.BufferGeometry(), rp = new Float32Array(NP * 6), rs = new Float32Array(NP * 2); for (let i = 0; i < NP; i++) { const a = [Math.random(), Math.random(), Math.random()]; rp.set(a, i * 6); rp.set(a, i * 6 + 3); rs[i * 2 + 1] = 1; } rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('e', new T.BufferAttribute(rs, 1));
  const ru = { t: U.uTime, cam: U.uCamR, a: { value: 0 }, col: { value: new T.Color() }, vel: { value: new T.Vector3() } };
  const rain = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ru, vertexShader: 'attribute float e; uniform float t; uniform vec3 cam,vel; varying float o; void main(){ vec3 B=vec3(34.,18.,34.); vec3 fall=vec3(2.,-15.,.8)*(.85+.3*position.x); vec3 p=position*B+fall*t; p=cam+(fract((p-cam)/B)-.5)*B; p-=(fall-vel)*e*.026; o=(1.-e)*.8+.2; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float a; uniform vec3 col; varying float o; void main(){ gl_FragColor=vec4(col,a*o); \n#include <colorspace_fragment>\n}' })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const sg = new T.BufferGeometry(), sp = new Float32Array(NP * 3).map(() => Math.random()); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); const snow = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ru, px: { value: 1 } }, vertexShader: 'uniform float t,px; uniform vec3 cam; void main(){ vec3 B=vec3(30.,16.,30.); vec3 p=position*B+vec3(.8+sin(t*.7+position.z*20.)*.6,-1.5-position.x,.4+cos(t*.6+position.y*20.)*.6)*t*vec3(1.,1.,1.); p=cam+(fract((p-cam)/B)-.5)*B; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=px*clamp(26./-m.z,1.,7.); }', fragmentShader: 'uniform float a; uniform vec3 col; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col*1.4,a*smoothstep(.5,.15,d)); \n#include <colorspace_fragment>\n}' })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
  const S = { hour: 15.5, speed: 1, w: { ...WEATHER.slonecznie }, id: 'slonecznie', wet: 0, snow: 0, elev: 30, flashT: 6, thunder: null, expo: 1 };
  const top = new T.Color(), hor = new T.Color(), sc = new T.Color(), gray = new T.Color(); const hz = new T.Color(), sh = new T.Color();
  return { dome, S, sun, hemi, snowPts: snow,
    set(id, now) { S.id = id; if (now) { S.w = { ...WEATHER[id] }; S.wet = S.w.wet; S.snow = S.w.snow; } },
    update(dt, cam, focus) {
      S.hour = (S.hour + dt * S.speed / 60) % 24; const g = WEATHER[S.id]; for (const k of ['cl', 'ov', 'fog', 'rain', 'snow', 'wind']) S.w[k] = damp(S.w[k], g[k], .5, dt); S.wet = damp(S.wet, g.wet, g.wet > S.wet ? .2 : .05, dt); S.snow = damp(S.snow, g.snow, g.snow > S.snow ? .12 : .2, dt);
      const lat = .897, dec = .27, H = (S.hour - 12.7) / 12 * Math.PI, sy = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H), sx = -Math.cos(dec) * Math.sin(H), sz = Math.sqrt(Math.max(0, 1 - sy * sy - sx * sx)) * (Math.cos(H) * Math.cos(dec) * Math.sin(lat) - Math.sin(dec) * Math.cos(lat) > 0 ? 1 : -1); u.sun.value.set(sx, sy, sz).normalize(); const el = S.elev = Math.asin(sy) * 180 / Math.PI;
      let i = 0; while (i < KEY.length - 2 && el > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((el - a[0]) / (b[0] - a[0]), 0, 1); top.lerpColors(a[1], b[1], t); hor.lerpColors(a[2], b[2], t); hz.lerpColors(a[3], b[3], t); sc.lerpColors(a[4], b[4], t); sh.lerpColors(a[6], b[6], t); let si = lerp(a[5], b[5], t), amb = lerp(a[7], b[7], t); const ov = Math.min(1, S.w.ov), L = .3 * hor.r + .59 * hor.g + .11 * hor.b, dk = 1 - .3 * Math.max(0, S.w.ov - .7), night = sstep(-1, -9, el);
      gray.setRGB(L * .74 * dk, L * .84 * dk, L * .92 * dk); hor.lerp(gray, ov * .85); gray.multiplyScalar(.72); top.lerp(gray, ov * .88); hz.lerp(gray, ov * .8);
      S.flash = Math.max(0, (S.flash || 0) - dt * 5); if (S.id === 'burza' && S.w.rain > .6 && (S.flashT -= dt) < 0) { S.flash = 1; S.flashT = 5 + Math.random() * 12; S.thunder?.(); }
      U.uTop.value.copy(top); U.uHor.value.copy(hor); U.uHaze.value.copy(hz); u.alt.value = sstep(60, 500, cam.position.y); u.sunC.value.copy(sc).multiplyScalar(Math.min(1, si / 2.5)); u.cl.value = S.w.cl; u.ov.value = S.w.ov; u.t.value += dt * S.w.wind; u.night.value = night; u.flash.value = S.flash * S.flash * .7;
      const moon = night * .75 * (1 - ov * .8); sun.intensity = si * (1 - ov * .9) + moon; sun.color.copy(si > .01 ? sc : gray.set(0x9db4e0)); const dir = si > .01 ? u.sun.value : new T.Vector3(-.45, .5, .55).normalize(); U.uSun.value.copy(dir); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity);
      const tx = Q.shadowR * 2 / (Q.shadow || 1); const rgt = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), dir).normalize(), up = new T.Vector3().crossVectors(dir, rgt), f = focus; const p = rgt.clone().multiplyScalar(Math.round(f.dot(rgt) / tx) * tx).addScaledVector(up, Math.round(f.dot(up) / tx) * tx).addScaledVector(dir, f.dot(dir)); sun.target.position.copy(p); sun.position.copy(p).addScaledVector(dir, 260); sun.target.updateMatrixWorld();
      U.uGlow.value.copy(sc).multiplyScalar(.34 * (1 - ov) * Math.min(1, si)); U.uFog.value.set(S.w.fog * (Q.fogK || 1), .97); scene.fog.color.copy(hor); scene.fog.density = S.w.fog * (Q.fogK || 1) * .9;
      hemi.intensity = amb * (1 + ov * .35 * (1 - night)) + S.flash * 2; hemi.color.copy(sh).lerp(gray.setRGB(.82, .86, .92), ov * .7 * (1 - night)); hemi.groundColor.copy(hz).multiplyScalar(.62); S.expo = 1;
      U.uLamp.value = sstep(1.5, -3, el - ov * 2.2) * 1.15; U.uNight.value = sstep(3, -4, el - ov * 2); U.uWet.value = S.wet; U.uSnow.value = S.snow; U.uWind.value = S.w.wind;
      ru.col.value.copy(hor).multiplyScalar(1.1).addScalar(.02 + U.uLamp.value * .03); ru.a.value = S.w.rain * .42; rain.visible = S.w.rain > .03; snow.visible = S.w.snow > .03; snow.material.uniforms.a.value = 0; ru.a.value = Math.max(S.w.rain * .42, S.w.snow * .85); snow.material.uniforms.px.value = renderer.getPixelRatio();
      S.night = night; S.amb = amb;
    } };
}
