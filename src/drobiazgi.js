// Drobiazgi przy kamerze: opadłe liście na chodnikach i w rynsztokach (podrywa je przejeżdżające auto), pyłki w słońcu, nocą świetliki nad trawą
import { T, U, NOISE, rng, std } from './core.js';
import './teren.js';
const WRAP = (S, a) => `vec2 gp=uCam.xz+(fract(${a}-uCam.xz/${S.toFixed(1)})-.5)*${S.toFixed(1)}; float id=texture2D(uSurf,(gp-uB.xy)/uB.zw).r*255.; float dd=length(gp-uCam.xz)/${(S / 2).toFixed(1)};`;
export function createDrob(root, Q) {
  if (!Q.drob) return;
  { /* liście: zgięty romb, każdy obrócony i lekko odchylony */
    const S = Q.dal ? 52 : 32, n = Q.drob, r = rng(9), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, .1, 0, 0, 0, -.3, .5, .1, 0, 0, 0, .3, -.5, .1, 0, .5, .1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 3, 1, 1, 3, 2]); const o = new Float32Array(n * 4).map(() => r()); g.setAttribute('aO', new T.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const m = std({ side: T.DoubleSide }, { key: 'listki', snow: 0, wet: .5, vhead: `attribute vec4 aO; uniform sampler2D uSurf; uniform vec4 uB,uAuto; uniform vec3 uCam; uniform float uSnow; varying vec3 vC; ${NOISE}`,
      vert: `${WRAP(S, 'aO.xy')} float ro=step(id,2.5), pv=step(2.5,id)*step(id,7.5), gr=step(10.5,id)*step(id,13.5); float dn=smoothstep(.46,.7,vn(gp*.13+7.))*(pv+gr*.7+ro*.16)+pv*.07; float on=step(aO.z,dn)*(1.-smoothstep(.7,1.,dd))*(1.-step(.05,uSnow));
        float sz=(.075+.075*aO.w)*on, an=aO.w*40., lf=0.; vec2 av=gp-uAuto.xy; float ad=dot(av,av); lf=uAuto.z*exp(-ad*.12)*.05; float gust=max(0.,sin(uTime*.5+gp.x*.07+gp.y*.05)-.7)*uWind*.35*step(.7,aO.w); lf+=gust*abs(sin(uTime*2.3+aO.z*30.))*.5; an+=lf*9.*sin(uTime*3.+aO.x*40.); float tl=(aO.x-.5)*.5+lf*4.*sin(uTime*5.+aO.y*50.);
        transformed*=sz; transformed.yz=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*transformed.yz; transformed.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*transformed.xz; transformed+=vec3(gp.x+lf*2.*sin(uTime+aO.z*9.),(ro>.5?.018:.108)+gr*.03+lf*(1.+2.*aO.w),gp.y); if(on<.5) transformed=vec3(0.,-9.,0.);
        vC=aO.w<.3?vec3(.27,.21,.085):aO.w<.55?vec3(.20,.24,.075):aO.w<.8?vec3(.16,.21,.07):vec3(.21,.145,.075);`, fhead: 'varying vec3 vC;', color: 'diffuseColor.rgb=vC;', normal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' });
    const l = new T.Mesh(g, m); l.frustumCulled = false; l.receiveShadow = true; root.add(l); }
  { /* powietrze */
    const n = Q.dal ? 420 : 110, r = rng(5), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).map(() => r()), 3)); g.setAttribute('s', new T.BufferAttribute(new Float32Array(n).map(() => r()), 1));
    const H = { value: 800 }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, uCam: U.uCam, uCamR: U.uCamR, uSun: U.uSun, uGlow: U.uGlow, uNight: U.uNight, uWet: U.uWet, uSnow: U.uSnow, uWind: U.uWind, uSurf: U.uSurf, uB: U.uB, uUnd: U.uUnd, uRel: U.uRel, uRelB: U.uRelB, H }, vertexShader: `#define USE_RELIEF
#include <common>
attribute float s; uniform float uTime,uNight,uWet,uSnow,uWind,uUnd,H; uniform vec3 uCam,uCamR,uSun,uGlow; uniform sampler2D uSurf; uniform vec4 uB; varying vec3 vC;
      void main(){ vec3 B=vec3(26.,9.,26.); vec3 q=position*B+vec3(uTime*.35*uWind+sin(uTime*.4+s*40.)*.8,sin(uTime*.3+s*70.)*.7+uTime*.05,cos(uTime*.35+s*50.)*.8); q=uCam+(fract((q-uCam)/B)-.5)*B; float id=texture2D(uSurf,(q.xz-uB.xy)/uB.zw).r*255., gr=step(10.5,id)*step(id,13.5); vec3 V=normalize(q-uCam); float d=length(q-uCam);
      float day=(1.-uNight)*(1.-uWet)*(1.-uSnow)*(.12+pow(max(dot(V,uSun),0.),4.)*1.4), fire=uNight*(1.-uWet)*(1.-uSnow)*gr*step(.62,s)*smoothstep(.3,1.,sin(uTime*(.7+s)+s*90.))*step(q.y,2.6); float k=smoothstep(12.5,8.,d)*smoothstep(.6,1.6,d)*(uUnd>0.?0.:1.); vC=(uGlow*2.6*day+vec3(.75,1.,.22)*1.6*fire)*k; q.y+=uCamR.y-uCam.y; vec4 p=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(9.,H*(.011+.014*s+.02*fire)/max(.5,-p.z)*1.4); if(vC.r+vC.g<.02) gl_Position=vec4(9.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*smoothstep(.5,.1,r),1.); }' }); const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.onBeforeRender = R => { H.value = R.domElement.height; }; root.add(p); }
}
