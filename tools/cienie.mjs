// Test WebGL2 uruchamiany przez sh tools/cienie.sh.
// Przeszkoda za kamerą rzuca cień na czarny, błyszczący ekran.
import { T, U, std, ramka } from '../src/core.js';

function sprawdz() {
  const renderer = new T.WebGLRenderer(), gl = renderer.getContext();
  const scena = new T.Scene(), kamera = new T.PerspectiveCamera(60, 1, .1, 4);
  const kier = [];
  renderer.setSize(64, 64);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.debug.onShaderError = (gl, p, v, f) => {
    throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f));
  };
  ramka(renderer, () => ({ scena, kier }));
  const t = new T.DataTexture(new Uint8Array(4), 1, 1);
  t.needsUpdate = true;
  U.uFh.value = U.uLight.value = t;
  kamera.position.set(0, 0, 3);
  U.uCam.value.copy(kamera.position);
  U.uSun.value.set(0, 0, 1);
  U.uSunC.value.setRGB(.7, .7, .7);
  const ekran = new T.Mesh(new T.PlaneGeometry(5, 5), std({ color: 0 }, { key: 'fleet', gloss: 1 }));
  ekran.receiveShadow = true;
  const blok = new T.Mesh(new T.BoxGeometry(2, 2, 1), new T.MeshBasicMaterial());
  blok.position.z = 6;
  blok.castShadow = true;
  scena.add(ekran, blok);

  function mapa(r, moc) {
    const l = new T.DirectionalLight(0xffffff, moc);
    l.castShadow = true;
    l.position.set(0, 0, 10);
    l.shadow.mapSize.set(128, 128);
    l.shadow.bias = -.0002;
    Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 520 });
    scena.add(l, l.target);
    kier.push(l);
    return l;
  }
  function pomiar(x, rzuca) {
    blok.visible = rzuca;
    if (kier.length) kier[0].target.position.x = kier[0].position.x = x;
    renderer.render(scena, kamera);
    const b = new Uint8Array(4);
    gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
    if (gl.getError() !== gl.NO_ERROR) throw Error('Błąd WebGL');
    return b[0];
  }
  const bez = pomiar(0, true);
  mapa(5, 1).shadow.radius = .099;
  const slonce = pomiar(0, false), cien = pomiar(0, true);
  const jedna = Array.from({ length: 11 }, (_, i) => pomiar(4.1 + .1 * i, true));
  const dal = mapa(10, .00001);
  const oba = [0, 4.3, 4.6, 4.9, 5.2].map(x => pomiar(x, true));
  // Tylko bliska mapa zawiera przeszkodę. Na granicy cień powinien łagodnie zaniknąć.
  dal.shadow.camera.layers.set(5);
  const przejscie = Array.from({ length: 11 }, (_, i) => pomiar(4.1 + .1 * i, true));
  dal.shadow.camera.layers.set(0);
  const skraj = Array.from({ length: 11 }, (_, i) => {
    dal.target.position.x = dal.position.x = 8 + .21 * i;
    return pomiar(6, true);
  });
  const wynik = JSON.stringify({ bez, slonce, cien, oba, przejscie, jedna, skraj });
  const skok = p => Math.abs(p[0] - cien) > 3 || Math.abs(p.at(-1) - slonce) > 3 ||
    p.some((v, i) => i && (v < p[i-1] - 2 || v > p[i-1] + 85));
  if (slonce < 100 || Math.abs(bez - slonce) > 3 || cien > slonce / 3 ||
      oba.some(v => Math.abs(v - cien) > 3) || [przejscie,jedna,skraj].some(skok)) throw Error(wynik);
  return wynik;
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
