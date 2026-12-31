// Test rzeczywistych materiałów WebGL2. Po jednej stronie jasne niebo, po drugiej ciemna ściana.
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
  function otoczenie(jasne) {
    const sciany = Array.from({length: 6}, (_, i) => {
      const v = i === 4 ? jasne : .02;
      return new T.DataTexture(new Float32Array([v,v,v,1]),1,1,T.RGBAFormat,T.FloatType);
    });
    const mapa = new T.CubeTexture(sciany);
    mapa.type = T.FloatType;
    mapa.magFilter = mapa.minFilter = T.NearestFilter;
    mapa.generateMipmaps = false;
    mapa.needsUpdate = true;
    return mapa;
  }
  U.uEnvK.value = 1;
  U.uEnvM.value = 1;
  U.uEnv.value = U.uEnv2.value = otoczenie(1);
  const szyba = std({color:0}, {key:'oknoTest', odb:1, gloss:1});
  const lakier = std({color:0}, {key:'fleet', gloss:1});
  const ekran = new T.Mesh(new T.PlaneGeometry(10,10), szyba);
  scena.add(ekran);
  const b = new Uint8Array(4);
  function probka(d) {
    kamera.position.set(0,0,d);
    for(const u of [U.uCam,U.uEnvC,U.uEnvP,U.uEnvP2]) u.value.copy(kamera.position);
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
  U.uEnv.value = otoczenie(2);
  const blask = probka(6);
  const wynik = JSON.stringify({okno,auto,niebo,blask});
  if (okno.skok > 5 || auto.skok > 5 || okno.min < 15 || auto.min < 10 || blask <= niebo || blask > niebo*1.65) throw Error(wynik);
  return wynik;
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
