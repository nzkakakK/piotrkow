// Test rzeczywistych materiałów WebGL2. Dojazd i zmiana jasności nieba.
import { T, U, std, ramka } from '../src/core.js';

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
  U.uHaze.value.setScalar(.45);
  U.uHor.value.setScalar(.65);
  U.uSunC.value.setScalar(0);
  const szyba = std({color:0}, {key:'oknoTest', odb:1, gloss:1});
  const lakier = std({color:0}, {key:'fleet', gloss:1});
  const ekran = new T.Mesh(new T.PlaneGeometry(10,10), szyba);
  scena.add(ekran);
  const b = new Uint8Array(4);
  function probka(d) {
    kamera.position.set(0,0,d);
    U.uCam.value.copy(kamera.position);
    renderer.render(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);
    if(gl.getError() !== gl.NO_ERROR) throw Error('Błąd WebGL');
    return b[0];
  }
  function dojazd(prog) {
    const p = Array.from({length: 41}, (_,i) => probka(prog+2-i*.1));
    return { min:Math.min(...p), max:Math.max(...p), skok:Math.max(...p.slice(1).map((v,i)=>Math.abs(v-p[i]))) };
  }
  const okno = dojazd(22);
  ekran.material = lakier;
  const auto = dojazd(14);
  const niebo = probka(6);
  U.uHaze.value.setScalar(.85); U.uHor.value.setScalar(1.05);
  const blask = probka(6);
  const wynik = JSON.stringify({okno,auto,niebo,blask});
  if (okno.skok > 5 || auto.skok > 5 || okno.min < 15 || auto.min < 10 || blask <= niebo || blask > niebo*1.65) throw Error(wynik);
  return wynik;
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
