// sh tools/cienie.sh przewody.mjs
import { T, U } from '../src/core.js';
import { przewody } from '../src/przewody.js';

function sprawdz() {
  const r = new T.WebGLRenderer(), gl = r.getContext(), s = new T.Scene();
  r.setSize(65,65);
  r.setClearColor(0xffffff);
  r.debug.onShaderError = (g,p,a,b) => { throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b)); };
  const k = new T.PerspectiveCamera(60,1,.1,2000);
  const g = new T.BufferGeometry().setFromPoints([new T.Vector3(-500,0,0), new T.Vector3(500,0,0)]);
  const linia = new T.LineSegments(g, przewody(0x2c2f31));
  s.add(linia);
  const p = new Uint8Array(4);
  function kontrast(d) {
    linia.position.z = -d;
    r.render(s,k);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    return 255-p[0];
  }
  U.uFog.value.set(.001,1);
  const wynik = [8,18,36,90,170,250,320,900].map(kontrast);
  U.uFog.value.set(.02,1);
  const mgla = kontrast(90);
  if (wynik[0] !== 211 || wynik[1] !== 211 || wynik.slice(2,7).some((v,i)=>v>=wynik[i+1]) ||
      wynik[6] || wynik[7] || mgla>=wynik[3] || linia.material.depthWrite)
    throw Error(JSON.stringify({wynik,mgla}));
  return JSON.stringify({wynik,mgla});
}
try { document.body.textContent = 'OK '+sprawdz(); }
catch(e) { document.body.textContent = e.stack; }
