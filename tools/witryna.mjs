// sh tools/cienie.sh witryna.mjs
// Powolny dojazd do oświetlonej witryny. Jednolity atlas izoluje wnętrze od ram i ścian.
import { materialBudynkow } from '../src/materialBudynkow.js';
import { T, U, ramka, patch } from '../src/core.js';

function sprawdz() {
  const renderer = new T.WebGLRenderer(), gl = renderer.getContext();
  const scena = new T.Scene(), kamera = new T.PerspectiveCamera(54, 1, .1, 100);
  renderer.setSize(65, 65);
  renderer.debug.onShaderError = (gl, p, v, f) => {
    throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f));
  };
  ramka(renderer, () => ({ scena, kier: [] }));
  const t = new T.DataTexture(new Uint8Array(4), 1, 1);
  t.needsUpdate = true;
  U.uFh.value = U.uLight.value = t;
  const FT=new T.DataArrayTexture(new Uint8Array(Array.from({length:28},()=>[35,50,90,0]).flat()),1,1,28);
  FT.needsUpdate=true;
  const pal=Array.from({length:36},()=>new T.Color(1,1,1)),rf=pal.slice(0,11),PRO=true;
  U.uHaze.value.setRGB(.2,.2,.2);
  U.uNight.value=1;
  U.uEnvK.value=0;
  const BO = materialBudynkow(FT, pal, rf, PRO);
  const bm=patch(new T.MeshLambertMaterial(),BO);
  const g=new T.PlaneGeometry(10,10);
  g.setAttribute('aInf', new T.Float32BufferAttribute(Array(4).fill([3,1,20,1]).flat(),4));
  g.setAttribute('aUv', new T.Float32BufferAttribute([0,200,200,200,0,0,200,0],2));
  const ekran=new T.Mesh(g,bm);
  scena.add(ekran);
  const pix=new Uint8Array(65*65*4);
  let prev=null,max=0,suma=0,zmiany=0;
  for(let i=0;i<41;i++){
    kamera.position.set(0,0,15-i*.025);
    U.uCam.value.copy(kamera.position);
    renderer.render(scena,kamera);
    gl.readPixels(0,0,65,65,gl.RGBA,gl.UNSIGNED_BYTE,pix);
    if(gl.getError()!==gl.NO_ERROR)throw Error('GL');
    if(prev)for(let y=20;y<45;y++) for(let x=20;x<45;x++) {
      const o=(y*65+x)*4,d=Math.abs(pix[o]-prev[o]);
      max=Math.max(max,d);suma+=d;if(d>20)zmiany++;
    }
    prev=pix.slice();
  }
  const wynik = JSON.stringify({max,suma,zmiany});
  // Stary shader dawał 1137 zmian >20 w 25 tys. porównań. Odrzuć też pusty obraz.
  if (!suma || zmiany > 800 || suma > 85000) throw Error(wynik);
  return wynik;
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
