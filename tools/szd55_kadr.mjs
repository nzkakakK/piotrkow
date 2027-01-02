import { T, U, ramka } from '../src/core.js';
import { modelSzd55 } from '../src/lotnictwo/modelSzd55.js';
const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }),
  scena = new T.Scene(),
  cam = new T.PerspectiveCamera(39, 2, 0.02, 100);
R.setSize(1440, 720);
const sun = new T.DirectionalLight(0xfff6e5, 2.1),
  h = new T.HemisphereLight(0xe0f3ff, 0xa9a495, 1.7);
sun.position.set(3, 6, 2);
U.uSun.value.copy(sun.position).normalize();
U.uHor.value.set(0xdce9f6);
U.uTop.value.set(0x457baa);
U.uHaze.value.set(0x9caab5);
U.uB.value.set(-500, -500, 1000, 1000);
scena.background = new T.Color(0x91aec2);
ramka(R, () => ({ scena, kier: [sun], polsf: h }));
const m = modelSzd55();
scena.add(h, sun, m);
import { SZD55 as D } from '../src/lotnictwo/szd55.js';
R.debug.onShaderError = (gl, p, v, f) => {
  throw Error(gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f));
};
const u = m.userData;
u.tablica({ V: D.V, ias: 28, kula: 0, kurs: 110, n: 1, nMax: 2, vt: 0, wario: 1, warioN: 1, wysM: 731 });
window.kadr = (i) => {
  const [a, b, fov = 39] = [
    [[8, 5, 9], [-1, 0.39, -0.45], 36],
    [[0.7, 0.36, 0], [1.3, 0.06, 0], 66],
    [[2.78, 1.1, 2], [0.52, 0.08, 0], 34],
    [[-9, 3, 7], [-0.2, 0.26, 0], 40],
    [[1.55, -1.25, 2], [0, -0.17, 0], 35],
    [[2.6, 1.78, -2.16], [0.58, 0.12, 0], 32],
    [[-1.6, 2.1, 10], [-1.6, 0.18, 0], 24],
    [[-3.14, 1.52, 2], [-4.4, 0.6, 0], 42],
    [[0.6, 1.75, 4.4], [-0.46, 0.36, 3.04], 28],
  ][i];
  u.mech.reset();
  if (i === 5) {
    u.mech.przelacz();
    u.mech.krok(1.4);
  }
  cam.position.set(...a);
  cam.fov = fov;
  cam.updateProjectionMatrix();
  cam.lookAt(...b);
  U.uCam.value.copy(cam.position);
  u.oczy(i === 1);
  const lot = i === 0 || i === 3 || i === 8;
  u.ugnij(lot ? [0.27, 0.39] : [0, 0]);
  u.stery(
    {
      lotki: lot ? 0.85 : 0,
      ham: i === 3 || i === 8 ? 1 : 0,
      kier: lot ? 0.45 : 0,
      ster: lot ? 0.48 : 0,
      trym: 0,
      podw: lot ? 0 : 1,
    },
    { dt: 0.04, V: 26 },
  );
  R.render(scena, cam);
  if (R.getContext().getError()) throw Error('WebGL');
  return [R.domElement.toDataURL(), R.info.render.calls, R.info.render.triangles];
};

// Sprawdzenie interfejsu używanego także przez powtórki.
function test() {
  const spr = (v, k) => {
    if (!v) throw Error(k);
  };
  const ob = (n) => m.getObjectByName(n);
  const stan = (podw, lotki = 0, ham = 0, zrzut = false) =>
    u.stery({ lotki, ham, podw, kier: lotki, ster: lotki, trym: 0 }, { dt: 0.05, zrzut, V: 28 });
  const koło = () => ob('Koło główne').getWorldPosition(new T.Vector3()).y - 0.19;
  stan(1);
  spr(Math.abs(koło() - D.podwozie.kola[0].y) < 1e-5, 'Wysokość koła');
  const klaw = new Set();
  m.traverse((o) => {
    if (o.userData.klawisz) klaw.add(o.userData.klawisz);
  });
  spr([...klaw].sort().join('') === 'EGUY', 'Kliknięcia w kabinie');
  const lotki = ['Lotka lewa', 'Lotka prawa'].map((n) => ob(n).geometry.attributes.position);
  const y = lotki.map((p) => p.getY(0));
  stan(1, 1);
  spr(lotki[0].getY(0) < y[0] && lotki[1].getY(0) > y[1], 'Przeciwne wychylenia');
  let ost = koło();
  for (let i = 1; i <= 20; i++) {
    stan(1 - i / 20, -1, i / 20);
    const h = koło();
    spr(h >= ost - 1e-6 && h - ost < 0.055, 'Chowanie koła');
    ost = h;
  }
  spr(ost > -0.33 && ob('Hamulec').visible, 'Mechanizacja');
  // Zamknięte klapy korzystają z tych samych brzegów co laminat.
  const brzuch = ob('Kadłub').geometry.attributes.position;
  const klapy = m.children.filter((q) => q.name === 'Klapka');
  spr(klapy.length === 2, 'Brak klapek');
  for (const q of klapy) {
    const p = q.children[0].geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i).applyQuaternion(q.quaternion).add(q.position);
      const n = (42 + Math.floor(i / 7)) * 49 + (q.position.z < 0 ? 18 : 24) + (i % 7);
      spr(v.distanceTo(new T.Vector3().fromBufferAttribute(brzuch, n)) < 1e-6, 'Szczelina po schowaniu koła');
    }
  }
  u.uszkodz([1, 0]);
  spr(!ob('Lotka lewa').visible && ob('Lotka prawa').visible, 'Uszkodzenie');
  u.uszkodz(null);
  const prawy = ob('Skrzydło prawe').geometry.attributes.position;
  let j = 0;
  for (let i = 0; i < prawy.count; i++) if (prawy.getZ(i) > prawy.getZ(j)) j = i;
  const koniec = prawy.getY(j);
  u.ugnij([-0.13, 0.37]);
  spr(Math.abs(prawy.getY(j) - koniec - 0.37) < 1e-5, 'Ugięcie końcówki');
  u.ugnij([0, 0]);
  stan(0, 0, 0, true);
  spr(ob('Smuga wody').visible, 'Woda');
  u.mech.przelacz();
  u.mech.powietrze();
  u.mech.krok(1.4);
  const zapis = u.mech.zapis();
  u.mech.reset();
  u.mech.odczyt(zapis);
  spr(ob('Zawiasy osłony').rotation.x > 1 && ob('Suwak nawiewu').position.x < -0.09, 'Osłona');
  u.mech.reset();
  stan(1);
  m.traverse((o) => {
    if (o.geometry) spr(o.geometry.attributes.position.array.every(Number.isFinite), o.name);
  });
}
test();
if (!window.kadry55) {
  window.kadr(3);
  document.body.textContent = 'OK SZD-55-1';
}
