// sh tools/stery.sh swiatlo.mjs
import assert from 'node:assert/strict';
import { T, U } from '../src/core.js';
import { createSky } from '../src/sky.js';

const kamera = new T.PerspectiveCamera(), punkt = new T.Vector3(), scena = new T.Scene();
let piksele = 0, cel;
const renderer = {
  getPixelRatio(){return 1;}, shadowMap: {autoUpdate:true}, autoClear:true,
  getRenderTarget(){ return cel; }, setRenderTarget(q){ cel=q; },
  render(){ piksele += cel.scissorTest ? cel.scissor.z * cel.scissor.w : cel.width * cel.height; }
};
U.uPr.value=1;
const niebo = createSky(scena,renderer,{post:2,shadow:4096,shadowR:66,dal:460,rain:1});
const {S,sun,hemi} = niebo;
S.speed=0;
function ustaw(h,x=0,z=0,dt=0) {
  S.hour=h;
  punkt.set(x,0,z);
  niebo.update(dt,kamera,punkt);
  niebo.dal();
}
// W nieruchomym świetle współrzędne domu w mapie mogą przesunąć się
// wyłącznie o całkowitą liczbę tekseli, nawet przy przekraczaniu granic.
function przesuniecie(lampa,rozmiar) {
  const poprzedni = new T.Vector3(), ruch = new T.Vector3(), bok=new T.Vector3(), gora=new T.Vector3();
  let blad=0;
  for(let i=0;i<120;i++){
    ustaw(17.75,1300+i*11,835+i*2.7);
    const d=U.uSun.value;
    bok.set(d.z,0,-d.x).normalize(); gora.crossVectors(d,bok);
    ruch.copy(lampa.target.position).sub(poprzedni);
    poprzedni.copy(lampa.target.position);
    if(i) for(const os of [bok,gora]) {
      const t=ruch.dot(os)/rozmiar;
      blad=Math.max(blad,Math.abs(t-Math.round(t)));
    }
  }
  return blad;
}
const blisko=przesuniecie(sun,132/4096), daleko=przesuniecie(niebo.swiatla.kier[1],920/2048);
let skok=0, podHoryzontem=0, ostatni;
for(let i=0;i<=1800;i++){
  ustaw(19+i/900);
  const c=U.uSunC.value, d=U.uSun.value;
  const sila = new T.Vector3(c.r,c.g,c.b);
  if(d.y<0) podHoryzontem=Math.max(podHoryzontem,sila.length());
  if(ostatni) skok=Math.max(skok,sila.distanceTo(ostatni));
  ostatni=sila;
  assert.ok(Math.abs(d.length()-1)<1e-6);
  assert.ok(Number.isFinite(hemi.intensity+sun.intensity));
}
ustaw(12); niebo.chmury();
const dzien=sun.intensity;
niebo.set('deszcz');
let maxMapa=0;
for(let i=0;i<240;i++){
  piksele=0;
  ustaw(12,0,0,1/60);
  niebo.chmury();
  maxMapa=Math.max(maxMapa,piksele/(2048*2048));
}
const deszcz = sun.intensity;
console.log({blisko,daleko,skok,podHoryzontem,dzien,deszcz,maxMapa});
assert.ok(blisko<1e-6 && daleko<1e-6);
assert.ok(skok<.03 && podHoryzontem<1e-5);
assert.ok(dzien>1.5 && deszcz<dzien*.3);
assert.ok(maxMapa<=.125);

// Wysokość słońca zmienia się także przy zatrzymanym aucie.
// Sprawdź szybki zegar oraz rzeczywistą interpolację zachmurzenia.
niebo.set('slonecznie',true);
ustaw(5);
S.speed=10;
let maxKlatka=0,warunki=0;
for(let i=0;i<6300;i++){
  const poprzedni=U.uSunC.value.clone();
  niebo.update(1/60,kamera,punkt);
  const c=U.uSunC.value;
  const delta=Math.hypot(c.r-poprzedni.r,c.g-poprzedni.g,c.b-poprzedni.b);
  maxKlatka=Math.max(maxKlatka,delta);
  if(S.elev<0) assert.equal(U.uGlow.value.r,0);
}
S.speed=0;
for(const pogoda of ['slonecznie','deszcz','snieg','mgla','pochmurno','burza']){
  niebo.set(pogoda,true);
  ustaw(12);
  for(const c of [hemi.color,hemi.groundColor,U.uSunC.value]){
    assert.ok([c.r,c.g,c.b].every(v=>v>=0 && Number.isFinite(v)));
  }
  if(pogoda==='slonecznie') warunki=hemi.groundColor.b;
  if(pogoda==='snieg') assert.ok(hemi.groundColor.b>warunki);
  if(pogoda==='deszcz') assert.equal(U.uGlow.value.r,0);
}
console.log({maxKlatka});
assert.ok(maxKlatka<.06);
