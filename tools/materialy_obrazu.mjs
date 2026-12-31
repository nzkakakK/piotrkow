// sh tools/cienie.sh materialy_obrazu.mjs
import { T, U, std, ramka } from '../src/core.js';
import { POWLOKA } from '../src/powloka.js';
import { drzewa } from '../src/rosliny.js';
import { createSky } from '../src/sky.js';

function sprawdz() {
  const r = new T.WebGLRenderer(), gl = r.getContext(), scena = new T.Scene();
  const kamera = new T.PerspectiveCamera(60, 1, .1, 6000);
  r.setSize(65, 65);
  r.debug.onShaderError = (g,p,v,f) => { throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f)); };
  ramka(r, () => ({ scena, kier: [] }));
  const kolor = new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);
  kolor.needsUpdate = true;
  U.uLight.value = U.uFh.value = kolor;
  U.uB.value.set(-1,-1,2,2);
  U.uSunC.value.setRGB(0,0,0);
  U.uEnvK.value = 1;
  const kub = new T.CubeTexture(Array(6).fill(kolor));
  kub.magFilter = kub.minFilter = T.NearestFilter;
  kub.generateMipmaps = false;
  kub.needsUpdate = true;
  U.uEnv.value = U.uEnv2.value = kub;
  const szyba = { value: 0 };
  const m = std({color:0}, { key:'fleet', gloss:'pG', warstwa:POWLOKA,
    uniforms:{ szyba }, fhead:'uniform float szyba;',
    color:'float pG=1., vK=szyba, vPn=0., lakS=.5; vec3 em=vec3(0.);' });
  const ekran = new T.Mesh(new T.PlaneGeometry(10,10),m);
  scena.add(ekran);
  const piksel = new Uint8Array(4);
  function probka(x,y,z) {
    kamera.position.set(x,y,z);
    kamera.lookAt(0,0,0);
    U.uCam.value.copy(kamera.position);
    r.render(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,piksel);
    if (gl.getError() !== gl.NO_ERROR) throw Error('Błąd WebGL');
    return piksel[0];
  }
  const lakier = [probka(0,0,4),probka(4,0,1.5)];
  szyba.value = 2;
  const szklo = [probka(0,0,4),probka(4,0,1.5)];
  const mapa = new T.DataArrayTexture(new Uint8Array(16*4).fill(128),1,1,16);
  mapa.needsUpdate = true;
  U.uMd.value = U.uMn.value = mapa;
  U.uHor.value.setRGB(.7,.8,.9);
  U.uSun.value.set(0,1,0);
  ekran.rotation.x = -Math.PI/2;
  ekran.material = std({color:0}, {key:'ground',wet:1,puddle:true,gloss:'pd*.42',
    fhead:'const float vL=0.,vK=1.;'});
  ekran.material.defines = { KL:0 };
  const asfalt = [probka(0,1,4)];
  U.uWet.value = .25;
  asfalt.push(probka(0,1,4));
  const wynik = { lakier, szklo, asfalt };
  for (const [a,b] of Object.values(wynik)) if (b<=a || a===0) throw Error(JSON.stringify(wynik));
  scena.remove(ekran);
  const obraz = document.createElement('canvas');
  obraz.getContext('2d').fillRect(0,0,300,150);
  const { LIS,lm } = drzewa(obraz,{treeD:[78,215],an:1});
  for (const g of LIS[0]) scena.add(new T.InstancedMesh(g,lm,1));
  probka(0,0,25);
  if (r.info.render.calls < 3) throw Error('Brak poziomów koron');
  scena.clear();
  const niebo = createSky(scena,r,{ post:0, shadowR:10, shadow:0, rain:1 });
  niebo.set('slonecznie',true);
  wynik.niebo = [12,0].map(h => {
    niebo.S.hour = h;
    kamera.position.set(0,-2,3);
    niebo.update(0,kamera,new T.Vector3());
    return probka(0,-2,3);
  });
  if (wynik.niebo[0] <= wynik.niebo[1]) throw Error(JSON.stringify(wynik));
  return JSON.stringify(wynik);
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
