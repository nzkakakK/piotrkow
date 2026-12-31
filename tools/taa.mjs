// sh tools/cienie.sh taa.mjs
// Rzeczywisty potok obrazu z MSAA, HDR i odczytem pikseli po obróbce końcowej.
import { T, U } from '../src/core.js';
import { createObraz } from '../src/obraz.js';

function sprawdz() {
  const R = new T.WebGLRenderer(), gl = R.getContext(), draw = R.render.bind(R);
  R.debug.onShaderError = (g, p, a, b) => { throw Error(g.getProgramInfoLog(p) + g.getShaderInfoLog(a) + g.getShaderInfoLog(b)); };
  const n = 96, scena = new T.Scene(), kamera = new T.PerspectiveCamera(60, 1, .45, 6000);
  R.setSize(n,n);
  const obraz = createObraz(R, {post:2}), piksele = new Uint8Array(32*4);
  const linie = {value:1}, skala = n / (2*30*Math.tan(Math.PI/6));
  U.uSun.value.set(0,1,0);
  const szyby = new T.Mesh(new T.PlaneGeometry(200,100), new T.ShaderMaterial({
    uniforms:{linie},
    vertexShader:'varying float x; void main(){ x=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying float x; uniform float linie;
      void main(){ float siatka=cos(x*${skala}*6.2831853*.86);
        gl_FragColor=vec4(vec3(.41+.115*siatka*linie),1.); }`
  }));
  szyby.position.z = -30;
  const auto = new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:0xbf2200}));
  auto.position.z = -5;
  scena.add(szyby,auto);
  auto.visible=false;
  function klatka(x) {
    kamera.position.x=x;
    const P=kamera.projectionMatrix.clone(), I=kamera.projectionMatrixInverse.clone();
    obraz.render(draw,scena,kamera);
    if(!kamera.projectionMatrix.equals(P)||!kamera.projectionMatrixInverse.equals(I)) throw Error('Przesunięcie projekcji zostało po rysowaniu');
    gl.readPixels(32,48,32,1,gl.RGBA,gl.UNSIGNED_BYTE,piksele);
    if(gl.getError()!==gl.NO_ERROR) throw Error('Błąd WebGL');
    return piksele.filter((_,i)=>i%4===0);
  }
  function migotanie(taa, krok) {
    obraz.taa=taa;
    let suma=0, ostatnia;
    for(let i=0;i<24;i++) {
      const teraz=klatka(i*krok/skala);
      if(i>=8) for(let j=0;j<32;j++) suma+=Math.abs(teraz[j]-ostatnia[j]);
      ostatnia=teraz;
    }
    return suma/(16*32);
  }
  const wyniki=[];
  for(const krok of [.25, 1.7]) {
    const a=migotanie(false,krok), b=migotanie(true,krok);
    wyniki.push([a.toFixed(2),b.toFixed(2)]);
  }
  linie.value=0;
  const tlo=klatka(0)[16];
  auto.visible=true;
  const czerwony=klatka(0)[16];
  auto.position.x=4;
  const odkryte=klatka(0)[16];
  if(tlo<30 || czerwony-tlo<30 || Math.abs(odkryte-tlo)>2) throw Error('Smuga '+[tlo,czerwony,odkryte]);
  // Po zmianie kadru historia ma zostać odrzucona nawet przy podobnych kolorach.
  linie.value=1;
  const nowa=klatka(-25);
  obraz.taa=false;
  klatka(0);
  if(obraz.mOut.uniforms.t.value!==obraz.A.texture) throw Error('Pozostał bufor TAA');
  obraz.taa=true;
  const pierwsza=klatka(-25);
  if(nowa.some((x,i)=>x!==pierwsza[i])) throw Error('Historia po przeniesieniu kamery');
  const postoj=klatka(-25);
  if(pierwsza.some((x,i)=>Math.abs(x-postoj[i])>1)) throw Error('Drżenie na postoju');
  R.setSize(128,96);
  klatka(0);
  obraz.k=.6; klatka(0); klatka(.2);
  obraz.k=1; klatka(0);
  obraz.taa=false;
  U.uWet.value=.85;
  kamera.rotation.x=-Math.PI/2;
  szyby.rotation.x=-Math.PI/2;
  szyby.position.set(0,-8,0);
  const mokra=klatka(0);
  U.uTime.value+=.327;
  const powtorka=klatka(0);
  if(!mokra.some(c=>c>15) || mokra.some((c,i)=>Math.abs(c-powtorka[i])>1)) throw Error('Szum na mokrej jezdni');
  U.uWet.value=0;
  obraz.taa=true;
  obraz.tylko=true; klatka(0);
  if(obraz.mOut.uniforms.czasowe.value) throw Error('Aktywne TAA w próbie bez efektów');
  if(wyniki.some(([a,b])=>+b>=+a)) throw Error('Migotanie '+JSON.stringify(wyniki));
  return JSON.stringify({zmianaJasnosci:wyniki,tlo,czerwony,odkryte});
}
try { document.body.textContent='OK '+sprawdz(); }
catch(e) { document.body.textContent=e.stack; }
