// sh tools/cienie.sh witryna.mjs
// Powolny dojazd do oświetlonej witryny. Jednolity atlas izoluje wnętrze od ram i ścian.
import { materialBudynkow } from '../src/materialBudynkow.js';
import { createObraz } from '../src/obraz.js';
import { materialWitryn } from '../src/witryny.js';
import { T, U, REJ, ramka, patch, POKOJ } from '../src/core.js';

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
  const tryb={value:0};
  REJ.witryny=(s,k)=>materialWitryn(s,k,tryb);
  const BO = materialBudynkow(FT, pal, rf, PRO);
  const bm=patch(new T.MeshLambertMaterial(),BO);
  const g=new T.PlaneGeometry(10,10);
  g.setAttribute('aInf', new T.Float32BufferAttribute(Array(4).fill([3,1,20,1]).flat(),4));
  g.setAttribute('aUv', new T.Float32BufferAttribute([0,200,200,200,0,0,200,0],2));
  const ekran=new T.Mesh(g,bm);
  scena.add(ekran);
  const pix=new Uint8Array(65*65*4);
  const draw=renderer.render.bind(renderer);
  function przejazd(obraz,krok) {
    let prev=null,max=0,suma=0,zmiany=0;
    for(let i=0;i<41;i++){
      kamera.position.set(0,0,15-i*krok);
      U.uCam.value.copy(kamera.position);
      if (obraz) obraz.render(draw,scena,kamera); else draw(scena,kamera);
      gl.readPixels(0,0,65,65,gl.RGBA,gl.UNSIGNED_BYTE,pix);
      if(gl.getError()!==gl.NO_ERROR)throw Error('GL');
      if(prev)for(let y=20;y<45;y++) for(let x=20;x<45;x++) {
        const o=(y*65+x)*4,d=Math.abs(pix[o]-prev[o]);
        max=Math.max(max,d);suma+=d;if(d>20)zmiany++;
      }
      prev=pix.slice();
    }
    return {max,suma,zmiany};
  }
  const samo=przejazd(null,.025);
  if (!samo.suma || samo.zmiany>80 || samo.suma>20000) throw Error(JSON.stringify(samo));
  const obraz=createObraz(renderer,{post:2}), wyniki=[];
  for(const krok of [.025,.18]) {
    obraz.taa=false;
    const klasyczne=przejazd(obraz,krok);
    obraz.taa=true;
    const taa=przejazd(obraz,krok);
    wyniki.push({krok,klasyczne,taa});
    // 25 tys. porównań na przejazd. Przy patrzeniu wzdłuż osi błędny znak
    // odległości do ściany powodował ponad 2 tys. skoków nawet bez ruchu w bok.
    if(!klasyczne.suma || klasyczne.zmiany>400 || !taa.suma ||
       taa.suma>=klasyczne.suma || taa.zmiany>60) throw Error(JSON.stringify(wyniki));
  }
  const nowe=[];
  for(const krok of [.025,.18]){
    tryb.value=2;
    obraz.resetHistorii();
    obraz.taa=false;
    const klasyczne=przejazd(obraz,krok);
    obraz.taa=true;
    const taa=przejazd(obraz,krok);
    nowe.push({krok,klasyczne,taa});
    if(!taa.suma || taa.max>10 || taa.zmiany || taa.suma>=klasyczne.suma)throw Error(JSON.stringify(nowe));
  }
  // Osobny materiał stosowany m.in. na dworcu. Promienie po obu stronach
  // zera mają trafić w tę samą tylną ścianę. Stałe ziarno wyłącza żaluzje.
  const oko={value:new T.Vector3(1.6,1.3,15)};
  ekran.material=new T.ShaderMaterial({
    uniforms:{uCam:oko},
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uCam;
      vec3 vW=vec3(1.6,1.3,0.), vWN=vec3(0.,0.,1.);
      float h21(vec2 a){return .5;}
      ${POKOJ}
      void main(){ vec3 noc; float on; pokoj(vec3(1.),noc,on); gl_FragColor=vec4(noc,1.); }`
  });
  const dworzec=[-1e-6,0,1e-6].map(d=>{
    oko.value.set(1.6+d,1.3+d,15);
    draw(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
    return pix[0];
  });
  if(dworzec[0]<10 || Math.max(...dworzec)-Math.min(...dworzec)>1) throw Error('Dworzec '+dworzec);
  return JSON.stringify({samo,wyniki,nowe,dworzec});
}
try { document.body.textContent = 'OK ' + sprawdz(); }
catch (e) { document.body.textContent = 'Błąd ' + e.message; }
